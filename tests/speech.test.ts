import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { builtin } from "../src/lib/builtin";
import { newState, publicGame, transition } from "../src/lib/engine";
import { speechKey, characterVoice, choiceSpeech, aiChoiceSpeech, ruleSpeech, type VoiceRole } from "../src/lib/speech";
import manifest from "../src/lib/speech-manifest.json";

test("全部内置规则、题目、选项和四位队友都有可部署的配音文件", () => {
  const clips = manifest as Record<string,{url:string;duration:number}>;
  const check = (text: string, voice: VoiceRole = "narrator") => {
    const clip = clips[speechKey(voice,text)];
    assert.ok(clip, `${voice}: ${text}`);
    assert.ok(clip.duration > .15);
    const path = `public${clip.url}`;
    assert.ok(existsSync(path), path);
    const bytes = readFileSync(path);
    if (clip.url.endsWith(".mp3")) assert.ok(bytes.toString("ascii",0,3) === "ID3" || (bytes.readUInt16BE(0) & 0xffe0) === 0xffe0);
    else assert.equal(bytes.toString("ascii",4,8),"ftyp");
  };
  check(builtin.intro); check(builtin.ending);
  builtin.rules.forEach(r => check(ruleSpeech(r.id,r.text)));
  builtin.characters.forEach((c,i) => {
    check(`${c.name}。${c.persona}`,characterVoice(i));
    c.deathLines.forEach(text => check(text));
  });
  for (const scene of builtin.scenes) for (const r of scene.rounds) {
    [r.narrative,r.question,r.evidence,r.deathText].forEach(text => check(text));
    r.options.forEach((text,i) => {
      check(choiceSpeech(i,text));
      builtin.characters.forEach((_,j) => check(aiChoiceSpeech(i,text),characterVoice(j)));
    });
    builtin.characters.forEach((c,i) => check(r.dialogues[c.id],characterVoice(i)));
  }
  assert.equal(new Set(builtin.characters.map((_,i)=>characterVoice(i))).size,4);
});

test("讨论不报选项，锁定后朗读的队友选择与实际事件一致", () => {
  let state = newState(builtin, 101);
  state = transition(builtin,state,{type:"continue"});
  state = transition(builtin,state,{type:"continue"});
  const view = publicGame("test",0,"qinghuai-school",builtin,state);
  assert.ok(view.nextAi);
  assert.equal("option" in view.nextAi,false);
  assert.equal("action" in view.nextAi,false);
  assert.equal("plan" in view,false);
  assert.equal("correct" in view.current,false);
  assert.equal("survived" in view.nextAi,false);
  while (state.phase === "ai") state = transition(builtin,state,{type:"ai"});
  state = transition(builtin,state,{type:"answer",option:2});
  const locked = publicGame("test",5,"qinghuai-school",builtin,state);
  assert.ok(locked.nextReveal);
  state = transition(builtin,state,{type:"reveal"});
  const event = state.events.at(-1)!;
  assert.equal(event.characterId,locked.nextReveal.id);
  assert.equal(event.option,locked.nextReveal.option);
  assert.equal(event.action,locked.nextReveal.action);
});
