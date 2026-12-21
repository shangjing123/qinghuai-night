import React, {useState,useEffect,createContext,useContext} from "react";
import {createRoot} from "react-dom/client";
import {Ambience} from "../src/components/ambience";
import {Home} from "../src/components/home";
import {NightGame} from "../src/components/night-game";
import {firstNight, stepNight, nightView} from "../src/lib/night";
import {CASE_ID} from "../src/lib/night-public";

const key = CASE_ID+"-visitor";
const PageContext = createContext(null);
export function useRouter() { return useContext(PageContext); }
let fallback;
function read() {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; }
  catch { return fallback; }
}
function save(record) {
  fallback=record;
  try {localStorage.setItem(key,JSON.stringify(record));}catch{}
}
function current(record) {
  return record ? nightView("visitor",record.version,record.state) : null;
}
// Only the two game screens import this adapter. No global request interception.
export async function localGame(url,opts={}) {
  const data = read();
  if (url!=="/api/sessions" && url!=="/api/sessions/visitor") return new Response(null,{status:404});
  if (opts.method!=="POST") return Response.json(current(data));
  if (url==="/api/sessions") {
    const session = data || {version:0,state:firstNight()};
    if (!data) save(session);
    return Response.json(current(session));
  }
  const action=JSON.parse(opts.body);
  if (!data || data.version!==action.version) return new Response(null,{status:409});
  const next={version:data.version+1,state:stepNight(data.state,action)};
  save(next);
  return Response.json(current(next));
}

function Share() {
  const resume=()=> location.hash==="#play" ? current(read()) : null;
  const [initial,setInitial]=useState(resume);
  useEffect(()=>{
    const sync = ()=>{setInitial(resume()); if(location.hash!=="#text")window.scrollTo({top:0,left:0,behavior:"instant"});};
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[]);
  const router={push(path) {
    const entering=path.startsWith("/game/");
    history.pushState(null,"",entering?"#play":location.pathname);
    setInitial(entering?current(read()):null);
    window.scrollTo({top:0,left:0,behavior:"instant"});
  }};
  return <PageContext.Provider value={router}><Ambience>
    <div className="desktop-note left-note" aria-hidden="true">青槐异常事件档案室</div>
    <div className="desktop-note right-note" aria-hidden="true">请勿相信所有规则</div>
    {initial?<NightGame initial={initial}/>:<Home/>}
  </Ambience></PageContext.Provider>;
}
document.documentElement.classList.add("has-player");
createRoot(document.getElementById("story")).render(<Share/>);
