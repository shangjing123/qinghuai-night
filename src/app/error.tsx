"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="app-shell status-page">
      <span className="overline">SIGNAL INTERRUPTED</span>
      <h1>信号暂时中断。</h1>
      <p>请稍后重试。已保存的选择不会消失。</p>
      <button className="primary" onClick={reset}>
        重新连接
      </button>
      <a className="text-button centered" href="/">
        回到档案室
      </a>
    </main>
  );
}
