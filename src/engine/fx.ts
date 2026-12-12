import type { LineEffect, SceneFx, Tint } from '../types';
import { H, W } from './backgrounds';

const TINTS: Record<Tint, [number, number, number] | null> = {
  none: null,
  night: [70, 95, 170],
  green: [90, 150, 110],
  red: [190, 60, 60],
  sepia: [190, 150, 100],
};

export const NO_FX: SceneFx = { darkness: 0, tint: 'none', vignette: 0, flicker: false, fog: false, rain: false, grain: false };
export const HORROR_FX: SceneFx = { darkness: 0.35, tint: 'night', vignette: 0.55, flicker: false, fog: true, rain: false, grain: true };

const rand = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Short random dips in brightness, like a failing tube light
export function flickerAt(t: number, strong = false): number {
  const k = Math.floor(t * 14);
  const r = rand(k);
  if (strong) return r > 0.55 ? 0.85 : r > 0.35 ? 0.4 : 0;
  return r > 0.94 ? 0.6 : r > 0.9 ? 0.3 : 0;
}

let grainCanvas: HTMLCanvasElement | null = null;
function grain(): HTMLCanvasElement {
  if (grainCanvas) return grainCanvas;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainCanvas = c;
  return c;
}

// Screen-space mood effects drawn over the scene (after characters, before subtitles)
export function drawFx(ctx: CanvasRenderingContext2D, fx: SceneFx | undefined, t: number, effect: LineEffect | undefined, lt: number, fade: number) {
  const f = fx ?? NO_FX;
  ctx.save();
  let flash = 0;
  if (effect === 'lightning') {
    // two quick flashes at the start of the line
    flash = lt < 0.08 ? 1 : lt < 0.18 ? 0.15 : lt < 0.28 ? 0.8 : lt < 0.7 ? Math.max(0, 0.8 - (lt - 0.28) * 2) : 0;
  }
  const tint = TINTS[f.tint];
  if (tint) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${tint.join(',')})`;
    ctx.globalAlpha = 0.55 * (1 - flash);
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'source-over';
  let dark = f.darkness;
  if (f.flicker) dark += flickerAt(t) * (1 - f.darkness);
  if (effect === 'flicker') dark += flickerAt(t, true) * (1 - dark);
  dark *= 1 - flash;
  if (dark > 0) {
    ctx.globalAlpha = Math.min(0.95, dark);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
  }
  if (f.fog) {
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const x = ((t * (12 + i * 5) + i * 330) % (W + 600)) - 300;
      const y = H * 0.62 + Math.sin(t * 0.3 + i) * 40 + i * 25;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 340);
      g.addColorStop(0, 'rgba(200,210,230,0.16)');
      g.addColorStop(1, 'rgba(200,210,230,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 340, y - 340, 680, 680);
    }
  }
  if (f.rain) {
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#b8c8e0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 160; i++) {
      const x = (rand(i) * (W + 200) + t * 260) % (W + 200) - 100;
      const y = (rand(i + 500) * H + t * 1400 * (0.8 + rand(i + 900) * 0.4)) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 8, y + 26);
    }
    ctx.stroke();
  }
  if (f.vignette > 0) {
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${0.9 * f.vignette})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (f.grain) {
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.globalCompositeOperation = 'overlay';
    const p = ctx.createPattern(grain(), 'repeat')!;
    ctx.translate(Math.floor(rand(Math.floor(t * 24)) * 256), Math.floor(rand(Math.floor(t * 24) + 7) * 256));
    ctx.fillStyle = p;
    ctx.fillRect(-256, -256, W + 512, H + 512);
    ctx.restore();
  }
  if (flash > 0) {
    ctx.globalAlpha = flash * 0.85;
    ctx.fillStyle = '#eef4ff';
    ctx.fillRect(0, 0, W, H);
  }
  if (effect === 'blackout') {
    ctx.globalAlpha = Math.min(1, lt / 0.3) * 0.93;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
  }
  if (fade > 0) {
    ctx.globalAlpha = fade;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}
