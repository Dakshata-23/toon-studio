import { getImage } from './backgrounds';
import type { CharacterDef, Expression, Pose } from '../types';

export interface PoseState {
  expression: Expression;
  pose: Pose;
  prevPose: Pose;
  poseBlend: number; // 0 = prevPose, 1 = pose
  mouth: number; // 0..1 lip-sync openness
  talking: boolean;
  blink: boolean;
}

const OUTLINE = '#2b2233';
const DEG = Math.PI / 180;

// Arm angles in degrees: [backUpper, backLower, frontUpper, frontLower]; 0 = down, + = forward, 180 = up
const ARM_POSES: Record<Pose, (t: number) => number[]> = {
  idle: () => [-10, -5, 10, 5],
  wave: (t) => [-10, -5, 125, 165 + Math.sin(t * 9) * 22],
  hips: () => [-45, 40, 45, -40],
  point: () => [-10, -5, 82, 88],
  cheer: (t) => [-150 - Math.sin(t * 6) * 6, -168, 150 + Math.sin(t * 6) * 6, 168],
  think: () => [-10, -5, 12, -165],
  shrug: () => [-50, -115, 50, 115],
  cross: () => [15, 85, -15, -85],
  afraid: (t) => [-20, 160 + Math.sin(t * 31) * 4, 70, -150 + Math.sin(t * 29) * 4],
};

export function armAngles(st: PoseState, t: number): number[] {
  const a = ARM_POSES[st.prevPose](t);
  const b = ARM_POSES[st.pose](t);
  const k = easeInOut(st.poseBlend);
  return b.map((v, i) => a[i] + (v - a[i]) * k);
}

export const easeInOut = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt * 255)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `rgb(${r},${g},${b})`;
}

function arm(ctx: CanvasRenderingContext2D, sx: number, sy: number, up: number, low: number, ch: CharacterDef) {
  const ex = sx + Math.sin(up * DEG) * 68, ey = sy + Math.cos(up * DEG) * 68;
  const hx = ex + Math.sin(low * DEG) * 62, hy = ey + Math.cos(low * DEG) * 62;
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 28;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.strokeStyle = ch.skin;
  ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.strokeStyle = ch.shirt;
  ctx.lineWidth = 23;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (ex - sx) * 1.08, sy + (ey - sy) * 1.08); ctx.stroke();
  ctx.fillStyle = ch.skin;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hx, hy, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

// Long ragged dress that fades out instead of feet
function ghostDress(ctx: CanvasRenderingContext2D, ch: CharacterDef, t: number) {
  const g = ctx.createLinearGradient(0, -130, 0, 10);
  g.addColorStop(0, ch.lower);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-50, -130); ctx.lineTo(50, -130);
  ctx.lineTo(70, 0);
  for (let i = 1; i <= 8; i++) ctx.lineTo(70 - i * 17.5, (i % 2 ? -22 : 4) + Math.sin(t * 4 + i) * 5);
  ctx.closePath();
  ctx.fill();
}

// Long hair hanging down over both sides of the face
function ghostHair(ctx: CanvasRenderingContext2D, ch: CharacterDef, t: number) {
  ctx.fillStyle = ch.hair;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -326, 79, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(10, -350); ctx.closePath(); ctx.fill();
  for (const side of [-1, 1]) {
    const sway = Math.sin(t * 1.3 + side) * 4;
    ctx.beginPath();
    ctx.moveTo(side * 80, -330);
    ctx.quadraticCurveTo(side * 86, -250, side * 70 + sway, -150);
    ctx.lineTo(side * 48 + sway, -160);
    ctx.quadraticCurveTo(side * 40, -260, side * 24, -352);
    ctx.closePath();
    ctx.fill();
  }
}

function legs(ctx: CanvasRenderingContext2D, ch: CharacterDef) {
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  for (const x of [-30, 4]) {
    ctx.fillStyle = ch.lowerWear === 'pants' ? ch.lower : ch.skin;
    roundRect(ctx, x, -112, 26, 104, 10); ctx.fill(); ctx.stroke();
    if (ch.lowerWear === 'shorts') {
      ctx.fillStyle = ch.lower;
      roundRect(ctx, x - 2, -118, 30, 48, 8); ctx.fill(); ctx.stroke();
    }
  }
  if (ch.lowerWear === 'skirt') {
    ctx.fillStyle = ch.lower;
    ctx.beginPath();
    ctx.moveTo(-48, -125); ctx.lineTo(48, -125); ctx.lineTo(66, -58); ctx.quadraticCurveTo(0, -48, -66, -58);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#3a3340';
  for (const x of [-20, 20]) {
    ctx.beginPath(); ctx.ellipse(x + 6, -8, 24, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function hairBack(ctx: CanvasRenderingContext2D, ch: CharacterDef) {
  ctx.fillStyle = ch.hair;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  if (ch.hairStyle === 'long') {
    roundRect(ctx, -84, -380, 168, 175, 70); ctx.fill(); ctx.stroke();
  }
  if (ch.hairStyle === 'bun') {
    ctx.beginPath(); ctx.arc(-8, -398, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

function hairFront(ctx: CanvasRenderingContext2D, ch: CharacterDef) {
  ctx.fillStyle = ch.hair;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  const s = ch.hairStyle;
  if (s === 'bald') return;
  if (s === 'spiky') {
    ctx.beginPath();
    ctx.moveTo(-78, -318);
    const spikes = 12;
    for (let i = 0; i <= spikes; i++) {
      const a = Math.PI + (i / spikes) * Math.PI;
      const r = i % 2 === 0 ? 76 : 96;
      ctx.lineTo(Math.cos(a) * r, -322 + Math.sin(a) * r);
    }
    ctx.lineTo(78, -318);
    ctx.quadraticCurveTo(10, -352, -78, -318);
    ctx.fill(); ctx.stroke();
    return;
  }
  if (s === 'curly') {
    for (let i = 0; i <= 9; i++) {
      const a = Math.PI * 0.95 + (i / 9) * Math.PI * 1.1;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 70, -324 + Math.sin(a) * 70, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, -330, 62, Math.PI, 0); ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.arc(0, -324, 78, Math.PI, 0);
  ctx.lineTo(78, -312);
  ctx.quadraticCurveTo(40, -330, 22, -362);
  ctx.quadraticCurveTo(-20, -338, -78, -312);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
}

// Beard hugs the jaw below the mouth; drawn before the face so the mouth stays visible
function beard(ctx: CanvasRenderingContext2D, ch: CharacterDef) {
  ctx.fillStyle = ch.hair;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -318, 76, Math.PI * 0.08, Math.PI * 0.92);
  ctx.quadraticCurveTo(-40, -226, 0, -222);
  ctx.quadraticCurveTo(40, -226, 76 * Math.cos(Math.PI * 0.08), -318 + 76 * Math.sin(Math.PI * 0.08));
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = ch.skin;
  ctx.beginPath(); ctx.ellipse(4, -278, 26, 16, 0, 0, Math.PI * 2); ctx.fill();
}

function mustache(ctx: CanvasRenderingContext2D, ch: CharacterDef, fx: number) {
  ctx.fillStyle = ch.hair;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2.5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(fx + 2, -291);
    ctx.quadraticCurveTo(fx + 2 + side * 16, -299, fx + 2 + side * 30, -286);
    ctx.quadraticCurveTo(fx + 2 + side * 16, -285, fx + 2, -284);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
}

function accessory(ctx: CanvasRenderingContext2D, ch: CharacterDef, fx: number) {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  if (ch.accessory === 'glasses') {
    ctx.lineWidth = 4;
    for (const dx of [-26, 26]) { ctx.beginPath(); ctx.arc(fx + dx, -322, 21, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(fx - 5, -324); ctx.lineTo(fx + 5, -324); ctx.stroke();
  } else if (ch.accessory === 'cap') {
    ctx.fillStyle = shade(ch.shirt, -0.12);
    ctx.beginPath(); ctx.arc(0, -334, 80, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(70, -336, 52, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (ch.accessory === 'bow') {
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath(); ctx.moveTo(40, -386); ctx.lineTo(14, -406); ctx.lineTo(14, -366); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, -386); ctx.lineTo(66, -406); ctx.lineTo(66, -366); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(40, -386, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

type EyeKind = 'open' | 'closed' | 'happy' | 'big' | 'half' | 'tiny' | 'hollow';

function eye(ctx: CanvasRenderingContext2D, ex: number, ey: number, kind: EyeKind, skin: string) {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (kind === 'closed') {
    ctx.beginPath(); ctx.moveTo(ex - 12, ey + 2); ctx.quadraticCurveTo(ex, ey + 8, ex + 12, ey + 2); ctx.stroke();
    return;
  }
  if (kind === 'happy') {
    ctx.beginPath(); ctx.moveTo(ex - 13, ey + 5); ctx.quadraticCurveTo(ex, ey - 12, ex + 13, ey + 5); ctx.stroke();
    return;
  }
  if (kind === 'hollow') {
    ctx.fillStyle = '#05050a';
    ctx.beginPath(); ctx.ellipse(ex, ey + 2, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = '#cfe8ff'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#e8f6ff';
    ctx.beginPath(); ctx.arc(ex + 1, ey + 3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    return;
  }
  const big = kind === 'big' || kind === 'tiny';
  const rx = big ? 16 : 13, ry = big ? 21 : 17;
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = OUTLINE;
  ctx.beginPath(); ctx.arc(ex + 3, ey + 2, kind === 'tiny' ? 3.5 : kind === 'big' ? 5.5 : 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(ex + 5, ey - 1, 2.4, 0, Math.PI * 2); ctx.fill();
  if (kind === 'half') {
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.rect(ex - rx - 2, ey - ry - 2, rx * 2 + 4, ry + 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(ex - rx, ey); ctx.lineTo(ex + rx, ey); ctx.stroke();
  }
}

function brow(ctx: CanvasRenderingContext2D, ex: number, side: -1 | 1, y: number, innerDrop: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ex - side * 12, y + innerDrop);
  ctx.lineTo(ex + side * 13, y - innerDrop * 0.4);
  ctx.stroke();
}

function face(ctx: CanvasRenderingContext2D, ch: CharacterDef, st: PoseState, fx: number) {
  const e = st.expression;
  const lx = fx - 26, rx = fx + 26, ey = -322;
  const browColor = shade(ch.hair, -0.15);

  let le: EyeKind = 'open', re: EyeKind = 'open';
  let browY = -348, drop = 0, rightBrowExtra = 0;
  if (e === 'happy') { le = re = 'happy'; browY = -352; }
  if (e === 'sad') { drop = -6; }
  if (e === 'angry') { drop = 8; browY = -344; }
  if (e === 'surprised') { le = re = 'big'; browY = -362; }
  if (e === 'wink') { re = 'happy'; }
  if (e === 'sleepy') { le = re = 'half'; browY = -344; }
  if (e === 'smirk') { rightBrowExtra = -7; }
  if (e === 'scared') { le = re = 'tiny'; browY = -360; drop = -9; }
  if (ch.kind === 'ghost') { le = re = 'hollow'; browY = -350; drop = 6; }
  if (st.blink && le !== 'happy' && le !== 'hollow') le = 'closed';
  if (st.blink && re !== 'happy' && re !== 'hollow') re = 'closed';

  eye(ctx, lx, ey, le, ch.skin);
  eye(ctx, rx, ey, re, ch.skin);
  brow(ctx, lx, -1, browY, drop, browColor);
  brow(ctx, rx, 1, browY + rightBrowExtra, drop, browColor);

  ctx.fillStyle = ch.kind === 'ghost' ? 'rgba(120,140,170,0.25)' : 'rgba(255,110,130,0.28)';
  for (const dx of [-44, 44]) { ctx.beginPath(); ctx.ellipse(fx + dx, -292, 13, 8, 0, 0, Math.PI * 2); ctx.fill(); }

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(fx + 4, -312); ctx.quadraticCurveTo(fx + 12, -300, fx + 2, -298); ctx.stroke();

  mouth(ctx, e, st, fx);
}

function mouth(ctx: CanvasRenderingContext2D, e: Expression, st: PoseState, fx: number) {
  const mx = fx + 2, my = -276;
  ctx.strokeStyle = OUTLINE;
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  const open = st.talking ? st.mouth : 0;
  if (open > 0.06) {
    const w = (e === 'happy' ? 22 : e === 'surprised' ? 14 : 18) + open * 6;
    const h = 4 + open * (e === 'surprised' ? 30 : 24);
    ctx.fillStyle = '#6b1d2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (e === 'happy' || e === 'wink') {
      ctx.moveTo(mx - w, my - 2);
      ctx.quadraticCurveTo(mx, my + 2, mx + w, my - 2);
      ctx.quadraticCurveTo(mx, my + h * 2, mx - w, my - 2);
    } else {
      ctx.ellipse(mx, my + h * 0.3, w, h, 0, 0, Math.PI * 2);
    }
    ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#ff7b8a';
    ctx.beginPath(); ctx.ellipse(mx, my + h * 1.1, w * 0.7, h * 0.55, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  ctx.beginPath();
  switch (e) {
    case 'happy':
      ctx.fillStyle = '#6b1d2a';
      ctx.moveTo(mx - 22, my - 4); ctx.quadraticCurveTo(mx, my + 2, mx + 22, my - 4);
      ctx.quadraticCurveTo(mx, my + 28, mx - 22, my - 4);
      ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      return;
    case 'sad': ctx.moveTo(mx - 15, my + 8); ctx.quadraticCurveTo(mx, my - 6, mx + 15, my + 8); break;
    case 'angry': ctx.moveTo(mx - 16, my + 4); ctx.quadraticCurveTo(mx, my - 1, mx + 16, my + 4); break;
    case 'surprised':
      ctx.fillStyle = '#6b1d2a';
      ctx.ellipse(mx, my + 4, 9, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
      return;
    case 'wink':
    case 'smirk': ctx.moveTo(mx - 14, my + 2); ctx.quadraticCurveTo(mx + 4, my + 8, mx + 18, my - 6); break;
    case 'sleepy': ctx.moveTo(mx - 8, my + 2); ctx.lineTo(mx + 8, my + 2); break;
    case 'scared':
      ctx.moveTo(mx - 14, my + 4);
      for (let i = 1; i <= 6; i++) ctx.lineTo(mx - 14 + i * (28 / 6), my + 4 + (i % 2 ? -4 : 3));
      break;
    default: ctx.moveTo(mx - 14, my); ctx.quadraticCurveTo(mx, my + 9, mx + 14, my);
  }
  ctx.stroke();
}

// Draws a character with feet at (0,0), facing +x; caller applies position, scale and facing flip
export function drawCharacter(ctx: CanvasRenderingContext2D, ch: CharacterDef, st: PoseState, t: number, phase: number) {
  const breathe = 1 + Math.sin(t * 2.2 + phase) * 0.012;
  const bob = st.talking ? -st.mouth * 4 : 0;
  const [bu, bl, fu, fl] = armAngles(st, t);
  const fx = 10;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 2, 70, 13, 0, 0, Math.PI * 2); ctx.fill();

  if (ch.kind === 'ghost') {
    ctx.globalAlpha *= 0.84 + Math.sin(t * 7 + phase) * 0.06;
    ctx.translate(0, -26 - Math.sin(t * 1.6 + phase) * 9);
    ghostDress(ctx, ch, t);
  } else legs(ctx, ch);
  ctx.scale(1, breathe);
  ctx.translate(0, bob);

  arm(ctx, -46, -218, bu, bl, ch);

  ctx.fillStyle = ch.shirt;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  roundRect(ctx, -56, -238, 112, 140, 32); ctx.fill(); ctx.stroke();
  ctx.fillStyle = shade(ch.shirt, -0.1);
  roundRect(ctx, -56, -122, 112, 22, 10); ctx.fill(); ctx.stroke();
  drawItems(ctx, ch, 'body');

  ctx.fillStyle = ch.skin;
  ctx.fillRect(-13, -262, 26, 28);
  ctx.beginPath(); ctx.moveTo(-13, -262); ctx.lineTo(-13, -236); ctx.moveTo(13, -262); ctx.lineTo(13, -236); ctx.stroke();

  const headTilt = st.talking ? Math.sin(t * 7 + phase) * 0.025 : Math.sin(t * 1.3 + phase) * 0.012;
  ctx.save();
  ctx.translate(0, -262);
  ctx.rotate(headTilt);
  ctx.translate(0, 262);
  hairBack(ctx, ch);
  ctx.fillStyle = ch.skin;
  ctx.beginPath(); ctx.arc(-64, -316, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -318, 74, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (ch.facialHair === 'beard') beard(ctx, ch);
  face(ctx, ch, st, fx);
  if (ch.facialHair === 'mustache' || ch.facialHair === 'beard') mustache(ctx, ch, fx);
  if (ch.kind === 'ghost') ghostHair(ctx, ch, t); else hairFront(ctx, ch);
  accessory(ctx, ch, fx);
  drawItems(ctx, ch, 'head');
  ctx.restore();

  arm(ctx, 46, -218, fu, fl, ch);
  ctx.restore();
}

export const CHARACTER_HEIGHT = 410;

export const ITEM_BASE = 160; // width in character units at scale 1

// Uploaded outfit pictures; drawn once their image has loaded
function drawItems(ctx: CanvasRenderingContext2D, ch: CharacterDef, part: 'body' | 'head') {
  for (const it of ch.items ?? []) {
    if (it.part !== part) continue;
    const img = getImage(it.assetId);
    if (!img || !img.width) continue;
    const w = ITEM_BASE * it.scale, h = (w * img.height) / img.width;
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate((it.rot * Math.PI) / 180);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
}
