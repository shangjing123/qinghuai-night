import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
process.env.NEXT_TELEMETRY_DISABLED = "1";
const run = (command, args) =>
  new Promise((resolve, reject) => {
    const p = spawn(command, args, { stdio: "inherit", env: process.env });
    p.on("error", reject);
    p.on("exit", (code) =>
      code === 0 ? resolve() : reject(Error(`${command} 退出码 ${code}`)),
    );
  });
const open = (url) => {
  const command =
    process.platform === "darwin"
      ? "open"
      : process.platform === "win32"
        ? "cmd"
        : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  const p = spawn(command, args, { stdio: "ignore", detached: true });
  p.on("error", () => {});
  p.unref();
};
async function probe(port) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(700),
    });
    return (await r.json()).app === "rules-horror-dungeon";
  } catch {
    return false;
  }
}
try {
  const port = Number(process.env.PORT || 3427);
  const url = `http://127.0.0.1:${port}`;
  if (await probe(port)) {
    console.log(`游戏已在运行：${url}`);
    open(url);
    process.exit(0);
  }
  if (!existsSync("node_modules/next")) {
    const pm = process.env.RULES_PACKAGE_MANAGER || "npm";
    console.log("首次启动，正在准备游戏依赖…");
    await run(pm, ["install"]);
  }
  await run(process.execPath, ["scripts/prepare.mjs"]);
  if (!existsSync(".next/BUILD_ID")) {
    console.log("正在准备游戏画面…");
    await run(process.execPath, [
      "node_modules/next/dist/bin/next",
      "build",
      "--webpack",
    ]);
  }
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    { stdio: "inherit", env: process.env },
  );
  server.on("exit", (code) => process.exit(code || 0));
  server.on("error", (e) => {
    console.error(e.message);
    process.exit(1);
  });
  process.on("SIGINT", () => server.kill("SIGINT"));
  process.on("SIGTERM", () => server.kill("SIGTERM"));
  for (let tries = 0; tries < 120; tries++) {
    if (await probe(port)) {
      console.log(`\n游戏准备好了：${url}\n窗口保持打开即可继续游玩。`);
      open(url);
      break;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
} catch (error) {
  console.error("\n启动未完成：", error.message);
  process.exit(1);
}
