import { writeFileSync, mkdirSync } from 'node:fs';
import { beats, afterLock, endings, hook, gateLines, cast, aloneAtGate, clueVoices, memories, samples, recall, passage, otherEndings, type Friend } from '../src/lib/night-script';
import { speechKey, type VoiceRole } from '../src/lib/speech';
import prior from '../src/lib/previous-choices.json';
const plan = new Map<string, { key:string; text:string; voice:VoiceRole }>();
function add(text:string,voice:VoiceRole='narrator'){
  const key=speechKey(voice,text);
  if (plan.has(key) && plan.get(key)?.text!==text) throw Error('Duplicate key');
  plan.set(key,{key,text,voice});
}
add(hook);
for(const beat of prior){add(beat.good);add(beat.bad)}
add(aloneAtGate);
for(const text of [...Object.values(samples),...Object.values(otherEndings),passage.stairs,passage.sleep])add(text);
add(passage.lin,"lin");
for(const {line:[voice,text]} of Object.values(memories))add(text,voice);
for(const line of Object.values(recall))add(line,"chu");
Object.values(clueVoices).forEach(t=>add(t));
for(let mask=0;mask<16;mask++){
  const lost=(Object.keys(cast) as Friend[]).filter((_,i)=>mask&(1<<i));
  for(const [voice,text] of gateLines(lost))add(text,voice);
}
for (const [i,beat] of beats.entries()) {
  for(const text of [beat.cue,beat.rule,beat.question,...beat.choices,beat.good,beat.bad]) add(text);
  for (const [role,line] of beat.lines) add(line,role);
  const line=afterLock[i];
  if (line) add(line[1],line[0]);
}
for(const item of Object.values(endings)) add(item.text);
mkdirSync('.tools',{recursive:true});
writeFileSync('.tools/night-voices.json',JSON.stringify([...plan.values()]));
console.log(plan.size+' lines');
