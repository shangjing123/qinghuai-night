import { nightView, stepNight } from "@/lib/night";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSession } from "@/lib/db";
import { GameError, publicGame, transition } from "@/lib/engine";
import { failure, sameOrigin } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(_: Request, { params }: Context) {
  const { id } = await params;
  const row = await getSession(id);
  if (row?.edition === "night") return NextResponse.json(nightView(id,row.version,row.game));
  return row
    ? NextResponse.json(
        publicGame(id, row.version, row.dungeonId, row.data, row.game),
      )
    : failure("找不到这份存档。", 404);
}
const input = z.object({
  version: z.number().int().min(0),
  type: z.enum(["continue", "ai", "answer", "reveal", "mark", "ack-death", "new-run"]),
  option: z.number().int().min(0).max(3).optional(),
  ruleId: z.number().int().min(1).max(10).optional(),
  mark: z.enum(["true", "false", "unsure"]).optional(),
});
export async function POST(request: Request, { params }: Context) {
  if (!sameOrigin(request)) return failure("请求来源不匹配。", 403);
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return failure("这个动作无法完成，请重试。");
  const { id } = await params;
  const row = await getSession(id);
  if (!row) return failure("找不到这份存档。", 404);
  if (row.version !== parsed.data.version)
    return failure("存档已更新，正在恢复最新进度。", 409);
  try {
    const next = () => {
      if (row.edition === "night") {
        const state = stepNight(row.game, parsed.data);
        return {state, data: nightView(id,row.version + 1,state)};
      }
      if (parsed.data.type === "new-run") throw new GameError("旧版存档不支持新周目。");
      const state = transition(row.data, row.game, {...parsed.data,type:parsed.data.type});
      return {state, data: publicGame(id,row.version + 1,row.dungeonId,row.data,state)};
    };
    const {state,data} = next();
    const update = await db.gameSession.updateMany({
      where: { id, version: row.version },
      data: { state: JSON.stringify(state), version: { increment: 1 } },
    });
    if (!update.count) return failure("存档已更新，正在恢复最新进度。", 409);
    return NextResponse.json(data);
  } catch (error) {
    return failure(
      error instanceof GameError ? error.message : "存档暂时无法写入，请重试。",
    );
  }
}
