import type { VoiceId } from '@diffusionstudio/vits-web';
import type { CharacterDef, Gender } from '../types';
import { getBlob, putBlob } from '../store';
import { audioCtx } from './audio';

export const NATURAL_VOICES: { id: VoiceId; label: string; gender: Gender }[] = [
  { id: 'en_US-hfc_female-medium', label: 'Hannah (US)', gender: 'female' },
  { id: 'en_US-amy-medium', label: 'Amy (US)', gender: 'female' },
  { id: 'en_US-kristin-medium', label: 'Kristin (US)', gender: 'female' },
  { id: 'en_GB-jenny_dioco-medium', label: 'Jenny (UK)', gender: 'female' },
  { id: 'en_US-hfc_male-medium', label: 'Henry (US)', gender: 'male' },
  { id: 'en_US-ryan-medium', label: 'Ryan (US)', gender: 'male' },
  { id: 'en_US-joe-medium', label: 'Joe (US)', gender: 'male' },
  { id: 'en_GB-alan-medium', label: 'Alan (UK)', gender: 'male' },
];

export const genderOf = (ch: CharacterDef): Gender => ch.gender ?? (ch.voicePitch >= 1.1 ? 'female' : 'male');

export function naturalVoiceOf(ch: CharacterDef): VoiceId {
  const g = genderOf(ch);
  const v = NATURAL_VOICES.find((x) => x.id === ch.naturalVoice);
  return v ? v.id : NATURAL_VOICES.find((x) => x.gender === g)!.id;
}

// ---- generated speech cache + background queue ----

export interface VoiceStatus { pending: number; generated: number; busy?: string; download?: number; error?: string }
export const voiceStatus: VoiceStatus = { pending: 0, generated: 0 };
const listeners = new Set<() => void>();
export const onVoiceChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
const notify = () => listeners.forEach((fn) => fn());

const mem = new Map<string, AudioBuffer>();
const keyOf = (text: string, voice: string) => 'speech:' + voice + ':' + text.trim();

// Returns the generated speech if it already exists (memory or IndexedDB)
export async function cachedSpeech(text: string, voice: VoiceId): Promise<AudioBuffer | undefined> {
  const key = keyOf(text, voice);
  const hit = mem.get(key);
  if (hit) return hit;
  const blob = await getBlob(key);
  if (!blob) return undefined;
  const buf = await audioCtx().decodeAudioData(await blob.arrayBuffer()).catch(() => undefined);
  if (buf) mem.set(key, buf);
  return buf;
}

// The speech engine never frees its model memory, so it runs in a worker that is replaced every few lines
const LINES_PER_WORKER = 15;
let worker: Worker | null = null;
let workerJobs = 0;

function freshWorker(): Worker {
  if (!worker || workerJobs >= LINES_PER_WORKER) {
    worker?.terminate();
    worker = new Worker(new URL('./ttsWorker.ts', import.meta.url), { type: 'module' });
    workerJobs = 0;
  }
  workerJobs++;
  return worker;
}

function killWorker() {
  worker?.terminate();
  worker = null;
}

function generate(text: string, voiceId: VoiceId, onProgress: (k?: number) => void): Promise<Blob> {
  const w = freshWorker();
  return new Promise((resolve, reject) => {
    w.onmessage = (e) => {
      const d = e.data;
      if (d.type === 'progress') onProgress(d.total ? d.loaded / d.total : undefined);
      else if (d.type === 'done') resolve(d.blob);
      else reject(new Error(d.message));
    };
    w.onerror = (e) => reject(new Error(e.message || 'worker crashed'));
    w.postMessage({ text, voiceId });
  });
}

let wanted: { text: string; voice: VoiceId }[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let running = false;

// Replaces the list of lines still waiting for speech; generation starts once typing pauses
export function requestSpeech(list: { text: string; voice: VoiceId }[]) {
  wanted = list;
  voiceStatus.pending = list.length;
  notify();
  clearTimeout(timer);
  if (list.length) timer = setTimeout(runQueue, 900);
}

async function runQueue() {
  if (running) return;
  running = true;
  while (wanted.length) {
    const job = wanted.shift()!;
    const key = keyOf(job.text, job.voice);
    if (mem.has(key)) continue;
    voiceStatus.busy = job.text;
    voiceStatus.error = undefined;
    notify();
    try {
      const progress = (k?: number) => { voiceStatus.download = k; notify(); };
      let wav: Blob;
      try {
        wav = await generate(job.text, job.voice, progress);
      } catch {
        killWorker(); // retry once on a fresh worker
        wav = await generate(job.text, job.voice, progress);
      }
      voiceStatus.download = undefined;
      await putBlob(key, wav);
      const buf = await audioCtx().decodeAudioData(await wav.arrayBuffer());
      mem.set(key, buf);
      voiceStatus.generated++;
    } catch (e) {
      killWorker();
      voiceStatus.download = undefined;
      voiceStatus.error = 'Voice generation failed: ' + (e as Error).message;
    }
    voiceStatus.pending = wanted.length;
    voiceStatus.busy = undefined;
    notify();
  }
  running = false;
}

// ---- browser speech (preview only, any language the OS has) ----

const FEMALE = /female|woman|zira|kalpana|swara|heera|neerja|aria|jenny|samantha|susan|hazel|catherine|google uk english female|google हिन्दी|lekha|veena|sonia|libby|natasha|karen|moira|tessa|fiona/i;
const MALE = /\bmale\b|man\b|david|mark|hemant|madhur|ravi|prabhat|guy|george|james|daniel|rishi|alex|fred|thomas|google uk english male|ryan|william/i;

export function pickBrowserVoice(text: string, gender: Gender): SpeechSynthesisVoice | undefined {
  if (!('speechSynthesis' in window)) return undefined;
  const all = speechSynthesis.getVoices();
  const hindi = /[ऀ-ॿ]/.test(text);
  const langOk = (v: SpeechSynthesisVoice) => (hindi ? v.lang.startsWith('hi') : v.lang.startsWith('en'));
  const pool = all.filter(langOk).sort((a, b) => Number(b.lang === 'en-IN') - Number(a.lang === 'en-IN'));
  const re = gender === 'female' ? FEMALE : MALE;
  const other = gender === 'female' ? MALE : FEMALE;
  return pool.find((v) => re.test(v.name) && !(gender === 'male' && FEMALE.test(v.name)))
    ?? pool.find((v) => !other.test(v.name))
    ?? pool[0];
}

export function speakBrowser(text: string, ch: CharacterDef, onEnd: () => void): SpeechSynthesisUtterance | undefined {
  if (!('speechSynthesis' in window)) { onEnd(); return undefined; }
  const u = new SpeechSynthesisUtterance(text);
  const g = genderOf(ch);
  const v = pickBrowserVoice(text, g);
  if (v) { u.voice = v; u.lang = v.lang; }
  // Nudge pitch so two same-gender characters still sound different
  u.pitch = Math.max(0.5, Math.min(1.6, 1 + (ch.voicePitch - (g === 'female' ? 1.25 : 0.9)) * 0.8));
  // No male voice for this language (e.g. only Google हिन्दी): lower the pitch so men sound male
  if (g === 'male' && v && !MALE.test(v.name)) u.pitch = Math.max(0.1, 0.55 - (0.9 - ch.voicePitch) * 0.4);
  u.rate = 1;
  u.onend = onEnd;
  u.onerror = onEnd;
  speechSynthesis.speak(u);
  return u;
}

// Pitch factor for the cartoon voice; the Cast pitch slider (0.5–1.9) shifts it per character
export const cartoonPitch = (ch: CharacterDef) => Math.max(0.6, Math.min(2, 1.2 + (ch.voicePitch - 1)));
