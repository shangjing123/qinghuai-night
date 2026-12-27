"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Clapperboard, BookOpen, ChevronLeft, Download, AudioLines, Pause, Settings2, SkipForward, ScanLine, FastForward } from "lucide-react";
import { useRouter } from "next/navigation";
import type { NightView } from "@/lib/night";
import type { SpeechLine } from "@/lib/speech";
import { useSound, SoundButton } from "./ambience";
import { sceneFilms } from "@/lib/night-films";
import { useCinema } from "./night-cinema";
import { Modal, Portrait } from "./ui";
import { NightShot } from "./night-shot";
import { saveNightImage } from "./share";
import { Collection, ReturnToSchool } from "./night-collection";
import { Archive, RuleNote, Examine, useNotebook } from "./night-evidence";

const num = (n:number) => String(n).padStart(2, "0");
function soundtrack(game:NightView): SpeechLine[] {
  if (game.ending) return [{text: game.ending.text}];
  if (game.phase === "result") {
    const {action,result,bridge,response} = game.log[game.round];
    return [...(response?[{text:response}]:[]),...(action ? [action] : []), {text:result}, ...bridge];
  }
  const s = game.scene;
  return [{text:s.cue}, {text:s.rule}, ...s.lines, ...(s.silence?[{text:s.silence}]:[]), {text:s.question}, ...s.options.map(text=>({text}))];
}

export function NightGame({ initial }: { initial: NightView }) {
  const [game, setGame] = useState(initial);
  const [panel,setPanel] = useState<"log"|"settings"|"probe"|null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [auto,setAuto] = useState(false);
  const [quick,setQuick] = useState(false);
  const [finished,setFinished] = useState<number|null>(null);
  const [feedback,setFeedback] = useState("");
  const [hovered,setHovered]=useState<number|null>(null);
  const [hidden,setHidden]=useState(false);
  const lock = useRef(false);
  // A double tap can straddle two DOM trees. Guard only that patch of glass,
  // including taps held past the deadline. Keyboard/assistive clicks have detail 0.
  const [shield,setShield]=useState(false);
  const previousHit = useRef<{x:number;y:number;until:number}|null>(null);
  const caughtPointer = useRef(false);
  const repeatedAt = (x:number,y:number)=>{
    const prev=previousHit.current;
    return !!prev && performance.now()<prev.until && Math.hypot(prev.x-x,prev.y-y)<60;
  };
  const router = useRouter();
  const book=useNotebook(game);
  const {round,phase,scene,log,ending,team,ink,version,run} = game;
  const current = log[round];
  const clue=scene.evidence;
  const { enable, play, setMood, speech, say, stopSpeech, skipSpeech, muted, toggle, voiceEnabled, toggleVoice, voiceNotice, reduced, toggleReduced } = useSound();
  const cinema = useCinema();
  const {show, active} = cinema;
  const tell = useCallback((heardAnswer = false) => {
    setFinished(null);
    const lines = soundtrack(game);
    if (heardAnswer && game.phase === "result" && game.log[game.round].response) lines.shift();
    void say(lines).then(done=>{ if(done) setFinished(game.version); });
  },[game,say]);
  useLayoutEffect(()=>{
    setAuto(localStorage.getItem("qh-autoplay")==="on");
    setQuick(localStorage.getItem("qh-fast")==="on");
    enable();
    const visibility=()=>setHidden(document.hidden);
    document.addEventListener("visibilitychange",visibility);
    return ()=>{stopSpeech();document.removeEventListener("visibilitychange",visibility)};
  },[enable,stopSpeech]);
  useLayoutEffect(()=>{
    setHovered(null);
    setShield(false);
    if(!previousHit.current)return;
    previousHit.current.until=performance.now()+420;
    setShield(true);
    const reset=window.setTimeout(()=>{setShield(false);previousHit.current=null},425);
    return ()=>clearTimeout(reset);
  },[version]);
  useLayoutEffect(()=>{
    setFeedback("");
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    window.scrollTo({top:0,left:0,behavior:"instant"});
    setMood(ending ? "ending" : current?.wrong ? "death" : phase==="choose" ? "choice" : "explore",Math.floor(round/2)+1);
    show(sceneFilms(game), played => {
      if (!played && current && !ending) play(current.wrong ? current.loss ? "death" : "heart" : "safe");
      if (run<=1 || phase!=="choose" || round===game.total-1 || localStorage.getItem("qh-fast")!=="on") tell(played);
    });
    return stopSpeech;
  },[game,current,ending,phase,round,run,setMood,play,stopSpeech,tell,show]);
  const act = useCallback(async (option?:number|"replay")=>{
    if (active || lock.current || (game.ending && option!=="replay") || panel) return;
    lock.current = true; setBusy(true); setError(""); stopSpeech();
    const url = "/api/sessions/"+game.id;
    const action=option==="replay"?{type:"new-run"}:option===undefined?{type:"continue"}:{type:"answer",option};
    try {
      let response = await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({version:game.version,...action})});
      if (response.status===409) response=await fetch(url,{cache:"no-store"});
      if (!response.ok) throw Error();
      setGame(await response.json());
    } catch { setError("写入暂时中断，请再点一次。已保存的选择不会改变。"); }
    finally { lock.current=false; setBusy(false); }
  },[game,stopSpeech,panel,active]);
  const flowing = phase==="result" && auto && !panel && !busy && !error && !hidden && !active;
  useEffect(()=>{
    if (!flowing || finished!==version) return;
    const timer = window.setTimeout(()=>void act(),muted || !voiceEnabled || voiceNotice ? 8500 : 4200);
    return ()=>clearTimeout(timer);
  },[flowing,finished,version,act,muted,voiceEnabled,voiceNotice]);
  // Bind the keys for the visible scene before its first paint, including on fast replays.
  useLayoutEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.isComposing || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || panel || document.querySelector('[role=dialog]'))return;
      const target=e.target as HTMLElement|null;
      if(target?.isContentEditable || target?.closest("input,select,textarea"))return;
      if(e.code==="Space" || e.key===" "){
        if(target?.closest("button,a") && target.matches(":focus-visible") && !speech && phase!=="result")return;
        e.preventDefault();
        if(e.repeat || busy)return;
        if(speech) skipSpeech();
        else if(phase==="result") void act();
      } else if(!busy&&!e.repeat && phase==="choose" && /^[123]$/.test(e.key) && Number(e.key)<=scene.options.length){
        e.preventDefault();
        void act(Number(e.key)-1);
      }
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[act,busy,panel,phase,scene,speech,skipSpeech]);
  const changeAuto = () => {
    localStorage.setItem("qh-autoplay",auto?"off":"on");
    setAuto(!auto);
  };
  const changeQuick=()=>{
    localStorage.setItem("qh-fast",quick?"off":"on");
    setQuick(!quick);
    if(!quick && phase==="choose" && round<game.total-1)skipSpeech();
  };
  const back = ()=>{stopSpeech();setAuto(false);router.push("/");};
  const voiceControl = <button className="qh-quiet" onClick={()=>{
    if (speech) {skipSpeech();return;}
    if (muted) toggle();
    if (!voiceEnabled) toggleVoice();
    tell();
  }}>{speech?<SkipForward size={16}/>:<AudioLines size={16}/>}{speech?"跳过语音":"听本段"}</button>;
  const movies = sceneFilms(game);
  const replay = movies.length > 0 && <button className="qh-cg-replay" disabled={busy}
    onClick={()=>show(movies,()=>{if(phase==="result")setFinished(version)},true)}>
    <Clapperboard size={15}/>{ending?"重看结局动画":phase==="choose"?"重看入场":"重看结果"}
  </button>;
  return <main className="app-shell qh qh-game" data-ink={Math.min(ink,3)} data-run={run} data-phase={phase}
    onPointerDownCapture={e=>{caughtPointer.current=repeatedAt(e.clientX,e.clientY)}}
    onClickCapture={e=>{
      const el=(e.target as Element).closest("button");
      if(!el || !e.detail) return;
      if(el.matches(".qh-actions button,.qh-result .qh-cta,.qh-replay") && (caughtPointer.current || repeatedAt(e.clientX,e.clientY))){
        caughtPointer.current=false;
        e.preventDefault(); e.stopPropagation(); return;
      }
      if(el.matches(".qh-result .qh-cta,.qh-actions button,.qh-replay,.qh-probe .qh-cta,.qh-cinema button")){
        previousHit.current={x:e.clientX,y:e.clientY,until:performance.now()+420};
      } else if(!el.closest(".modal"))previousHit.current=null;
    }}>
    {ink>0 && <div className="qh-spill" aria-hidden="true"><svg width="0" height="0"><defs><filter id="qh-diffuse"><feTurbulence baseFrequency=".043" numOctaves="3" result="fibers"/><feDisplacementMap in="SourceGraphic" in2="fibers" scale="29" xChannelSelector="R" yChannelSelector="B"/></filter></defs></svg></div>}
    <header className="qh-head">
      <button className="icon-button" aria-label="返回封面" onClick={back}><ChevronLeft size={21}/></button>
      <div className="qh-space">{ending?"离校档案":scene.place}</div>
      {run>1 && !ending && <button aria-label="跳过已读配音" title="跳过前九幕选择前的已读配音，保留结果与终章" className="qh-fast" aria-pressed={quick} onClick={changeQuick}><FastForward size={16}/>跳过已读配音{quick?" ✓":""}</button>}
      <button className="icon-button" aria-label="同行与记录" onClick={()=>setPanel("log")}><BookOpen size={18}/></button>
      <SoundButton/>
      <button className="icon-button" aria-label="播放设置" onClick={()=>setPanel("settings")}><Settings2 size={18}/></button>
    </header>
    <div className="qh-progress" aria-label={"第"+(round+1)+"幕，共十幕"}>{Array.from({length:game.total},(_,i)=><i key={i} className={i>round?"":log[i]?.wrong?"ink":"lit"}/>)}</div>
    {ending ? <section className="qh-finale">
      <div className="qh-dawn"/>
      <div className="qh-eyebrow">05:01 <i/> 第 {run} 周目</div>
      <h1>{ending.title}</h1>
      <p className={ending.text.length>45?"long-ending":""}>{ending.text.replace("……又","\n……又")}</p>
      <aside>同行 {team.filter(p=>!p.lost).length+1} 人　·　空证墨痕 {ink} 道</aside>
      {replay}
      <Collection game={game}/>
      <ReturnToSchool onStart={()=>void act("replay")} disabled={busy||shield}/>
      <div className="qh-after">
        <button className="qh-quiet" onClick={()=>setPanel("log")}><BookOpen size={16}/>查看十幕真相</button>
        <button className="qh-quiet" onClick={async ()=>{
          try {await saveNightImage(game); setFeedback("结局长图已保存");}
          catch {setFeedback("暂时无法保存图片");}
        }}><Download size={16}/>保存结局长图</button>
      </div>
      {Object.values(book.notes).some(note=>note.verdict)&&<button className="qh-review-link" onClick={()=>setPanel("log")}>查看守则辨识记录</button>}
      {voiceControl}
      {feedback && <small role="status">{feedback}</small>}
      {error && <p role="alert">{error}</p>}
    </section> : <>
      <section key={"shot"+round} className={"qh-frame"+(current?.wrong?" qh-ink":"")}>
        <NightShot round={round} compared={round===9 && !!book.notes[9]?.finding && panel!=="probe"}/>
        <div className="qh-clapper"><span><i/>{scene.time}</span>{replay}<span>{num(round+1)} / {game.total}</span></div>
        <div className="qh-echoes" aria-hidden="true">{team.map((p,i)=>p.lost?<span key={p.voice} className={"ghost-"+i}><Portrait index={i} dead/></span>:null)}</div>
        <h1>{scene.title}</h1>
        {clue && phase==="choose" && <button className="qh-open-probe" onClick={()=>setPanel("probe")}><ScanLine size={16}/>{book.notes[round]?.finding?"已查验":clue.label}</button>}
      </section>
      <div className="qh-content" key={"dialogue"+version}>
        {phase==="choose" ? <>
          <p className="qh-cue" aria-live="polite">{scene.cue}</p>
          <RuleNote game={game} book={book}/>
          <div className="qh-talk">
            {scene.lines.map((line,i)=><p key={line.voice+i} className={speech?.line.text===line.text?"speaking":""}><b>{line.name}</b><span>{line.text}</span></p>)}
            {scene.silence && <p className="qh-alone">{scene.silence}</p>}
          </div>
          <section className="qh-actions">
            <h2>{scene.question}</h2>
            {scene.options.map((option,i)=><button key={i} aria-keyshortcuts={String(i+1)} disabled={busy||shield}
              onPointerMove={e=>{if(e.pointerType==="mouse")setHovered(i)}} onPointerLeave={()=>setHovered(null)}
              onClick={()=>void act(i)} className={(speech?.line.text===option?"speaking ":"")+(hovered===i?"pointed":"")}>
              <i>{i+1}</i>{option}<ArrowRight size={16}/>
            </button>)}
          </section>
        </> : <section aria-live="polite" className={"qh-result"+(current.wrong?" marked":"")}>
          <small>你选择了　{current.choice}</small>
          {current.response && <p className="qh-response">你　「{current.response}」</p>}
          {current.action && <p className="qh-response">{current.action.name}　「{current.action.text}」</p>}
          <h2>{current.result}</h2>
          {current.bridge.length>0&&<div className="qh-bridge">{current.bridge.map((b,i)=><p key={i}>{"name" in b?<><b>{b.name}</b>　「{b.text}」</>:b.text}</p>)}</div>}
          <div className="qh-cost"><div aria-hidden="true" className="qh-marks">{Array.from({length:ink},(_,i)=><i key={i}/>)}</div>{current.loss ? current.loss+"走散　·　" : ""}{current.wrong ? "空证上多了一道墨痕" : "平安通过"}</div>
          {auto && <button className="qh-quiet" onClick={changeAuto}><Pause size={15}/>自动继续 · 点此停留</button>}
          <button className="qh-cta" disabled={busy||shield} onClick={()=>void act()}>{round===game.total-1?"揭晓结局":"进入下一幕"}<ArrowRight size={18}/></button>
        </section>}
        {error && <p role="alert">{error}</p>}
        {voiceNotice && <small role="status">{voiceNotice}</small>}
        <footer><button className="qh-quiet qh-crew" onClick={()=>setPanel("log")}>
          <span className="qh-roster" aria-hidden="true">{team.map(p=><i key={p.voice} className={p.lost?"lost":""}/>)}</span>
          同行 {team.filter(p=>!p.lost).length+1} 人　·　墨痕 {ink}</button>{voiceControl}</footer>
        <small className="qh-shortcuts">{phase==="choose"?"数字键选择　·　空格跳过语音":"空格跳过语音 / 继续"}</small>
      </div>
    </>}
    {panel && <Modal title={panel==="settings"?"播放设置":panel==="probe"?clue!.label:ending?"十幕真相":"同行与记录"} onClose={()=>setPanel(null)}>
      {panel==="log"? <Archive game={game} book={book}/> : panel==="probe"?<Examine game={game} show={show} book={book} close={()=>setPanel(null)}/> : <div className="qh-notes">
        <button className="setting-row" onClick={toggle}><span>环境声与配音</span><span>{muted?"关":"开"}</span></button>
        <button className="setting-row" onClick={toggleVoice}><span>角色人声</span><span>{voiceEnabled?"开":"关"}</span></button>
        {cinema.settings}
        <button className="setting-row" onClick={toggleReduced}><span>减少动效</span><span>{reduced?"开":"关"}</span></button>
        <button className="setting-row" onClick={changeAuto}><span>自动进入下一幕<small>只在结果揭晓后生效，永远等你选择。</small></span><span>{auto?"开":"关"}</span></button>
        {run>1 && <button className="setting-row" onClick={changeQuick}><span>跳过已读配音<small>跳过前九幕选择前的配音。保留取证、结果和终章，仍需手动选择。</small></span><span>{quick?"开":"关"}</span></button>}
        <p>数字键 1 / 2 / 3 选择，空格跳过语音或继续。点守则可标记真伪。</p>
      </div>}
    </Modal>}
    {cinema.player}
  </main>;
}
