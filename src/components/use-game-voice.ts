"use client";
import { useEffect, useRef, useState } from "react";
import type { PublicGame } from "@/lib/types";
import type { Action } from "@/lib/engine";
import { aiChoiceSpeech, characterVoice, choiceSpeech, ruleSpeech, type SpeechLine } from "@/lib/speech";
import { useSound, welcomeSpeech } from "./ambience";

const wait = (ms: number, signal: AbortSignal) => new Promise<void>(resolve => {
  const done = () => { clearTimeout(timer); signal.removeEventListener("abort", done); resolve(); };
  const timer = setTimeout(done, ms);
  signal.addEventListener("abort", done, {once:true});
  if (signal.aborted) done();
});

/** Owns narration and AI timing together, so an outcome cannot overtake its voice. */
export function useGameVoice(g: PublicGame, act: (action: Action) => Promise<void>, paused: boolean, narrated: boolean) {
  const { say, muted, voiceEnabled, reduced, setMood, play } = useSound();
  const [replay, setReplay] = useState(0);
  const scenes = useRef(new Set<string>());
  const latest = useRef(g); latest.current = g;
  const key = `${g.id}:${g.phase}:${g.round}:${g.nextAi?.id || ""}:${g.nextReveal?.id || ""}:${g.deathEvent?.id || ""}`;
  const ready = g.phase !== "ai" || narrated;
  useEffect(() => {
    setMood(g.phase === "death" ? "death" : g.phase === "ended" ? "ending" : g.phase === "player" ? "choice" : g.phase === "intro" || g.phase === "team" ? "intro" : "explore", g.scene.id);
  }, [g.phase, g.scene.id, setMood]);
  useEffect(() => {
    const current = latest.current;
    if (paused || !ready) return;
    const controller = new AbortController();
    const signal = controller.signal;
    const audible = !muted && voiceEnabled;
    const read = (lines: SpeechLine[]) => say(lines, signal);
    const advance = async (type: "ai" | "reveal" | "ack-death") => {
      if (!signal.aborted) await act({type});
    };
    void (async () => {
      if (current.phase === "intro") {
        await read([welcomeSpeech, {text:current.intro}, {text:"以下是你能够辨认的六条守则。文字不等于真相。"}, ...current.revealed.map(r => ({text:ruleSpeech(r.id,r.text),label:`生存守则 · 第 ${r.id} 条`}))]);
      } else if (current.phase === "team") {
        await read([{text:"你们必须一起离开这里。记住他们的声音。"}, ...current.characters.map((c,i) => ({text:`${c.name}。${c.persona}`,voice:characterVoice(i),label:`${c.name} · 同行者`}))]);
      } else if (current.phase === "ai") {
        const sceneKey = `${current.id}:${current.round}`;
        if (audible && !scenes.current.has(sceneKey) && sessionStorage.getItem(`rules-heard-${sceneKey}`) !== "true") {
          if (!(await read([{text:current.current.narrative,label:"旁白 · 你所观察到的"}])) || signal.aborted) return;
          scenes.current.add(sceneKey);
          sessionStorage.setItem(`rules-heard-${sceneKey}`,"true");
        }
        if (current.nextAi) {
          const next = current.nextAi;
          const voice = characterVoice(current.characters.findIndex(c => c.id === next.id));
          if (audible) {
            if (!(await read([{text:next.dialogue,voice,label:`${next.name} · 观察与推测`}])) || signal.aborted) return;
            await wait(350,signal);
          } else await wait(reduced ? 400 : 2100,signal);
        }
        await advance("ai");
      } else if (current.phase === "reveal" && current.nextReveal) {
        const next = current.nextReveal;
        const lines: SpeechLine[] = [];
        if (!current.events.some(e => e.round === current.round + 1)) {
          lines.push({text:"选择已经锁定。现在，看看每个人的命运。"});
          lines.push({text:choiceSpeech(current.playerChoice!,current.current.options[current.playerChoice!]),label:"你的选择 · 已锁定"});
        }
        if (next.id !== "player") lines.push({text:aiChoiceSpeech(next.option,next.action),voice:characterVoice(current.characters.findIndex(c => c.id === next.id)),label:`${next.name} · 执行选择`});
        if (!(await read(lines)) || signal.aborted) return;
        await wait(audible ? 350 : reduced ? 250 : 1100,signal);
        await advance("reveal");
      } else if (current.phase === "player") {
        await read([{text:"轮到你了。请听清问题和四个选项。"},{text:current.current.question,label:"你的抉择 · 问题"},...current.current.options.map((text,i) => ({text:choiceSpeech(i,text),label:`你的抉择 · 选项 ${"ABCD"[i]}`}))]);
      } else if (current.phase === "result") {
        play("safe");
        await read([{text:"你暂时安全了。"},...(current.current.evidence ? [{text:current.current.evidence,label:"旁白 · 现场线索"}] : [])]);
      } else if (current.phase === "death") {
        play("death");
        if (audible) {
          if (!(await read([{text:current.deathEvent!.deathText!,label:`失联记录 · ${current.deathEvent!.name}`}])) || signal.aborted) return;
          await wait(1000,signal);
        } else await wait(reduced ? 3500 : 7500,signal);
        await advance("ack-death");
      } else if (current.phase === "ended" && current.won && current.ending) {
        await read([{text:current.ending,label:"旁白 · 生还记录"}]);
      }
    })();
    return () => controller.abort();
  }, [key, paused, ready, muted, voiceEnabled, reduced, replay, act, say, play]);
  return () => setReplay(n => n + 1);
}
