import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { CASE_ID } from "@/lib/night-script";
import { firstNight, nightView, type NightState } from "@/lib/night";
import { failure, sameOrigin } from "@/lib/http";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function current(request: NextRequest) {
  const id = request.cookies.get(CASE_ID)?.value;
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) return null;
  return db.gameSession.findFirst({ where: { id, dungeonId: CASE_ID } });
}

export async function GET(request: NextRequest) {
  const row = await current(request);
  return NextResponse.json(row ? nightView(row.id, row.version, JSON.parse(row.state)) : null,
    { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return failure("请求来源不匹配。", 403);
  const body = await request.json().catch(() => null);
  if (body?.dungeonId !== CASE_ID) return failure("本次只开放青槐中学。", 404);
  const previous = await current(request);
  if (!previous) {
    await db.dungeon.upsert({
      where: { id: CASE_ID }, update: {},
      create: { id: CASE_ID, title: "青槐中学", theme: "校园", source: "fixed", content: JSON.stringify({ script: CASE_ID }) },
    });
  }
  const row = previous ?? await db.gameSession.create({
    data: { id: randomUUID(), dungeonId: CASE_ID, state: JSON.stringify(firstNight()) },
  });
  const response = NextResponse.json(nightView(row.id, row.version, JSON.parse(row.state) as NightState),
    { status: previous ? 200 : 201 });
  response.cookies.set(CASE_ID, row.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 31536000 });
  return response;
}
