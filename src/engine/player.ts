import type { Project } from '../types';
import { audioCtx } from './audio';
import { H, W } from './backgrounds';
import { computeFrame, drawFrame } from './render';
import { composeShort, SH, SW, type ShortsText } from './shorts';
import { segmentAt, type Timeline } from './timeline';
import { speakBrowser } from './voices';

interface PlayOptions {
  from: number;
  until?: number;
  canvas: HTMLCanvasElement;
  useTts: boolean;
  onTime?: (t: number) => void;
  onEnd?: () => void;
}

// The clock is the AudioContext time, so suspending it pauses picture and audio together
export class Player {
  private sources: AudioBufferSourceNode[] = [];
  private raf = 0;
  private spoken = new Set<number>();
  private speaking: { index: number; done: boolean } | null = null;
  private holding = false;
  private session = 0;
  playing = false;
  paused = false;
  lastT = 0;

  constructor(private getProject: () => Project, private getTimeline: () => Timeline | null) {}

  async play(o: PlayOptions) {
    this.stop();
    const tl = this.getTimeline();
    if (!tl) return;
    const session = ++this.session;
    const ac = audioCtx();
    await ac.resume();
    const startCtx = ac.currentTime + 0.1;
    const from = Math.min(o.from, Math.max(0, tl.total - 0.01));
    this.lastT = from;
    this.sources = scheduleAudio(ac, (n) => n.connect(ac.destination), tl, from, startCtx, (i, ended) => {
      if (ended) { this.spoken.add(i); return true; }
      // Browser voices can't start mid-sentence, so a line already under way is spoken from its start
      return !!tl.segments[i].tts && o.useTts;
    });
    this.playing = true;
    const ctx = o.canvas.getContext('2d')!;
    const tick = () => {
      if (!this.playing || session !== this.session) return;
      const t = from + Math.max(0, ac.currentTime - startCtx);
      this.lastT = Math.min(t, tl.total);
      const project = this.getProject();
      let live: { talking: boolean; mouth: number } | undefined;
      if (o.useTts && !this.paused) {
        tl.segments.forEach((seg, i) => {
          if (!seg.tts || this.spoken.has(i) || t < seg.start + seg.speechStart) return;
          const ch = project.characters.find((c) => c.id === seg.tts!.characterId);
          this.spoken.add(i);
          if (!ch) return;
          const state = { index: i, done: false };
          this.speaking = state;
          speakBrowser(seg.tts.text, ch, () => {
            state.done = true;
            if (this.speaking === state && this.holding) {
              this.holding = false;
              if (!this.paused) ac.resume();
            }
          });
        });
        // Browser voices can run longer than planned: wait for the line to finish before moving on
        const sp = this.speaking;
        if (sp && !sp.done && !this.holding) {
          const seg = tl.segments[sp.index];
          if (t >= seg.start + seg.exitStart - 0.05) { this.holding = true; ac.suspend(); }
        }
      }
      const cur = segmentAt(tl, t);
      if (cur?.tts && o.useTts) {
        const sp = this.speaking;
        const talking = !!sp && !sp.done && tl.segments[sp.index] === cur && !this.paused;
        const now = performance.now() / 1000;
        live = { talking, mouth: talking ? Math.max(0, Math.min(1, 0.45 + 0.35 * Math.sin(now * 17) + 0.25 * Math.sin(now * 29))) : 0 };
      }
      const f = computeFrame(project, tl, Math.min(t, tl.total - 0.001), undefined, live);
      if (f) drawFrame(ctx, f, t, { subtitles: project.subtitles });
      o.onTime?.(Math.min(t, tl.total));
      if (t >= (o.until ?? tl.total + 0.25)) {
        this.stop();
        o.onEnd?.();
        return;
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  pause() {
    if (!this.playing || this.paused) return;
    this.paused = true;
    audioCtx().suspend();
    if ('speechSynthesis' in window) speechSynthesis.pause();
  }

  resume() {
    if (!this.playing || !this.paused) return;
    this.paused = false;
    if ('speechSynthesis' in window) speechSynthesis.resume();
    if (!this.holding) audioCtx().resume();
  }

  stop() {
    this.playing = false;
    this.paused = false;
    this.holding = false;
    this.speaking = null;
    cancelAnimationFrame(this.raf);
    for (const s of this.sources) { try { s.stop(); } catch { /* already stopped */ } }
    this.sources = [];
    this.spoken.clear();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    audioCtx().resume();
  }
}

// Ambience, sound effects and voices on any audio context; skip(i, ended) leaves a voice out
function scheduleAudio(ac: BaseAudioContext, out: (n: AudioNode) => void, tl: Timeline, from: number, startCtx: number,
  skip: (i: number, ended: boolean) => boolean = () => false): AudioBufferSourceNode[] {
  const sources: AudioBufferSourceNode[] = [];
  // Looping background ambience per scene, faded in and out
  for (const amb of tl.ambience) {
    if (amb.end <= from) continue;
    const src = ac.createBufferSource();
    src.buffer = amb.buf;
    src.loop = true;
    const g = ac.createGain();
    const t0 = startCtx + Math.max(0, amb.start - from), t1 = startCtx + (amb.end - from);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(amb.volume, t0 + 0.8);
    g.gain.setValueAtTime(amb.volume, Math.max(t0 + 0.8, t1 - 0.8));
    g.gain.linearRampToValueAtTime(0, t1);
    src.connect(g);
    out(g);
    src.start(t0, Math.max(0, from - amb.start) % amb.buf.duration);
    src.stop(t1 + 0.05);
    sources.push(src);
  }
  for (const seg of tl.segments) {
    if (!seg.sfx || seg.start < from - 0.05) continue;
    const src = ac.createBufferSource();
    src.buffer = seg.sfx;
    const g = ac.createGain();
    g.gain.value = 0.8;
    src.connect(g);
    out(g);
    src.start(startCtx + (seg.start - from));
    sources.push(src);
  }
  tl.segments.forEach((seg, i) => {
    if (!seg.audio) return;
    const at = seg.start + seg.speechStart;
    if (skip(i, at + seg.speechDur <= from) || at + seg.speechDur <= from) return;
    const src = ac.createBufferSource();
    src.buffer = seg.audio;
    out(src);
    src.start(startCtx + Math.max(0, at - from), Math.max(0, from - at));
    sources.push(src);
  });
  return sources;
}

export interface ExportOptions { from?: number; until?: number; shorts?: ShortsText }

const FPS = 30;
// Settles the event loop without the 1 s timer throttling hidden tabs get
const breathe = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

// Draws every frame and mixes the audio offline, so a busy computer can't drop frames
export async function exportVideo(project: Project, tl: Timeline, onProgress: (k: number) => void, opts: ExportOptions = {}): Promise<{ blob: Blob; ext: string }> {
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, getFirstEncodableAudioCodec } = await import('mediabunny');
  const from = opts.from ?? 0, until = opts.until ?? tl.total + 1;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const short = opts.shorts ? document.createElement('canvas') : null;
  if (short) { short.width = SW; short.height = SH; }
  const shortCtx = short?.getContext('2d');

  const sr = 48000;
  const mixer = new OfflineAudioContext(2, Math.ceil((until - from) * sr), sr);
  scheduleAudio(mixer, (n) => n.connect(mixer.destination), tl, from, 0);
  const mix = await mixer.startRendering();

  const audioCodec = await getFirstEncodableAudioCodec(['aac', 'opus']);
  if (!audioCodec) throw new Error('This browser cannot encode audio');
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const video = new CanvasSource(short ?? canvas, { codec: 'avc', bitrate: short ? 8_000_000 : 6_000_000 });
  const audio = new AudioBufferSource({ codec: audioCodec, bitrate: 192_000 });
  output.addVideoTrack(video, { frameRate: FPS });
  output.addAudioTrack(audio);
  await output.start();

  const frames = Math.ceil((until - from) * FPS);
  for (let i = 0; i < frames; i++) {
    const t = from + i / FPS;
    const f = computeFrame(project, tl, Math.min(t, tl.total - 0.001));
    if (f) drawFrame(ctx, f, t, { subtitles: short ? false : project.subtitles });
    if (shortCtx) composeShort(shortCtx, canvas, f, opts.shorts!);
    await video.add(i / FPS, 1 / FPS);
    if (i % 10 === 0) { onProgress((i / frames) * 0.97); await breathe(); }
  }
  await audio.add(mix);
  await output.finalize();
  onProgress(1);
  return { blob: new Blob([target.buffer!], { type: 'video/mp4' }), ext: 'mp4' };
}
