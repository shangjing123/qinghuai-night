import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
// Node's parser respects pre-existing environment variables and quoted .env values.
for (const file of [".env.local", ".env"]) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}
process.env.DATABASE_URL ||= "file:./dev.db";
// SQLite's schema engine expects the parent and an empty file to exist on some hosts.
if (process.env.DATABASE_URL.startsWith("file:")) {
  const filename = decodeURIComponent(
    process.env.DATABASE_URL.slice(5).split("?")[0],
  );
  const databasePath = path.resolve(root, "prisma", filename);
  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  fs.closeSync(fs.openSync(databasePath, "a"));
}
const cli = path.join(root, "node_modules/prisma/build/index.js");
const result = spawnSync(
  process.execPath,
  [cli, "db", "push", "--skip-generate"],
  { stdio: "inherit", env: process.env },
);
if (result.status !== 0) process.exit(result.status || 1);
