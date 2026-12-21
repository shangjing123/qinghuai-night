export const VOICE_ROLES = ['narrator', 'chu', 'lu', 'lin', 'zhou'] as const;
export type VoiceRole = typeof VOICE_ROLES[number];
export type SpeechLine = { text: string; voice?: VoiceRole; url?: string; label?: string };
export const voiceNames = { narrator:'旁白 · 低沉男声', chu:'楚遥 · 冷静女声', lu:'陆川 · 急促男声', lin:'林念 · 迟疑轻声', zhou:'周既白 · 低哑男声' };
export function speechKey(voice: VoiceRole, text: string) {
  let hash = 14695981039346656037n;
  for (let i = 0, input = `${voice}|${text}`; i < input.length; i++) {
    hash ^= BigInt(input.charCodeAt(i));
    hash = BigInt.asUintN(64, hash * 1099511628211n);
  }
  return hash.toString(16).padStart(16, '0');
}
export const choiceSpeech = (index: number, text: string) => `${'ABCD'[index]}。${text}`;
export const aiChoiceSpeech = (index: number, text: string) => `我选${'ABCD'[index]}。${text}`;
export const ruleSpeech = (id: number, text: string) => `第${id}条。${text}`;
export const characterVoice = (index: number): VoiceRole => VOICE_ROLES[(index % 4) + 1];
