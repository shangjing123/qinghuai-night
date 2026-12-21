import { readFile } from "node:fs/promises";
import path from "node:path";
export const runtime = "nodejs";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(file))
    return new Response(null, { status: 404 });
  try {
    const buffer = await readFile(
      path.join(process.cwd(), "public/generated", file),
    );
    return new Response(buffer, {
      headers: {
        "Content-Type": file.endsWith("png")
          ? "image/png"
          : file.endsWith("jpg")
            ? "image/jpeg"
            : "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
