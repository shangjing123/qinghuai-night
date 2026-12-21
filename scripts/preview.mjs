import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { superviseTunnel } from './tunnel-supervisor.mjs';
import { acquirePreviewLock, releasePreviewLock } from './preview-lock.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const local = `http://127.0.0.1:${process.env.PORT || 3427}`;
const tools = path.join(root, '.tools');
mkdirSync(tools, { recursive: true });
const marker = path.join(tools, 'preview-url');
const statusFile = path.join(tools, 'preview-state.json');
const lock = path.join(tools, 'preview.pid');
const binary = path.join(tools, 'cloudflared');
const open = url => {
  const p = spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { stdio: 'ignore', detached: true });
  p.on('error', () => {});
  p.unref();
};
const healthy = async url => {
  try {
    const response = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(1500) });
    return response.ok && (await response.json()).app === 'rules-horror-dungeon';
  } catch { return false; }
};
if (!acquirePreviewLock(lock)) {
  let current;
  try { current = JSON.parse(readFileSync(statusFile, 'utf8')); } catch {}
  if (current?.status === 'connected' && /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(current.url) && Date.now() - current.updatedAt < 25000) {
    console.log(`线上预览正在运行：${current.url}`);
    open(current.url);
  } else {
    console.log(`预览程序正在连接或恢复，请保持原窗口打开。游戏仍可在本机游玩：${local}`);
    open(local);
  }
  process.exit(0);
}
let game, keepAwake, supervisor, heartbeat, shuttingDown = false;
const save = state => {
  const value = { ...state, pid: process.pid, updatedAt: Date.now() };
  writeFileSync(statusFile + '.tmp', JSON.stringify(value));
  renameSync(statusFile + '.tmp', statusFile);
  if (state.status === 'connected' && state.url) writeFileSync(marker, state.url + '\n');
  else rmSync(marker, { force: true });
};
const shutdown = async (code = 0) => {
  if (shuttingDown) return;
  shuttingDown = true;
  clearInterval(heartbeat);
  await supervisor?.stop();
  save({ status: 'stopped', url: null });
  game?.kill('SIGTERM');
  keepAwake?.kill('SIGTERM');
  releasePreviewLock(lock);
  process.exit(code);
};
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
process.on('exit', () => releasePreviewLock(lock));
try {
  save({ status: 'starting', url: null });
  if (!existsSync(binary)) throw Error('未找到 .tools/cloudflared，请保留项目附带的预览程序。');
  if (!(await healthy(local))) {
    console.log('正在启动游戏…');
    game = spawn(process.execPath, ['scripts/launch.mjs'], { stdio: 'inherit', env: process.env });
    game.on('error', error => { console.error(error.message); void shutdown(1); });
    for (let i = 0; i < 120; i++) {
      if (await healthy(local)) break;
      if (game.exitCode !== null) throw Error('游戏未能启动，请查看上方的启动信息。');
      await new Promise(resolve => setTimeout(resolve, 750));
    }
    if (!(await healthy(local))) throw Error('游戏未能启动，请先打开「开始游戏.command」。');
  }
  if (process.platform === 'darwin') {
    keepAwake = spawn('/usr/bin/caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' });
    keepAwake.on('error', () => {});
  }
  let openedUrl;
  supervisor = superviseTunnel({ binary, origin: local, log: text => process.stdout.write(text), onState: state => {
    save(state);
    if (state.status === 'connected' && state.url && state.url !== openedUrl) {
      openedUrl = state.url;
      console.log(`\n预览隧道已连接：${state.url}\n链接过期会自动重新建立；最新地址保存在 .tools/preview-url。保持本窗口和电脑联网。`);
      open(state.url);
    }
  } });
  heartbeat = setInterval(() => save(supervisor.state), 10000);
} catch (error) {
  console.error(error.message);
  await shutdown(1);
}
