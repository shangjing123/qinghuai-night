import { z } from "zod";

export const ruleSchema = z.object({
  id: z.number().int().min(1).max(10),
  text: z.string().min(8).max(400),
  type: z.enum(["true", "false", "conditional"]),
  hidden: z.string().min(10).max(800),
});
export const characterSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(1).max(20),
  persona: z.string().min(4).max(150),
  intelligence: z.number().min(0).max(1),
  trait: z.enum(["冲动", "谨慎", "迷信", "叛逆"]),
  deathLines: z.array(z.string().min(8).max(400)).length(10),
});
export const roundSchema = z.object({
  ruleId: z.number().int().min(1).max(10),
  narrative: z.string().min(10).max(1200),
  question: z.string().min(8).max(500),
  options: z.array(z.string().min(2).max(200)).length(4),
  correct: z.number().int().min(0).max(3),
  evidence: z.string().min(10).max(600),
  dialogues: z.record(z.string().min(2).max(200)),
  deathText: z.string().min(10).max(500),
});
export const dungeonSchema = z
  .object({
    title: z.string().min(2).max(50),
    subtitle: z.string().min(2).max(100),
    theme: z.string().min(2).max(100),
    intro: z.string().min(20).max(1500),
    ending: z.string().min(20).max(1500),
    rules: z.array(ruleSchema).length(10),
    characters: z.array(characterSchema).length(4),
    scenes: z
      .array(
        z.object({
          id: z.number().int(),
          title: z.string().min(2).max(50),
          place: z.string().min(2).max(50),
          time: z.string().min(2).max(20),
          rounds: z.array(roundSchema).length(2),
        }),
      )
      .length(5),
    images: z.record(z.string()).optional(),
  })
  .superRefine((d, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    const ids = d.rules.map((r) => r.id);
    if (new Set(ids).size !== 10) issue("规则 ID 必须是 1-10 且不重复");
    const bound = d.scenes.flatMap((s) => s.rounds.map((r) => r.ruleId));
    if (new Set(bound).size !== 10 || bound.some((id) => !ids.includes(id)))
      issue("每条规则必须恰好绑定一轮");
    if (
      new Set(d.characters.map((c) => c.id)).size !== 4 ||
      d.characters.some((c) => c.id === "player")
    )
      issue("队友 ID 必须唯一且不能是 player");
    if (new Set(d.characters.map((c) => c.name)).size !== 4)
      issue("队友姓名必须唯一");
    if (new Set(d.scenes.map((s) => s.id)).size !== 5)
      issue("场景 ID 必须唯一");
    for (const type of ["true", "false", "conditional"] as const) {
      const count = d.rules.filter((r) => r.type === type).length;
      if (
        count < (type === "true" ? 4 : 2) ||
        count > (type === "true" ? 5 : 3)
      )
        issue("规则真假比例不符");
    }
    for (const r of d.scenes.flatMap((s) => s.rounds)) {
      if (new Set(r.options).size !== 4) issue("选项不得重复");
      if (d.characters.some((c) => !r.dialogues[c.id]))
        issue("每轮必须有全部队友的预置台词");
    }
  });
export type Dungeon = z.infer<typeof dungeonSchema>;
export type Character = Dungeon["characters"][number];
export type Round = z.infer<typeof roundSchema>;
export type Mark = "true" | "false" | "unsure";
export type Phase =
  "intro" | "team" | "ai" | "player" | "reveal" | "result" | "death" | "ended";
export type Event = {
  id: string;
  round: number;
  ruleId: number;
  characterId: string;
  name: string;
  option: number;
  action: string;
  survived: boolean;
  dialogue: string;
  at: string;
  deathText?: string;
};
export type State = {
  seed: number;
  phase: Phase;
  round: number;
  revealed: number[];
  alive: string[];
  plan: Record<string, number[]>;
  discussed?: string[];
  lockedOption?: number;
  events: Event[];
  marks: Record<string, Mark>;
  deathEventId?: string;
  won: boolean;
  startedAt: string;
};
export type PublicGame = {
  id: string;
  version: number;
  dungeonId: string;
  title: string;
  subtitle: string;
  intro: string;
  phase: Phase;
  round: number;
  alive: string[];
  revealed: { id: number; text: string }[];
  characters: Pick<Character, "id" | "name" | "persona" | "trait">[];
  events: Event[];
  marks: Record<string, Mark>;
  scene: { title: string; place: string; time: string; id: number };
  current: {
    narrative: string;
    question: string;
    options: string[];
    evidence?: string;
  };
  deathEvent?: Event;
  won: boolean;
  images: Record<string, string>;
  discussion: { id: string; name: string; dialogue: string }[];
  nextAi?: { id: string; name: string; dialogue: string };
  nextReveal?: { id: string; name: string; option: number; action: string };
  playerChoice?: number;
  ending?: string;
  truth?: Dungeon["rules"];
  startedAt: string;
};
