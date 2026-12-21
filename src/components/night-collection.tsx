"use client";
import { useState } from "react";
import { BookOpen, LockKeyhole, TicketCheck, Undo2 } from "lucide-react";
import type { NightView } from "@/lib/night";
import { Modal } from "./ui";

export function ReturnToSchool({onStart,disabled}:{onStart:()=>void;disabled:boolean}) {
  return <button type="button" className="qh-cta qh-replay" disabled={disabled} onClick={onStart}>
    <Undo2 size={18}/><span>重返 23:47</span><em>开启新周目</em>
  </button>;
}

export function Collection({game}:{game:NightView}){
  const [open,setOpen]=useState(false);
  return <>
    <button type="button" className="qh-collection" onClick={()=>setOpen(true)} aria-label={"结局图鉴，已收集 "+game.collected+"/4"}>
      <BookOpen size={16}/><span>结局图鉴</span><span aria-hidden="true" className="qh-tickets">
        {game.collection.map(e=><i key={e.code} className={e.unlocked?"lit":""}/>)}
      </span><b>{game.collected} / 4</b>
    </button>
    {open && <Modal title={"结局图鉴　"+game.collected+" / 4"} onClose={()=>setOpen(false)}>
      <div className="qh-gallery">
        <p>{game.collected===4?"四份离校记录都已找回。":"每次重返学校，已收集的结局都会保留。"}</p>
        {game.collection.map((e,i)=><section key={e.code} className={e.unlocked?"found":""}>
          <div className="qh-ticket-no"><span>0{i+1}</span>{e.unlocked?<TicketCheck size={23}/>:<LockKeyhole size={18}/>}</div>
          <div><h3>{e.unlocked?.title||"尚未解锁"}</h3>
          <p>{e.unlocked?.text||e.hint}</p>
          {e.unlocked && <details><summary>离校记录 · {e.runs.length} 次</summary>
            {e.runs.map(r=><p key={r.run}>第 {r.run} 周目　墨痕 {r.ink} 道　{r.missing.length?r.missing.join("、")+"走散":"全员同行"}{r.text!==e.unlocked?.text&&<><br/>{r.text}</>}</p>)}
          </details>}</div>
        </section>)}
      </div>
    </Modal>}
  </>;
}
