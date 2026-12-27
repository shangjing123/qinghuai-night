"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Volume2, VolumeX, Mic2, SkipForward, Radio } from "lucide-react";
import { Soundscape, type SoundMood } from "@/lib/soundscape";
import { speechKey, voiceNames, type SpeechLine } from "@/lib/speech";
import legacyClips from "@/lib/speech-manifest.json";
import nightClips from "@/lib/night-voices.json";
import { narration } from "@/lib/narration";

const manifest = {...legacyClips,...nightClips};
export const welcomeSpeech: SpeechLine = {
  text: narration.cues.map(c => c.text).join(""),
  url: "/audio/welcome-a-edge-v1.mp3", label: "入场广播 · 低沉男声",
};
type VoiceState = { line: SpeechLine; index: number; total: number; progress: number };
type Sound = {
  muted: boolean; toggle: () => void; enable: () => void;
  play: (kind: "heart" | "death" | "safe") => void;
  duckFilm: (active: boolean) => void;
  setMood: (mood: SoundMood, scene?: number) => void;
  reduced: boolean; toggleReduced: () => void;
  voiceEnabled: boolean; toggleVoice: () => void;
  say: (lines: SpeechLine[], signal?: AbortSignal) => Promise<boolean>;
  stopSpeech: () => void; skipSpeech: () => void;
  speech: VoiceState | null; voiceNotice: string;
};
const Context = createContext<Sound>(null!);
export const useSound = () => useContext(Context);

async function generateSpeech(line: SpeechLine, signal: AbortSignal) {
  const response = await fetch("/api/speech",{
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({text:line.text,voice:line.voice || "narrator"}),
    signal:AbortSignal.any([signal,AbortSignal.timeout(55000)]),
  });
  if (!response.ok) throw Error("Speech generation unavailable");
  const data = await response.json();
  return data.url as string;
}

export function Ambience({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [speech, setSpeech] = useState<VoiceState | null>(null);
  const [voiceNotice, setVoiceNotice] = useState("");
  const engine = useRef<Soundscape | null>(null);
  const mutedRef = useRef(true), voiceRef = useRef(true);
  const mood = useRef<{mood: SoundMood; scene: number}>({mood:"archive",scene:0});
  const queue = useRef<{ controller: AbortController; skipped: boolean } | null>(null);
  const filming = useRef(false);
  const duckFilm = useCallback((active: boolean) => {
    filming.current = active;
    engine.current?.setDucked(active || !!queue.current);
  }, []);
  const stopSpeech = useCallback(() => { queue.current?.controller.abort(); }, []);
  const skipSpeech = useCallback(() => {
    if (queue.current) { queue.current.skipped = true; queue.current.controller.abort(); }
  }, []);
  const init = useCallback(() => {
    if (!engine.current) {
      engine.current = new Soundscape();
      if (filming.current) engine.current.setDucked(true);
      engine.current.setMood(mood.current.mood, mood.current.scene);
    }
    return engine.current;
  }, []);
  const enable = useCallback(() => {
    if (localStorage.getItem("rules-sound") === "off") return;
    try { init().setMuted(false); mutedRef.current = false; setMuted(false); }
    catch { setVoiceNotice("声音暂不可用，可以继续阅读故事。"); }
  }, [init]);
  const toggle = useCallback(() => {
    const next = !mutedRef.current;
    try {
      init().setMuted(next); mutedRef.current = next; setMuted(next);
      localStorage.setItem("rules-sound", next ? "off" : "on");
      if (next) skipSpeech();
    } catch { setVoiceNotice("声音暂不可用，可以继续阅读故事。"); }
  }, [init, skipSpeech]);
  const toggleVoice = useCallback(() => {
    voiceRef.current = !voiceRef.current;
    setVoiceEnabled(voiceRef.current);
    localStorage.setItem("rules-voice", voiceRef.current ? "on" : "off");
    if (!voiceRef.current) skipSpeech();
  }, [skipSpeech]);
  const setMood = useCallback((value: SoundMood, scene = 0) => {
    mood.current = {mood:value,scene}; engine.current?.setMood(value, scene);
  }, []);
  const play = useCallback((kind: "heart" | "death" | "safe") => engine.current?.play(kind), []);
  const say = useCallback(async (lines: SpeechLine[], external?: AbortSignal) => {
    if (!lines.length || mutedRef.current || !voiceRef.current || external?.aborted) return true;
    stopSpeech();
    const current = {controller: new AbortController(), skipped:false};
    queue.current = current;
    const signal = current.controller.signal;
    const abort = () => current.controller.abort();
    external?.addEventListener("abort", abort, { once:true });
    const audio = init();
    audio.setDucked(true);
    setVoiceNotice("");
    try {
      for (let i = 0; i < lines.length && !signal.aborted; i++) {
        const line = lines[i];
        const update = (progress: number) => {
          if (queue.current === current && !signal.aborted) setSpeech({line,index:i+1,total:lines.length,progress});
        };
        update(0);
        const key = speechKey(line.voice || "narrator", line.text);
        const clip = (manifest as Record<string,{url:string;duration:number}>)[key];
        try {
          if (line.url || clip) await audio.speak(line.url || clip.url, signal, update);
          else await audio.speak(await generateSpeech(line,signal),signal,update);
        } catch {
          if (!signal.aborted) {
            setVoiceNotice("这段配音暂不可用，文字仍可阅读。");
          }
        }
      }
      return !signal.aborted || current.skipped;
    } finally {
      external?.removeEventListener("abort", abort);
      if (queue.current === current) {
        queue.current = null; audio.setDucked(filming.current); setSpeech(null);
      }
    }
  }, [init, stopSpeech]);
  useEffect(() => {
    const r = localStorage.getItem("rules-reduced") === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(r); document.documentElement.dataset.reduced = String(r);
    voiceRef.current = localStorage.getItem("rules-voice") !== "off";
    setVoiceEnabled(voiceRef.current);
    const handle = () => {
      if (document.hidden) engine.current?.suspend();
      else engine.current?.resume();
    };
    document.addEventListener("visibilitychange", handle);
    return () => { document.removeEventListener("visibilitychange", handle); stopSpeech(); engine.current?.close(); engine.current = null; };
  }, [stopSpeech]);
  const toggleReduced = () => {
    const next = !reduced; setReduced(next);
    localStorage.setItem("rules-reduced", String(next)); document.documentElement.dataset.reduced = String(next);
  };
  return <Context.Provider value={{muted,toggle,enable,play,setMood,duckFilm,reduced,toggleReduced,voiceEnabled,toggleVoice,say,stopSpeech,skipSpeech,speech,voiceNotice}}>{children}</Context.Provider>;
}

export function VoicePanel({ onReplay }: { onReplay?: () => void }) {
  const {speech,muted,toggle,voiceEnabled,toggleVoice,skipSpeech,voiceNotice} = useSound();
  const caption = speech?.line.url === welcomeSpeech.url
    ? ([...narration.cues].reverse().find(c => c.start <= (speech?.progress || 0) * narration.duration)?.text || narration.cues[0].text)
    : speech?.line.text;
  return <aside className={`voice-panel ${speech ? "is-speaking" : ""}`} aria-label="剧情广播" data-voice={speech?.line.voice || "narrator"}>
    <div className="voice-heading"><Radio size={15}/><span>{speech ? speech.line.label || voiceNames[speech.line.voice || "narrator"] : "青槐广播 · 夜间频率"}</span><i className="signal-light"/></div>
    <p className="voice-caption">{speech ? caption : voiceNotice || (muted ? "开启声音，听见夜晚的另一面。" : !voiceEnabled ? "只留环境声。你可以随时恢复旁白。" : "广播暂时安静。请继续你的选择。")}</p>
    {speech && <div className="voice-progress" role="progressbar" aria-label="当前配音进度" aria-valuenow={Math.round(speech.progress*100)} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${speech.progress*100}%`}}/></div>}
    <div className="voice-controls">
      {muted ? <button onClick={toggle}><Volume2 size={14}/>开启声音</button> : <button onClick={toggleVoice}><Mic2 size={14}/>{voiceEnabled ? "关闭人声" : "开启人声"}</button>}
      {speech ? <button onClick={skipSpeech}><SkipForward size={14}/>跳过本段</button> : onReplay && !muted && voiceEnabled ? <button onClick={onReplay}>重听本段</button> : null}
      {speech && <small className="mono">{String(speech.index).padStart(2,"0")} / {String(speech.total).padStart(2,"0")}</small>}
    </div>
  </aside>;
}
export function SoundButton() {
  const {muted,toggle} = useSound();
  return <button className="icon-button" onClick={toggle} aria-label={muted ? "开启声音" : "关闭声音"} title={muted ? "开启声音" : "关闭声音"}>{muted ? <VolumeX size={18}/> : <Volume2 size={18}/>}</button>;
}
