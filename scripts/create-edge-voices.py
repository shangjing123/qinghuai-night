"""Generate all built-in voice assets with the installed Edge TTS skill.

Existing valid clips are reused; the manifest changes only after the full batch succeeds.
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import json
import subprocess
import sys
import time
from mutagen.mp3 import MP3

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public/audio/edge-v1'
OUT.mkdir(parents=True, exist_ok=True)
night = '--night' in sys.argv
PLAN = json.loads((ROOT/'.tools/night-voices.json' if night else Path('/private/tmp/rules-speech-plan.json')).read_text())
PROFILES = json.loads((ROOT / 'scripts/edge-voice-profiles.json').read_text())

def create(clip):
    target = OUT / (clip['key'] + '.mp3')
    for attempt in range(4):
        try:
            if target.exists() and target.stat().st_size > 1000:
                duration = MP3(target).info.length
                if duration > .2:
                    return clip['key'], {'url':'/audio/edge-v1/'+target.name, 'duration':round(duration,3)}
            part = target.with_suffix('.part.mp3')
            request = {'text':clip['text'], 'voice':clip['voice'], 'output':str(part)}
            completed = subprocess.run([sys.executable, str(ROOT/'scripts/render-edge-clip.py')],input=json.dumps(request),text=True,capture_output=True,timeout=70)
            if completed.returncode:
                raise RuntimeError(completed.stderr[-700:])
            duration = MP3(part).info.length
            if duration < .2: raise RuntimeError('Empty speech clip')
            part.replace(target)
            return clip['key'], {'url':'/audio/edge-v1/'+target.name,'duration':round(duration,3)}
        except Exception as error:
            if attempt == 3: raise RuntimeError(f"{clip['key']}: {error}") from error
            time.sleep(2 ** (attempt + 1))

manifest = {}
with ThreadPoolExecutor(max_workers=3) as executor:
    futures = [executor.submit(create, clip) for clip in PLAN]
    for index, future in enumerate(as_completed(futures), 1):
        key, item = future.result()
        manifest[key] = item
        if index % 20 == 0 or index == len(PLAN):
            print(f'Edge TTS: {index}/{len(PLAN)}', flush=True)

(ROOT/('src/lib/night-voices.json' if night else 'src/lib/speech-manifest.json')).write_text(json.dumps(dict(sorted(manifest.items())),ensure_ascii=False,indent=2))
(ROOT/('docs/night-voice-cast.json' if night else 'docs/voice-cast.json')).write_text(json.dumps({
    'source':'Microsoft Edge neural TTS via installed edge-tts skill',
    'skill':'https://github.com/lisniuse/edge-tts/blob/main/SKILL.md',
    'voices':PROFILES, 'clips':len(manifest),
    'totalSeconds':round(sum(c['duration'] for c in manifest.values()),1)
},ensure_ascii=False,indent=2))
print(json.dumps({'clips':len(manifest),'bytes':sum(p.stat().st_size for p in OUT.glob('*.mp3'))}),flush=True)
