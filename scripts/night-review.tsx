import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { beats, cast, hook, afterLock, endings, gateLines, aloneAtGate, clueVoices, memories, passage, recall, samples, otherEndings, type Friend } from "../src/lib/night-script";
import { speechKey, type VoiceRole } from "../src/lib/speech";
import { NightShot } from "../src/components/night-shot";
import manifest from "../src/lib/night-voices.json";

const tracks:Record<string,string>={};
const clips:Record<string,{url:string;duration:number}>=manifest;
const two=(n:number)=>String(n).padStart(2,"0");
function line(label:string,text:string,voice:VoiceRole="narrator",color=""){
  const key=speechKey(voice,text);
  const clip=clips[key];
  if(!clip) throw Error(text);
  tracks[key]="data:audio/mpeg;base64,"+readFileSync("public"+clip.url).toString("base64");
  return `<button data-key="${key}" class="line ${color}"><b>${label}</b><span>${text}</span><i>▶</i></button>`;
}
const intro=line("封面",hook);
const times:number[]=[];
const findings:Record<number,string>={1:clueVoices.seal,4:clueVoices.tray,6:clueVoices.echo,7:clueVoices.bed,8:clueVoices.bell,9:clueVoices.photo};
const audition='<details class="variants"><summary>录音、室友取样与第一幕的两种回声</summary>'+
  line("你",samples.you)+line("上铺",samples.bunk)+line("曾答到",recall.answered,"chu")+line("曾沉默",recall.silent,"chu")+'</details>';
const footfalls='<details class="variants"><summary>同行人数变化后的结局旁白</summary>'+
  line("少两人",otherEndings.missingTwo)+line("少三人",otherEndings.threeLost)+line("独自离校",otherEndings.allLost)+line("独自被替",otherEndings.aloneReplaced)+'</details>';
const variants=new Map<string,Friend>();
for(let mask=1;mask<16;mask++){
  const lost=(Object.keys(cast) as Friend[]).filter((_,i)=>mask&(1<<i));
  for(const [voice,text] of gateLines(lost)) variants.set(text,voice);
}
const variations='<details class="variants"><summary>终章其他队伍的备选台词 · 可单句试听</summary>'+
  [...variants.entries()].map(([text,id])=>line(cast[id],text,id)).join("")+line("独行",aloneAtGate)+'</details>';
const sections=beats.map((b,i)=>{
  const command=afterLock[i],memory=memories[i];
  const dialogue=i===9?gateLines([]):b.lines;
  const svg=renderToStaticMarkup(<NightShot round={i}/>).replaceAll('id="','id="s'+i+'-').replaceAll('url(#','url(#s'+i+'-');
  const t=[b.cue,b.rule,b.question,...b.choices].reduce((sum,text)=>sum+clips[speechKey("narrator",text)].duration,0)
    +dialogue.reduce((sum,[v,text])=>sum+clips[speechKey(v,text)].duration,0);
  times.push(t);
  return `<article id="m${i}">
    <header><strong>${two(i+1)}</strong><div><small>${b.time}　·　${b.place}</small><h2>${b.title}</h2></div>
    <button class="play" data-play="m${i}">听本幕</button></header>
    <div class="pair">
      <div><div class="art">${svg}</div><p class="note">${b.shot}</p></div>
      <div><h3>选择前　·　全听约 ${Math.round(t)} 秒</h3>
      ${line("旁白",b.cue)}${line("守则",b.rule)}
      ${i===9?'<p class="note">全员同行时的对白</p>':""}${dialogue.map(([v,text])=>line(cast[v],text,v)).join("")}
      ${i===9?variations:i===6?audition:""}
      ${findings[i]?line("查验",findings[i]):""}
      ${line("抉择",b.question)}
      ${b.choices.map((text,k)=>line("ABC"[k],text)).join("")}</div>
    </div>
    <div class="reveal"><h3>锁定后　·　${"ABC"[b.safe]} 安全　·　${b.kind}规则</h3>
    ${command?line(cast[command[0]],command[1],command[0]):""}
    ${memory?'<details class="variants"><summary>若'+cast[memory.missing]+'已走散</summary>'+line(cast[memory.line[0]],memory.line[1],memory.line[0])+'</details>':""}
    ${line("平安",b.good,"narrator","safe")}${line("代价",b.bad,"narrator","bad")}
    ${i===3?line("转场",passage.stairs)+line("林念",passage.lin,"lin"):i===7?line("转场",passage.sleep):""}
    <p class="note">选错会留下墨痕${b.loss?"，"+cast[b.loss]+"与队伍走散":""}。${b.truth}</p></div>
  </article>`;
}).join("");
const endingInfo = {
  together:["十幕全对","早餐摊，五只手同时伸进蒸汽。第五碗豆浆刚好端上桌。"],
  missing:["末幕正确，只有一至两道墨痕，且有人走散","俯拍五碗豆浆。老板看向空着的凳子。不拍同行者正脸，空位按存档叠加。"],
  echo:["末幕正确，有三道或更多墨痕，或有墨痕但无人走散","斑马线上，一道没有主人的影子跟着镜头的脚步停下。"],
  replaced:["末幕选错，优先触发","校门铁栏把画面一分为二。街对面的你在接早餐，门卫把证件照按回黑板。"],
};
const finale=(Object.keys(endings) as (keyof typeof endings)[]).map(k=>
  `<section><h3>${endings[k].title}　·　${endingInfo[k][0]}</h3>${line("结局",endings[k].text)}<p class="note">${endingInfo[k][1]}</p></section>`).join("");
const animation=readFileSync("src/app/night.css","utf8").split("@keyframes qh-in")[1];
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>第六张学生证 · 十幕审稿</title>
<style>
:root{color-scheme:dark;--bone:#ede7d9;--jade:#9ecbc0;--rust:#ef9678;--border:#334341}
*{box-sizing:border-box}body{margin:0;background:#0a1114;color:var(--bone);font:16px/1.75 system-ui,"PingFang SC",sans-serif}
button,select{font:inherit;color:inherit;background:#172426;border:1px solid var(--border);cursor:pointer;border-radius:4px;padding:8px 13px}
button:hover,button:focus-visible,select:focus-visible{background:#253639;border-color:var(--jade)}
.variants{margin:15px 0;color:#afc7bd}.variants summary{cursor:pointer}.variants button{font-size:15px}nav{position:sticky;top:0;z-index:3;background:#0b1619fa;border-bottom:1px solid var(--border);padding:12px 4vw;display:flex;align-items:center;justify-content:center;gap:10px;font-size:14px}
nav span{color:var(--jade);max-width:28%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
nav button{background:#823e32;border-color:#b06f59}main{max-width:1000px;margin:auto;padding:30px clamp(14px,4vw,44px) 100px}
article,.top{padding:26px 0 34px;border-bottom:1px solid #536462;scroll-margin-top:72px}
article{padding-top:42px;content-visibility:auto;contain-intrinsic-size:auto 810px}
h1,h2,strong,.top p{font-family:"Songti SC",STSong,serif}h1{font-size:clamp(33px,5.6vw,52px);margin:8px 0 5px;letter-spacing:.06em}
small,h3{color:var(--jade);letter-spacing:.07em;font-size:14px;font-weight:500}h3{margin:0 0 10px}
.top small,strong{color:var(--rust)}.top p{font-size:18px;margin:8px 0 20px}
.note{font-size:14px;color:#adc0bc;margin:15px 0 0;line-height:1.8}
header{display:flex;gap:20px;align-items:center;margin-bottom:26px}strong{font-size:47px;font-weight:400;line-height:1}
h2{margin:0;font-size:27px;line-height:1.25;letter-spacing:.06em}header button{margin-left:auto;font-size:14px}
.pair{display:grid;grid-template-columns:40% 1fr;gap:30px}.art{overflow:hidden;background:#0c1617}.art svg{display:block;width:100%;font-family:"Songti SC",serif}
.line{display:flex;text-align:left;align-items:baseline;width:100%;line-height:1.55;gap:8px;background:none;padding:10px 6px;border:none;border-radius:0;border-bottom:1px solid #243334}
b{font-size:13px;font-weight:500;color:#9eb4b0;min-width:46px}i{font-style:normal;font-size:11px;margin-left:auto;color:var(--jade)}.line.active{background:#233939;box-shadow:inset 2px 0 var(--jade)}
.bad b{color:var(--rust)}.safe b{color:var(--jade)}.reveal,section{background:#111d20;padding:20px 22px;margin-top:18px}
@media(max-width:720px){nav{gap:6px}nav span{display:none}nav>*{padding:8px 7px}select{max-width:42%}.pair{grid-template-columns:1fr;gap:20px}.reveal,section{padding:15px}.top{padding-top:6px}.play{padding:8px}.line{font-size:15px}h2{font-size:22px}header{gap:12px}}
@media print{nav,.play,i{display:none}body{background:white;color:black}section,.reveal{background:#eee}.line,.note,h3,small,b,.top small{color:#222}article{break-before:page;break-inside:avoid;content-visibility:visible}}
@keyframes qh-in${animation}
</style>
<nav><select id="jump" aria-label="跳到任意一幕"><option value="top">审稿说明</option>${beats.map((b,i)=>`<option value="m${i}">${two(i+1)}　${b.title}</option>`).join("")}<option value="end">四个结局</option></select>
<button id="toggle">连续试听</button><select id="rate" aria-label="语速"><option value="1">原速</option><option value="1.25">1.25 倍</option><option value="1.5">1.5 倍</option></select><span role="status" id="status">点任一句可单独听</span></nav>
<main class="qh"><div class="top" id="top"><small>青槐中学　/　十幕审稿版　·　含剧透</small><h1>第六张学生证</h1>
<p>从夜里十一点四十七分，到天亮。五个人能不能一起走出校门？</p>
${intro}
<div class="note">每幕只选一次。查验物证为可选动作。第七幕可展开试听第一幕的两种回声。第十幕和结局按队伍状态选用对白，其他组合可展开试听。点「听本幕」能听到选择前的全部台词，以及提交后的两种后果。实际游玩只听到其中一种。连续试听会从所选章节往下播放。</div>
<div class="note">画面是动态分镜，旁白与角色配音可直接试听。正式 CG 计划采用第一人称视角，避开关键文字，字幕和线索由游戏叠加。十段主镜头各约六秒，四段结局各约四秒。选项随时可点，无须等镜头结束。</div></div>
${sections}
<article id="end"><header><strong>终</strong><h2>四个结局</h2><button class="play" data-play="end">听结局</button></header>${finale}${footfalls}</article></main>
<script>
const tracks=${JSON.stringify(tracks)};
const get=id=>document.getElementById(id),jump=get("jump"),rate=get("rate"),statusEl=get("status"),toggle=get("toggle");
const audio=new Audio();let queue=[],active=null;
function stop(){audio.pause();queue=[];if(active)active.classList.remove("active");active=null;toggle.textContent="连续试听";statusEl.textContent="点任一句可单独听"}
function next(){
  if(active)active.classList.remove("active");
  active=queue.shift();
  if(!active){stop();return}
  const area=active.closest("article,.top");jump.value=area.id;
  statusEl.textContent=area.id==="top"?"封面":(area.querySelector("h2").textContent+" · "+active.querySelector("b").textContent);
  active.classList.add("active");const box=active.getBoundingClientRect();
  if(box.bottom>innerHeight-20||box.top<78)active.scrollIntoView({block:"center"});
  toggle.textContent="停止试听";audio.src=tracks[active.dataset.key];audio.playbackRate=Number(rate.value);
  audio.play().catch(e=>{if(e.name!=="AbortError"){stop();statusEl.textContent="未能播放，请点句子再试"}});
}
function play(list){stop();queue=list;next()}
audio.onended=next;rate.onchange=()=>audio.playbackRate=Number(rate.value);
jump.onchange=()=>{stop();get(jump.value).scrollIntoView({block:"start"})};
toggle.onclick=()=>{if(active){stop();return}const lines=[...document.querySelectorAll(".line:not(.variants .line)")];play(lines.slice(lines.indexOf(get(jump.value).querySelector(".line"))))};
document.querySelectorAll(".play").forEach(b=>b.onclick=()=>play([...get(b.dataset.play).querySelectorAll(".line:not(.variants .line)")]));
document.querySelectorAll(".line").forEach(b=>b.onclick=()=>b===active?stop():play([b]));
document.addEventListener("keydown",e=>{if(e.key==="Escape")stop()});
</script></html>`;
mkdirSync("output",{recursive:true});
writeFileSync("output/青槐中学-十幕审稿.html",html);
console.log({clips:Object.keys(tracks).length,first:times[0],mean:times.reduce((s,t)=>s+t)/times.length});
