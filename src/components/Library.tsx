import { useRef, useState } from 'react';
import type { Asset } from '../types';
import { addAsset, deleteAsset } from '../store';
import { audioCtx, USER_SOUND } from '../engine/audio';
import { AMBIENCES, SOUNDS } from '../engine/sfxList';
import { prepareImage, useAssets, useBlobUrl } from './useAssets';

// Two-step delete so nothing disappears on a single misclick
export function ConfirmDelete({ onConfirm, label = '✕' }: { onConfirm: () => void; label?: string }) {
  const [ask, setAsk] = useState(false);
  if (!ask) return <button className="icon-btn danger" title="Delete" onClick={(e) => { e.stopPropagation(); setAsk(true); }}>{label}</button>;
  return (
    <span className="confirm" onClick={(e) => e.stopPropagation()}>
      <button className="btn danger small" onClick={() => { setAsk(false); onConfirm(); }}>Delete</button>
      <button className="btn ghost small" onClick={() => setAsk(false)}>Keep</button>
    </span>
  );
}

const baseName = (f: File) => f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Untitled';

export async function uploadImage(f: File) {
  return addAsset('image', baseName(f), await prepareImage(f, 1920, false));
}
export async function uploadOutfit(f: File, removeBg: boolean) {
  return addAsset('outfit', baseName(f), await prepareImage(f, 800, removeBg));
}
export async function uploadSound(f: File): Promise<Asset | string> {
  if (f.size > 15 * 1024 * 1024) return 'That file is over 15 MB. Use a shorter sound.';
  try { await audioCtx().decodeAudioData(await f.arrayBuffer()); } catch { return "That file isn't a sound this browser can play (try MP3 or WAV)."; }
  return addAsset('sound', baseName(f), f);
}

// Hidden file input opened by a button
export function UploadButton({ accept, label, onFile, className = 'btn small' }: { accept: string; label: string; onFile: (f: File) => unknown; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button className={className} disabled={busy} onClick={() => ref.current?.click()}>{busy ? 'Uploading…' : label}</button>
      <input ref={ref} type="file" accept={accept} hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        setBusy(true);
        try { await onFile(f); } finally { setBusy(false); }
      }} />
    </>
  );
}

function Thumb({ id }: { id: string }) {
  const url = useBlobUrl(id);
  return <span className="asset-thumb" style={url ? { backgroundImage: `url(${url})` } : undefined} />;
}

function SoundPreview({ id }: { id: string }) {
  const url = useBlobUrl(id);
  const ref = useRef<HTMLAudioElement>(null);
  const [on, setOn] = useState(false);
  return (
    <>
      <button className="icon-btn" title="Listen" onClick={() => { const a = ref.current!; if (on) { a.pause(); a.currentTime = 0; } else a.play(); }}>{on ? '■' : '▶'}</button>
      {url && <audio ref={ref} src={url} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => setOn(false)} />}
    </>
  );
}

// Uploaded backgrounds as a picker grid with delete buttons
export function UploadsGrid({ selected, onPick, onDeleted }: { selected?: string; onPick: (id: string) => void; onDeleted: (id: string) => void }) {
  const images = useAssets('image');
  return (
    <div className="bg-grid">
      {images.map((a) => (
        <div key={a.id} className={'bg-btn photo upload' + (selected === a.id ? ' on' : '')} onClick={() => onPick(a.id)} title={a.name}>
          <Thumb id={a.id} />
          <span className="upload-name">{a.name}</span>
          <span className="upload-del"><ConfirmDelete onConfirm={async () => { await deleteAsset(a.id); onDeleted(a.id); }} /></span>
        </div>
      ))}
    </div>
  );
}

// Dropdown of built-in plus uploaded sounds
export function SoundSelect({ value, onChange, ambient }: { value?: string; onChange: (v?: string) => void; ambient?: boolean }) {
  const mine = useAssets('sound');
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">None</option>
      <optgroup label="Built-in">
        {(ambient ? AMBIENCES : SOUNDS).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
      </optgroup>
      {mine.length > 0 && (
        <optgroup label="My sounds">
          {mine.map((s) => <option key={s.id} value={USER_SOUND + s.id}>{s.name}</option>)}
        </optgroup>
      )}
    </select>
  );
}

// "My files" tab: every upload in one place
export function LibraryTab({ onDeleted }: { onDeleted: (a: Asset) => void }) {
  const images = useAssets('image');
  const outfits = useAssets('outfit');
  const sounds = useAssets('sound');
  const [removeBg, setRemoveBg] = useState(true);
  const [err, setErr] = useState<string>();
  const row = (a: Asset, extra: React.ReactNode) => (
    <div key={a.id} className="asset-row">
      {extra}
      <span className="grow" title={a.name}>{a.name}</span>
      <ConfirmDelete onConfirm={async () => { await deleteAsset(a.id); onDeleted(a); }} />
    </div>
  );
  return (
    <div className="tab-body">
      <p className="hint">Files you upload stay in this browser and can be used in any story.</p>
      <div className="field">
        <div className="panel-head"><label>Backgrounds ({images.length})</label><UploadButton accept="image/*" label="+ Upload" onFile={uploadImage} /></div>
        {images.map((a) => row(a, <Thumb id={a.id} />))}
      </div>
      <div className="field">
        <div className="panel-head"><label>Outfits &amp; stickers ({outfits.length})</label><UploadButton accept="image/*" label="+ Upload" onFile={(f) => uploadOutfit(f, removeBg)} /></div>
        <label className="toggle"><input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} /> Remove plain background when uploading</label>
        {outfits.map((a) => row(a, <Thumb id={a.id} />))}
        <p className="hint">Put them on a character in Cast → Outfit.</p>
      </div>
      <div className="field">
        <div className="panel-head"><label>Sounds ({sounds.length})</label>
          <UploadButton accept="audio/*" label="+ Upload" onFile={async (f) => { const r = await uploadSound(f); setErr(typeof r === 'string' ? r : undefined); }} />
        </div>
        {err && <p className="err">{err}</p>}
        {sounds.map((a) => row(a, <SoundPreview id={a.id} />))}
        <p className="hint">Use them on any line (Sound effect) or as a scene's Background sound.</p>
      </div>
    </div>
  );
}
