import type { Project } from '../types';
import { audioCtx } from './audio';
import { H, W } from './backgrounds';
import { computeFrame, drawFrame } from './render';
import { segmentAt, type Timeline } from './timeline';
import { speakBrowser } from './voices';

interface PlayOptions {
  from: number;
  until?: number;
  canvas: HTMLCanvasElement;
  recordTo?: MediaStreamAudioDestinationNode;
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
    const out = (node: AudioNode) => { node.connect(ac.destination); if (o.recordTo) node.connect(o.recordTo); };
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
      this.sources.push(src);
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
      this.sources.push(src);
    }
    tl.segments.forEach((seg, i) => {
      if (!seg.audio) return;
      const at = seg.start + seg.speechStart;
      if (at + seg.speechDur <= from) { this.spoken.add(i); return; }
      // Browser voices can't start mid-sentence, so a line already under way is spoken from its start
      if (seg.tts && o.useTts) return;
      const src = ac.createBufferSource();
      src.buffer = seg.audio;
      src.connect(ac.destination);
      if (o.recordTo) src.connect(o.recordTo);
      const offset = Math.max(0, from - at);
      src.start(startCtx + Math.max(0, at - from), offset);
      this.sources.push(src);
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

function pickMime(): string {
  const types = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
}

// Plays the whole story in real time onto a hidden canvas and records canvas + audio
export async function exportVideo(player: Player, onProgress: (k: number) => void, total: number): Promise<{ blob: Blob; ext: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  canvas.style.cssText = 'position:fixed;left:-99999px;top:0;';
  document.body.appendChild(canvas);
  const ac = audioCtx();
  const dest = ac.createMediaStreamDestination();
  const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const mime = pickMime();
  const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: 5_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const done = new Promise<void>((resolve) => { rec.onstop = () => resolve(); });
  rec.start(250);
  await new Promise<void>((resolve) => {
    player.play({
      from: 0, canvas, recordTo: dest, useTts: false,
      onTime: (t) => onProgress(Math.min(1, t / Math.max(0.01, total))),
      onEnd: resolve,
    });
  });
  rec.stop();
  await done;
  canvas.remove();
  const type = rec.mimeType || mime || 'video/webm';
  return { blob: new Blob(chunks, { type }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
}
