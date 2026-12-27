"use client";
import { useState, useEffect, useCallback } from "react";
import { Check, Fingerprint, PencilLine, ScanLine, Sun } from "lucide-react";
import type { NightView } from "@/lib/night";
import type { ShowFilms } from "./night-cinema";
import { clueFilms } from "@/lib/night-films";
import { StudentCard } from "./night-shot";
import { Portrait } from "./ui";
import { useSound } from "./ambience";
import { CASE_ID } from "@/lib/night-public";

import {reviewRules,type Notebook,type Note} from "@/lib/rule-notes";
const number=(n:number)=>String(n+1).padStart(2,"0");

export function useNotebook(game:NightView) {
  const key = CASE_ID+"-notes-"+game.id+"-"+game.run;
  const [saved,setSaved] = useState<{key:string;notes:Notebook}>({key:"",notes:{}});
  useEffect(()=>{
    let notes:Notebook={};
    try { notes=JSON.parse(localStorage.getItem(key)||"{}")||{}; } catch {}
    setSaved({key,notes});
  },[key]);
  const notes=saved.key===key?saved.notes:{};
  const update=useCallback((n:number,change:Note)=>{
    const timing="verdict" in change ? {beforeChoice:game.phase==="choose"&&game.round===n} : {};
    const next={...notes,[n]:{...notes[n],...change,...timing}};
    setSaved({key,notes:next});
    try {localStorage.setItem(key,JSON.stringify(next));} catch {}
  },[notes,key,game.phase,game.round]);
  return {notes,update};
}
type Book=ReturnType<typeof useNotebook>;
function Flag({n,book}:{n:number;book:Book}) {
  const value=book.notes[n]?.verdict;
  return <div className="qh-flag" role="group" aria-label={"第"+(n+1)+"条守则判断"}>
    {(["可信","存疑","不可信"] as const).map(option=><button key={option} type="button" aria-pressed={value===option}
      onClick={()=>book.update(n,{verdict:value===option?undefined:option})}>{option}</button>)}
  </div>;
}
export function RuleNote({game,book}:{game:NightView;book:Book}){
  const [editing,setEditing]=useState(false);
  const {round,scene}=game;
  const label=book.notes[round]?.verdict;
  return <div className="qh-rule-zone">
    <button type="button" className={"qh-rule"+(label?" flagged":"")} aria-expanded={editing}
      onClick={()=>setEditing(!editing)}><b>守则</b><span>{scene.rule}</span>
      <em><PencilLine size={14}/>{label||"标记"}</em>
    </button>
    {editing && <><Flag n={round} book={book}/><small className="qh-reminder">标记只用于通关复盘。满足所写条件就成立的规则，记为可信。</small></>}
  </div>;
}
export function Archive({game,book}:{game:NightView;book:Book}) {
  const {team,log,ending,phase,scene,round}=game;
  const [wiped,setWiped]=useState(false);
  const audit=ending ? reviewRules(log,book.notes) : null;
  const smear=game.ink>0&&!ending&&!wiped;
  return <div className="qh-notes">
    <div className="qh-pals">{team.map((p,i)=><div key={p.voice}>
      <Portrait index={i} name={p.name} dead={p.lost}/><p>{p.name}</p><small>{p.lost?"走散":"同行"}</small>
    </div>)}</div>
    {audit&&<section className="qh-audit">
      <h3>本次守则辨识记录</h3>
      <div>{[["已标记",audit.marked],["判断正确",audit.correct],["判断有误",audit.mistakes],["仍存疑",audit.unsure]].map(([label,n])=>
        <span key={label}><b>{n}</b>{label}</span>)}</div>
      <p>识破假守则 {audit.exposed} 条　·　{audit.comment}</p>
      <small>有条件的守则按可信计。存疑单列，标记不影响结局。</small>
    </section>}
    {!ending && <p>第 {game.run} 周目　·　墨痕 {game.ink} 道。点开旧守则，和现在听到的对一对。</p>}
    {smear && <button className="qh-stain-label" onClick={()=>setWiped(true)}><Fingerprint size={17}/>笔记沾了墨，擦去墨迹</button>}
    {phase==="choose" && <section className="qh-now">
      <h3>眼前的守则　·　{scene.title}</h3><p>{scene.rule}</p>
      <Flag n={round} book={book}/>
      {book.notes[round]?.finding && <p className="qh-truth">{book.notes[round].finding}</p>}
    </section>}
    {log.map((entry,i)=><details key={i}>
      <summary>{number(i)}　{entry.title}
        <span>{book.notes[i]?.verdict && <em>{book.notes[i].verdict}　</em>}{entry.loss ? entry.loss+"走散" : entry.wrong ? "墨痕 +1" : "平安"}</span>
      </summary>
      <p>{entry.rule}</p>
      {audit && <p className="qh-grade">{audit.rows[i].status}　·　{entry.legacy?"旧版守则":"守则"}{entry.kind==="有条件"?"有条件成立":entry.kind==="假"?"不可信":"可信"}</p>}
      {i===0&&<figure className="qh-archive-shot"><figcaption>楚遥的留影　23:47　高三四班</figcaption><TwoCards past/></figure>}
      {!ending && <Flag n={i} book={book}/>}
      <p>{entry.cue}</p>
      <p>你选择了「{entry.choice}」。<span className={smear&&entry.wrong?"qh-blot":""}>{entry.result}</span></p>
      {book.notes[i]?.finding && <p className="qh-truth">查验　{book.notes[i].finding}</p>}
      {i===6 && book.notes[i]?.heard && <p>录音里有一声「到」。{log[0].wrong?"那是你在教室里的回答。":"可你当时捂住了对讲机。"}</p>}
      {entry.truth && <p className="qh-truth">{entry.kind} · {entry.truth}<br/>安全行动　{entry.safeChoice}</p>}
    </details>)}
  </div>;
}

function Wave({different=false}:{different?:boolean}){
  const bars=different?[4,9,12,25,10,6,2,8,11,14,6,8,17,22,9,8,5,3,2,10,12,14,15,9,6,5]
    :[2,7,16,9,12,21,18,13,5,4,11,15,7,23,24,10,12,3,10,14,17,21,7,9,5,3];
  return <svg viewBox="0 0 220 54" aria-hidden="true">
    <path d="M0 27H220" stroke="currentColor" opacity=".35"/>
    {bars.map((h,i)=><path key={i} d={"M"+(9+8*i)+" "+(27-h)+"v"+(2*h)} stroke="currentColor" strokeWidth="3"/>)}
  </svg>;
}
function TwoCards({past}:{past:boolean}){
  return <div className={"qh-card-pair"+(past?" old":"")}>
    {["0006","0017"].map(id=><div key={id}>
      <svg viewBox="-31 -41 62 88" aria-hidden="true"><StudentCard id={id} blank={past&&id==="0006"}/></svg>
      <span>{id} · {id==="0006"?past?"空白":"抿嘴":past?"有照片":"露齿笑"}</span>
    </div>)}
  </div>;
}
const documents={
  tray:{caption:"旧食堂　·　拾肆桌",face:"一人份　已取餐",back:"红盘 × 1　汤碗 × 1",detail:"勺柄上刻着「十三桌」",open:"揭开餐票，看蓝色复写联",reset:"盖回餐票"},
  bed:{caption:"01:31　·　补领收据",face:"纸背有几道浅浅的凹痕",back:"原床位　四〇四 · 靠窗",detail:"最下方，压着你入学时的签名。",open:"用铅笔侧锋拓出压痕",reset:"换一面看收据"},
  bell:{caption:"夜班巡查簿　·　门禁",face:"镜上的水汽挡住了一页纸",back:"一至四声　镜灯试亮",detail:"第五声　换岗 · 侧门解锁",open:"擦去水汽，读镜后的值班簿",reset:"让雾气重新漫上来"},
};
export function Examine({game,book,close,show}:{show:ShowFilms;game:NightView;book:Book;close:()=>void}) {
  const {round,scene,log}=game;
  const {kind,link,finding}=scene.evidence!;
  const past=log[link], recording=scene.recording;
  const {say,stopSpeech}=useSound();
  const found=book.notes[round]?.finding===finding;
  const [lit,setLit]=useState(found);
  const [returned,setReturned]=useState(found);
  const present = 1 + game.team.filter(friend => !friend.lost).length;
  const [voice,setVoice]=useState<"record"|"other"|null>(found?"record":null);
  const [seen,setSeen]=useState(found?3:0);
  const paper=kind==="tray"||kind==="bed"||kind==="bell"?documents[kind]:null;
  const memo={seal:past.rule,tray:"追着铜扣下了一个多小时的楼。铜扣还在盘里。",echo:"你们停了，广播室里却还有脚步声。",bed:"楚遥把补领收据折好，塞进你校服的口袋。",bell:"上一眼还是两点零七。楚遥的手心全是汗。",photo:"楚遥拍下了六张学生证。你把桌上这两张放大。"};
  useEffect(()=>{stopSpeech();return stopSpeech},[stopSpeech]);
  function flip(){
    setLit(!lit);
    if(kind==="bell")setReturned(false);
    if(lit){stopSpeech();return}
    if(!found)book.update(round,{finding});
    show(clueFilms(game,false,true),()=>{
      if(kind==="bell")setReturned(true);
      void say([{text:finding}]);
    });
  }
  const observe=(bit:number)=>{
    if(!recording)return;
    const next=seen|bit;
    setSeen(next);setVoice(bit===1?"record":"other");
    if(!found)book.update(round,{heard:!!(next&1),...(next===3?{finding}:{})});
    show(clueFilms(game,bit===1 && !(seen&1),next===3 && seen!==3),()=>void say([...(bit===1?[{text:recording.player},recording.witness]:[{text:recording.bunk}]),
      ...(next===3&&!found?[{text:finding}]:[])]));
  };
  return <div className="qh-probe">
    <div className="qh-memory"><small>旧记录　{number(link)} · {past.title}</small><p aria-live="polite">{kind==="bell" ? (returned
        ? "你擦过的地方，多了一枚。它在玻璃里面。"
        : "连你在内，"+present+" 个人。玻璃上，"+present+" 枚手印。") : memo[kind]}</p></div>
    {kind==="seal" && <>
      <div className={"qh-seal-test"+(lit?" lit":"")}>
        <span>广播室　·　封</span><b>{lit?"室内无人　严禁应答":"点名后请答到"}</b>
        <i>青槐<br/>校务</i>
      </div>
      <button className="qh-probe-key" onClick={flip}><Sun size={17}/>{lit?"关灯看正面":"从背面照亮封条"}</button>
    </>}
    {paper && <>
      <div className={"qh-paper "+kind+(lit?" exposed":"")}>
        {kind==="bell" && <div className="qh-impressions" role="img"
          aria-label={"玻璃上的手印共 "+(present+Number(returned))+" 枚"}>
          {Array.from({length:present},(_,i)=><i key={i}/>)}
          {returned && <i className="qh-inside"/>}
        </div>}
        <small>{paper.caption}</small>
        <strong key={String(lit)}>{lit?paper.back:paper.face}</strong>
        <p>{lit?paper.detail:kind==="tray"?"领用联在下一层":kind==="bed"?"上面曾经垫着一张分床单":"四道光，在雾里晃动"}</p>
      </div>
      <button className="qh-probe-key" onClick={flip}><Fingerprint size={17}/>{lit?paper.reset:paper.open}</button>
    </>}
    {kind==="echo" && recording && <>
      <p className="qh-margin-note">床牌背面，铅笔写着「录音也算代答」。</p>
      <div className="qh-wave"><div>本人声纹<Wave/></div>
        <div>{voice==="other"?"上铺室友":voice==="record"?"教室录音":"待比对"}{voice?<Wave different={voice==="other"}/>:<span/>}</div>
        <p>{voice==="record"?"声纹吻合":voice==="other"?"声纹不同":"分别听两段声音，核对声纹"}</p>
      </div>
      <div className="qh-samples">{["录音代答","室友代答"].map((t,i)=><button key={i} className="qh-probe-key" aria-pressed={voice===(i?"other":"record")} onClick={()=>observe(i?2:1)}>{(seen&(i?2:1))!==0&&<Check size={14}/>}{t}</button>)}</div>
      {voice==="other"&&<p className="qh-room">上铺室友　「{recording.bunk}」</p>}
      {(seen&1)!==0&&<section className="qh-recall" aria-live="polite"><small>23:47　高三四班　／　周既白的录音</small>
        <p>你的声音　「{recording.player}」</p><p><b>楚遥</b>　{recording.witness.text}</p>
        <small>当时的选择　{log[0].choice}</small>
      </section>}
    </>}
    {kind==="photo" && <>
      <div className="qh-contact"><small>{lit?"23:47　高三四班 · 原始留影":"05:00　校门 · 现在"}</small><TwoCards past={lit}/></div>
      <button className="qh-probe-key" onClick={flip}><ScanLine size={17}/>{lit?"再看校门前的证":"翻到 23:47 的留影"}</button>
    </>}
    <p className="qh-discovery" aria-live="polite">{found?finding:scene.rule}</p>
    {found&&<button className="qh-cg-replay" onClick={()=>show(clueFilms(game,!!recording,true),undefined,true)}>重看查验动画</button>}
    <button className="qh-cta" onClick={close}>{found?"已记入档案 · 回到现场":"回到现场"}</button>
  </div>;
}
