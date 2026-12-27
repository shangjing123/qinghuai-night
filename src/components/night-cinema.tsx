"use client";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Captions, Pause, Play, SkipForward, Volume2, VolumeX } from "lucide-react";
import { filmIndex, filmRevision, filmUrl, revisedFilms, type Film } from "@/lib/night-films";
import { useSound } from "./ambience";

const modes = { fresh: "仅未看", all: "每次播放", off: "关闭" } as const;
type Mode = keyof typeof modes;
const seenKey = "qh-cg-seen-" + filmRevision;
const modeKey = "qh-cg-mode";
function preference(): Mode {
  try {
    const value = localStorage.getItem(modeKey);
    if (value === "off" || value === "all") return value;
  } catch { /* Ephemeral session. */ }
  return "fresh";
}
function readSeen(): Set<Film> {
  try {
    const current = localStorage.getItem(seenKey);
    const list: unknown = JSON.parse(current ?? localStorage.getItem("qh-cg-seen-v2") ?? "[]");
    if (Array.isArray(list)) {
      return new Set(list.filter(id => Object.hasOwn(filmIndex, id) &&
        (current !== null || !revisedFilms.has(id))));
    }
  } catch { /* A damaged cache never blocks the game. */ }
  return new Set();
}

type Sequence = { ids: Film[]; after: (played: boolean) => void; played: boolean };
export type ShowFilms = (ids: Film[], after?: Sequence["after"], manual?: boolean) => void;
export function useCinema() {
  const { stopSpeech, duckFilm, reduced } = useSound();
  const [queue, setQueue] = useState<Sequence | null>(null);
  const [mode, setMode] = useState<Mode>("fresh");
  const preferenceRef = useRef<Mode>("fresh");
  const reducedRef = useRef(false);
  const seen = useRef(new Set<Film>());
  useLayoutEffect(() => {
    seen.current = readSeen();
    setMode(preferenceRef.current = preference());
  }, []);
  useLayoutEffect(() => {
    reducedRef.current = reduced || document.documentElement.dataset.reduced === "true" ||
      (document.documentElement.dataset.reduced === undefined &&
        (localStorage.getItem("rules-reduced") === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches));
  }, [reduced]);
  const changeMode = () => {
    const next = mode === "fresh" ? "all" : mode === "all" ? "off" : "fresh";
    setMode(preferenceRef.current = next);
    try { localStorage.setItem(modeKey, next); } catch {}
  };
  const show = useCallback<ShowFilms>((ids, after = () => {}, manual = false) => {
    const mode = preferenceRef.current;
    const list = manual ? ids : reducedRef.current || mode === "off" ? [] :
      ids.filter(id => mode === "all" || !seen.current.has(id));
    if (!list.length) return after(false);
    stopSpeech();
    setQueue({ ids: list, after, played: false });
  }, [stopSpeech]);
  const active = !!queue;
  useLayoutEffect(() => {
    if (!active) return;
    duckFilm(true);
    return () => duckFilm(false);
  }, [active, duckFilm]);
  const finish = useCallback((result: "ended" | "skip" | "error") => {
    if (!queue) return;
    const [id, ...rest] = queue.ids;
    if (result !== "error") {
      seen.current.add(id);
      try { localStorage.setItem(seenKey, JSON.stringify([...new Set([...readSeen(), ...seen.current])])); } catch {}
    }
    const played = queue.played || result === "ended";
    if (rest.length && result === "ended") setQueue({ ...queue, ids: rest, played });
    else {
      setQueue(null);
      queue.after(played);
    }
  }, [queue]);
  const settings = <button className="setting-row" onClick={changeMode}>
    <span>剧情动画<small>{reduced ? "减少动效已开启，可在场景上手动播放。" : "点击切换。跳过的片段视为已看，可随时重播。"}</small></span>
    <span>{modes[mode]}</span>
  </button>;
  const player = queue && <Screen key={queue.ids[0]} id={queue.ids[0]} finish={finish}/>;
  return { active, show, settings, player };
}

function Screen({id, finish}: {id: Film; finish: (result: "ended" | "skip" | "error") => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const media = useRef<HTMLVideoElement>(null);
  const done = useRef(false);
  const [paused, setPaused] = useState(false);
  const [silent, setSilent] = useState(false);
  const [cc, setCC] = useState<boolean | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const { muted, toggle, voiceEnabled } = useSound();
  const noVoice = !voiceEnabled && /^(01-A|07-[ABC])$/.test(id);
  const quiet = muted || silent || noVoice;
  const captions = cc ?? quiet;
  const end = useCallback((why: Parameters<typeof finish>[0]) => {
    if (done.current) return;
    done.current = true;
    media.current?.pause();
    finish(why);
  }, [finish]);
  useLayoutEffect(() => {
    const node = dialog.current!, video = media.current!;
    let disposed = false;
    let last = performance.now(), position = -1;
    const play = async () => {
      if (document.hidden || disposed) return;
      try { await video.play(); }
      catch (error) {
        if (disposed || done.current || video.ended || (error as Error).name === "AbortError") return;
        if ((error as Error).name === "NotAllowedError" && !video.muted) {
          video.muted = true;
          setSilent(true);
          try { await video.play(); return; } catch {}
        }
        if (!disposed) end("error");
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Tab") { e.stopImmediatePropagation(); return; }
      if (!["Space","Escape","Digit1","Digit2","Digit3","Numpad1","Numpad2","Numpad3"].includes(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && (e.code === "Space" || e.code === "Escape")) end("skip");
    };
    const visibility = () => {
      last = performance.now();
      if (document.hidden) video.pause();
      else if (!paused) void play();
    };
    const monitor = window.setInterval(() => {
      const now = performance.now();
      if (paused || document.hidden || video.currentTime !== position) last = now;
      else if (now - last > 7000) end("error");
      position = video.currentTime;
    }, 500);
    if (!node.open) node.showModal();
    window.addEventListener("keydown", key, true);
    document.addEventListener("visibilitychange", visibility);
    if (!paused) void play();
    else video.pause();
    return () => {
      disposed = true;
      clearInterval(monitor);
      window.removeEventListener("keydown", key, true);
      document.removeEventListener("visibilitychange", visibility);
      video.pause();
    };
  }, [end, paused]);
  useLayoutEffect(() => {
    const node = dialog.current!;
    return () => node.close();
  }, []);
  useLayoutEffect(() => {
    const video = media.current!;
    const sync = () => {
      const selected = video.querySelector("track")?.track;
      for (const track of Array.from(video.textTracks)) {
        track.mode = captions && track === selected ? "showing" : "disabled";
      }
    };
    sync();
    video.textTracks.addEventListener("addtrack", sync);
    return () => video.textTracks.removeEventListener("addtrack", sync);
  }, [captions]);
  return <dialog className="qh-cinema" role="dialog" aria-label="剧情动画" ref={dialog}
    onCancel={e => {e.preventDefault(); end("skip");}}>
    <div className="qh-screen">
      <video ref={media} playsInline preload="auto" disablePictureInPicture muted={quiet}
        src={filmUrl(id)} onEnded={() => end("ended")} onError={() => end("error")}
        onTimeUpdate={e => setElapsed(e.currentTarget.currentTime)}>
        <track kind="captions" label="简体中文" srcLang="zh" src={filmUrl(id, "vtt")}/>
      </video>
      <div className="qh-film-top">
        <span>青槐中学　/　{paused ? "暂停" : "夜间影像"}</span>
        <button aria-label="中文字幕" aria-pressed={captions} onClick={()=>setCC(!captions)}><Captions size={19}/></button>
        <button aria-label={noVoice?"角色人声已关闭":quiet?"开启声音":"静音"} disabled={noVoice}
          onClick={()=>{if (!silent || muted) toggle(); setSilent(false);}}>
          {quiet?<VolumeX size={18}/>:<Volume2 size={18}/>}
        </button>
      </div>
      <div className="qh-film-controls">
        <button aria-label={paused?"继续播放":"暂停播放"} onClick={()=>setPaused(!paused)}>
          {paused?<Play size={17}/>:<Pause size={17}/>}
        </button>
        <progress value={elapsed} max={filmIndex[id]} aria-label="播放进度"/>
        <button onClick={()=>end("skip")} aria-keyshortcuts="Space Escape">跳过<SkipForward size={15}/></button>
      </div>
    </div>
  </dialog>;
}
