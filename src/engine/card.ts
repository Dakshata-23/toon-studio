import type { Clue, TitleCard } from '../types';
import { H, W } from './backgrounds';
import { flickerAt } from './fx';

const FONT = "'Nirmala UI', 'Mangal', 'Noto Sans Devanagari', system-ui, sans-serif";
const ease = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

function glowText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, glow: string, weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = glow;
  ctx.shadowBlur = size * 0.45;
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
  ctx.shadowBlur = 0;
}

// st: seconds since the scene started (text animates in); alpha fades with scene transitions
export function drawCard(ctx: CanvasRenderingContext2D, card: TitleCard, st: number, t: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  // dark band so text reads on any background
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (card.style === 'register') {
    drawRegister(ctx, card, st);
  } else if (card.style === 'title') {
    const k = ease(st / 1.2);
    // flickers like a dying bulb while it appears, then holds with a slow pulse
    const flick = st < 1.4 ? (flickerAt(t, true) > 0.5 ? 0.25 : 1) : 0.9 + Math.sin(t * 2.5) * 0.1;
    if (card.kicker) {
      ctx.globalAlpha = alpha * ease((st - 0.2) / 0.8) * 0.9;
      glowText(ctx, card.kicker, W / 2, H / 2 - 120, 30, '#d8c8a8', 'rgba(0,0,0,0)', 600);
    }
    ctx.globalAlpha = alpha * k * flick;
    const size = 132 * (1.15 - 0.15 * k);
    glowText(ctx, card.title, W / 2, H / 2 - 10, size, '#f3ece0', '#b3122e');
    if (card.subtitle) {
      ctx.globalAlpha = alpha * ease((st - 1.0) / 0.8);
      glowText(ctx, card.subtitle, W / 2, H / 2 + 110, 40, '#e6d3b0', '#000', 600);
      ctx.fillStyle = '#b3122e';
      ctx.fillRect(W / 2 - 160 * ease((st - 1.0) / 0.8), H / 2 + 150, 320 * ease((st - 1.0) / 0.8), 4);
    }
  } else {
    // end card: text in the upper half, lower half left free for YouTube end-screen buttons
    ctx.globalAlpha = alpha * ease(st / 0.8);
    if (card.kicker) glowText(ctx, card.kicker, W / 2, 110, 34, '#d8c8a8', '#000', 600);
    glowText(ctx, card.title, W / 2, 200, 64, '#f3ece0', '#b3122e');
    if (card.subtitle) {
      ctx.globalAlpha = alpha * ease((st - 1.2) / 0.8);
      const pulse = 1 + Math.sin(t * 4) * 0.04;
      const pw = 460 * pulse, ph = 74 * pulse;
      ctx.fillStyle = '#c4122f';
      ctx.beginPath();
      ctx.roundRect(W / 2 - pw / 2, 300 - ph / 2, pw, ph, ph / 2);
      ctx.fill();
      glowText(ctx, card.subtitle, W / 2, 302, 34 * pulse, '#fff', 'rgba(0,0,0,0)', 700);
    }
    if (card.note) {
      ctx.globalAlpha = alpha * ease((st - 2.0) / 0.8);
      card.note.split('\n').forEach((line, i) => glowText(ctx, line, W / 2, 390 + i * 44, 30, '#ffe14d', '#000', 700));
    }
  }
  ctx.restore();
}

// Torn register page: old names struck out one by one, then a new name written in red ink
function drawRegister(ctx: CanvasRenderingContext2D, card: TitleCard, st: number) {
  const names = card.names ?? [];
  const pw = 640, ph = 600, px = W / 2 - pw / 2, py = H / 2 - ph / 2 + 10;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-0.025);
  ctx.translate(-W / 2, -H / 2);
  ctx.globalAlpha *= ease(st / 0.6);
  // paper with a torn top edge
  ctx.beginPath();
  ctx.moveTo(px, py + 14);
  for (let x = px; x <= px + pw; x += 16) ctx.lineTo(x, py + ((x / 16) % 2 ? 2 : 16) + Math.sin(x) * 4);
  ctx.lineTo(px + pw, py + ph);
  ctx.lineTo(px, py + ph);
  ctx.closePath();
  const paper = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, 480);
  paper.addColorStop(0, '#e9dcbc');
  paper.addColorStop(1, '#a88f62');
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 30;
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(60,90,160,0.35)';
  ctx.lineWidth = 2;
  for (let y = py + 120; y < py + ph; y += 56) { ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px + pw, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(180,30,40,0.5)';
  ctx.beginPath(); ctx.moveTo(px + 80, py); ctx.lineTo(px + 80, py + ph); ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#3a2a18';
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(card.title, px + 100, py + 80);
  if (card.kicker) { ctx.font = `500 22px ${FONT}`; ctx.fillText(card.kicker, px + pw - 170, py + 80); }

  const rowY = (i: number) => py + 160 + i * 56;
  names.forEach((name, i) => {
    const appear = 0.6 + i * 0.45;
    if (st < appear) return;
    ctx.globalAlpha = Math.min(1, (st - appear) / 0.3);
    ctx.fillStyle = '#2c2418';
    ctx.font = `600 32px ${FONT}`;
    ctx.fillText(`${i + 1}.`, px + 30, rowY(i));
    ctx.fillText(name, px + 100, rowY(i));
    // red strike-through drawn across after the name shows
    const k = Math.min(1, Math.max(0, (st - appear - 0.35) / 0.3));
    if (k > 0) {
      const w = ctx.measureText(name).width;
      ctx.strokeStyle = '#a3121f';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(px + 92, rowY(i) - 10); ctx.lineTo(px + 92 + (w + 16) * k, rowY(i) - 14); ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
  if (card.newName) {
    // the new name writes itself left to right in fresh red ink
    const start = 0.8 + names.length * 0.45 + 0.4, i = names.length;
    if (st >= start) {
      ctx.font = `800 40px ${FONT}`;
      ctx.fillStyle = '#b3001b';
      ctx.fillText(`${i + 1}.`, px + 30, rowY(i));
      const w = ctx.measureText(card.newName).width, k = Math.min(1, (st - start) / 1.8);
      ctx.save();
      ctx.beginPath(); ctx.rect(px + 96, rowY(i) - 50, (w + 10) * k, 70); ctx.clip();
      ctx.shadowColor = 'rgba(255,0,0,0.6)';
      ctx.shadowBlur = 12;
      ctx.fillText(card.newName, px + 100, rowY(i));
      ctx.restore();
      // a drop of ink running down once it's written
      if (k >= 1) {
        const d = Math.min(1, (st - start - 1.8) / 1.5);
        ctx.fillStyle = '#8a0014';
        ctx.fillRect(px + 100 + w - 6, rowY(i) + 4, 5, 40 * d);
      }
    }
  }
  ctx.restore();
}

// Small old wall clock stuck at 7:07, dim enough that viewers have to look for it
export function drawClue(ctx: CanvasRenderingContext2D, clue: Clue) {
  const x = clue.x * W, y = clue.y * H, r = clue.size;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#4a3420';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9ccaa';
  ctx.beginPath(); ctx.arc(x, y, r * 0.82, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2a2018';
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 ? r * 0.04 : r * 0.08;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(a) * r * 0.66, y - Math.cos(a) * r * 0.66);
    ctx.lineTo(x + Math.sin(a) * r * 0.76, y - Math.cos(a) * r * 0.76);
    ctx.stroke();
  }
  const hand = (deg: number, len: number, wd: number) => {
    const a = (deg * Math.PI) / 180;
    ctx.lineWidth = wd;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); ctx.stroke();
  };
  hand(213.5, r * 0.42, r * 0.1); // hour hand just past 7
  hand(42, r * 0.66, r * 0.06); // minute hand on 7 minutes
  ctx.fillStyle = '#a3121f';
  ctx.beginPath(); ctx.arc(x, y, r * 0.08, 0, Math.PI * 2); ctx.fill();
  // a crack across the glass
  ctx.strokeStyle = 'rgba(40,30,20,0.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x - r * 0.1, y - r * 0.75); ctx.lineTo(x + r * 0.05, y - r * 0.3); ctx.lineTo(x + r * 0.4, y - r * 0.2); ctx.stroke();
  ctx.restore();
}
