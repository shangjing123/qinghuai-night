"""Render one clip using the installed, user-selected Edge TTS skill."""
import asyncio
import importlib.util
import json
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
SKILL = Path(os.environ.get('EDGE_TTS_SKILL') or str(Path.home() / '.codex/skills/edge-tts/scripts/edge_tts_synthesizer.py'))
PROFILES = json.loads((ROOT / 'scripts/edge-voice-profiles.json').read_text())

def main():
    request = json.load(sys.stdin)
    text, role = request['text'], request.get('voice', 'narrator')
    if not isinstance(text, str) or not text.strip() or len(text) > 2400 or role not in PROFILES:
        raise ValueError('Invalid speech request')
    output = Path(request['output'])
    output.parent.mkdir(parents=True, exist_ok=True)
    spec = importlib.util.spec_from_file_location('installed_edge_tts_skill', SKILL)
    if spec is None or spec.loader is None:
        raise RuntimeError('Install the Edge TTS skill first')
    skill = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(skill)
    if request.get('metadata'):
        base = skill.edge_tts.Communicate
        class TimedCommunicate(base):
            async def save(self, audio_fname, metadata_fname=None):
                await super().save(audio_fname, request['metadata'])
        skill.edge_tts.Communicate = TimedCommunicate
    profile = PROFILES[role]
    # Read student IDs digit by digit. The two diegetic roll-call samples use
    # distinct actors, with the same player clip reused in the classroom.
    if text in ('到。','到！') and role=='narrator':
        profile = {**profile, 'voice':'zh-CN-YunxiaNeural' if text=='到。' else 'zh-CN-YunjianNeural', 'rate':'-4%' if text=='到。' else '+10%'}
    text = text.replace('0006','零零零六').replace('0017','零零一七')
    asyncio.run(skill.synthesize_text(text, str(output), **profile))
    from mutagen.mp3 import MP3
    if MP3(output).info.length < .2:
        raise RuntimeError('Empty speech output')

if __name__ == '__main__':
    main()
