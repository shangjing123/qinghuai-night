import { NightGame } from "./night-game";
import { nightView } from "@/lib/night";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/db";
import { publicGame } from "@/lib/engine";
import { Game } from "./game";
export async function GameServer({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const row = await getSession(sessionId);
  if (!row) notFound();
  if (row.edition === "night") return <NightGame initial={nightView(row.id, row.version, row.game)} />;
  return (
    <Game
      initial={publicGame(
        row.id,
        row.version,
        row.dungeonId,
        row.data,
        row.game,
      )}
    />
  );
}
