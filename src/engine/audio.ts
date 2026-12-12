import { getBlob } from '../store';

export const ENV_RATE = 60;
let ctx: AudioContext | null = null;

export function audioCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

function syllables(word: string): number {
  const latin = word.match(/[aeiouy]+/gi);
  if (latin) return Math.min(5, latin.length);
  return Math.max(1, Math.min(5, Math.ceil([...word].length / 2)));
}

const babbleCache = new Map<string, AudioBuffer>();

// Cartoon "babble" voice: one pitched blip per syllable, deterministic per text
export function babble(text: string, pitch: number): AudioBuffer {
  const key = text + '|' + pitch;
  const hit = babbleCache.get(key);
  if (hit) return hit;
  const ac = audioCtx();
  const sr = ac.sampleRate;
  const tokens = text.match(/[^\s.,!?;:।]+|[.,!?;:।]/g) ?? [];
  const notes: { start: number; dur: number; f: number; color: number }[] = [];
  let t = 0.02;
  const question = /\?\s*$/.test(text);
  tokens.forEach((tok, ti) => {
    if (/^[.,!?;:।]$/.test(tok)) { t += tok === ',' ? 0.14 : 0.24; return; }
    const n = syllables(tok);
    for (let i = 0; i < n; i++) {
      const h = hash(tok + i);
      const dur = 0.085 + h * 0.05;
      let f = 190 * pitch * (0.86 + h * 0.3);
      if (question && ti >= tokens.length - 2) f *= 1 + i * 0.12;
      notes.push({ start: t, dur, f, color: hash(tok + 'c' + i) });
      t += dur + 0.018;
    }
    t += 0.06;
  });
  const len = Math.max(1, Math.ceil((t + 0.05) * sr));
  const buf = ac.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);
  for (const n of notes) {
    const s0 = Math.floor(n.start * sr), s1 = Math.min(len, Math.floor((n.start + n.dur) * sr));
    let phase = 0;
    const h2 = 0.2 + n.color * 0.4, h3 = 0.25 - n.color * 0.15;
    for (let s = s0; s < s1; s++) {
      const k = (s - s0) / sr;
      const env = Math.min(1, k / 0.01) * Math.min(1, (n.dur - k) / 0.03);
      phase += (2 * Math.PI * n.f * (1 + 0.02 * Math.sin(k * 40))) / sr;
      data[s] += 0.32 * env * (Math.sin(phase) + h2 * Math.sin(2 * phase) + h3 * Math.sin(3 * phase));
    }
  }
  babbleCache.set(key, buf);
  return buf;
}

// Mouth openness per frame (ENV_RATE fps), normalised to the clip's loud parts
export function envelopeOf(buf: AudioBuffer): Float32Array {
  const data = buf.getChannelData(0);
  const step = buf.sampleRate / ENV_RATE;
  const frames = Math.ceil(buf.duration * ENV_RATE);
  const rms = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    const a = Math.floor(f * step), b = Math.min(data.length, Math.floor((f + 1) * step));
    let sum = 0;
    for (let i = a; i < b; i++) sum += data[i] * data[i];
    rms[f] = Math.sqrt(sum / Math.max(1, b - a));
  }
  const sorted = Array.from(rms).sort((x, y) => x - y);
  const ref = Math.max(1e-4, sorted[Math.floor(sorted.length * 0.95)] ?? 0);
  const out = new Float32Array(frames);
  let prev = 0;
  for (let f = 0; f < frames; f++) {
    const v = Math.max(0, Math.min(1, (rms[f] / ref - 0.15) / 0.75));
    prev = v > prev ? prev + (v - prev) * 0.7 : prev + (v - prev) * 0.35;
    out[f] = prev;
  }
  return out;
}

const clipCache = new Map<string, AudioBuffer | null>();

export async function clipBuffer(id: string): Promise<AudioBuffer | null> {
  if (clipCache.has(id)) return clipCache.get(id)!;
  const blob = await getBlob(id);
  let buf: AudioBuffer | null = null;
  if (blob) buf = await audioCtx().decodeAudioData(await blob.arrayBuffer()).catch(() => null);
  clipCache.set(id, buf);
  return buf;
}


// Time-stretch by `rate` with WSOLA (overlap-add, aligned by cross-correlation)
function stretch(x: Float32Array, rate: number): Float32Array {
  const N = 2048, Hs = 512, Ha = Hs / rate, tol = 256, cmp = 1024;
  const w = new Float32Array(N);
  for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const outLen = Math.ceil(x.length * rate) + N;
  const out = new Float32Array(outLen), norm = new Float32Array(outLen);
  let prev = 0;
  for (let k = 0; ; k++) {
    const nominal = Math.round(k * Ha);
    if (nominal + N + tol >= x.length) break;
    let pos = nominal;
    if (k > 0) {
      const ref = prev + Hs;
      let best = -Infinity;
      for (let d = -tol; d <= tol; d += 4) {
        const p = nominal + d;
        if (p < 0) continue;
        let c = 0;
        for (let i = 0; i < cmp; i += 2) c += x[p + i] * x[ref + i];
        if (c > best) { best = c; pos = p; }
      }
    }
    const o = k * Hs;
    for (let i = 0; i < N && o + i < outLen; i++) { out[o + i] += x[pos + i] * w[i]; norm[o + i] += w[i]; }
    prev = pos;
  }
  for (let i = 0; i < outLen; i++) if (norm[i] > 1e-3) out[i] /= norm[i];
  return out;
}

const shiftCache = new WeakMap<AudioBuffer, Map<number, AudioBuffer>>();

// Raises/lowers pitch by `factor` while keeping the same length (chipmunk-style for factor > 1)
export function pitchShift(buf: AudioBuffer, factor: number): AudioBuffer {
  const f = Math.round(factor * 100) / 100;
  if (Math.abs(f - 1) < 0.02) return buf;
  let byF = shiftCache.get(buf);
  if (!byF) { byF = new Map(); shiftCache.set(buf, byF); }
  const hit = byF.get(f);
  if (hit) return hit;
  const x = buf.getChannelData(0);
  const s = stretch(x, f);
  const outBuf = audioCtx().createBuffer(1, x.length, buf.sampleRate);
  const y = outBuf.getChannelData(0);
  for (let j = 0; j < y.length; j++) {
    const p = j * f, i = Math.floor(p), t = p - i;
    y[j] = i + 1 < s.length ? s[i] * (1 - t) + s[i + 1] * t : 0;
  }
  byF.set(f, outBuf);
  return outBuf;
}

const trimCache = new WeakMap<AudioBuffer, AudioBuffer>();

// Cuts leading/trailing silence from a recording, keeping a short margin
export function trimSilence(buf: AudioBuffer): AudioBuffer {
  const hit = trimCache.get(buf);
  if (hit) return hit;
  const x = buf.getChannelData(0), sr = buf.sampleRate, win = Math.floor(sr * 0.02);
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  const thr = Math.max(0.01, peak * 0.06);
  const loud = (i: number) => { let m = 0; for (let k = i; k < Math.min(x.length, i + win); k++) m = Math.max(m, Math.abs(x[k])); return m > thr; };
  let a = 0, b = x.length;
  while (a < x.length && !loud(a)) a += win;
  while (b > a && !loud(Math.max(0, b - win))) b -= win;
  a = Math.max(0, a - Math.floor(sr * 0.08));
  b = Math.min(x.length, b + Math.floor(sr * 0.12));
  if (b - a < sr * 0.1 || (a === 0 && b === x.length)) { trimCache.set(buf, buf); return buf; }
  const out = audioCtx().createBuffer(1, b - a, sr);
  out.getChannelData(0).set(x.subarray(a, b));
  trimCache.set(buf, out);
  return out;
}

const robotCache = new WeakMap<AudioBuffer, AudioBuffer>();

// Robot voice: ring modulation plus a short metallic echo
export function robotize(buf: AudioBuffer): AudioBuffer {
  const hit = robotCache.get(buf);
  if (hit) return hit;
  const x = buf.getChannelData(0), sr = buf.sampleRate;
  const out = audioCtx().createBuffer(1, x.length, sr);
  const y = out.getChannelData(0);
  const d = Math.floor(sr * 0.012);
  for (let i = 0; i < x.length; i++) {
    const ring = x[i] * Math.sin((2 * Math.PI * 55 * i) / sr);
    y[i] = 0.8 * ring + (i >= d ? 0.45 * y[i - d] : 0);
  }
  let peak = 0;
  for (let i = 0; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i]));
  if (peak > 0.98) for (let i = 0; i < y.length; i++) y[i] *= 0.98 / peak;
  robotCache.set(buf, out);
  return out;
}

const ghostCache = new WeakMap<AudioBuffer, AudioBuffer>();

// Ghost voice: slightly lower pitch plus a long, hollow reverb tail (Schroeder comb + allpass)
export function ghostify(buf: AudioBuffer): AudioBuffer {
  const hit = ghostCache.get(buf);
  if (hit) return hit;
  const dry = pitchShift(buf, 0.9).getChannelData(0);
  const sr = buf.sampleRate, tail = Math.floor(sr * 1.4);
  const n = dry.length + tail;
  const wet = new Float32Array(n);
  for (const [ms, fb] of [[29.7, 0.78], [37.1, 0.76], [41.1, 0.74], [43.7, 0.72]] as const) {
    const d = Math.floor((ms / 1000) * sr);
    const line = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i < dry.length ? dry[i] : 0;
      line[i] = x + (i >= d ? fb * line[i - d] : 0);
      wet[i] += line[i] * 0.25;
    }
  }
  for (const ms of [5, 1.7]) {
    const d = Math.floor((ms / 1000) * sr), g = 0.7;
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = -g * wet[i] + (i >= d ? wet[i - d] + g * out[i - d] : 0);
    wet.set(out);
  }
  const res = audioCtx().createBuffer(1, n, sr);
  const y = res.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < n; i++) { y[i] = (i < dry.length ? dry[i] * 0.75 : 0) + wet[i] * 0.45; peak = Math.max(peak, Math.abs(y[i])); }
  if (peak > 0.98) for (let i = 0; i < n; i++) y[i] *= 0.98 / peak;
  ghostCache.set(buf, res);
  return res;
}

const sfxCache = new Map<string, Promise<AudioBuffer | null>>();

export const USER_SOUND = 'u:';

// Loads a built-in sound from /sfx, or an uploaded one ('u:<asset id>'); decoded once
export function sfxBuffer(name: string): Promise<AudioBuffer | null> {
  let p = sfxCache.get(name);
  if (!p) {
    const bytes = name.startsWith(USER_SOUND)
      ? getBlob(name.slice(USER_SOUND.length)).then((b) => (b ? b.arrayBuffer() : Promise.reject()))
      : fetch('/sfx/' + name).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()));
    p = bytes.then((a) => audioCtx().decodeAudioData(a)).catch(() => null);
    sfxCache.set(name, p);
  }
  return p;
}
