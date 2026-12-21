import {writeFileSync} from 'node:fs';
import {builtin} from '../src/lib/builtin';
import {speechKey,characterVoice,aiChoiceSpeech,choiceSpeech,ruleSpeech,type VoiceRole} from '../src/lib/speech';
const clips = new Map<string,{key:string;voice:VoiceRole;text:string}>();
function add(text:string,voice:VoiceRole='narrator') {const key=speechKey(voice,text);if(clips.has(key)&&clips.get(key)!.text!==text)throw Error('Hash collision');clips.set(key,{key,voice,text});}
add(builtin.intro);add(builtin.ending);
for(const r of builtin.rules)add(ruleSpeech(r.id,r.text));
for(const [i,c]of builtin.characters.entries()){add(`${c.name}。${c.persona}`,characterVoice(i));for(const death of c.deathLines)add(death);}
for(const scene of builtin.scenes)for(const r of scene.rounds){
  add(r.narrative);add(r.question);add(r.evidence);add(r.deathText);
  for(const [i,text]of r.options.entries()){add(choiceSpeech(i,text));for(let c=0;c<4;c++)add(aiChoiceSpeech(i,text),characterVoice(c));}
  for(const [i,c]of builtin.characters.entries())add(r.dialogues[c.id],characterVoice(i));
}
for(const text of ['以下是你能够辨认的六条守则。文字不等于真相。','轮到你了。请听清问题和四个选项。','你暂时安全了。','你们必须一起离开这里。记住他们的声音。','选择已经锁定。现在，看看每个人的命运。'])add(text);
writeFileSync('/private/tmp/rules-speech-plan.json',JSON.stringify([...clips.values()]));
console.log(`Planned ${clips.size} unique voice clips.`);
