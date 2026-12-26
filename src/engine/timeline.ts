import type { VoiceId } from '@diffusionstudio/vits-web';
import type { CharacterDef, ClipEffect, Project } from '../types';
import { babble, clipBuffer, envelopeOf, ghostify, pitchShift, robotize, sfxBuffer, trimSilence } from './audio';
import { DEFAULT_MODEL, cachedEleven, stripTags, type ElevenJob } from './eleven';
import { loadImage } from './backgrounds';
import { cachedSpeech, cartoonPitch, naturalVoiceOf } from './voices';

export interface Segment {
  sceneIndex: number;
  lineIndex: number; // -1 = scene without lines
  start: number;
  duration: number;
  speechStart: number; // offset inside the segment
  speechDur: number;
  exitStart: number; // offset where exit motion begins
  audio?: AudioBuffer;
  env?: Float32Array;
  tts?: { text: string; characterId: string }; // browser voice: spoken live in preview
  pendingVoice?: boolean; // voice not generated yet; placeholder timing
  sfx?: AudioBuffer;
}

export interface Ambience { start: number; end: number; buf: AudioBuffer; volume: number }

export interface Timeline {
  segments: Segment[];
  sceneStarts: number[];
  total: number;
  missingSpeech: { text: string; voice: VoiceId }[];
  missingEleven: (ElevenJob & { characterId: string })[];
  ambience: Ambience[];
}

export const ENTER_DUR = 0.7;
export const EXIT_DUR = 0.7;

export async function buildTimeline(p: Project): Promise<Timeline> {
  const segments: Segment[] = [];
  const sceneStarts: number[] = [];
  const missingSpeech: Timeline['missingSpeech'] = [];
  const missingEleven: Timeline['missingEleven'] = [];
  const ambience: Ambience[] = [];
  const model = p.elevenModel ?? DEFAULT_MODEL;
  // Decode every sound in parallel up front; one by one takes several seconds
  const names = new Set<string>();
  for (const sc of p.scenes) { if (sc.ambience) names.add(sc.ambience); if (sc.startSfx) names.add(sc.startSfx); for (const l of sc.lines) if (l.sfx) names.add(l.sfx); }
  const pictures = p.characters.flatMap((c) => (c.items ?? []).map((i) => i.assetId));
  await Promise.all([...[...names].map(sfxBuffer), ...pictures.map(loadImage)]);
  let t = 0;
  for (let si = 0; si < p.scenes.length; si++) {
    const scene = p.scenes[si];
    sceneStarts.push(t);
    const imageKey = scene.customImageId ?? scene.imageUrl;
    if (scene.background === 'custom' && imageKey) await loadImage(imageKey);
    const amb = scene.ambience ? await sfxBuffer(scene.ambience) : null;
    const startSfx = scene.startSfx ? (await sfxBuffer(scene.startSfx)) ?? undefined : undefined;
    if (scene.lines.length === 0) {
      const d = scene.holdSec ?? 2;
      segments.push({ sceneIndex: si, lineIndex: -1, start: t, duration: d, speechStart: 0, speechDur: 0, exitStart: d, sfx: startSfx });
      if (amb) ambience.push({ start: t, end: t + d, buf: amb, volume: scene.ambienceVolume ?? 0.35 });
      t += d;
      continue;
    }
    for (let li = 0; li < scene.lines.length; li++) {
      const line = scene.lines[li];
      const actor = scene.actors.find((a) => a.id === line.actorId);
      const ch = p.characters.find((c) => c.id === actor?.characterId);
      const pitch = ch?.voicePitch ?? 1;
      const text = line.text.trim();
      const plain = stripTags(text);
      let audio: AudioBuffer | undefined;
      let tts: Segment['tts'];
      let pendingVoice = false;
      if (line.voice === 'clip' && line.clipId) {
        const raw = await clipBuffer(line.clipId);
        if (raw) audio = applyClipEffect(trimSilence(raw), line.clipEffect ?? 'cartoon', ch);
      }
      else if (plain) {
        if (line.voice === 'eleven' && ch) {
          const job = { text, voiceId: ch.elevenVoiceId ?? '', model };
          audio = job.voiceId ? await cachedEleven(job) : undefined;
          if (!audio && !missingEleven.some((m) => m.text === text && m.characterId === ch.id)) missingEleven.push({ ...job, characterId: ch.id });
          pendingVoice = !audio;
        }
        if ((line.voice === 'natural' || line.voice === 'cartoon') && ch) {
          const voice = naturalVoiceOf(ch);
          audio = await cachedSpeech(plain, voice);
          if (!audio && !missingSpeech.some((m) => m.text === plain && m.voice === voice)) missingSpeech.push({ text: plain, voice });
          pendingVoice = !audio;
          if (audio && line.voice === 'cartoon') audio = pitchShift(audio, cartoonPitch(ch));
        }
        if (!audio) audio = babble(plain, pitch);
        // ElevenLabs line not generated yet: preview speaks the real words with a device voice
        if ((line.voice === 'tts' || (line.voice === 'eleven' && pendingVoice)) && ch) tts = { text: plain, characterId: ch.id };
      }
      if (audio && ch?.kind === 'ghost' && !pendingVoice) audio = ghostify(audio);
      const sfx = line.sfx ? (await sfxBuffer(line.sfx)) ?? undefined : li === 0 ? startSfx : undefined;
      const entering = line.motion === 'enterLeft' || line.motion === 'enterRight';
      const exiting = line.motion === 'exitLeft' || line.motion === 'exitRight' || line.motion === 'vanish';
      const speechStart = entering ? 0.5 : 0.15;
      const speechDur = audio?.duration ?? 0;
      const exitStart = speechStart + speechDur + 0.1;
      const duration = Math.max(1, exitStart + (exiting ? EXIT_DUR : 0) + Math.max(0, line.pauseAfter));
      segments.push({
        sceneIndex: si, lineIndex: li, start: t, duration, speechStart, speechDur, exitStart,
        audio, env: audio ? envelopeOf(audio) : undefined, tts, pendingVoice, sfx,
      });
      t += duration;
    }
    if (amb) ambience.push({ start: sceneStarts[si], end: t, buf: amb, volume: scene.ambienceVolume ?? 0.35 });
  }
  return { segments, sceneStarts, total: t, missingSpeech, missingEleven, ambience };
}

export function applyClipEffect(buf: AudioBuffer, effect: ClipEffect, ch?: CharacterDef): AudioBuffer {
  switch (effect) {
    case 'cartoon': return pitchShift(buf, ch ? cartoonPitch(ch) : 1.3);
    case 'high': return pitchShift(buf, 1.7);
    case 'deep': return pitchShift(buf, 0.72);
    case 'robot': return robotize(buf);
    default: return buf;
  }
}

export function segmentAt(tl: Timeline, t: number): Segment | undefined {
  const s = tl.segments;
  if (!s.length) return undefined;
  let lo = 0, hi = s.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (s[mid].start <= t) lo = mid; else hi = mid - 1;
  }
  return s[lo];
}
