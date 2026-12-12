import { useEffect, useRef, useState } from 'react';
import type { CharacterDef, OutfitItem } from '../types';
import { uid } from '../store';
import { drawCharacter, ITEM_BASE } from '../engine/character';
import { getImage, loadImage } from '../engine/backgrounds';
import { ConfirmDelete, UploadButton, uploadOutfit } from './Library';
import { useAssets, useBlobUrl } from './useAssets';

const CW = 280, CH = 320, K = 0.66, OX = CW / 2, OY = CH - 14;
const DEFAULTS: Record<OutfitItem['part'], Pick<OutfitItem, 'x' | 'y' | 'scale'>> = {
  body: { x: 0, y: -168, scale: 0.8 },
  head: { x: 0, y: -395, scale: 0.9 },
};

function itemSize(it: OutfitItem) {
  const img = getImage(it.assetId);
  const w = ITEM_BASE * it.scale;
  return { w, h: img && img.width ? (w * img.height) / img.width : w };
}

function OutfitPick({ id, onClick }: { id: string; onClick: () => void }) {
  const url = useBlobUrl(id);
  return <button className="outfit-pick" style={url ? { backgroundImage: `url(${url})` } : undefined} onClick={onClick} title="Put on" />;
}

// Live preview where outfit pictures are dragged into place, resized and rotated
export function OutfitEditor({ ch, edit }: { ch: CharacterDef; edit: (fn: (c: CharacterDef) => void) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const outfits = useAssets('outfit');
  const [sel, setSel] = useState<string>();
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; px: number; py: number } | null>(null);
  const [removeBg, setRemoveBg] = useState(true);
  const [, setLoaded] = useState(0);
  const items = (ch.items ?? []).map((it) => (drag && drag.id === it.id ? { ...it, x: drag.x, y: drag.y } : it));
  const cur = items.find((i) => i.id === sel);

  useEffect(() => {
    Promise.all((ch.items ?? []).map((i) => loadImage(i.assetId))).then(() => setLoaded((n) => n + 1));
  }, [ch.items]);

  useEffect(() => {
    const c = ref.current!;
    const dpr = window.devicePixelRatio || 1;
    c.width = CW * dpr; c.height = CH * dpr;
    const g = c.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, CW, CH);
    g.translate(OX, OY);
    g.scale(K, K);
    drawCharacter(g, { ...ch, items }, { expression: 'happy', pose: 'idle', prevPose: 'idle', poseBlend: 1, mouth: 0, talking: false, blink: false }, 0, 0);
    if (cur) {
      const { w, h } = itemSize(cur);
      g.save();
      g.translate(cur.x, cur.y);
      g.rotate((cur.rot * Math.PI) / 180);
      g.strokeStyle = '#7c5cff';
      g.lineWidth = 3 / K;
      g.setLineDash([8, 6]);
      g.strokeRect(-w / 2, -h / 2, w, h);
      g.restore();
    }
  });

  const toChar = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left - OX) / K, y: (e.clientY - r.top - OY) / K };
  };

  function down(e: React.PointerEvent) {
    const p = toChar(e);
    const hit = [...items].reverse().find((it) => {
      const { w, h } = itemSize(it);
      const a = (-it.rot * Math.PI) / 180, dx = p.x - it.x, dy = p.y - it.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(lx) <= w / 2 && Math.abs(ly) <= h / 2;
    });
    setSel(hit?.id);
    if (hit) {
      (e.target as Element).setPointerCapture(e.pointerId);
      setDrag({ id: hit.id, x: hit.x, y: hit.y, px: p.x, py: p.y });
    }
  }
  function move(e: React.PointerEvent) {
    if (!drag) return;
    const p = toChar(e);
    const it = ch.items!.find((i) => i.id === drag.id)!;
    setDrag({ ...drag, x: Math.round(it.x + p.x - drag.px), y: Math.round(it.y + p.y - drag.py) });
  }
  function up() {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    edit((c) => { const it = c.items?.find((i) => i.id === d.id); if (it) { it.x = d.x; it.y = d.y; } });
  }

  function wear(assetId: string, part: OutfitItem['part'] = 'body') {
    const it: OutfitItem = { id: uid(), assetId, part, rot: 0, ...DEFAULTS[part] };
    edit((c) => { c.items = [...(c.items ?? []), it]; });
    setSel(it.id);
  }
  const editSel = (fn: (i: OutfitItem) => void) => edit((c) => { const it = c.items?.find((i) => i.id === sel); if (it) fn(it); });

  return (
    <div className="outfit-editor">
      <canvas ref={ref} style={{ width: CW, height: CH }} className="outfit-canvas"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <p className="hint">Click a piece to select it, then drag it into place.</p>
      {cur && (
        <div className="field">
          <div className="field-row">
            <div className="field"><label>Attached to</label>
              <select value={cur.part} onChange={(e) => editSel((i) => { i.part = e.target.value as OutfitItem['part']; })}>
                <option value="body">Body (clothes)</option>
                <option value="head">Head (hats, masks, glasses)</option>
              </select>
            </div>
          </div>
          <label className="field-label">Size</label>
          <input type="range" min={0.15} max={3} step={0.05} value={cur.scale} onChange={(e) => editSel((i) => { i.scale = Number(e.target.value); })} />
          <label className="field-label">Rotate ({cur.rot}°)</label>
          <input type="range" min={-180} max={180} step={1} value={cur.rot} onChange={(e) => editSel((i) => { i.rot = Number(e.target.value); })} />
          <div className="row gap">
            <button className="btn small" onClick={() => edit((c) => { const l = c.items!; const i = l.findIndex((x) => x.id === sel); if (i < l.length - 1) [l[i], l[i + 1]] = [l[i + 1], l[i]]; })}>Bring forward</button>
            <button className="btn small" onClick={() => edit((c) => { const l = c.items!; const i = l.findIndex((x) => x.id === sel); if (i > 0) [l[i], l[i - 1]] = [l[i - 1], l[i]]; })}>Send back</button>
            <ConfirmDelete label="Take off" onConfirm={() => { edit((c) => { c.items = c.items?.filter((i) => i.id !== sel); }); setSel(undefined); }} />
          </div>
        </div>
      )}
      <div className="field">
        <div className="panel-head">
          <label>My outfits</label>
          <UploadButton accept="image/*" label="+ Upload" onFile={async (f) => { const a = await uploadOutfit(f, removeBg); await loadImage(a.id); wear(a.id); }} />
        </div>
        <label className="toggle"><input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} /> Remove plain background</label>
        {outfits.length === 0 && <p className="hint">Upload a picture of a shirt, dress, hat or anything else. PNGs with a transparent background look best.</p>}
        <div className="outfit-grid">
          {outfits.map((a) => <OutfitPick key={a.id} id={a.id} onClick={async () => { await loadImage(a.id); wear(a.id); }} />)}
        </div>
      </div>
    </div>
  );
}
