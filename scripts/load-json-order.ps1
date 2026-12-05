# Called by migrations/003_load_json_order.mjs.
# Reads one JSON object per line from stdin and bulk inserts into dbo.json_order.
# The line is only a wrapper. jsonString itself is still the original cell text.

$ErrorActionPreference = "Stop"

$server = $env:ODMS_SQL_SERVER
$database = $env:ODMS_SQL_DATABASE
if (-not $server -or -not $database) {
    throw "ODMS_SQL_SERVER and ODMS_SQL_DATABASE are required."
}

Add-Type -AssemblyName System.Data

$connectionString = "Server=$server;Database=$database;Integrated Security=True;TrustServerCertificate=True;"
$connection = New-Object System.Data.SqlClient.SqlConnection $connectionString
$connection.Open()

try {
    $clear = $connection.CreateCommand()
    # This file only runs when 003 is not in schema_migrations.
    # A failed earlier attempt may have left a partial load, so start clean.
    $clear.CommandText = "DELETE FROM dbo.json_order;"
    [void]$clear.ExecuteNonQuery()

    $bulk = New-Object System.Data.SqlClient.SqlBulkCopy $connection
    $bulk.DestinationTableName = "dbo.json_order"
    $bulk.BatchSize = 100
    $bulk.BulkCopyTimeout = 0
    foreach ($column in @("jsonString", "created_at", "id", "status")) {
        [void]$bulk.ColumnMappings.Add($column, $column)
    }

    $table = New-Object System.Data.DataTable
    [void]$table.Columns.Add("jsonString", [string])
    [void]$table.Columns.Add("created_at", [datetime])
    [void]$table.Columns.Add("id", [int])
    [void]$table.Columns.Add("status", [int])

    $reader = New-Object System.IO.StreamReader ([Console]::OpenStandardInput(), [Text.Encoding]::UTF8)
    $loaded = 0

    while ($null -ne ($line = $reader.ReadLine())) {
        if ($line.Length -eq 0) {
            continue
        }

        $item = $line | ConvertFrom-Json
        $row = $table.NewRow()
        $row["jsonString"] = [string]$item.jsonString
        $row["created_at"] = [datetime]::ParseExact(
            [string]$item.createdAt,
            "yyyy-MM-dd HH:mm:ss.fff",
            [Globalization.CultureInfo]::InvariantCulture
        )
        $row["id"] = [int]$item.id
        $row["status"] = [int]$item.status
        [void]$table.Rows.Add($row)
        $loaded++

        if ($table.Rows.Count -ge 100) {
            $bulk.WriteToServer($table)
            $table.Clear()
        }
    }

    if ($table.Rows.Count -gt 0) {
        $bulk.WriteToServer($table)
    }

    $bulk.Close()
    Write-Output "loaded $loaded rows into dbo.json_order"
}
finally {
    $connection.Close()
}
