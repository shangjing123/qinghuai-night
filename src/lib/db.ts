import { PrismaClient } from "@prisma/client";
import { CASE_ID } from "./night-script";
import type { NightState } from "./night";
import type { Dungeon, State } from "./types";

process.env.DATABASE_URL ||= "file:./dev.db";
const scope = globalThis as unknown as { rulesPrisma?: PrismaClient };
export const db = scope.rulesPrisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") scope.rulesPrisma = db;
export async function getSession(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) return null;
  const row = await db.gameSession.findUnique({
    where: { id },
    include: { dungeon: true },
  });
  if (!row) return null;
  if (row.dungeonId === CASE_ID) return { ...row, edition: "night" as const, game: JSON.parse(row.state) as NightState };
  return {
    ...row, edition: "legacy" as const,
    data: JSON.parse(row.dungeon.content) as Dungeon,
    game: JSON.parse(row.state) as State,
  };
}
