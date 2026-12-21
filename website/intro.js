const listen=document.querySelector("#listen");
const radio=document.querySelector("#radio");
const statusLine=document.querySelector("#subtitle");
const clock=listen.querySelector("time");
const label=listen.querySelector("span");
let cues=[];
function updateAudio(){
  const seconds=Math.max(0,Math.round(26-radio.currentTime));
  clock.textContent="00:"+String(seconds).padStart(2,"0");
  const cue=cues.find(c=>c.start<=radio.currentTime&&radio.currentTime<=c.end);
  statusLine.textContent=cue?.text||"";
}
function reset(){
  listen.setAttribute("aria-pressed","false");
  label.textContent="听入场广播";
  radio.pause();
  radio.currentTime=0;
  statusLine.textContent="";
  clock.textContent="00:26";
}
listen.addEventListener("click",async()=>{
  if(listen.getAttribute("aria-pressed")==="true")return reset();
  listen.setAttribute("aria-pressed","true");
  label.textContent="停止广播";
  if(!cues.length)fetch("./cues.json").then(res=>res.json()).then(data=>{cues=data.cues;updateAudio()}).catch(()=>{});
  try{await radio.play()}catch(error){
    if(error.name!=="AbortError"){reset();statusLine.textContent="广播暂时无法连接，请稍后重试。"}
  }
});
radio.addEventListener("timeupdate",updateAudio);
radio.addEventListener("ended",reset);
window.addEventListener("pagehide",reset);
const card=document.querySelector(".id");
card.addEventListener("click",()=>{
  const flipped=card.getAttribute("aria-pressed")!=="true";
  card.setAttribute("aria-pressed",String(flipped));
  const hint=document.querySelector("#hint");
  hint.textContent=flipped?"点一下，回到正面":"点一下，翻到背面";
  card.setAttribute("aria-label",flipped?"被点到的人，不得亲自应声。上次，是谁替我答的？翻回正面":"翻看空白学生证");
});
const captions=["01　高三四班 · 值日生","02　广播室外 · 封条","03　同行与记录 · 墨痕"];
const descriptions=["第一幕，楚遥和陆川讨论点名","用手电从背面查看广播室封条","记录本展示走散的同伴和已经做过的选择"];
const screen=document.querySelector(".screen img");
const tabs=document.querySelectorAll(".steps button");
for(const button of tabs)button.addEventListener("click",()=>{
  const index=Number(button.dataset.screen);
  tabs.forEach(tab=>tab.setAttribute("aria-pressed",String(tab===button)));
  screen.alt=descriptions[index-1];
  screen.src="./screens/"+index+".png";
  document.querySelector(".screen figcaption").textContent=captions[index-1];
});
