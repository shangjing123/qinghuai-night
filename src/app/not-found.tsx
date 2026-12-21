import Link from "next/link";
export default function NotFound() {
  return (
    <main className="app-shell status-page">
      <span className="overline">ARCHIVE NOT FOUND</span>
      <h1>
        这一页，
        <br />
        已经被撕走了。
      </h1>
      <p>这份存档不存在，或已被清理。</p>
      <Link className="primary" href="/">
        回到档案室
      </Link>
    </main>
  );
}
