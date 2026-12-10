import { useRef, useState } from 'react';
import type { Accessory, BackgroundId, CameraMode, CharacterDef, HairStyle, LowerWear, Project, Scene } from '../types';
import { BACKGROUNDS } from '../engine/backgrounds';
import { CharacterThumb } from './Thumbs';
import { PRESETS, newActor, newCharacter } from '../sample';
import { putBlob, uid } from '../store';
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
  const [tab, setTab] = useState<'scene' | 'cast'>('scene');
  return (
    <aside className="inspector">
      <div className="tabs">
        <button className={tab === 'scene' ? 'on' : ''} onClick={() => setTab('scene')}>Scene</button>
        <button className={tab === 'cast' ? 'on' : ''} onClick={() => setTab('cast')}>Cast</button>
      </div>
      {tab === 'scene' ? <SceneTab {...props} /> : <CastTab {...props} />}
    </aside>
  );
}

function SceneTab({ project, scene, selectedActorId, onSelectActor, updateScene }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const charOf = (id: string) => project.characters.find((c) => c.id === id);

  async function upload(f: File) {
    const id = uid();
    await putBlob(id, f);
    updateScene((s) => { s.background = 'custom'; s.customImageId = id; });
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
            <button key={b.id} className={'bg-btn bg-' + b.id + (scene.background === b.id ? ' on' : '')}
              onClick={() => b.id === 'custom' ? fileRef.current?.click() : updateScene((s) => { s.background = b.id as BackgroundId; })}>
              {b.label}
            </button>
          ))}
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
      </div>
      <div className="field">
        <label>Camera</label>
        <select value={scene.camera} onChange={(e) => updateScene((s) => { s.camera = e.target.value as CameraMode; })}>
          <option value="wide">Wide shot</option>
          <option value="speaker">Close-up on whoever speaks</option>
        </select>
      </div>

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

function CastTab({ project, update }: Props) {
  const [editing, setEditing] = useState<string | undefined>(project.characters[0]?.id);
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
      <div className="field">
        <label>New character from template</label>
        <div className="add-grid">
          {PRESETS.map((p) => (
            <button key={p.name} className="add-btn" onClick={() => add(p)}>
              <CharacterThumb ch={{ ...p, id: 'preset' }} size={40} />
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
          <div className="field">
            <label>Cartoon voice pitch ({ch.voicePitch < 0.9 ? 'deep' : ch.voicePitch > 1.3 ? 'high' : 'medium'})</label>
            <input type="range" min={0.5} max={1.9} step={0.05} value={ch.voicePitch} onChange={(e) => edit((c) => { c.voicePitch = Number(e.target.value); })} />
          </div>
          <button className="btn danger small" onClick={() => remove(ch.id)}>Delete {ch.name}</button>
        </div>
      )}
    </div>
  );
}
