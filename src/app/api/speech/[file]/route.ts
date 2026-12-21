import { readFile } from "node:fs/promises";
import path from "node:path";
import { speechCache } from "@/lib/edge-speech";
export const runtime = "nodejs";
export async function GET(_: Request,{params}:{params:Promise<{file:string}>}) {
  const {file} = await params;
  if (!/^[a-f0-9]{64}\.mp3$/.test(file)) return new Response(null,{status:404});
  try {
    return new Response(await readFile(path.join(speechCache,file)),{headers:{"Content-Type":"audio/mpeg","Cache-Control":"public, max-age=31536000, immutable"}});
  } catch {return new Response(null,{status:404});}
}
