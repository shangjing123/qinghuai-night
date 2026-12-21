import type { Dungeon, Event, Mark, PublicGame, State } from "./types";

export function random(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const roundsOf = (d: Dungeon) => d.scenes.flatMap((s) => s.rounds);
export function newState(d: Dungeon, seed: number): State {
  const rng = random(seed);
  const shuffled = [...d.rules.map((r) => r.id)];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const plan: State["plan"] = {};
  // Two reserved incidents in different scenes, with all preceding answers safe.
  // Other teammates retain personality-driven probabilities; no runtime LLM call.
  const forced = new Map([
    [d.characters[1].id, Math.floor(rng() * 2)],
    [d.characters[2].id, 4 + Math.floor(rng() * 2)],
  ]);
  for (const c of d.characters) {
    plan[c.id] = roundsOf(d).map((r, index) => {
      const type = d.rules.find((rule) => rule.id === r.ruleId)!.type;
      let chance = c.intelligence;
      if (c.trait === "冲动" && type === "conditional") chance -= 0.22;
      if (c.trait === "迷信" && type === "false") chance -= 0.2;
      if (c.trait === "叛逆" && type === "false") chance += 0.12;
      if (c.trait === "谨慎" && type === "conditional") chance += 0.08;
      const deadline = forced.get(c.id);
      const pass =
        deadline !== undefined && index <= deadline
          ? index < deadline
          : index === 0 || rng() < Math.max(0.15, Math.min(0.96, chance));
      return pass ? r.correct : (r.correct + 1 + Math.floor(rng() * 3)) % 4;
    });
  }
  return {
    seed,
    phase: "intro",
    round: 0,
    revealed: shuffled.slice(0, 6).sort((a, b) => a - b),
    alive: d.characters.map((c) => c.id),
    plan,
    discussed: [],
    events: [],
    marks: {},
    won: false,
    startedAt: new Date().toISOString(),
  };
}
export type Action = {
  type: "continue" | "ai" | "answer" | "reveal" | "mark" | "ack-death";
  option?: number;
  ruleId?: number;
  mark?: Mark;
};
export class GameError extends Error {}
function addEvent(d: Dungeon, s: State, id: string, option: number) {
  const r = roundsOf(d)[s.round];
  const c = d.characters.find((c) => c.id === id);
  const survived = option === r.correct;
  const event: Event = {
    id: `${s.round}-${id}`,
    round: s.round + 1,
    ruleId: r.ruleId,
    characterId: id,
    name: c?.name || "你",
    option,
    action: r.options[option],
    survived,
    dialogue: c ? r.dialogues[id] : "",
    at: new Date().toISOString(),
    ...(survived ? {} : { deathText: c?.deathLines[s.round] || r.deathText }),
  };
  s.events.push(event);
  if (!survived) {
    s.alive = s.alive.filter((c) => c !== id);
    s.deathEventId = event.id;
    s.phase = "death";
  }
  return event;
}
export function transition(d: Dungeon, original: State, action: Action): State {
  const s = structuredClone(original);
  // Older saves retain completed events and permanent deaths; future rounds use discussion.
  s.discussed ??= s.events.filter(e => e.round === s.round + 1).map(e => e.characterId);
  if (action.type === "mark") {
    if (
      !s.revealed.includes(action.ruleId!) ||
      !["true", "false", "unsure"].includes(action.mark!)
    )
      throw new GameError("只能标记已发现的规则。");
    s.marks[String(action.ruleId)] = action.mark!;
    return s;
  }
  if (action.type === "continue") {
    if (s.phase === "intro") s.phase = "team";
    else if (s.phase === "team") s.phase = "ai";
    else if (s.phase === "result") {
      if (s.round === 9) {
        s.phase = "ended";
        s.won = true;
      } else {
        s.round++;
        s.phase = "ai";
        s.discussed = [];
        delete s.lockedOption;
      }
    } else throw new GameError("请先完成当前抉择。");
  } else if (action.type === "ai") {
    if (s.phase !== "ai") throw new GameError("当前不是讨论环节。");
    const next = d.characters.find(
      (c) =>
        s.alive.includes(c.id) &&
        !s.discussed!.includes(c.id),
    );
    if (next) s.discussed.push(next.id);
    if (!d.characters.some(c => s.alive.includes(c.id) && !s.discussed!.includes(c.id))) s.phase = "player";
  } else if (action.type === "answer") {
    if (s.phase !== "player") throw new GameError("请先听完讨论；已经锁定的选择无法更改。");
    if (
      !Number.isInteger(action.option) ||
      action.option! < 0 ||
      action.option! > 3
    )
      throw new GameError("请选择 A、B、C 或 D。");
    s.lockedOption = action.option!;
    s.phase = "reveal";
  } else if (action.type === "reveal") {
    if (s.phase !== "reveal" || s.lockedOption === undefined) throw new GameError("提交并锁定选择后，才能揭晓结果。");
    const next = d.characters.find(c => s.alive.includes(c.id) && !s.events.some(e => e.round === s.round + 1 && e.characterId === c.id));
    const event = next ? addEvent(d,s,next.id,s.plan[next.id][s.round]) : addEvent(d,s,"player",s.lockedOption);
    if (event.survived) s.phase = next ? "reveal" : "result";
  } else if (action.type === "ack-death") {
    if (s.phase !== "death") throw new GameError("当前没有待确认的事件。");
    const event = s.events.find((e) => e.id === s.deathEventId)!;
    s.phase = event.characterId === "player" ? "ended" : s.lockedOption === undefined ? "ai" : "reveal";
    delete s.deathEventId;
  } else throw new GameError("无法识别的动作。");
  return s;
}
export function publicGame(
  id: string,
  version: number,
  dungeonId: string,
  d: Dungeon,
  s: State,
): PublicGame {
  const scene = d.scenes[Math.floor(s.round / 2)];
  const r = roundsOf(d)[s.round];
  const discussed = s.discussed ?? s.events.filter(e => e.round === s.round + 1).map(e => e.characterId);
  const next = d.characters.find(c => s.alive.includes(c.id) && !discussed.includes(c.id));
  const reveal = d.characters.find(
    (c) =>
      s.alive.includes(c.id) &&
      !s.events.some((e) => e.round === s.round + 1 && e.characterId === c.id),
  );
  return {
    id,
    version,
    dungeonId,
    title: d.title,
    subtitle: d.subtitle,
    intro: d.intro,
    phase: s.phase,
    round: s.round,
    alive: s.alive,
    revealed: d.rules
      .filter((r) => s.revealed.includes(r.id))
      .map(({ id, text }) => ({ id, text })),
    characters: d.characters.map(({ id, name, persona, trait }) => ({
      id,
      name,
      persona,
      trait,
    })),
    events: s.events.filter(e => e.round !== s.round + 1 || s.lockedOption !== undefined || ["result","death","ended"].includes(s.phase)),
    discussion: d.characters.filter(c => discussed.includes(c.id)).map(c => ({id:c.id,name:c.name,dialogue:r.dialogues[c.id]})),
    marks: s.marks,
    scene: {
      id: scene.id,
      title: scene.title,
      place: scene.place,
      time: scene.time,
    },
    current: {
      narrative: r.narrative,
      question: r.question,
      options: r.options,
      ...(s.phase === "result" || s.phase === "ended"
        ? { evidence: r.evidence }
        : {}),
    },
    deathEvent: s.events.find((e) => e.id === s.deathEventId),
    won: s.won,
    images: d.images || {},
    startedAt: s.startedAt,
    ...(s.phase === "ai" && next
      ? {
          nextAi: {
            id: next.id,
            name: next.name,
            dialogue: r.dialogues[next.id],
          },
        }
      : {}),
    ...(s.lockedOption !== undefined ? {playerChoice:s.lockedOption} : {}),
    ...(s.phase === "reveal" && s.lockedOption !== undefined ? {
      nextReveal: {
        id: reveal?.id || "player", name: reveal?.name || "你",
        option: reveal ? s.plan[reveal.id][s.round] : s.lockedOption,
        action: r.options[reveal ? s.plan[reveal.id][s.round] : s.lockedOption],
      },
    } : {}),
    ...(s.phase === "ended" ? { truth: d.rules, ending: d.ending } : {}),
  };
}
