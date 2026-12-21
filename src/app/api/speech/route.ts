import { z } from "zod";
import { VOICE_ROLES } from "@/lib/speech";
import { renderEdgeSpeech } from "@/lib/edge-speech";
import { failure, sameOrigin } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return failure("请求来源不匹配。",403);
  const raw = await request.text();
  if (raw.length > 16000) return failure("这段文字过长。",413);
  const input = z.object({text:z.string().trim().min(1).max(2400),voice:z.enum(VOICE_ROLES)}).safeParse((()=>{try{return JSON.parse(raw);}catch{return null;}})());
  if (!input.success) return failure("配音内容无效。");
  try {return Response.json({url:await renderEdgeSpeech(input.data.text,input.data.voice)});}
  catch {return failure("配音暂时未能生成，可以继续阅读故事。",503);}
}
