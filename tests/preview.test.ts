import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { superviseTunnel } from '../scripts/tunnel-supervisor.mjs';
import { acquirePreviewLock, releasePreviewLock } from '../scripts/preview-lock.mjs';

async function checkRecovery(mode: 'expired' | 'exit' | 'network' | 'stall') {
  const dir = mkdtempSync(path.join(tmpdir(), 'rules-preview-'));
  const counter = path.join(dir, 'count');
  const fixture = path.join(dir, 'tunnel.mjs');
  writeFileSync(fixture, `
    import { readFileSync, writeFileSync } from 'node:fs';
    const file = process.env.RULES_TEST_COUNT;
    let count = 0; try { count = Number(readFileSync(file, 'utf8')); } catch {}
    writeFileSync(file, String(++count));
    // Deliberately split the URL and error across separate output chunks.
    process.stdout.write('https://game-' + count + '.trycloud');
    setTimeout(() => {
      console.log('flare.com');
      console.log('Registered tunnel connection');
      if (count === 1) setTimeout(() => {
        if (process.env.RULES_TEST_MODE === 'exit') process.exit(1);
        else if (process.env.RULES_TEST_MODE === 'expired') {
          process.stderr.write('Unauthorized: Tunnel');
          setTimeout(() => console.error(' not found'), 15);
        } else {
          console.error('Lost connection with the edge');
          if (process.env.RULES_TEST_MODE === 'network') setTimeout(() => console.log('Registered tunnel connection'), 40);
        }
      }, 35);
    }, 15);
    setInterval(() => {}, 1000);
  `);
  type State = {status: string; url: string | null};
  const states: State[] = [];
  let finish: () => void = () => {};
  const done = new Promise<void>(resolve => { finish = resolve; });
  const supervisor = superviseTunnel({
    binary: process.execPath, args: [fixture], origin: 'http://127.0.0.1:3000',
    env: {...process.env, RULES_TEST_COUNT:counter, RULES_TEST_MODE:mode}, retryDelay:20, disconnectedTimeout:1000,
    onState: (state: State) => {
      states.push(state);
      if (mode === 'network' ? states.filter(s => s.status === 'connected').length === 2 : state.status === 'connected' && state.url === 'https://game-2.trycloudflare.com') finish();
    },
  });
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([done, new Promise((_, reject) => { timeout = setTimeout(() => reject(Error('Tunnel recovery timed out')), 5000); })]);
    assert.equal(states.find(s => s.status === 'connected')?.url, 'https://game-1.trycloudflare.com');
    assert.ok(states.some(s => s.status === 'reconnecting'));
    assert.equal(readFileSync(counter, 'utf8'), mode === 'network' ? '1' : '2');
    await supervisor.stop();
    assert.equal(supervisor.state.status, 'stopped');
    assert.equal(supervisor.state.url, null);
  } finally {
    clearTimeout(timeout);
    await supervisor.stop();
    rmSync(dir, {recursive:true, force:true});
  }
}

test('预览链接过期后自动创建新隧道；分块日志也能识别', () => checkRecovery('expired'));
test('预览进程意外退出后恢复；主动停止不重新启动', () => checkRecovery('exit'));
test('短暂断网由原隧道恢复，不重复创建链接', () => checkRecovery('network'));
test('休眠后隧道长时间无法重连时自动重建', () => checkRecovery('stall'));
test('预览启动锁阻止重复启动，并回收已退出进程的锁', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'rules-preview-lock-'));
  const lock = path.join(dir, 'preview.pid');
  try {
    assert.equal(acquirePreviewLock(lock), true);
    assert.equal(acquirePreviewLock(lock), false);
    releasePreviewLock(lock);
    assert.equal(existsSync(lock), false);
    writeFileSync(lock, '2147483647');
    assert.equal(acquirePreviewLock(lock), true);
    assert.equal(readFileSync(lock, 'utf8'), String(process.pid));
    releasePreviewLock(lock);
  } finally { rmSync(dir, {recursive:true, force:true}); }
});
