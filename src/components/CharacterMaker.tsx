import { useState } from 'react';
import type { Accessory, FacialHair, HairStyle, LowerWear } from '../types';
import { BASES, CLOTH_COLOURS, HAIR_COLOURS, SKINS, type CharacterTemplate } from '../engine/characterLibrary';
import { CharacterThumb } from './Thumbs';

const HAIR: { id: HairStyle; label: string }[] = [
  { id: 'short', label: 'Short' }, { id: 'spiky', label: 'Spiky' }, { id: 'curly', label: 'Curly' },
  { id: 'long', label: 'Long' }, { id: 'bun', label: 'Bun' }, { id: 'bald', label: 'Bald' },
];
const BOTTOMS: { id: LowerWear; label: string }[] = [{ id: 'pants', label: 'Pants' }, { id: 'shorts', label: 'Shorts' }, { id: 'skirt', label: 'Skirt' }];
const EXTRAS: { id: Accessory; label: string }[] = [{ id: 'none', label: 'None' }, { id: 'glasses', label: 'Glasses' }, { id: 'cap', label: 'Cap' }, { id: 'bow', label: 'Bow' }];
const FACIAL: { id: FacialHair; label: string }[] = [{ id: 'none', label: 'None' }, { id: 'mustache', label: 'Mustache' }, { id: 'beard', label: 'Beard' }];
const AGES: { size: number; label: string }[] = [{ size: 0.8, label: 'Kid' }, { size: 0.9, label: 'Teen' }, { size: 1, label: 'Adult' }];

const pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];

function Swatches({ colours, value, onPick }: { colours: string[]; value: string; onPick: (c: string) => void }) {
  return (
    <div className="swatches">
      {colours.map((c) => <button key={c} className={'swatch' + (c === value ? ' on' : '')} style={{ background: c }} onClick={() => onPick(c)} title={c} />)}
      <label className="swatch custom" title="Any colour"><input type="color" value={value} onChange={(e) => onPick(e.target.value)} />+</label>
    </div>
  );
}

function Chips<T extends string | number>({ items, value, onPick }: { items: { id: T; label: string }[]; value: T; onPick: (v: T) => void }) {
  return <div className="chips">{items.map((x) => <button key={String(x.id)} className={'chip text' + (x.id === value ? ' on' : '')} onClick={() => onPick(x.id)}>{x.label}</button>)}</div>;
}

// Step-free character builder: pick a base, change looks, see it live
export function CharacterMaker({ onDone, onClose }: { onDone: (t: CharacterTemplate, save: boolean) => void; onClose: () => void }) {
  const [t, setT] = useState<CharacterTemplate>({ ...BASES[0].t, name: '' });
  const [save, setSave] = useState(true);
  const set = (patch: Partial<CharacterTemplate>) => setT((x) => ({ ...x, ...patch }));

  function random() {
    const b = pick(BASES).t;
    set({
      gender: b.gender, size: b.size, hairStyle: pick(HAIR).id, hair: pick(HAIR_COLOURS), skin: pick(SKINS), shirt: pick(CLOTH_COLOURS),
      lower: pick(CLOTH_COLOURS), lowerWear: pick(BOTTOMS).id, accessory: pick(EXTRAS).id,
      facialHair: b.gender === 'male' && (b.size ?? 1) >= 1 ? pick(FACIAL).id : 'none', voicePitch: b.voicePitch,
    });
  }

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal wide maker" onClick={(e) => e.stopPropagation()}>
        <h2>Create your own character</h2>
        <div className="maker-body">
          <div className="maker-preview">
            <CharacterThumb ch={{ ...t, id: 'maker' }} size={300} full />
            <button className="btn small" onClick={random}>🎲 Surprise me</button>
          </div>
          <div className="maker-controls">
            <div className="field"><label>Start from</label>
              <div className="chips">{BASES.map((b) => <button key={b.label} className="chip text" onClick={() => setT({ ...b.t, name: t.name })}>{b.emoji} {b.label}</button>)}</div>
            </div>
            <div className="field-row">
              <div className="field"><label>Name</label><input value={t.name} placeholder="e.g. Chintu" onChange={(e) => set({ name: e.target.value })} /></div>
              <div className="field"><label>Gender</label>
                <Chips items={[{ id: 'female', label: 'Female' }, { id: 'male', label: 'Male' }]} value={t.gender ?? 'female'} onPick={(g) => set({ gender: g as 'male' | 'female', facialHair: g === 'female' ? 'none' : t.facialHair })} />
              </div>
            </div>
            <div className="field"><label>Age</label><Chips items={AGES.map((a) => ({ id: a.size, label: a.label }))} value={t.size ?? 1} onPick={(size) => set({ size })} /></div>
            <div className="field"><label>Skin</label><Swatches colours={SKINS} value={t.skin} onPick={(skin) => set({ skin })} /></div>
            <div className="field"><label>Hair</label>
              <Chips items={HAIR} value={t.hairStyle} onPick={(hairStyle) => set({ hairStyle })} />
              <Swatches colours={HAIR_COLOURS} value={t.hair} onPick={(hair) => set({ hair })} />
            </div>
            {t.gender === 'male' && <div className="field"><label>Facial hair</label><Chips items={FACIAL} value={t.facialHair ?? 'none'} onPick={(facialHair) => set({ facialHair })} /></div>}
            <div className="field"><label>Top</label><Swatches colours={CLOTH_COLOURS} value={t.shirt} onPick={(shirt) => set({ shirt })} /></div>
            <div className="field"><label>Bottom</label>
              <Chips items={BOTTOMS} value={t.lowerWear} onPick={(lowerWear) => set({ lowerWear })} />
              <Swatches colours={CLOTH_COLOURS} value={t.lower} onPick={(lower) => set({ lower })} />
            </div>
            <div className="field-row">
              <div className="field"><label>Extra</label><Chips items={EXTRAS} value={t.accessory} onPick={(accessory) => set({ accessory })} /></div>
              <div className="field"><label>Type</label><Chips items={[{ id: 'human', label: 'Person' }, { id: 'ghost', label: 'Ghost' }]} value={t.kind ?? 'human'} onPick={(kind) => set({ kind: kind as 'human' | 'ghost' })} /></div>
            </div>
            <div className="field"><label>Voice ({t.voicePitch < 0.9 ? 'deep' : t.voicePitch > 1.3 ? 'high' : 'medium'})</label>
              <input type="range" min={0.5} max={1.9} step={0.05} value={t.voicePitch} onChange={(e) => set({ voicePitch: Number(e.target.value) })} />
            </div>
            <p className="hint">Clothes from your own pictures can be added after this in Cast → Outfit.</p>
          </div>
        </div>
        <div className="row gap">
          <label className="toggle"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} /> Also save to My characters (use in any story)</label>
          <div className="grow" />
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={() => onDone({ ...t, name: t.name.trim() || 'New character' }, save)}>Add to story</button>
        </div>
      </div>
    </div>
  );
}
