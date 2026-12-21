"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Radio, Square } from "lucide-react";
import { useSound, SoundButton, welcomeSpeech } from "./ambience";
import { CASE_ID, hook } from "@/lib/night-public";
import type { NightView } from "@/lib/night";
import { narration } from "@/lib/narration";
import { Collection, ReturnToSchool } from "./night-collection";
import { Seal } from "./ui";

export function Home() {
  const router = useRouter();
  const [progress, setProgress] = useState<NightView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [archive, setArchive] = useState("");
  const { enable, setMood, speech, say, muted, toggle, voiceEnabled, toggleVoice, stopSpeech, voiceNotice } = useSound();
  useEffect(() => {
    setMood("archive");
    if(location.hash!=="#text") window.scrollTo({top:0,left:0,behavior:"instant"});
    const old = localStorage.getItem("rules-session");
    if (old && /^[a-f0-9-]{36}$/.test(old)) {
      void fetch("/api/sessions/"+old).then(r => { if (r.ok) setArchive(old); }).catch(()=>{});
    }
    const sync = () => {
      void fetch("/api/sessions", { cache:"no-store" }).then(r => r.ok ? r.json() : null).then(setProgress).catch(()=>{});
    };
    sync();
    window.addEventListener("pageshow",sync);
    return () => { window.removeEventListener("pageshow",sync); stopSpeech(); };
  }, [setMood,stopSpeech]);
  async function enter(replay=false) {
    if (busy) return;
    enable(); stopSpeech(); setBusy(true); setError("");
    try {
      const last = replay && progress?.ending ? progress : null;
      const r = await fetch(last ? "/api/sessions/"+last.id : "/api/sessions", {
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(last?{type:"new-run",version:last.version}:{dungeonId:CASE_ID}),
      });
      if (r.status===409) {setProgress(await (await fetch("/api/sessions",{cache:"no-store"})).json()); setBusy(false);setError("另一页已更新，已取回最新进度。"); return;}
      if (!r.ok) throw Error();
      const data: NightView = await r.json();
      router.push("/game/"+data.id);
    } catch { setError("没能连接档案室。进度仍保留，请再试一次。"); setBusy(false); }
  }
  const airing = speech?.line.url === welcomeSpeech.url;
  const caption = airing && speech && [...narration.cues].reverse().find(c => c.start <= speech.progress * narration.duration)?.text;
  const cta = progress?.ending ? "查看我的结局" : progress ? "继续第 "+(progress.round+1)+" 幕" : "进入青槐中学";
  return <main className={"app-shell qh qh-home"+(progress?.collected?" has-history":"")}>
    <div className="qh-sky" aria-hidden="true" />
    <div className="qh-rain" aria-hidden="true" />
    <header className="qh-head"><Seal small/>规则怪谈<span className="qh-space"/><SoundButton/></header>
    <section className="qh-cover">
      <div className="qh-eyebrow">青槐中学 <i/> 夜间档案</div>
      <h1>第<span>六</span>张学生证</h1>
      <p>{hook}</p>
    </section>
    <div className="qh-entrance">
      <div className="qh-onair">{caption || voiceNotice}</div>
      <button className="qh-quiet" disabled={busy} onClick={()=>{
        if (airing) {stopSpeech(); return;}
        if (muted) toggle();
        if (!voiceEnabled) toggleVoice();
        void say([welcomeSpeech]);
      }}>{airing ? <Square size={14}/> : <Radio size={17}/>}{airing ? "停止广播" : "听入场广播 · 26 秒"}</button>
      {progress?.ending && <ReturnToSchool onStart={()=>void enter(true)} disabled={busy}/>}
      <button className={progress?.ending?"qh-quiet qh-last":"qh-cta"} disabled={busy} onClick={()=>void enter()}>{busy ? "正在开门…" : cta}<ArrowRight size={20}/></button>
      {progress?.collected ? <Collection game={progress}/> : <small>十幕 · 不限时 · 选错也能走到天亮</small>}
      {error && <p role="alert">{error}</p>}
      {archive && <a className="qh-legacy" href={"/game/"+archive}>查看旧版存档</a>}
    </div>
  </main>;
}
