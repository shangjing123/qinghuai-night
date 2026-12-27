import type { NightView } from "./night";
import index from "./night-films.json";

export type Film = keyof typeof index;
export const filmIndex = index;
const clipDirectory = "/cg/";
export const filmRevision = "v4";

const performances: ReadonlySet<Film> = new Set<Film>([
  "02-B", "04-IN", "04-A", "04-B", "04-C", "05-IN", "05-A", "05-B", "05-C",
  "09-A", "10-B", "E1", "E2a", "E2b", "E4a", "E4b",
]);

const nightCuts: ReadonlySet<Film> = new Set<Film>([
  "01-IN", "01-A", "01-B", "02-IN", "02-A", "02-B", "03-IN",
  "03-A", "03-B", "03-C", "04-T", "05-A", "05-B", "06-IN",
  "06-A", "06-B", "07-IN", "07-A", "07-C", "08-M", "08-A",
  "08-B", "08-C", "09-IN", "09-B", "10-IN", "10-A", "E3c",
  "E4a", "E4b",
]);

// A visitor can come directly from v2, skipping the v3 cast revision.
export function watchedFilms(storage: Pick<Storage, "getItem">): Set<Film> {
  for (const rev of [filmRevision, "v3", "v2"]) {
    const saved = storage.getItem("qh-cg-seen-" + rev);
    if (saved === null) continue;
    const ids: unknown = JSON.parse(saved);
    if (!Array.isArray(ids)) return new Set();
    return new Set(ids.filter(id =>
      typeof id === "string" && Object.hasOwn(filmIndex, id) &&
      (rev === filmRevision || !nightCuts.has(id as Film)) &&
      (rev !== "v2" || !performances.has(id as Film))
    ));
  }
  return new Set();
}

export function filmUrl(id: Film, format: "mp4" | "vtt" = "mp4") {
  return clipDirectory + id + "." + format + "?cut=" + filmRevision;
}

function validate(ids: string[]) {
  return ids.filter((id): id is Film => Object.hasOwn(index, id));
}

// Derive every trigger from the committed state. Playback never writes a game action.
export function sceneFilms(game: NightView): Film[] {
  const { round, team, phase, log, scene } = game;
  const chapter = String(round + 1).padStart(2, "0");
  const lost = team.filter(person => person.lost);
  if (phase === "ended") {
    const final = game.collection.find(entry => entry.runs.some(r => r.run === game.run));
    switch (final?.code) {
      case "together": return ["E1"];
      case "missing": return [lost.length === 2 ? "E2b" : "E2a"];
      case "echo": return [lost.length === 4 ? "E3c" : lost.length === 3 ? "E3b" : "E3a"];
      case "replaced": return [lost.length === 4 ? "E4b" : "E4a"];
      default: return [];
    }
  }
  if (phase === "result") {
    const committed = log[round];
    if (!committed || committed.legacy) return [];
    const choice = scene.options.indexOf(committed.choice);
    if (choice < 0) return [];
    return validate([chapter + "-" + "ABC"[choice], chapter + "-T"]);
  }
  const movies = [chapter + "-IN"];
  const missing = ({ "03": "lu", "06": "lin", "08": "zhou" } as Record<string, string>)[chapter];
  if (lost.some(person => person.voice === missing)) movies.push(chapter + "-M");
  if (round === 9 && lost.length) movies.push(lost.length === 4 ? "10-M2" : "10-M1");
  return validate(movies);
}

export function clueFilms(game: NightView, tape: boolean, complete: boolean): Film[] {
  const { round, scene, log, phase } = game;
  if (phase !== "choose" || !scene.evidence) return [];
  const movies = [];
  if (tape && scene.recording?.answered === false && !log[0]?.legacy) movies.push("07-M");
  if (complete) movies.push(String(round + 1).padStart(2, "0") + "-X");
  return validate(movies);
}
