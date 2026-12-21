"""Generate cached, distinct character voices for every built-in dialogue and choice."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed
import hashlib
import json
import subprocess
import wave

ROOT=Path(__file__).resolve().parent.parent
WORK=Path('/private/tmp/rules-audio-work/cast')
WORK.mkdir(parents=True,exist_ok=True)
OUT=ROOT/'public/audio/voices'
OUT.mkdir(parents=True,exist_ok=True)
VOICES={
 'narrator':('Reed (中文（中国大陆）)',138),
 'chu':('Tingting',157),
 'lu':('Eddy (中文（中国大陆）)',187),
 'lin':('Shelley (中文（中国大陆）)',133),
 'zhou':('Rocko (中文（中国大陆）)',158),
}
plan=json.loads(Path('/private/tmp/rules-speech-plan.json').read_text())
manifest={}
def create(clip):
 key=clip['key'];voice,rate=VOICES[clip['voice']]
 aiff=WORK/(key+'.aiff');wav=WORK/(key+'.wav');m4a=OUT/(key+'.m4a')
 if not aiff.exists():
  subprocess.run(['/usr/bin/say','-v',voice,'-r',str(rate),'-o',str(aiff),clip['text']],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
 subprocess.run(['/usr/bin/afconvert',str(aiff),str(wav),'-f','WAVE','-d','LEI16@24000','-c','1'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
 with wave.open(str(wav),'rb')as reader:duration=round(reader.getnframes()/reader.getframerate(),3)
 if duration<.15:raise RuntimeError('Silent/empty clip '+key)
 if not m4a.exists() or m4a.stat().st_size<1000:
  subprocess.run(['/usr/bin/afconvert',str(wav),str(m4a),'-f','m4af','-d','aac','-b','64000'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
 return key,{'url':'/audio/voices/'+key+'.m4a','duration':duration}
with ThreadPoolExecutor(max_workers=3)as executor:
 futures=[executor.submit(create,clip)for clip in plan]
 for index,future in enumerate(as_completed(futures),1):
  key,item=future.result();manifest[key]=item
  if index%25==0:print(f'Voices: {index}/{len(plan)}',flush=True)
(ROOT/'src/lib/speech-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
(ROOT/'docs/voice-cast.json').write_text(json.dumps({'source':'macOS built-in speech synthesis, pre-rendered locally','voices':VOICES,'clips':len(manifest),'totalSeconds':round(sum(x['duration']for x in manifest.values()),1)},ensure_ascii=False,indent=2))
print(json.dumps({'clips':len(manifest),'bytes':sum(p.stat().st_size for p in OUT.glob('*.m4a'))}),flush=True)
