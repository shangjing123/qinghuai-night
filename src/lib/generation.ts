import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { builtin } from "./builtin";
import { dungeonSchema, type Dungeon } from "./types";

export const GENERATION_PROMPT = `你是一位严谨的中式规则怪谈游戏编剧。返回一个完整的中文 JSON，不要 Markdown。
制作一个可独立推理、逻辑自洽、非血腥的十轮副本。可选主题：雨夜医院、末班地铁、封闭校园、夜班便利店。
必须含 10 条规则：4-5 条 true、2-3 条 false、2-3 条 conditional，总数恰好 10。
每条规则都有纸面含义与真实含义的推理空间；规则之间可以交叉引用和冲突，但最终解释不能矛盾。
true 的文字有效但有潜台词；false 含会导致死亡的错误指引；conditional 要满足文字未写全的前提。
5 个场景，每场景 2 轮，每轮绑定不同规则，规则 1-10 恰好各用一次。
每轮选项恰好 4 个，只有 correct 指向的选项存活。其他选项必须明确致死，不得有两个合理答案。
每轮 narrative 必须给出足够环境证据，哪怕该规则开场隐藏、所有队友已死，玩家仍能唯一推理。不得只靠读到隐藏解释才能作答。
避免依赖某个 AI 队友存活的剧情；若需要室友/工作人员应另设 NPC。不得提前写死队友生死结果。
角色为 4 名 AI（玩家在游戏里固定为“你”，不要生成第五个角色），intelligence 0-1，trait 只能是 冲动/谨慎/迷信/叛逆。
每名角色的 deathLines 恰好 10 句，按轮次对应。每轮 dialogues 对象必须以四名角色 id 为键，预置符合人设的观察与推测：不报 A/B/C/D，不直接指定行动，不声称已试过或已确认安全。队友讨论后玩家独立锁定选择，所有行动和生死才依次揭晓。四个人都可能误判；环境中的客观证据必须足以推理唯一安全选项，不能必须相信某个人才能答对。
evidence 是答对后看到的现象；deathText 是玩家答错死亡演出。恐怖依靠暗示，不使用露骨血腥。
title、subtitle、theme、intro、ending 均必填，intro/ending 各 100-220 字，叙事克制，有悬念。
严格遵守以下结构示意（内容全部重新创作，长度仍需如上）：
{"title":"副本名","subtitle":"副标题","theme":"主题","intro":"开场","ending":"结局","rules":[{"id":1,"text":"规则原文","type":"true","hidden":"潜台词及唯一安全行为"}],"characters":[{"id":"char1","name":"名字","persona":"一句话人设","intelligence":0.8,"trait":"谨慎","deathLines":["第1轮死亡描写"]}],"scenes":[{"id":1,"title":"场景名","place":"地点","time":"23:47","rounds":[{"ruleId":1,"narrative":"充分可推理的现象证据","question":"你该怎么办？","options":["选项一","选项二","选项三","选项四"],"correct":0,"evidence":"安全结果","dialogues":{"char1":"台词"},"deathText":"死亡描写"}]}]}
完成后在心中逐轮检查：只有一个安全选项；类型与解释一致；证据足以区分；无其他角色存活依赖；总数和所有键正确。只输出最终 JSON。`;

export type GenerationConfig = {
  key?: string;
  base?: string;
  model?: string;
  imageKey?: string;
  imageBase?: string;
  imageModel?: string;
  imageFormat?: string;
};
export function configFromEnv(): GenerationConfig {
  return {
    key: process.env.LLM_API_KEY,
    base: process.env.LLM_BASE_URL || "https://api.openai.com/v1",
    model: process.env.LLM_MODEL || "gpt-4.1-mini",
    imageKey: process.env.IMAGE_API_KEY,
    imageBase: process.env.IMAGE_BASE_URL || "https://api.openai.com/v1",
    imageModel: process.env.IMAGE_MODEL || "gpt-image-1",
    imageFormat: process.env.IMAGE_RESPONSE_FORMAT,
  };
}
function endpoint(base: string | undefined, route: string) {
  const url = new URL(
    `${(base || "https://api.openai.com/v1").replace(/\/+$/, "")}/${route}`,
  );
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("Invalid API protocol");
  return url.toString();
}
export function parseDungeon(raw: string): Dungeon {
  const text = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const parsed = dungeonSchema.parse(JSON.parse(text));
  // The model cannot choose arbitrary browser resource URLs.
  delete parsed.images;
  return parsed;
}
export async function generateText(
  config: GenerationConfig,
  fetcher: typeof fetch = fetch,
): Promise<{ dungeon: Dungeon; fallback: boolean; attempts: number }> {
  if (!config.key?.trim())
    return { dungeon: structuredClone(builtin), fallback: true, attempts: 0 };
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetcher(
        endpoint(config.base, "chat/completions"),
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.key}`,
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(65000),
          body: JSON.stringify({
            model: config.model || "gpt-4.1-mini",
            messages: [
              { role: "system", content: GENERATION_PROMPT },
              {
                role: "user",
                content: `生成一份全新完整副本。创作编号 ${randomUUID()}。${attempt > 1 ? "上次结果未通过结构校验，请完整核对所有数量、台词键、规则比例。" : ""}`,
              },
            ],
            response_format: { type: "json_object" },
            temperature: 0.85,
            max_tokens: 18000,
          }),
        },
      );
      if (!response.ok) throw new Error(`LLM status ${response.status}`);
      const json = await response.json();
      const raw = json.choices?.[0]?.message?.content;
      if (typeof raw !== "string" || raw.length > 250000)
        throw new Error("Invalid completion");
      return { dungeon: parseDungeon(raw), fallback: false, attempts: attempt };
    } catch {
      /* Deliberately never print keys, endpoint responses, or generated personal data. */
    }
  }
  return { dungeon: structuredClone(builtin), fallback: true, attempts: 3 };
}
export async function generateImages(
  d: Dungeon,
  config: GenerationConfig,
  fetcher: typeof fetch = fetch,
) {
  if (!config.imageKey?.trim()) return {};
  const targets = [
    {
      id: "scene",
      subject: `An empty establishing view of ${d.theme}, no text, vertical cinematic architecture`,
    },
    {
      id: "player",
      subject:
        "An anonymous student silhouette slowly fading in a deserted corridor, no identifiable face",
    },
    ...d.characters.map((c) => ({
      id: c.id,
      subject: `An implied disappearance of a student. Personality: ${c.persona}. Empty uniform, distant silhouette, no explicit injury`,
    })),
  ];
  const images: Record<string, string> = {};
  await mkdir(path.join(process.cwd(), "public/generated"), {
    recursive: true,
  });
  // Bounded concurrency avoids six simultaneous expensive image requests.
  for (let i = 0; i < targets.length; i += 2) {
    await Promise.all(
      targets.slice(i, i + 2).map(async (target) => {
        try {
          const response = await fetcher(
            endpoint(config.imageBase, "images/generations"),
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${config.imageKey}`,
                "Content-Type": "application/json",
              },
              signal: AbortSignal.timeout(65000),
              body: JSON.stringify({
                model: config.imageModel || "gpt-image-1",
                n: 1,
                size: "1024x1536",
                ...(config.imageFormat
                  ? { response_format: config.imageFormat }
                  : {}),
                prompt: `Chinese urban legend, restrained psychological horror, cinematic black and white charcoal illustration with muted oxblood red and dark blue, film grain, ominous negative space, elegant fine art, no gore, no blood, no typography. ${target.subject}`,
              }),
            },
          );
          if (!response.ok) return;
          const json = await response.json();
          const item = json.data?.[0];
          let buffer: Buffer;
          if (
            typeof item?.b64_json === "string" &&
            item.b64_json.length < 24000000
          )
            buffer = Buffer.from(item.b64_json, "base64");
          else if (
            typeof item?.url === "string" &&
            item.url.startsWith("https://")
          ) {
            const result = await fetcher(item.url, {
              signal: AbortSignal.timeout(25000),
            });
            if (
              !result.ok ||
              Number(result.headers.get("content-length") || 0) > 18000000
            )
              return;
            buffer = Buffer.from(await result.arrayBuffer());
          } else return;
          if (buffer.length > 18000000) return;
          const ext = buffer
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            ? "png"
            : buffer[0] === 255 && buffer[1] === 216
              ? "jpg"
              : buffer.toString("ascii", 0, 4) === "RIFF" &&
                  buffer.toString("ascii", 8, 12) === "WEBP"
                ? "webp"
                : null;
          if (!ext) return;
          const file = `${randomUUID()}.${ext}`;
          await writeFile(
            path.join(process.cwd(), "public/generated", file),
            buffer,
          );
          images[target.id] = `/api/art/${file}`;
        } catch {
          /* Local art and typography remain available for every missing image. */
        }
      }),
    );
  }
  return images;
}
