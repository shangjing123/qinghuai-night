import { spawn } from 'node:child_process';

/**
 * An expired Quick Tunnel must be recreated rather than reconnected.
 * @param {{binary:string, origin:string, args?:string[], env?:NodeJS.ProcessEnv, onState?:(state:{status:string,url:string|null})=>void, log?:(text:string)=>void, retryDelay?:number, disconnectedTimeout?:number}} options
 */
export function superviseTunnel({ binary, origin, args = [], env = process.env, onState = () => {}, log = () => {}, retryDelay = 1500, disconnectedTimeout = 120000 }) {
  let child, retry, watchdog, killTimer, stopped = false, failures = 0;
  let state = { status: 'starting', url: null };
  let stoppedResolve;
  const stoppedPromise = new Promise(resolve => { stoppedResolve = resolve; });
  const publish = (status, url = state.url) => { state = { status, url }; onState({ ...state }); };
  const start = () => {
    if (stopped) return;
    publish('starting', null);
    const current = spawn(binary, [...args, 'tunnel', '--url', origin, '--no-autoupdate', '--protocol', 'http2'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    child = current;
    let restarting = false;
    const restart = reason => {
      if (stopped || restarting || child !== current) return;
      restarting = true;
      log(`\n${reason}，正在重新建立预览…\n`);
      publish('reconnecting', null);
      current.kill('SIGTERM');
      killTimer = setTimeout(() => current.kill('SIGKILL'), 5000);
    };
    const armWatchdog = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => restart('隧道长时间未恢复连接'), disconnectedTimeout);
    };
    const line = text => {
      log(text + '\n');
      if (stopped || restarting || child !== current) return;
      const url = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/)?.[0];
      if (url) publish('starting', url);
      if (/Unauthorized: Tunnel not found/.test(text)) return restart('临时链接已过期');
      if (/Registered tunnel connection/.test(text)) {
        clearTimeout(watchdog); failures = 0; publish('connected');
      } else if (/Lost connection with the edge|Connection terminated|Serve tunnel error/.test(text)) {
        if (state.status === 'connected') armWatchdog();
        publish('reconnecting');
      }
    };
    for (const stream of [current.stdout, current.stderr]) {
      let pending = '';
      stream.on('data', chunk => {
        pending += chunk.toString();
        const lines = pending.split(/\r?\n/);
        pending = lines.pop() || '';
        for (const value of lines) line(value);
        if (pending.length > 65536) { line(pending); pending = ''; }
      });
      stream.on('end', () => { if (pending) line(pending); });
    }
    armWatchdog();
    current.on('error', error => log(`隧道启动失败：${error.message}\n`));
    current.on('close', () => {
      clearTimeout(watchdog); clearTimeout(killTimer);
      if (child === current) child = undefined;
      if (stopped) return stoppedResolve();
      publish('reconnecting', null);
      retry = setTimeout(start, Math.min(30000, retryDelay * 2 ** Math.min(failures++, 5)));
    });
  };
  start();
  return {
    get state() { return { ...state }; },
    async stop() {
      if (stopped) return stoppedPromise;
      stopped = true;
      clearTimeout(retry); clearTimeout(watchdog); clearTimeout(killTimer);
      publish('stopped', null);
      if (child) {
        const closing = child;
        closing.kill('SIGTERM');
        killTimer = setTimeout(() => closing.kill('SIGKILL'), 5000);
      } else stoppedResolve();
      return stoppedPromise;
    },
  };
}
