import { createHash } from "node:crypto";
import { access, mkdir, rename, rm, stat } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import type { VoiceRole } from "./speech";
import profiles from "../../scripts/edge-voice-profiles.json";

export const speechCache = path.join(process.cwd(), ".tools/speech-cache");
type SpeechJobs = {pending:Map<string,Promise<string>>;active:number;waiters:(()=>void)[]};
const scope = globalThis as unknown as { edgeSpeechJobs?: SpeechJobs };
const jobs: SpeechJobs = scope.edgeSpeechJobs ??= {pending:new Map(),active:0,waiters:[]};
async function acquire() {
  if (jobs.active < 2) { jobs.active++; return; }
  await new Promise<void>(resolve => jobs.waiters.push(resolve));
}
function release() { const next = jobs.waiters.shift(); if (next) next(); else jobs.active--; }

export async function renderEdgeSpeech(text: string, voice: VoiceRole) {
  const key = createHash("sha256").update(JSON.stringify({text,voice,profile:profiles[voice],version:1})).digest("hex");
  const file = `${key}.mp3`, target = path.join(speechCache,file);
  const url = `/api/speech/${file}`;
  try { if ((await stat(target)).size > 1000) return url; } catch {}
  const existing = jobs.pending.get(key);
  if (existing) return existing;
  if (jobs.pending.size >= 10) throw Error("Speech queue busy");
  const work = (async () => {
    await acquire();
    const part = target + ".part";
    try {
      await mkdir(speechCache,{recursive:true});
      const localPython = path.join(process.cwd(),".tools/tts-venv/bin/python");
      const python = process.env.EDGE_TTS_PYTHON || await access(localPython).then(()=>localPython,()=>"python3");
      await new Promise<void>((resolve,reject) => {
        const child = spawn(python,[path.join(process.cwd(),"scripts/render-edge-clip.py")],{stdio:["pipe","ignore","pipe"],timeout:45000});
        let error = "";
        child.stderr.on("data", chunk => {error = (error + chunk.toString()).slice(-1200);});
        child.on("error",reject);
        child.on("exit",code => code === 0 ? resolve() : reject(Error(error || "Speech generation failed")));
        child.stdin.on("error",()=>{});
        child.stdin.end(JSON.stringify({text,voice,output:part}));
      });
      if ((await stat(part)).size < 1000) throw Error("Empty speech file");
      await rename(part,target);
      return url;
    } finally { await rm(part,{force:true}).catch(()=>{}); release(); }
  })();
  jobs.pending.set(key,work);
  try { return await work; } finally {jobs.pending.delete(key);}
}
