import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { nightView, stepNight, firstNight, type NightState } from "../src/lib/night";
import { afterLock, beats, endings, hook, gateLines, cast, aloneAtGate, clueVoices, memories, passage, recall, samples, otherEndings, type Friend } from "../src/lib/night-script";
import { speechKey, type VoiceRole } from "../src/lib/speech";
import {reviewRules} from "../src/lib/rule-notes";
import prior from "../src/lib/previous-choices.json";
import manifest from "../src/lib/night-voices.json";

test("固定十幕的每一种选择组合都能走完，失踪者不会再次发言",()=>{
  let reaches = 0;
  const all = new Set();
  function visit(state:NightState){
    const n = state.choices.length;
    const view = nightView("test",2*n,state);
    if(view.ending) {
      assert.equal(n,10);
      assert.equal(view.log.filter(item=>item.truth).length,10);
      assert.equal(view.ink, state.choices.filter((c,i)=>c!==beats[i].safe).length);
      all.add(view.ending.title);
      reaches++;
      return;
    }
    assert.equal(view.log.length,n);
    assert.equal(view.phase,"choose");
    assert.ok(!("safe" in view.scene));
    const lost=view.team.filter(t=>t.lost).map(t=>t.voice);
    for(const line of view.scene.lines) assert.ok(!lost.includes(line.voice));
    for(let option=0; option<view.scene.options.length;option++){
      const result = stepNight(state,{type:"answer",option});
      const reveal=nightView("test",2*n+1,result).log[n];
      assert.ok(!reveal.action || !lost.includes(reveal.action.voice));
      assert.equal(reveal.truth,undefined);
      assert.equal(reveal.result,option===beats[n].safe?beats[n].good:beats[n].bad);
      visit(stepNight(result,{type:"continue"}));
    }
  }
  visit(firstNight());
  assert.equal(reaches,26244);
  assert.deepEqual(all,new Set(Object.values(endings).map(x=>x.title)));
});
test("没有重置、跳题、改票或提前发放真相",()=>{
  let s=firstNight();
  for(const [i,b] of beats.entries()) {
    const serialized=JSON.stringify(nightView("test",i*2,s));
    for (const secret of [b.bad,b.good,b.truth,afterLock[i]?.[1],beats[i+1]?.cue].filter(Boolean)) assert.ok(!serialized.includes(secret!));
    for(const type of ["reset","continue","reveal","restart","ai"]) assert.throws(()=>stepNight(s,{type}));
    for(const option of [-1,0.5,undefined,b.choices.length]) assert.throws(()=>stepNight(s,{type:"answer",option}));
    s=stepNight(s,{type:"answer",option:b.safe});
    assert.throws(()=>stepNight(s,{type:"answer",option:0}));
    s=stepNight(s,{type:"continue"});
  }
  assert.equal(nightView("test",20,s).ending,endings.together);
  assert.throws(()=>stepNight(s,{type:"continue"}));
  assert.throws(()=>stepNight(s,{type:"answer",option:0}));
});
test("每条台词、选项、分支与结局都有对应的成品音轨",()=>{
  const clips:Record<string,{url:string;duration:number}>=manifest;
  const found = new Set<string>();
  const check=(text:string,voice:VoiceRole="narrator")=>{
    const key=speechKey(voice,text);
    found.add(key);
    assert.ok(clips[key]?.duration>.2 && statSync("public"+clips[key].url).size>1000,text);
  };
  check(hook);
  check(aloneAtGate);
  for(const beat of prior){ check(beat.good);check(beat.bad); }
  for(const line of [...Object.values(samples),...Object.values(otherEndings),passage.stairs,passage.sleep])check(line);
  check(passage.lin,"lin");
  for(const {line:[voice,text]} of Object.values(memories))check(text,voice);
  for(const line of Object.values(recall))check(line,"chu");
  for (const line of Object.values(clueVoices)) check(line);
  for(let mask=0;mask<16;mask++){
    const lost=(Object.keys(cast) as Friend[]).filter((_,i)=>mask&(1<<i));
    const gate=gateLines(lost);
    assert.equal(gate.length,Math.min(4-lost.length,2));
    for(const [voice,text] of gate) {
      assert.ok(!lost.includes(voice));check(text,voice);
    }
  }
  beats.forEach((b,i)=>{
    for(const t of [b.cue,b.rule,b.question,...b.choices,b.good,b.bad]) check(t);
    for(const line of [...b.lines,afterLock[i]]) if(line) check(line[1],line[0]);
  });
  for(const ending of Object.values(endings)) check(ending.text);
  assert.equal(found.size,Object.keys(clips).length);
});

test("旧版存档自动纳入图鉴，五个周目四种结局去重，旧记录不丢失",()=>{
  const answer=beats.map(b=>b.safe);
  let s:NightState={choices:answer,phase:"ended"};
  let view=nightView("test",20,s);
  assert.equal(view.collected,1);
  assert.deepEqual(view.collection.filter(e=>e.unlocked).map(e=>e.code),["together"]);
  for(const [r,bad] of [[1],[0],[9],[]].entries()){
    const prev=s;
    s=stepNight(s,{type:"new-run"});
    view=nightView("test",0,s);
    assert.equal(view.run,r+2);
    assert.equal(view.ink,0);
    assert.equal(view.log.length,0);
    assert.equal(prev.choices.length,10);
    assert.equal(view.team.filter(t=>t.lost).length,0);
    assert.throws(()=>stepNight(s,{type:"new-run"}));
    for(const [n,b] of beats.entries()){
      s=stepNight(s,{type:"answer",option:bad.includes(n)?(b.safe+1)%b.choices.length:b.safe});
      assert.throws(()=>stepNight(s,{type:"new-run"}));
      s=stepNight(s,{type:"continue"});
    }
    view=nightView("test",0,s);
    assert.equal(view.collected,Math.min(4,r+2));
    assert.equal(view.collection.flatMap(e=>e.runs).length,r+2);
  }
  assert.equal(view.collection[0].runs.length,2);
});

const route=beats.map(b=>b.safe);
function playView(errors:number[],count=10){
  const choices=route.map((v,i)=>errors.includes(i)?(v+1)%beats[i].choices.length:v).slice(0,count);
  return nightView("new",count*2,{...firstNight(),choices,phase:count===10?"ended":"choose"});
}
test("第七幕的录音与第一幕共用同一声回答，目击者按玩家行动说话",()=>{
  const silent=playView([],6),answered=playView([0],6);
  assert.equal(silent.log[0].response,null);
  assert.equal(silent.scene.recording?.player,answered.log[0].response);
  assert.equal(silent.scene.recording?.witness.text,recall.silent);
  assert.equal(answered.scene.recording?.witness.text,recall.answered);
  assert.deepEqual(playView([],3).log.map(e=>e.bridge),[[],[],[]]);
  assert.equal(playView([],4).log[3].bridge[1].text,passage.lin);
  assert.equal(playView([],8).log[7].bridge[0].text,passage.sleep);
});
test("四种结局内按同行人数收尾，四人全散也能存进第六个人",()=>{
  for(const [lost,text] of [[[1,4],otherEndings.missingTwo],[[1,4,6],otherEndings.threeLost],[[1,4,6,8],otherEndings.allLost],[[1,4,6,8,9],otherEndings.aloneReplaced]] as const){
    const view=playView([...lost]);
    assert.equal(view.ending?.text,text);
    assert.equal(view.collection.find(e=>e.unlocked)?.unlocked?.text,text);
    assert.equal(view.collection.length,4);
    assert.equal(view.collected,1);
  }
  assert.equal(playView([1,4,6,8],9).scene.silence,aloneAtGate);
});
test("判断与动作分开计分。存疑单列，复盘改标不会冒充早期发现",()=>{
  const view=playView([]);
  const notes={0:{verdict:"不可信",beforeChoice:true},1:{verdict:"不可信",beforeChoice:true},2:{verdict:"存疑"},3:{verdict:"可信"}} as const;
  const a=reviewRules(view.log,notes);
  assert.deepEqual([a.marked,a.correct,a.exposed,a.unsure,a.mistakes],[4,2,1,1,1]);
  assert.match(a.comment,/第二幕/);
  assert.doesNotMatch(reviewRules(view.log,{1:{verdict:"不可信",beforeChoice:false}}).comment,/第二幕/);
  assert.equal(view.ending?.title,"五碗豆浆");
});
test("旧版已落笔的记录保留原文，接续章节和新周目使用新版剧本",()=>{
  const prev:NightState={choices:route.slice(0,5),phase:"choose"};
  const resumed=stepNight(prev,{type:"answer",option:2});
  const g=nightView("old",11,resumed);
  assert.equal(g.log[4].choice,prior[4].choices[0]);
  assert.equal(g.log[5].choice,beats[5].choices[2]);
  assert.deepEqual(prior.map(b=>b.safe),route);
});

test("走散的队友在后续动作和复盘中留下不同对白",()=>{
  for(const [n,m] of Object.entries(memories)){
    const trigger=beats.findIndex(b=>b.loss===m.missing);
    assert.ok(trigger>=0&&trigger<Number(n));
    assert.equal(playView([trigger]).log[+n].action?.text,m.line[1]);
    assert.equal(playView([]).log[+n].action?.text,afterLock[+n]?.[1]);
  }
  assert.deepEqual(beats.map(b=>b.loss),prior.map(b=>b.loss));
});
