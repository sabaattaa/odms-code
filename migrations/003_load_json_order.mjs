// Loads json.xlsx into dbo.json_order.
// One sheet row becomes one table row. jsonString is copied as text.
// created_at in the file is an Excel serial (days since 1899-12-30).
// We convert that serial to the same wall-clock time Excel shows.

import { spawn } from "node:child_process";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const XLSX = require("xlsx");

const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30);

function excelSerialToSql(serial) {
  const ms = Math.round(Number(serial) * 86400000);
  const date = new Date(EXCEL_EPOCH_MS + ms);
  const pad = (value, width = 2) => String(value).padStart(width, "0");
  return (
    `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ` +
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}.` +
    `${pad(date.getUTCMilliseconds(), 3)}`
  );
}

export async function up({ server, database, root }) {
  const workbook = XLSX.readFile(path.join(root, "json.xlsx"), {
    cellDates: false,
    raw: true,
  });
  const sheetName = workbook.SheetNames[0];
  const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
    defval: null,
    raw: true,
  });

  if (rows.length === 0) {
    throw new Error("json.xlsx has no data rows.");
  }

  const script = path.join(root, "scripts", "load-json-order.ps1");
  await new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve();
    };

    const child = spawn(
      "powershell.exe",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script],
      {
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
        env: {
          ...process.env,
          ODMS_SQL_SERVER: server,
          ODMS_SQL_DATABASE: database,
        },
      }
    );

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => finish(error));
    child.on("exit", (code) => {
      if (stdout.trim()) console.log(stdout.trim());
      if (code === 0) finish();
      else finish(new Error(stderr.trim() || stdout.trim() || `load failed (${code})`));
    });

    (async () => {
      let sent = 0;
      for (const row of rows) {
        if (row.jsonString == null || row.id == null || row.created_at == null || row.status == null) {
          throw new Error(`json.xlsx row id ${row.id} is missing a column.`);
        }

        const line = JSON.stringify({
          jsonString: String(row.jsonString),
          createdAt: excelSerialToSql(row.created_at),
          id: row.id,
          status: row.status,
        });

        if (!child.stdin.write(`${line}\n`)) {
          await new Promise((resume) => child.stdin.once("drain", resume));
        }
        sent += 1;
        if (sent % 2000 === 0) console.log(`queued ${sent} rows`);
      }
      child.stdin.end();
    })().catch((error) => {
      child.kill();
      finish(error);
    });
  });
}
