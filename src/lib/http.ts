import { NextResponse } from "next/server";
export const failure = (message: string, status = 400) =>
  NextResponse.json({ error: message }, { status });
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const source = new URL(origin);
    // Next may normalize request.url to localhost while preserving the real Host.
    return (
      ["http:", "https:"].includes(source.protocol) &&
      source.host === (request.headers.get("host") || new URL(request.url).host)
    );
  } catch {
    return false;
  }
}
