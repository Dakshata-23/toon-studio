import type { Frame } from './render';

export const SW = 1080, SH = 1920;
export interface ShortsText { top: string; sub: string; cta: string }

const FONT = '"Nirmala UI", Mangal, sans-serif';
const PIC = { sx: 140, sw: 1000, y: 470 }; // crop of the 1280×720 frame and where it sits
const PIC_H = Math.round((720 * SW) / PIC.sw);
let tiny: HTMLCanvasElement | null = null;

// Lays a 16:9 frame out for a 9:16 Short: blurred fill, large picture, big captions
export function composeShort(out: CanvasRenderingContext2D, src: HTMLCanvasElement, f: Frame | null, text: ShortsText) {
  // A tiny copy scaled up makes a cheap blur for the background
  if (!tiny) { tiny = document.createElement('canvas'); tiny.width = 27; tiny.height = 48; }
  const tc = tiny.getContext('2d')!;
  const cw = (src.height * 9) / 16;
  tc.drawImage(src, (src.width - cw) / 2, 0, cw, src.height, 0, 0, 27, 48);
  out.imageSmoothingEnabled = true;
  out.imageSmoothingQuality = 'high';
  out.drawImage(tiny, 0, 0, SW, SH);
  out.fillStyle = 'rgba(0,0,0,0.6)';
  out.fillRect(0, 0, SW, SH);

  out.save();
  out.shadowColor = 'rgba(200,0,20,0.55)';
  out.shadowBlur = 40;
  out.drawImage(src, PIC.sx, 0, PIC.sw, 720, 0, PIC.y, SW, PIC_H);
  out.restore();

  out.textAlign = 'center';
  out.lineJoin = 'round';
  if (text.top) outlined(out, text.top, SW / 2, 220, fit(out, text.top, 900, 110, 1000), '#ffe14d', 900);
  if (text.sub) outlined(out, text.sub, SW / 2, 340, fit(out, text.sub, 700, 60, 1000), '#ffffff', 700);

  const sub = f?.subtitle;
  if (sub && f.fade < 0.9 && !f.scene.card) {
    let y = PIC.y + PIC_H + 90;
    outlined(out, sub.name, SW / 2, y, 46, '#ffb84d', 700);
    out.font = `800 64px ${FONT}`;
    for (const line of wrap(out, sub.text, 980).slice(0, 4)) { y += 84; outlined(out, line, SW / 2, y, 64, '#ffffff', 800); }
  }

  if (text.cta) {
    out.font = `700 50px ${FONT}`;
    const w = out.measureText(text.cta).width + 80;
    out.fillStyle = '#c4001a';
    out.beginPath();
    out.roundRect((SW - w) / 2, 1700, w, 96, 48);
    out.fill();
    out.fillStyle = '#fff';
    out.fillText(text.cta, SW / 2, 1765);
  }
  out.textAlign = 'start';
}

function outlined(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, weight: number) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.lineWidth = Math.max(6, size * 0.14);
  ctx.strokeStyle = '#000';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

function fit(ctx: CanvasRenderingContext2D, s: string, weight: number, max: number, width: number) {
  let size = max;
  ctx.font = `${weight} ${size}px ${FONT}`;
  while (size > 30 && ctx.measureText(s).width > width) { size -= 4; ctx.font = `${weight} ${size}px ${FONT}`; }
  return size;
}

function wrap(ctx: CanvasRenderingContext2D, s: string, width: number) {
  const lines: string[] = [];
  let cur = '';
  for (const word of s.split(/\s+/)) {
    const next = cur ? cur + ' ' + word : word;
    if (cur && ctx.measureText(next).width > width) { lines.push(cur); cur = word; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

// Default top lines from a title like "Series – Episode 1: Name"
export function shortsDefaults(title: string): ShortsText {
  const [series, rest] = title.split(/\s+[–-]\s+/, 2);
  return { top: series ?? title, sub: rest ?? '', cta: '▶ पूरा एपिसोड चैनल पर' };
}
