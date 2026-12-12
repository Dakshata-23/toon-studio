import { useEffect, useState } from 'react';
import type { Asset, Project } from '../types';
import { getBlob, listAssets, onAssetsChange, registerAsset } from '../store';

// Live list of the user's uploads of one kind, newest first
export function useAssets(kind: Asset['kind']): Asset[] {
  const [list, setList] = useState<Asset[]>([]);
  useEffect(() => {
    const load = () => listAssets().then((all) => setList(all.filter((a) => a.kind === kind).sort((a, b) => b.createdAt - a.createdAt)));
    load();
    return onAssetsChange(load);
  }, [kind]);
  return list;
}

// Object URL for an uploaded file, revoked when the component goes away
export function useBlobUrl(id: string): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let u: string | undefined;
    getBlob(id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [id]);
  return url;
}

// Backgrounds uploaded before the uploads library existed get listed in it
export async function adoptLegacyImages(p: Project) {
  const known = new Set((await listAssets()).map((a) => a.id));
  for (const s of p.scenes) {
    const id = s.customImageId;
    if (id && !known.has(id) && (await getBlob(id))) {
      known.add(id);
      await registerAsset({ id, kind: 'image', name: s.name || 'Uploaded image', createdAt: Date.now() });
    }
  }
}

function loadImg(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(blob);
  });
}

// Shrinks big pictures so storage stays small; optionally clears the plain background around a clothing photo
export async function prepareImage(file: Blob, maxSide: number, removeBg: boolean): Promise<Blob> {
  const img = await loadImg(file);
  const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(img.src);
  if (removeBg) clearBackground(g, w, h);
  return new Promise((resolve) => c.toBlob((b) => resolve(b!), removeBg ? 'image/png' : 'image/jpeg', 0.9));
}

// Flood fill from the edges: removes pixels close to the corner colour that touch the border
function clearBackground(g: CanvasRenderingContext2D, w: number, h: number) {
  const im = g.getImageData(0, 0, w, h);
  const d = im.data;
  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  const ref = [0, 1, 2].map((ch) => corners.reduce((n, p) => n + d[p * 4 + ch], 0) / 4);
  const dist = (p: number) => Math.abs(d[p * 4] - ref[0]) + Math.abs(d[p * 4 + 1] - ref[1]) + Math.abs(d[p * 4 + 2] - ref[2]);
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const p = stack.pop()!;
    if (seen[p]) continue;
    seen[p] = 1;
    const dd = dist(p);
    if (dd > 70) continue;
    d[p * 4 + 3] = dd < 40 ? 0 : Math.round(((dd - 40) / 30) * 255);
    const x = p % w, y = (p / w) | 0;
    if (x > 0) stack.push(p - 1);
    if (x < w - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - w);
    if (y < h - 1) stack.push(p + w);
  }
  g.putImageData(im, 0, 0);
}
