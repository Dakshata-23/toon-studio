import type { ClipEffect, Expression, Line, LineEffect, Motion, Pose, Project, Scene, VoiceKind } from '../types';
import { SoundSelect } from './Library';
import { CharacterThumb } from './Thumbs';
import { VoiceRecorder } from './VoiceRecorder';
import { newLine } from '../sample';

const EXPRESSIONS: { id: Expression; emoji: string }[] = [
  { id: 'neutral', emoji: '😐' }, { id: 'happy', emoji: '😄' }, { id: 'sad', emoji: '😢' }, { id: 'angry', emoji: '😠' },
  { id: 'surprised', emoji: '😲' }, { id: 'wink', emoji: '😉' }, { id: 'smirk', emoji: '😏' }, { id: 'sleepy', emoji: '😪' },
  { id: 'scared', emoji: '😨' },
];
const POSES: { id: Pose; label: string }[] = [
  { id: 'idle', label: 'Stand' }, { id: 'wave', label: 'Wave' }, { id: 'point', label: 'Point' }, { id: 'hips', label: 'Hands on hips' },
  { id: 'cheer', label: 'Cheer' }, { id: 'think', label: 'Think' }, { id: 'shrug', label: 'Shrug' }, { id: 'cross', label: 'Arms crossed' },
  { id: 'afraid', label: 'Afraid (trembling)' },
];
const LINE_EFFECTS: { id: LineEffect; label: string }[] = [
  { id: 'none', label: 'None' }, { id: 'lightning', label: '⚡ Lightning flash' }, { id: 'flicker', label: '💡 Lights flicker' },
  { id: 'zoom', label: '🎥 Sudden zoom on speaker' }, { id: 'blackout', label: '⬛ Fade to black' },
];
const MOTIONS: { id: Motion; label: string }[] = [
  { id: 'none', label: 'No motion' }, { id: 'enterLeft', label: 'Walk in from left' }, { id: 'enterRight', label: 'Walk in from right' },
  { id: 'exitLeft', label: 'Walk out left' }, { id: 'exitRight', label: 'Walk out right' }, { id: 'jump', label: 'Jump' },
  { id: 'shake', label: 'Shake' }, { id: 'turn', label: 'Turn around' },
  { id: 'appear', label: 'Appear suddenly' }, { id: 'vanish', label: 'Fade away' },
];
const EFFECTS: { id: ClipEffect; label: string; title: string }[] = [
  { id: 'cartoon', label: '🎭 Cartoon', title: "Pitch from this character's Cartoon voice pitch in Cast" },
  { id: 'high', label: '🐿️ High', title: 'Very high, chipmunk-style' },
  { id: 'deep', label: '🐻 Deep', title: 'Low, big-character voice' },
  { id: 'robot', label: '🤖 Robot', title: 'Metallic robot voice' },
  { id: 'none', label: 'Original', title: 'Your voice as recorded' },
];

const VOICES: { id: VoiceKind; label: string; title: string }[] = [
  { id: 'eleven', label: 'ElevenLabs', title: 'Studio-quality voice in Hindi, English and more, from your ElevenLabs account (included in export)' },
  { id: 'cartoon', label: 'Cartoon', title: "Speaks the words in a cartoon character voice; pitch set per character in Cast (included in export)" },
  { id: 'natural', label: 'Real voice', title: "Natural male/female English voice from the character's Cast settings (included in export)" },
  { id: 'tts', label: 'Device voice', title: 'Voices installed on this device, incl. Hindi; preview only' },
  { id: 'babble', label: 'Gibberish', title: 'Funny babble sounds instead of words (included in export)' },
  { id: 'clip', label: 'My voice', title: 'Record or upload your own voice' },
];

interface Props {
  project: Project;
  scene: Scene;
  selectedLineId?: string;
  onSelectLine: (id: string) => void;
  updateScene: (fn: (s: Scene) => void) => void;
  onPlayLine: (id: string) => void;
}

export function DialoguePanel({ project, scene, selectedLineId, onSelectLine, updateScene, onPlayLine }: Props) {
  const charOf = (actorId: string) => project.characters.find((c) => c.id === scene.actors.find((a) => a.id === actorId)?.characterId);
  const editLine = (id: string, fn: (l: Line) => void) => updateScene((s) => { const l = s.lines.find((x) => x.id === id); if (l) fn(l); });

  function addLine() {
    if (!scene.actors.length) return;
    const last = scene.lines[scene.lines.length - 1];
    const idx = last ? (scene.actors.findIndex((a) => a.id === last.actorId) + 1) % scene.actors.length : 0;
    const line = newLine(scene.actors[idx].id);
    updateScene((s) => { s.lines.push(line); });
    onSelectLine(line.id);
  }

  function move(i: number, d: number) {
    updateScene((s) => {
      const j = i + d;
      if (j < 0 || j >= s.lines.length) return;
      [s.lines[i], s.lines[j]] = [s.lines[j], s.lines[i]];
    });
  }

  return (
    <div className="dialogue">
      <div className="panel-head">
        <h3>Dialogue · {scene.name}</h3>
        <button className="btn primary small" onClick={addLine} disabled={!scene.actors.length}>+ Add line</button>
      </div>
      {!scene.actors.length && <p className="empty">Add characters to this scene from the Scene tab on the right.</p>}
      <div className="lines">
        {scene.lines.map((line, i) => {
          const ch = charOf(line.actorId);
          const sel = line.id === selectedLineId;
          return (
            <div key={line.id} className={'line-card' + (sel ? ' selected' : '')} onClick={() => onSelectLine(line.id)}>
              <div className="line-top">
                <span className="line-no">{i + 1}</span>
                {ch && <CharacterThumb ch={ch} size={36} />}
                <select value={line.actorId} onChange={(e) => editLine(line.id, (l) => { l.actorId = e.target.value; })}>
                  {scene.actors.map((a) => <option key={a.id} value={a.id}>{charOf(a.id)?.name ?? '?'}</option>)}
                </select>
                <input
                  className="line-text"
                  placeholder="Type what they say… (leave empty for action only)"
                  value={line.text}
                  onChange={(e) => editLine(line.id, (l) => { l.text = e.target.value; })}
                />
                <button className="icon-btn" title="Play this line" onClick={(e) => { e.stopPropagation(); onPlayLine(line.id); }}>▶</button>
                <button className="icon-btn" title="Move up" onClick={(e) => { e.stopPropagation(); move(i, -1); }}>↑</button>
                <button className="icon-btn" title="Move down" onClick={(e) => { e.stopPropagation(); move(i, 1); }}>↓</button>
                <button className="icon-btn danger" title="Delete line" onClick={(e) => { e.stopPropagation(); updateScene((s) => { s.lines = s.lines.filter((l) => l.id !== line.id); }); }}>✕</button>
              </div>
              {sel && (
                <div className="line-detail">
                  <div className="field">
                    <label>Expression</label>
                    <div className="chips">
                      {EXPRESSIONS.map((x) => (
                        <button key={x.id} title={x.id} className={'chip' + (line.expression === x.id ? ' on' : '')} onClick={() => editLine(line.id, (l) => { l.expression = x.id; })}>{x.emoji}</button>
                      ))}
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label>Pose</label>
                      <select value={line.pose} onChange={(e) => editLine(line.id, (l) => { l.pose = e.target.value as Pose; })}>
                        {POSES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label>Motion</label>
                      <select value={line.motion} onChange={(e) => editLine(line.id, (l) => { l.motion = e.target.value as Motion; })}>
                        {MOTIONS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label>Pause after (s)</label>
                      <input type="number" min={0} max={10} step={0.1} value={line.pauseAfter} onChange={(e) => editLine(line.id, (l) => { l.pauseAfter = Number(e.target.value) || 0; })} />
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label>Sound effect</label>
                      <SoundSelect value={line.sfx} onChange={(v) => editLine(line.id, (l) => { l.sfx = v; })} />
                    </div>
                    <div className="field">
                      <label>Screen effect</label>
                      <select value={line.effect ?? 'none'} onChange={(e) => editLine(line.id, (l) => { l.effect = e.target.value as LineEffect; })}>
                        {LINE_EFFECTS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="field">
                    <label>Voice</label>
                    <div className="chips">
                      {VOICES.map((v) => (
                        <button key={v.id} title={v.title} className={'chip text' + (line.voice === v.id ? ' on' : '')} onClick={() => editLine(line.id, (l) => { l.voice = v.id; })}>{v.label}</button>
                      ))}
                    </div>
                    {line.voice === 'clip' && (
                      <>
                        <VoiceRecorder clipId={line.clipId} onClip={(id) => editLine(line.id, (l) => { l.clipId = id; })} />
                        <label className="field-label">Voice effect</label>
                        <div className="chips">
                          {EFFECTS.map((fx) => (
                            <button key={fx.id} title={fx.title} className={'chip text' + ((line.clipEffect ?? 'cartoon') === fx.id ? ' on' : '')}
                              onClick={() => editLine(line.id, (l) => { l.clipEffect = fx.id; })}>{fx.label}</button>
                          ))}
                        </div>
                        <p className="hint">Works for any language, including Hindi. Press ▶ on the line to hear it with the effect; it's included in the export.</p>
                      </>
                    )}
                    {line.voice === 'eleven' && <p className="hint">Write in any language (Hindi in Devanagari works best). Tags like [whispers], [scared] or [laughs] change the delivery. Generate the voices with the ElevenLabs button at the top; each line is then saved and costs nothing to replay.</p>}
                    {line.voice === 'cartoon' && <p className="hint">The character's voice, pitched up or down like a cartoon. Change the pitch per character in Cast. English only. Each voice downloads once (~60 MB), then works offline.</p>}
                    {line.voice === 'natural' && <p className="hint">English only. The first use of each voice downloads it once (~60 MB); after that it works offline.</p>}
                    {line.voice === 'tts' && <p className="hint">Uses the voices installed on this device (Hindi works if a Hindi voice is installed). Browsers can't record these, so the exported video uses gibberish sounds for this line.</p>}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
