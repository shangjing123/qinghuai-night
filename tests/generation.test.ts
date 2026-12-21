import test from "node:test";
import assert from "node:assert/strict";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { builtin } from "../src/lib/builtin";
import {
  generateImages,
  generateText,
  parseDungeon,
} from "../src/lib/generation";
const config = {
  key: "test-key-not-real",
  base: "http://127.0.0.1:3201/v1",
  model: "fixture",
};
const response = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
test("无 Key 时不发起外部请求，完整回落到内置副本", async () => {
  let calls = 0;
  const out = await generateText({}, (async () => {
    calls++;
    throw Error();
  }) as typeof fetch);
  assert.equal(calls, 0);
  assert.equal(out.fallback, true);
  assert.equal(out.attempts, 0);
  assert.equal(out.dungeon.scenes.length, 5);
});
test("OpenAI 兼容接口传递配置，成功返回新副本且剥离模型指定的图片地址", async () => {
  let calls = 0;
  const out = await generateText(config, (async (url, init) => {
    calls++;
    assert.equal(url, "http://127.0.0.1:3201/v1/chat/completions");
    const body = JSON.parse(init!.body as string);
    assert.equal(body.model, "fixture");
    assert.equal(
      (init!.headers as Record<string, string>).Authorization,
      "Bearer test-key-not-real",
    );
    return response(
      JSON.stringify({
        ...builtin,
        title: "雾中的第四站",
        images: { player: "https://untrusted.invalid/track" },
      }),
    );
  }) as typeof fetch);
  assert.equal(calls, 1);
  assert.equal(out.fallback, false);
  assert.equal(out.dungeon.title, "雾中的第四站");
  assert.equal(out.dungeon.images, undefined);
});
test("解析失败后重试，第三次仍失败静默降级", async () => {
  let calls = 0;
  const out = await generateText(config, (async () => {
    calls++;
    return response("{broken");
  }) as typeof fetch);
  assert.equal(calls, 3);
  assert.equal(out.fallback, true);
  assert.equal(out.attempts, 3);
});
test("第二次返回有效 JSON 后停止重试", async () => {
  let calls = 0;
  const out = await generateText(config, (async () =>
    response(++calls === 1 ? "{}" : JSON.stringify(builtin))) as typeof fetch);
  assert.equal(calls, 2);
  assert.equal(out.fallback, false);
});
test("拒绝重复规则、缺台词、重复选项和错误绑定", () => {
  const bad = structuredClone(builtin);
  bad.rules[1].id = 1;
  assert.throws(() => parseDungeon(JSON.stringify(bad)));
  const dialogue = structuredClone(builtin);
  delete dialogue.scenes[0].rounds[0].dialogues.chu;
  assert.throws(() => parseDungeon(JSON.stringify(dialogue)));
  const options = structuredClone(builtin);
  options.scenes[0].rounds[0].options[1] =
    options.scenes[0].rounds[0].options[0];
  assert.throws(() => parseDungeon(JSON.stringify(options)));
  const binding = structuredClone(builtin);
  binding.scenes[1].rounds[0].ruleId = 1;
  assert.throws(() => parseDungeon(JSON.stringify(binding)));
});
test("图像服务失败时六个目标全部安全降级，无破图路径写入", async () => {
  let calls = 0;
  const out = await generateImages(
    builtin,
    { imageKey: "fake", imageBase: "http://localhost:3201/v1" },
    (async () => {
      calls++;
      return new Response("bad", { status: 500 });
    }) as typeof fetch,
  );
  assert.equal(calls, 6);
  assert.deepEqual(out, {});
});
test("有效图像落盘且为五名角色和场景分别记录安全资源地址", async () => {
  const png =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j4V8AAAAASUVORK5CYII=";
  const out = await generateImages(
    builtin,
    { imageKey: "fake", imageBase: "http://localhost:3201/v1" },
    (async () =>
      new Response(JSON.stringify({ data: [{ b64_json: png }] }), {
        status: 200,
      })) as typeof fetch,
  );
  assert.deepEqual(Object.keys(out).sort(), [
    "chu",
    "lin",
    "lu",
    "player",
    "scene",
    "zhou",
  ]);
  for (const value of Object.values(out)) {
    assert.match(value, /^\/api\/art\/[a-f0-9-]{36}\.png$/);
    const file = path.join(
      process.cwd(),
      "public/generated",
      path.basename(value),
    );
    assert.equal((await readFile(file)).subarray(1, 4).toString(), "PNG");
    await unlink(file);
  }
});
