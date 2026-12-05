// npm run db:migrate
//
// On a new machine this creates the ODMS database and then applies every
// migration that has not been applied yet. Applied names are stored in
// dbo.schema_migrations, so a second run does not create the table again
// and does not load json.xlsx again.
//
// Windows login, same as SSMS. Default instance is localhost\SQLEXPRESS.
// If the instance name differs on the other laptop:
//   set ODMS_SQL_SERVER=localhost\SQLEXPRESS

import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = path.join(root, "migrations");
const server = process.env.ODMS_SQL_SERVER || "localhost\\SQLEXPRESS";
const database = process.env.ODMS_SQL_DATABASE || "ODMS";

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve(stdout);
        return;
      }
      reject(new Error(stderr.trim() || stdout.trim() || `${command} exited ${code}`));
    });
  });
}

// -C trusts the local SQL Express certificate. -b stops on the first SQL error.
function sqlcmdArgs(extra) {
  return ["-S", server, "-E", "-C", "-b", ...extra];
}

async function sql(query, { databaseName } = {}) {
  const args = sqlcmdArgs([
    "-d",
    databaseName || database,
    "-h",
    "-1",
    "-W",
    "-Q",
    query,
  ]);
  return run("sqlcmd", args);
}

async function runSqlFile(filePath, databaseName) {
  await run("sqlcmd", sqlcmdArgs(["-d", databaseName, "-i", filePath]));
}

async function appliedMigrations() {
  const output = await sql(
    "SET NOCOUNT ON; SELECT filename FROM dbo.schema_migrations ORDER BY filename;"
  );
  return new Set(
    output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("(") && line !== "filename")
  );
}

async function markApplied(filename) {
  const safeName = filename.replaceAll("'", "''");
  await sql(
    `SET NOCOUNT ON; INSERT INTO dbo.schema_migrations (filename) VALUES (N'${safeName}');`
  );
}

async function ensureHistoryTable() {
  await sql(`
    SET NOCOUNT ON;
    IF OBJECT_ID(N'dbo.schema_migrations', N'U') IS NULL
    BEGIN
      CREATE TABLE dbo.schema_migrations (
        filename nvarchar(260) NOT NULL CONSTRAINT PK_schema_migrations PRIMARY KEY,
        applied_at datetime2(0) NOT NULL CONSTRAINT DF_schema_migrations_applied_at DEFAULT SYSUTCDATETIME()
      );
    END
  `);
}

const files = (await readdir(migrationsDir))
  .filter((name) => /^\d+.+\.(sql|mjs)$/.test(name))
  .sort();

if (files.length === 0) {
  console.log("No migrations found.");
  process.exit(0);
}

const databaseFile = files.find((name) => name.startsWith("001_"));
if (!databaseFile) {
  throw new Error("Missing migrations/001_create_odms_database.sql");
}

console.log(`SQL Server ${server}, database ${database}`);

// 001 always runs first, against master. Creating ODMS is a no-op
// once the database is already there, so a second laptop run is safe.
await runSqlFile(path.join(migrationsDir, databaseFile), "master");
await ensureHistoryTable();

const applied = await appliedMigrations();
if (!applied.has(databaseFile)) {
  await markApplied(databaseFile);
  console.log(`done ${databaseFile}`);
} else {
  console.log(`skip ${databaseFile}`);
}

for (const filename of files) {
  if (filename === databaseFile || applied.has(filename)) {
    if (filename !== databaseFile) console.log(`skip ${filename}`);
    continue;
  }

  const fullPath = path.join(migrationsDir, filename);
  console.log(`apply ${filename}`);

  if (filename.endsWith(".sql")) {
    await runSqlFile(fullPath, database);
  } else {
    const migration = await import(pathToFileURL(fullPath).href);
    await migration.up({ server, database, root });
  }

  await markApplied(filename);
  console.log(`done ${filename}`);
}

console.log("Migrations are up to date.");
