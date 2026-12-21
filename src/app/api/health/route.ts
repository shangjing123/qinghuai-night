import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export function GET() {
  return NextResponse.json({ app: "rules-horror-dungeon", ok: true });
}
