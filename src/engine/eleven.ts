import type { CharacterDef } from '../types';
import { getBlob, putBlob } from '../store';
import { audioCtx } from './audio';

// All calls go through the dev server relay (vite.config.ts), which adds the API key
const API = '/api/eleven';
const KEY_STORE = 'toonstudio.elevenKey';

// The user's own key, saved only in this browser (Settings); sent to the local relay with each call
export const getUserKey = () => localStorage.getItem(KEY_STORE) ?? '';
export function setUserKey(k: string) {
  if (k) localStorage.setItem(KEY_STORE, k.trim()); else localStorage.removeItem(KEY_STORE);
  voicesCache = null;
}
const auth = (): Record<string, string> => (getUserKey() ? { 'x-eleven-key': getUserKey() } : {});
export const DEFAULT_MODEL = 'eleven_v3';
export const FALLBACK_MODEL = 'eleven_multilingual_v2';

export interface ElevenVoice { voice_id: string; name: string; labels?: Record<string, string>; category?: string }
export interface ElevenAccount { ok: boolean; used?: number; limit?: number; message?: string }

export interface ElevenJob { text: string; voiceId: string; model: string }

export async function elevenAccount(): Promise<ElevenAccount> {
  try {
    const r = await fetch(`${API}/user/subscription`, { headers: auth() });
    const j = await r.json();
    if (!r.ok) return { ok: false, message: j.message ?? j.detail?.message ?? `Error ${r.status}` };
    return { ok: true, used: j.character_count, limit: j.character_limit };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

let voicesCache: ElevenVoice[] | null = null;
export async function elevenVoices(): Promise<ElevenVoice[]> {
  if (voicesCache) return voicesCache;
  const r = await fetch(`${API}/voices`, { headers: auth() });
  if (!r.ok) return [];
  voicesCache = ((await r.json()).voices ?? []) as ElevenVoice[];
  return voicesCache;
}

// Gives each character without a chosen voice a distinct voice matching gender (and age, if labelled)
export function autoAssign(chars: CharacterDef[], voices: ElevenVoice[]): Map<string, string> {
  const used = new Set(chars.map((c) => c.elevenVoiceId).filter(Boolean) as string[]);
  const out = new Map<string, string>();
  for (const c of chars) {
    if (c.elevenVoiceId) continue;
    const g = c.gender ?? 'female';
    const wantOld = c.voicePitch < 0.85;
    const fits = (v: ElevenVoice) => (v.labels?.gender ?? '').toLowerCase() === g;
    const score = (v: ElevenVoice) => {
      const age = (v.labels?.age ?? '').toLowerCase();
      return (wantOld ? (age.includes('old') || age.includes('middle') ? 2 : 0) : age.includes('young') ? 2 : 0) + (used.has(v.voice_id) ? -5 : 0);
    };
    const pick = voices.filter(fits).sort((a, b) => score(b) - score(a))[0] ?? voices[0];
    if (pick) { out.set(c.id, pick.voice_id); used.add(pick.voice_id); }
  }
  return out;
}

const mem = new Map<string, AudioBuffer>();
const keyOf = (j: ElevenJob) => `eleven:${j.model}:${j.voiceId}:${j.text.trim()}`;

export async function cachedEleven(j: ElevenJob): Promise<AudioBuffer | undefined> {
  const key = keyOf(j);
  const hit = mem.get(key);
  if (hit) return hit;
  const blob = await getBlob(key);
  if (!blob) return undefined;
  const buf = await audioCtx().decodeAudioData(await blob.arrayBuffer()).catch(() => undefined);
  if (buf) mem.set(key, buf);
  return buf;
}

// Credits are charged per character of text sent
export const creditsFor = (jobs: ElevenJob[]) => jobs.reduce((n, j) => n + j.text.trim().length, 0);

// Generates the given lines one by one (only when the user asks); stops on the first error
export async function generateEleven(jobs: ElevenJob[], onProgress: (done: number, total: number) => void): Promise<{ done: number; error?: string }> {
  let done = 0;
  for (const j of jobs) {
    if (mem.has(keyOf(j))) { done++; continue; }
    const r = await fetch(`${API}/text-to-speech/${j.voiceId}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { accept: 'audio/mpeg', ...auth() },
      body: JSON.stringify({ text: j.text.trim(), model_id: j.model }),
    });
    if (!r.ok) {
      const msg = await r.text();
      return { done, error: `ElevenLabs error ${r.status}: ${msg.slice(0, 300)}` };
    }
    const blob = await r.blob();
    await putBlob(keyOf(j), blob);
    const buf = await audioCtx().decodeAudioData(await blob.arrayBuffer());
    mem.set(keyOf(j), buf);
    done++;
    onProgress(done, jobs.length);
  }
  return { done };
}

// Lines for ElevenLabs may carry v3 audio tags like [whispers]; other models would read them aloud
export const stripTags = (text: string) => text.replace(/\[[^\]]+\]\s*/g, '').trim();
