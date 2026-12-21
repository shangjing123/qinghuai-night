import { beats, cast, endings, afterLock, gateLines, aloneAtGate, clueVoices, memories, passage, recall, samples, otherEndings, type Friend, type Line } from "./night-script";
import prior from "./previous-choices.json";
import { GameError } from "./engine";

// Prior releases wrote only choices and phase. A completed first run counts immediately.
export type NightState = { choices: number[]; phase: "choose" | "result" | "ended"; records?: number[][]; legacyThrough?:number };
export function firstNight(): NightState { return { choices: [], phase: "choose", legacyThrough:0 }; }
export function stepNight(state: NightState, action: { type: string; option?: number }): NightState {
  const { phase, choices } = state;
  const n = choices.length;
  if (phase === "ended" && n === beats.length && action.type === "new-run") {
    return { ...firstNight(), records: [...(state.records ?? []), choices.slice()] };
  }
  if (phase === "choose" && action.type === "answer") {
    const i = action.option;
    if (i === undefined || !Number.isInteger(i) || !beats[n]?.choices[i]) throw new GameError("请选一个画面中的动作。");
    return { ...state, legacyThrough:state.legacyThrough??n, choices: [...choices, i], phase: "result" };
  }
  if (phase === "result" && action.type === "continue") {
    return { ...state, phase: n === beats.length ? "ended" : "choose" };
  }
  throw new GameError("这一页已经写下，无法更改。");
}
function spoken([voice, text]: Line) { return { voice, name: cast[voice], text }; }

const hints = {
  together:"五个人出门，空证上干干净净。",
  missing:"少了一双筷子，墨痕还不到三道。",
  echo:"有人跟着你。试着带着墨痕，把所有人带出去。",
  replaced:"校门口，有人比你先办好了离校手续。",
};
type EndingKey = keyof typeof endings;
function outcome(choices:number[]) {
  let ink=0;
  const lost:Friend[]=[];
  choices.forEach((i,n)=>{
    const b=beats[n];
    if (i!==b.safe) {
      ink++;
      if (b.loss) lost.push(b.loss);
    }
  });
  const last=beats.length-1;
  const key: EndingKey | null=choices.length!==beats.length ? null
    : choices[last]!==beats[last].safe ? "replaced"
    : ink>=3 || (ink>0 && !lost.length) ? "echo"
    : lost.length ? "missing" : "together";
  return {ink,lost,key};
}
export function endingFor(key:EndingKey,missing:number){
  const base=endings[key];
  const variant=key==="echo" ? (missing===4?otherEndings.allLost:missing===3?otherEndings.threeLost:null)
    :key==="missing"&&missing===2?otherEndings.missingTwo
    :key==="replaced"&&missing===4?otherEndings.aloneReplaced:null;
  return variant ? {...base,text:variant}:base;
}
const evidence = {
  1:{ label:"透光验封条", link:0, kind:"seal", finding:clueVoices.seal },
  4:{ label:"核对餐票", link:3, kind:"tray", finding:clueVoices.tray },
  7:{ label:"拓印收据", link:5, kind:"bed", finding:clueVoices.bed },
  8:{ label:"擦去镜雾", link:7, kind:"bell", finding:clueVoices.bell },
  6:{ label:"比对声纹", link:1, kind:"echo", finding:clueVoices.echo },
  9:{ label:"翻看证件", link:0, kind:"photo", finding:clueVoices.photo },
} as const;
export function nightView(id: string, version: number, state: NightState) {
  const { choices, phase, records=[] } = state;
  const round = phase === "choose" ? choices.length : choices.length - 1;
  const { time, place, title, cue, rule, lines, question, choices: options } = beats[round];
  const {ink,lost,key}=outcome(choices);
  const log = choices.map((i, n) => {
    // Do not attribute rewritten actions to somebody who played the earlier release.
    const legacy=n<(state.legacyThrough??choices.length);
    const beat = legacy ? prior[n] : beats[n];
    const wrong = i !== beat.safe;
    const memory=memories[n];
    const action = legacy ? null : memory && lost.includes(memory.missing) ? memory.line : afterLock[n];
    const bridge = n===3 ? [{text:passage.stairs},spoken(["lin",passage.lin])]
      : n===7 ? [{text:passage.sleep}] : [];
    const response = n===0 && wrong ? samples.you : null;
    return {
      legacy,bridge,response,title: beat.title, rule: beat.rule, choice: beat.choices[i], wrong, cue:beat.cue,
      result: wrong ? beat.bad : beat.good, action: action ? spoken(action) : null,
      loss: wrong && beats[n].loss ? cast[beats[n].loss!] : null,
      ...(phase === "ended" ? { truth: beat.truth, kind: beat.kind, safeChoice: beat.choices[beat.safe] } : {}),
    };
  });
  const team = (Object.keys(cast) as Friend[]).map(voice => ({voice,name:cast[voice],lost:lost.includes(voice)}));
  const ending = phase==="ended" && key ? endingFor(key,lost.length) : null;
  const history = (ending ? [...records,choices] : records).map((moves,i)=>{
    const result = outcome(moves);
    return {run:i+1, text:endingFor(result.key!,result.lost.length).text, key:result.key!, ink:result.ink, missing:result.lost.map(f=>cast[f])};
  });
  const collection=(Object.keys(hints) as EndingKey[]).map(code=>{
    const runs=history.filter(h=>h.key===code);
    return {code, hint:hints[code], unlocked:runs.length ? endingFor(code,runs[runs.length-1].missing.length) : null, runs};
  });
  const final = round===beats.length-1;
  const evidenceHere=evidence[round as keyof typeof evidence] ?? null;
  return {
    edition: "night" as const, id, version, phase, round, total: beats.length, team, ink, log, ending,
    run:records.length+1, collection, collected:collection.filter(e=>e.unlocked).length,
    scene: { time, place, title, cue, rule, question, options,
      recording:round===6?{answered:choices[0]===0,player:samples.you,bunk:samples.bunk,
        witness:spoken(["chu",choices[0]===0?recall.answered:recall.silent])}:null,
      lines: (final ? gateLines(lost) : lines).map(spoken),
      silence: final && lost.length===team.length ? aloneAtGate : null, evidence:evidenceHere },
  };
}
export type NightView = ReturnType<typeof nightView>;
