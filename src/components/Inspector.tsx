import { useEffect, useRef, useState } from 'react';
import type { Accessory, BackgroundId, CameraMode, CharacterDef, CharacterKind, HairStyle, LowerWear, Project, Scene, SceneFx, Tint } from '../types';
import { HORROR_FX, NO_FX } from '../engine/fx';
import { LibraryTab, SoundSelect, UploadsGrid, uploadImage } from './Library';
import { OutfitEditor } from './OutfitEditor';
import { CharacterMaker } from './CharacterMaker';
import { ConfirmDelete } from './Library';
import { LIBRARY, type CharacterTemplate } from '../engine/characterLibrary';
import { addAsset, deleteAsset, getBlob } from '../store';
import { useAssets } from './useAssets';
import type { FacialHair } from '../types';
import { elevenVoices, type ElevenVoice } from '../engine/eleven';
import { BACKGROUNDS, PHOTOS } from '../engine/backgrounds';
import { CharacterThumb } from './Thumbs';
import { newActor, newCharacter } from '../sample';
import { NATURAL_VOICES, genderOf, naturalVoiceOf } from '../engine/voices';
import type { Gender } from '../types';

interface Props {
  project: Project;
  scene: Scene;
  selectedActorId?: string;
  onSelectActor: (id?: string) => void;
  update: (fn: (p: Project) => void) => void;
  updateScene: (fn: (s: Scene) => void) => void;
}

export function Inspector(props: Props) {
  const [tab, setTab] = useState<'scene' | 'cast' | 'files'>('scene');
  return (
    <aside className="inspector">
      <div className="tabs">
        <button className={tab === 'scene' ? 'on' : ''} onClick={() => setTab('scene')}>Scene</button>
        <button className={tab === 'cast' ? 'on' : ''} onClick={() => setTab('cast')}>Cast</button>
        <button className={tab === 'files' ? 'on' : ''} onClick={() => setTab('files')}>My files</button>
      </div>
      {tab === 'scene' ? <SceneTab {...props} /> : tab === 'cast' ? <CastTab {...props} />
        : <LibraryTab onDeleted={(a) => props.update((p) => forgetAsset(p, a.id))} />}
    </aside>
  );
}

// Drops every reference to a deleted upload from the story
function forgetAsset(p: Project, id: string) {
  const snd = 'u:' + id;
  for (const s of p.scenes) {
    if (s.customImageId === id) { s.customImageId = undefined; s.background = 'park'; }
    if (s.ambience === snd) s.ambience = undefined;
    for (const l of s.lines) if (l.sfx === snd) l.sfx = undefined;
  }
  for (const c of p.characters) if (c.items) c.items = c.items.filter((i) => i.assetId !== id);
}

function SceneTab({ project, scene, selectedActorId, onSelectActor, update, updateScene }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const charOf = (id: string) => project.characters.find((c) => c.id === id);

  async function upload(f: File) {
    const a = await uploadImage(f);
    updateScene((s) => { s.background = 'custom'; s.customImageId = a.id; s.imageUrl = undefined; });
  }

  return (
    <div className="tab-body">
      <div className="field">
        <label>Scene name</label>
        <input value={scene.name} onChange={(e) => updateScene((s) => { s.name = e.target.value; })} />
      </div>
      <div className="field">
        <label>Background</label>
        <div className="bg-grid">
          {BACKGROUNDS.map((b) => (
            <button key={b.id} className={'bg-btn bg-' + b.id + ((b.id === 'custom' ? scene.background === 'custom' && !!scene.customImageId : scene.background === b.id) ? ' on' : '')}
              onClick={() => b.id === 'custom' ? fileRef.current?.click() : updateScene((s) => { s.background = b.id as BackgroundId; s.imageUrl = undefined; })}>
              {b.label}
            </button>
          ))}
        </div>
        <label className="field-label">Photos</label>
        <div className="bg-grid">
          {PHOTOS.map((ph) => (
            <button key={ph.url} className={'bg-btn photo' + (scene.background === 'custom' && !scene.customImageId && scene.imageUrl === ph.url ? ' on' : '')}
              style={{ backgroundImage: `url(${ph.url})` }}
              onClick={() => updateScene((s) => { s.background = 'custom'; s.imageUrl = ph.url; s.customImageId = undefined; })}>
              {ph.label}
            </button>
          ))}
        </div>
        <label className="field-label">My uploads</label>
        <UploadsGrid selected={scene.background === 'custom' ? scene.customImageId : undefined}
          onPick={(id) => updateScene((s) => { s.background = 'custom'; s.customImageId = id; s.imageUrl = undefined; })}
          onDeleted={(id) => update((p) => forgetAsset(p, id))} />
        <button className="btn small" onClick={() => fileRef.current?.click()}>+ Upload background</button>
        {scene.background === 'custom' && (
          <div className="chips">
            <button className={'chip text' + ((scene.imageFit ?? 'fill') === 'fill' ? ' on' : '')} title="Crop to fill the whole frame" onClick={() => updateScene((s) => { s.imageFit = 'fill'; })}>Fill frame</button>
            <button className={'chip text' + (scene.imageFit === 'fit' ? ' on' : '')} title="Show the whole picture with a soft blurred border" onClick={() => updateScene((s) => { s.imageFit = 'fit'; })}>Show whole picture</button>
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
      </div>
      <div className="field">
        <label>Camera</label>
        <select value={scene.camera} onChange={(e) => updateScene((s) => { s.camera = e.target.value as CameraMode; })}>
          <option value="wide">Wide shot</option>
          <option value="speaker">Close-up on whoever speaks</option>
        </select>
      </div>

      <MoodFields scene={scene} updateScene={updateScene} />
      <CardFields scene={scene} updateScene={updateScene} />

      <div className="field">
        <label>In this scene</label>
        {scene.actors.length === 0 && <p className="hint">Nobody yet. Add someone from your cast below.</p>}
        <div className="actor-list">
          {scene.actors.map((a) => {
            const ch = charOf(a.characterId);
            if (!ch) return null;
            return (
              <div key={a.id} className={'actor-row' + (a.id === selectedActorId ? ' selected' : '')} onClick={() => onSelectActor(a.id)}>
                <CharacterThumb ch={ch} size={40} />
                <span className="grow">{ch.name}</span>
                <button className="icon-btn" title="Flip direction" onClick={(e) => { e.stopPropagation(); updateScene((s) => { const x = s.actors.find((y) => y.id === a.id)!; x.facing = x.facing === 1 ? -1 : 1; }); }}>⇄</button>
                <button className="icon-btn danger" title="Remove from scene" onClick={(e) => {
                  e.stopPropagation();
                  updateScene((s) => { s.actors = s.actors.filter((y) => y.id !== a.id); s.lines = s.lines.filter((l) => l.actorId !== a.id); });
                }}>✕</button>
              </div>
            );
          })}
        </div>
        {selectedActorId && scene.actors.some((a) => a.id === selectedActorId) && (
          <div className="field">
            <label>Size</label>
            <input type="range" min={0.5} max={1.5} step={0.05}
              value={scene.actors.find((a) => a.id === selectedActorId)!.scale}
              onChange={(e) => updateScene((s) => { s.actors.find((a) => a.id === selectedActorId)!.scale = Number(e.target.value); })} />
            <p className="hint">Drag characters on the stage to move them.</p>
          </div>
        )}
      </div>

      <div className="field">
        <label>Add to scene</label>
        {project.characters.length === 0 && <p className="hint">Create characters in the Cast tab first.</p>}
        <div className="add-grid">
          {project.characters.map((c) => (
            <button key={c.id} className="add-btn" title={'Add ' + c.name} onClick={() => {
              const x = 0.2 + ((scene.actors.length * 0.27) % 0.65);
              const a = newActor(c.id, x, x > 0.5 ? -1 : 1);
              updateScene((s) => { s.actors.push(a); });
              onSelectActor(a.id);
            }}>
              <CharacterThumb ch={c} size={48} />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const HAIR: HairStyle[] = ['short', 'long', 'spiky', 'bun', 'curly', 'bald'];
const LOWER: LowerWear[] = ['pants', 'shorts', 'skirt'];
const ACCESSORIES: Accessory[] = ['none', 'glasses', 'cap', 'bow'];

// Characters the user saved from the maker, usable in every story
function useSavedCharacters() {
  const assets = useAssets('character');
  const [list, setList] = useState<{ id: string; t: CharacterTemplate }[]>([]);
  useEffect(() => {
    Promise.all(assets.map(async (a) => {
      const b = await getBlob(a.id);
      return b ? { id: a.id, t: JSON.parse(await b.text()) as CharacterTemplate } : null;
    })).then((l) => setList(l.filter(Boolean) as { id: string; t: CharacterTemplate }[]));
  }, [assets]);
  return list;
}

function CastTab({ project, update }: Props) {
  const [editing, setEditing] = useState<string | undefined>(project.characters[0]?.id);
  const [making, setMaking] = useState(false);
  const [group, setGroup] = useState(LIBRARY[0].group);
  const saved = useSavedCharacters();
  const ch = project.characters.find((c) => c.id === editing);
  const edit = (fn: (c: CharacterDef) => void) => update((p) => { const c = p.characters.find((x) => x.id === editing); if (c) fn(c); });

  function add(preset: Omit<CharacterDef, 'id'>) {
    const c = newCharacter(preset);
    update((p) => { p.characters.push(c); });
    setEditing(c.id);
  }

  function remove(id: string) {
    update((p) => {
      p.characters = p.characters.filter((c) => c.id !== id);
      for (const s of p.scenes) {
        const gone = new Set(s.actors.filter((a) => a.characterId === id).map((a) => a.id));
        s.actors = s.actors.filter((a) => !gone.has(a.id));
        s.lines = s.lines.filter((l) => !gone.has(l.actorId));
      }
    });
    setEditing(undefined);
  }

  return (
    <div className="tab-body">
      <div className="field">
        <label>Your cast</label>
        <div className="add-grid">
          {project.characters.map((c) => (
            <button key={c.id} className={'add-btn' + (c.id === editing ? ' on' : '')} onClick={() => setEditing(c.id)}>
              <CharacterThumb ch={c} size={48} />
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      </div>
      <button className="btn primary" onClick={() => setMaking(true)}>✨ Create your own character</button>
      {making && (
        <CharacterMaker onClose={() => setMaking(false)} onDone={async (t, keep) => {
          setMaking(false);
          add(t);
          if (keep) await addAsset('character', t.name, new Blob([JSON.stringify(t)], { type: 'application/json' }));
        }} />
      )}
      {saved.length > 0 && (
        <div className="field">
          <label>My characters</label>
          <div className="add-grid">
            {saved.map(({ id, t }) => (
              <div key={id} className="add-btn saved" onClick={() => add(t)} title={'Add ' + t.name}>
                <CharacterThumb ch={{ ...t, id: 'saved' }} size={44} />
                <span>+ {t.name}</span>
                <span className="saved-del"><ConfirmDelete onConfirm={() => deleteAsset(id)} /></span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="field">
        <label>Character library</label>
        <div className="chips">
          {LIBRARY.map((g) => <button key={g.group} className={'chip text' + (g.group === group ? ' on' : '')} onClick={() => setGroup(g.group)}>{g.group}</button>)}
        </div>
        <div className="add-grid">
          {LIBRARY.find((g) => g.group === group)!.chars.map((p) => (
            <button key={p.name} className="add-btn" onClick={() => add(p)} title={'Add ' + p.name}>
              <CharacterThumb ch={{ ...p, id: 'lib' }} size={44} />
              <span>+ {p.name}</span>
            </button>
          ))}
        </div>
      </div>
      {ch && (
        <div className="char-editor">
          <div className="char-preview"><CharacterThumb ch={ch} size={120} /></div>
          <div className="field"><label>Name</label><input value={ch.name} onChange={(e) => edit((c) => { c.name = e.target.value; })} /></div>
          <div className="color-row">
            {([['skin', 'Skin'], ['hair', 'Hair'], ['shirt', 'Top'], ['lower', 'Bottom']] as const).map(([k, label]) => (
              <label key={k} className="color-field">
                <input type="color" value={ch[k]} onChange={(e) => edit((c) => { c[k] = e.target.value; })} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <div className="field-row">
            <div className="field"><label>Hair</label>
              <select value={ch.hairStyle} onChange={(e) => edit((c) => { c.hairStyle = e.target.value as HairStyle; })}>{HAIR.map((h) => <option key={h}>{h}</option>)}</select>
            </div>
            <div className="field"><label>Bottom</label>
              <select value={ch.lowerWear} onChange={(e) => edit((c) => { c.lowerWear = e.target.value as LowerWear; })}>{LOWER.map((h) => <option key={h}>{h}</option>)}</select>
            </div>
            <div className="field"><label>Extra</label>
              <select value={ch.accessory} onChange={(e) => edit((c) => { c.accessory = e.target.value as Accessory; })}>{ACCESSORIES.map((h) => <option key={h}>{h}</option>)}</select>
            </div>
          </div>
          <div className="field-row">
            <div className="field"><label>Gender</label>
              <select value={genderOf(ch)} onChange={(e) => edit((c) => {
                c.gender = e.target.value as Gender;
                if (NATURAL_VOICES.find((v) => v.id === c.naturalVoice)?.gender !== c.gender) c.naturalVoice = NATURAL_VOICES.find((v) => v.gender === c.gender)!.id;
              })}>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
            <div className="field"><label>Real voice</label>
              <select value={naturalVoiceOf(ch)} onChange={(e) => edit((c) => { c.naturalVoice = e.target.value; })}>
                {NATURAL_VOICES.filter((v) => v.gender === genderOf(ch)).map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
              </select>
            </div>
          </div>
          <div className="field-row">
            <div className="field"><label>Age</label>
              <select value={ch.size ?? 1} onChange={(e) => edit((c) => { c.size = Number(e.target.value); })}>
                <option value={0.8}>Kid</option><option value={0.9}>Teen</option><option value={1}>Adult</option>
              </select>
            </div>
            <div className="field"><label>Facial hair</label>
              <select value={ch.facialHair ?? 'none'} onChange={(e) => edit((c) => { c.facialHair = e.target.value as FacialHair; })}>
                <option value="none">None</option><option value="mustache">Mustache</option><option value="beard">Beard</option>
              </select>
            </div>
          </div>
          <div className="field-row">
            <div className="field"><label>Type</label>
              <select value={ch.kind ?? 'human'} onChange={(e) => edit((c) => { c.kind = e.target.value as CharacterKind; })}>
                <option value="human">Person</option>
                <option value="ghost">Ghost (floats, echo voice)</option>
              </select>
            </div>
            <div className="field"><label>ElevenLabs voice</label>
              <ElevenVoicePick value={ch.elevenVoiceId} gender={genderOf(ch)} onChange={(id) => edit((c) => { c.elevenVoiceId = id; })} />
            </div>
          </div>
          <div className="field">
            <label>Cartoon voice pitch ({ch.voicePitch < 0.9 ? 'deep' : ch.voicePitch > 1.3 ? 'high' : 'medium'})</label>
            <input type="range" min={0.5} max={1.9} step={0.05} value={ch.voicePitch} onChange={(e) => edit((c) => { c.voicePitch = Number(e.target.value); })} />
          </div>
          <div className="field">
            <label>Outfit</label>
            <OutfitEditor ch={ch} edit={edit} />
          </div>
          <button className="btn danger small" onClick={() => remove(ch.id)}>Delete {ch.name}</button>
        </div>
      )}
    </div>
  );
}

function MoodFields({ scene, updateScene }: { scene: Scene; updateScene: Props['updateScene'] }) {
  const fx = scene.fx ?? NO_FX;
  const set = (fn: (f: SceneFx) => void) => updateScene((s) => { const f = { ...(s.fx ?? NO_FX) }; fn(f); s.fx = f; });
  const toggle = (k: 'flicker' | 'fog' | 'rain' | 'grain', label: string) => (
    <button className={'chip text' + (fx[k] ? ' on' : '')} onClick={() => set((f) => { f[k] = !f[k]; })}>{label}</button>
  );
  return (
    <>
      <div className="field">
        <label>Mood</label>
        <div className="chips">
          <button className="chip text" onClick={() => updateScene((s) => { s.fx = { ...NO_FX }; })}>☀️ Normal</button>
          <button className="chip text" onClick={() => updateScene((s) => { s.fx = { ...HORROR_FX }; })}>🌙 Horror night</button>
        </div>
        <label className="field-label">Darkness</label>
        <input type="range" min={0} max={0.85} step={0.05} value={fx.darkness} onChange={(e) => set((f) => { f.darkness = Number(e.target.value); })} />
        <label className="field-label">Vignette</label>
        <input type="range" min={0} max={1} step={0.05} value={fx.vignette} onChange={(e) => set((f) => { f.vignette = Number(e.target.value); })} />
        <div className="row gap">
          <select value={fx.tint} onChange={(e) => set((f) => { f.tint = e.target.value as Tint; })}>
            <option value="none">No tint</option><option value="night">Moonlight blue</option><option value="green">Sickly green</option>
            <option value="red">Blood red</option><option value="sepia">Old sepia</option>
          </select>
        </div>
        <div className="chips">{toggle('flicker', '💡 Flicker')}{toggle('fog', '🌫️ Fog')}{toggle('rain', '🌧️ Rain')}{toggle('grain', '🎞️ Film grain')}</div>
      </div>
      <div className="field">
        <label>Background sound</label>
        <SoundSelect ambient value={scene.ambience} onChange={(v) => updateScene((s) => { s.ambience = v; })} />
        {scene.ambience && (
          <input type="range" min={0.05} max={1} step={0.05} value={scene.ambienceVolume ?? 0.35} onChange={(e) => updateScene((s) => { s.ambienceVolume = Number(e.target.value); })} />
        )}
      </div>
    </>
  );
}

function ElevenVoicePick({ value, gender, onChange }: { value?: string; gender: string; onChange: (id?: string) => void }) {
  const [voices, setVoices] = useState<ElevenVoice[] | null>(null);
  useEffect(() => { elevenVoices().then(setVoices).catch(() => setVoices([])); }, []);
  if (!voices?.length) {
    return <input placeholder={voices ? 'Voice ID (add key to list voices)' : 'Loading…'} value={value ?? ''} onChange={(e) => onChange(e.target.value.trim() || undefined)} />;
  }
  const sorted = [...voices].sort((a, b) => Number((b.labels?.gender ?? '') === gender) - Number((a.labels?.gender ?? '') === gender));
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">Auto</option>
      {sorted.map((v) => <option key={v.voice_id} value={v.voice_id}>{v.name}{v.labels?.gender ? ` (${v.labels.gender}${v.labels.age ? ', ' + v.labels.age : ''})` : ''}</option>)}
    </select>
  );
}

// On-screen title / end card for this scene
function CardFields({ scene, updateScene }: { scene: Scene; updateScene: Props['updateScene'] }) {
  const c = scene.card;
  const set = (patch: Partial<NonNullable<Scene['card']>>) => updateScene((s) => { s.card = { style: 'title', title: '', ...s.card, ...patch }; });
  return (
    <div className="field">
      <label>On-screen text</label>
      <div className="chips">
        <button className={'chip text' + (!c ? ' on' : '')} onClick={() => updateScene((s) => { s.card = undefined; })}>None</button>
        <button className={'chip text' + (c?.style === 'title' ? ' on' : '')} title="Big episode title in the middle" onClick={() => set({ style: 'title' })}>Title card</button>
        <button className={'chip text' + (c?.style === 'end' ? ' on' : '')} title="Text at the top, room below for YouTube end-screen buttons" onClick={() => set({ style: 'end' })}>Recap / end card</button>
      </div>
      {c && (
        <>
          <input placeholder="Small line above (e.g. अगले एपिसोड में)" value={c.kicker ?? ''} onChange={(e) => set({ kicker: e.target.value || undefined })} />
          <input placeholder="Big text (e.g. आख़िरी बेंच)" value={c.title} onChange={(e) => set({ title: e.target.value })} />
          <input placeholder={c.style === 'end' ? 'Button text (e.g. 🔔 सब्सक्राइब करें)' : 'Line below (e.g. एपिसोड 3 · नाम)'} value={c.subtitle ?? ''} onChange={(e) => set({ subtitle: e.target.value || undefined })} />
          {scene.lines.length === 0 && (
            <>
              <label className="field-label">Show for {scene.holdSec ?? 2} s</label>
              <input type="range" min={1} max={20} step={0.5} value={scene.holdSec ?? 2} onChange={(e) => updateScene((s) => { s.holdSec = Number(e.target.value); })} />
            </>
          )}
          <label className="field-label">Sound when it appears</label>
          <SoundSelect value={scene.startSfx} onChange={(v) => updateScene((s) => { s.startSfx = v; })} />
          <p className="hint">Tip: an end card should stay 15–20 s so YouTube end-screen buttons fit in the empty lower half.</p>
        </>
      )}
    </div>
  );
}
