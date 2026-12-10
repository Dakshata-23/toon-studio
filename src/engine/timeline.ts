import type { VoiceId } from '@diffusionstudio/vits-web';
import type { CharacterDef, ClipEffect, Project } from '../types';
import { babble, clipBuffer, envelopeOf, pitchShift, robotize, trimSilence } from './audio';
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
  pendingVoice?: boolean; // natural voice not generated yet; placeholder timing
}

export interface Timeline {
  segments: Segment[];
  sceneStarts: number[];
  total: number;
  missingSpeech: { text: string; voice: VoiceId }[];
}

export const ENTER_DUR = 0.7;
export const EXIT_DUR = 0.7;

export async function buildTimeline(p: Project): Promise<Timeline> {
  const segments: Segment[] = [];
  const sceneStarts: number[] = [];
  const missingSpeech: Timeline['missingSpeech'] = [];
  let t = 0;
  for (let si = 0; si < p.scenes.length; si++) {
    const scene = p.scenes[si];
    sceneStarts.push(t);
    if (scene.background === 'custom' && scene.customImageId) await loadImage(scene.customImageId);
    if (scene.lines.length === 0) {
      segments.push({ sceneIndex: si, lineIndex: -1, start: t, duration: 2, speechStart: 0, speechDur: 0, exitStart: 2 });
      t += 2;
      continue;
    }
    for (let li = 0; li < scene.lines.length; li++) {
      const line = scene.lines[li];
      const actor = scene.actors.find((a) => a.id === line.actorId);
      const ch = p.characters.find((c) => c.id === actor?.characterId);
      const pitch = ch?.voicePitch ?? 1;
      const text = line.text.trim();
      let audio: AudioBuffer | undefined;
      let tts: Segment['tts'];
      let pendingVoice = false;
      if (line.voice === 'clip' && line.clipId) {
        const raw = await clipBuffer(line.clipId);
        if (raw) audio = applyClipEffect(trimSilence(raw), line.clipEffect ?? 'cartoon', ch);
      }
      else if (text) {
        if ((line.voice === 'natural' || line.voice === 'cartoon') && ch) {
          const voice = naturalVoiceOf(ch);
          audio = await cachedSpeech(text, voice);
          if (!audio && !missingSpeech.some((m) => m.text === text && m.voice === voice)) missingSpeech.push({ text, voice });
          pendingVoice = !audio;
          if (audio && line.voice === 'cartoon') audio = pitchShift(audio, cartoonPitch(ch));
        }
        if (!audio) audio = babble(text, pitch);
        if (line.voice === 'tts' && ch) tts = { text, characterId: ch.id };
      }
      const entering = line.motion === 'enterLeft' || line.motion === 'enterRight';
      const exiting = line.motion === 'exitLeft' || line.motion === 'exitRight';
      const speechStart = entering ? 0.5 : 0.15;
      const speechDur = audio?.duration ?? 0;
      const exitStart = speechStart + speechDur + 0.1;
      const duration = Math.max(1, exitStart + (exiting ? EXIT_DUR : 0) + Math.max(0, line.pauseAfter));
      segments.push({
        sceneIndex: si, lineIndex: li, start: t, duration, speechStart, speechDur, exitStart,
        audio, env: audio ? envelopeOf(audio) : undefined, tts, pendingVoice,
      });
      t += duration;
    }
  }
  return { segments, sceneStarts, total: t, missingSpeech };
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
