import type { BackgroundId } from '../types';
import { getBlob } from '../store';

export const W = 1280;
export const H = 720;
export const GROUND_Y = 650;

export const BACKGROUNDS: { id: BackgroundId; label: string }[] = [
  { id: 'park', label: 'Park' },
  { id: 'room', label: 'Living room' },
  { id: 'classroom', label: 'Classroom' },
  { id: 'street', label: 'Street' },
  { id: 'office', label: 'Office' },
  { id: 'beach', label: 'Beach' },
  { id: 'night', label: 'Night' },
  { id: 'custom', label: 'My image' },
];

const cache = new Map<string, HTMLCanvasElement>();
const images = new Map<string, CanvasImageSource & { width: number; height: number }>();

// Loaded picture (background or outfit), or undefined until loadImage finishes
export const getImage = (id: string) => images.get(id);

// Crops solid dark or light bars that are baked into an uploaded picture (letterboxed screenshots etc.)
function trimBars(img: HTMLImageElement): HTMLCanvasElement | HTMLImageElement {
  const w = img.naturalWidth, h = img.naturalHeight;
  if (!w || !h) return img;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  const lum = (x: number, y: number) => { const i = (y * w + x) * 4; return (d[i] + d[i + 1] + d[i + 2]) / 3; };
  const ref = lum(0, Math.floor(h / 2));
  if (ref > 20 && ref < 235) return img;
  const flatCol = (x: number) => { for (let y = 0; y < h; y += 4) if (Math.abs(lum(x, y) - ref) > 14) return false; return true; };
  const flatRow = (y: number) => { for (let x = 0; x < w; x += 4) if (Math.abs(lum(x, y) - ref) > 14) return false; return true; };
  let l = 0, r = w - 1, t = 0, b = h - 1;
  while (l < r && flatCol(l)) l++;
  while (r > l && flatCol(r)) r--;
  while (t < b && flatRow(t)) t++;
  while (b > t && flatRow(b)) b--;
  if (l < 4 && w - 1 - r < 4 && t < 4 && h - 1 - b < 4) return img;
  if (r - l < w * 0.3 || b - t < h * 0.3) return img;
  const out = document.createElement('canvas');
  out.width = r - l + 1; out.height = b - t + 1;
  out.getContext('2d')!.drawImage(c, l, t, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

export const PHOTOS: { url: string; label: string }[] = [
  { url: '/backgrounds/school-gate.jpg', label: 'School gate' },
  { url: '/backgrounds/classroom.jpg', label: 'Classroom' },
  { url: '/backgrounds/hallway.jpg', label: 'Corridor' },
  { url: '/backgrounds/canteen.jpg', label: 'Canteen' },
  { url: '/backgrounds/library.jpg', label: 'Library' },
  { url: '/backgrounds/playground.jpg', label: 'Playground' },
  { url: '/backgrounds/science-lab.jpg', label: 'Science room' },
  { url: '/backgrounds/auditorium.jpg', label: 'Auditorium' },
];

// id is either an uploaded image's blob id or a bundled photo URL
export async function loadImage(id: string): Promise<void> {
  if (images.has(id)) return;
  const img = new Image();
  if (id.startsWith('/') || id.startsWith('http')) img.src = id;
  else {
    const blob = await getBlob(id);
    if (!blob) return;
    img.src = URL.createObjectURL(blob);
  }
  await img.decode().catch(() => undefined);
  const uploaded = !(id.startsWith('/') || id.startsWith('http'));
  images.set(id, uploaded ? trimBars(img) : img);
  for (const k of [...cache.keys()]) if (k.includes(':' + id)) cache.delete(k);
}

export function drawBackground(ctx: CanvasRenderingContext2D, id: BackgroundId, customImageId?: string, fit: 'fill' | 'fit' = 'fill') {
  const key = id === 'custom' ? fit + ':' + (customImageId ?? '') : id;
  let c = cache.get(key);
  if (!c) {
    if (id === 'custom' && (!customImageId || !images.has(customImageId))) {
      paintPlaceholder(ctx);
      return;
    }
    c = document.createElement('canvas');
    c.width = W; c.height = H;
    paint(c.getContext('2d')!, id, customImageId, fit);
    cache.set(key, c);
  }
  ctx.drawImage(c, 0, 0);
}

function paintPlaceholder(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#d9d4e6';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#8a82a0';
  ctx.font = '600 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Upload a background image in the Scene panel', W / 2, H / 2 - 120);
}

function sky(ctx: CanvasRenderingContext2D, top: string, bottom: string) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [dx, dy, r] of [[0, 0, 34], [36, -14, 42], [78, 0, 32], [40, 12, 34]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
}

function tree(ctx: CanvasRenderingContext2D, x: number, base: number, s: number) {
  ctx.fillStyle = '#7a5134';
  ctx.fillRect(x - 14 * s, base - 140 * s, 28 * s, 140 * s);
  ctx.fillStyle = '#3f9b4f';
  for (const [dx, dy, r] of [[0, -190, 70], [-50, -150, 55], [50, -150, 55], [0, -120, 60]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, base + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.arc(x - 20 * s, base - 215 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
}

function windowFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, night = false) {
  ctx.fillStyle = '#f4efe6';
  ctx.fillRect(x - 12, y - 12, w + 24, h + 24);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, night ? '#1d2550' : '#8fd3ff'); g.addColorStop(1, night ? '#3b3f7a' : '#d8f1ff');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#f4efe6';
  ctx.fillRect(x + w / 2 - 5, y, 10, h);
  ctx.fillRect(x, y + h / 2 - 5, w, 10);
}

function paint(ctx: CanvasRenderingContext2D, id: BackgroundId, customImageId?: string, fit: 'fill' | 'fit' = 'fill') {
  switch (id) {
    case 'park': {
      sky(ctx, '#7cc8ff', '#d9f2ff');
      ctx.fillStyle = '#ffe17a';
      ctx.beginPath(); ctx.arc(1110, 110, 60, 0, Math.PI * 2); ctx.fill();
      cloud(ctx, 160, 120, 1.1); cloud(ctx, 620, 80, 0.8); cloud(ctx, 900, 170, 0.9);
      ctx.fillStyle = '#9fd77f';
      ctx.beginPath(); ctx.ellipse(300, 520, 520, 140, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(1050, 540, 500, 150, 0, 0, Math.PI * 2); ctx.fill();
      tree(ctx, 140, 560, 1.1); tree(ctx, 1150, 560, 1.2); tree(ctx, 900, 520, 0.7);
      ctx.fillStyle = '#6cc25b'; ctx.fillRect(0, 540, W, H - 540);
      ctx.fillStyle = '#e8d6a8';
      ctx.beginPath(); ctx.moveTo(500, H); ctx.quadraticCurveTo(640, 600, 760, 540); ctx.lineTo(820, 540); ctx.quadraticCurveTo(760, 620, 820, H); ctx.fill();
      ctx.fillStyle = '#ff7aa8';
      for (let i = 0; i < 26; i++) {
        const x = (i * 197) % W, y = 580 + ((i * 53) % 130);
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'room': {
      ctx.fillStyle = '#f6d9b8'; ctx.fillRect(0, 0, W, 560);
      ctx.fillStyle = '#efc99f';
      for (let x = 0; x < W; x += 80) ctx.fillRect(x, 0, 40, 560);
      ctx.fillStyle = '#b07a4f'; ctx.fillRect(0, 540, W, H - 540);
      ctx.fillStyle = '#9a6740';
      for (let x = 0; x < W; x += 160) ctx.fillRect(x, 540, 4, H - 540);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 528, W, 16);
      windowFrame(ctx, 160, 140, 260, 220);
      ctx.fillStyle = '#5b8def'; ctx.fillRect(820, 150, 180, 130);
      ctx.fillStyle = '#ffd25e'; ctx.beginPath(); ctx.arc(880, 220, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6a4630'; ctx.lineWidth = 12; ctx.strokeRect(820, 150, 180, 130);
      ctx.fillStyle = '#d0563f';
      ctx.beginPath(); ctx.roundRect(700, 400, 440, 150, 30); ctx.fill();
      ctx.fillStyle = '#b84532';
      ctx.beginPath(); ctx.roundRect(690, 360, 70, 190, 24); ctx.fill();
      ctx.beginPath(); ctx.roundRect(1080, 360, 70, 190, 24); ctx.fill();
      ctx.fillStyle = '#4caf6a';
      ctx.beginPath(); ctx.roundRect(60, 460, 70, 80, 10); ctx.fill();
      ctx.fillStyle = '#2f8a4a';
      ctx.beginPath(); ctx.ellipse(95, 420, 50, 60, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'classroom': {
      ctx.fillStyle = '#e9efd9'; ctx.fillRect(0, 0, W, 560);
      ctx.fillStyle = '#c69a6b'; ctx.fillRect(0, 540, W, H - 540);
      ctx.fillStyle = '#8b5a33'; ctx.fillRect(250, 80, 780, 340);
      ctx.fillStyle = '#2f5d46'; ctx.fillRect(266, 96, 748, 308);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
      ctx.font = '48px "Comic Sans MS", cursive'; ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText('2 + 3 = 5', 340, 190);
      ctx.fillText('A B C', 340, 280);
      ctx.beginPath(); ctx.arc(860, 230, 70, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(1150, 120, 46, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#333'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1150, 120); ctx.lineTo(1150, 92); ctx.moveTo(1150, 120); ctx.lineTo(1170, 130); ctx.stroke();
      ctx.fillStyle = '#a0703f';
      for (const x of [60, 1080]) { ctx.fillRect(x, 470, 160, 22); ctx.fillRect(x + 10, 490, 14, 60); ctx.fillRect(x + 136, 490, 14, 60); }
      break;
    }
    case 'street': {
      sky(ctx, '#9fd6ff', '#fbe7d0');
      const colors = ['#e88d67', '#f2c14e', '#7fb0c9', '#c07ab8', '#89c18a', '#e5735f'];
      let x = -20;
      for (let i = 0; x < W; i++) {
        const w = 170 + (i * 37) % 60, h = 260 + (i * 71) % 180;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(x, 520 - h, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (let wy = 520 - h + 30; wy < 470; wy += 70)
          for (let wx = x + 22; wx < x + w - 40; wx += 56) ctx.fillRect(wx, wy, 30, 40);
        x += w + 8;
      }
      ctx.fillStyle = '#b9b2a8'; ctx.fillRect(0, 520, W, 60);
      ctx.fillStyle = '#555a66'; ctx.fillRect(0, 580, W, H - 580);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < W; i += 120) ctx.fillRect(i, 680, 60, 8);
      break;
    }
    case 'office': {
      ctx.fillStyle = '#dfe6ee'; ctx.fillRect(0, 0, W, 560);
      ctx.fillStyle = '#8f9aa8'; ctx.fillRect(0, 540, W, H - 540);
      windowFrame(ctx, 90, 90, 420, 300);
      ctx.fillStyle = '#c9d6e3';
      for (let i = 0; i < 5; i++) ctx.fillRect(110 + i * 82, 230 - i * 18, 60, 160 + i * 18);
      ctx.fillStyle = '#fff'; ctx.fillRect(760, 110, 340, 200);
      ctx.strokeStyle = '#9aa'; ctx.lineWidth = 6; ctx.strokeRect(760, 110, 340, 200);
      ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(790, 280); ctx.lineTo(860, 220); ctx.lineTo(930, 250); ctx.lineTo(1060, 140); ctx.stroke();
      ctx.fillStyle = '#6b5a4c'; ctx.fillRect(700, 450, 520, 24); ctx.fillRect(720, 474, 18, 76); ctx.fillRect(1180, 474, 18, 76);
      ctx.fillStyle = '#333'; ctx.fillRect(900, 370, 140, 80);
      break;
    }
    case 'beach': {
      sky(ctx, '#5ec4ff', '#c9f0ff');
      ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.arc(220, 120, 58, 0, Math.PI * 2); ctx.fill();
      cloud(ctx, 700, 110, 1); cloud(ctx, 1000, 70, 0.7);
      ctx.fillStyle = '#2f9fd8'; ctx.fillRect(0, 380, W, 160);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4;
      for (let y = 410; y < 530; y += 34) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y + Math.sin(x / 40 + y) * 5);
        ctx.stroke();
      }
      ctx.fillStyle = '#f5dfa3'; ctx.fillRect(0, 520, W, H - 520);
      ctx.fillStyle = '#8b5a2b';
      ctx.beginPath(); ctx.moveTo(1080, 560); ctx.quadraticCurveTo(1120, 380, 1060, 230); ctx.lineTo(1080, 228); ctx.quadraticCurveTo(1145, 380, 1105, 560); ctx.fill();
      ctx.fillStyle = '#3aa356';
      for (let i = 0; i < 5; i++) {
        ctx.save(); ctx.translate(1070, 232); ctx.rotate(-1.2 + i * 0.6);
        ctx.beginPath(); ctx.ellipse(70, 0, 80, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      break;
    }
    case 'night': {
      sky(ctx, '#0e1440', '#3a3a78');
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 80; i++) {
        const x = (i * 263) % W, y = (i * 97) % 380;
        ctx.globalAlpha = 0.4 + ((i * 13) % 6) / 10;
        ctx.fillRect(x, y, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(1050, 130, 60, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0e1440'; ctx.beginPath(); ctx.arc(1075, 115, 52, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#23274f';
      for (const [x, w, h] of [[40, 220, 200], [300, 180, 260], [560, 240, 180], [880, 200, 230]]) {
        ctx.fillRect(x, 540 - h, w, h);
        ctx.beginPath(); ctx.moveTo(x - 15, 540 - h); ctx.lineTo(x + w / 2, 540 - h - 80); ctx.lineTo(x + w + 15, 540 - h); ctx.fill();
        ctx.fillStyle = '#ffd966';
        ctx.fillRect(x + 30, 560 - h, 40, 44); ctx.fillRect(x + w - 70, 560 - h, 40, 44);
        ctx.fillStyle = '#23274f';
      }
      ctx.fillStyle = '#1d3b2a'; ctx.fillRect(0, 540, W, H - 540);
      break;
    }
    case 'custom': {
      const img = customImageId ? images.get(customImageId) : undefined;
      if (!img) return;
      const cover = Math.max(W / img.width, H / img.height);
      const cw = img.width * cover, chh = img.height * cover;
      if (fit === 'fit') {
        // blurred fill behind the whole picture
        ctx.filter = 'blur(28px) brightness(0.6)';
        ctx.drawImage(img, (W - cw) / 2 - 40, (H - chh) / 2 - 40, cw + 80, chh + 80);
        ctx.filter = 'none';
        const s = Math.min(W / img.width, H / img.height);
        const w = img.width * s, h = img.height * s;
        ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      } else ctx.drawImage(img, (W - cw) / 2, (H - chh) / 2, cw, chh);
      break;
    }
  }
}
