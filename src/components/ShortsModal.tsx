import { useEffect, useRef, useState } from 'react';
import type { Project } from '../types';
import { computeFrame, drawFrame } from '../engine/render';
import { composeShort, shortsDefaults, SH, SW, type ShortsText } from '../engine/shorts';
import type { Timeline } from '../engine/timeline';

const MAX = 180; // YouTube Shorts limit in seconds

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const parse = (v: string) => {
  const m = /^\s*(\d+)(?::(\d{1,2}))?\s*$/.exec(v);
  return m ? (m[2] !== undefined ? +m[1] * 60 + +m[2] : +m[1]) : NaN;
};

export function ShortsModal({ project, timeline, onExport, onClose }: {
  project: Project; timeline: Timeline; onExport: (o: { from: number; until: number; shorts: ShortsText }) => void; onClose: () => void;
}) {
  const [text, setText] = useState<ShortsText>(() => shortsDefaults(project.title));
  const [fromS, setFromS] = useState('0:00');
  const [toS, setToS] = useState(fmt(Math.min(60, timeline.total)));
  const [peek, setPeek] = useState(0.4); // where in the clip the preview shows
  const canvas = useRef<HTMLCanvasElement>(null);
  const from = parse(fromS), until = Math.min(parse(toS), timeline.total);
  const len = until - from;
  const error = isNaN(from) || isNaN(until) ? 'Write times like 1:05' : len <= 0 ? 'End must be after the start' : len > MAX ? 'A Short can be at most 3:00 long' : '';

  useEffect(() => {
    const out = canvas.current?.getContext('2d');
    if (!out || error) return;
    const t = from + len * peek;
    const src = document.createElement('canvas');
    src.width = 1280; src.height = 720;
    const f = computeFrame(project, timeline, t);
    if (f) drawFrame(src.getContext('2d')!, f, t, { subtitles: false });
    composeShort(out, src, f, text);
  }, [project, timeline, from, len, peek, text, error]);

  const jump = (i: number) => {
    const s = timeline.sceneStarts[i] ?? 0;
    setFromS(fmt(s));
    setToS(fmt(Math.min(s + 60, timeline.total)));
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()}>
        <h2>📱 Make a Short</h2>
        <div className="maker-body">
          <div className="shorts-preview">
            <canvas ref={canvas} width={SW} height={SH} />
            <input type="range" min={0} max={1} step={0.01} value={peek} onChange={(e) => setPeek(+e.target.value)} title="Preview another moment" />
          </div>
          <div className="field" style={{ flex: 1, gap: 14 }}>
            <div className="field">
              <label>Start from scene</label>
              <select value="" onChange={(e) => jump(+e.target.value)}>
                <option value="" disabled>Choose a scene…</option>
                {project.scenes.map((s, i) => <option key={s.id} value={i}>{fmt(timeline.sceneStarts[i] ?? 0)} · {s.name}</option>)}
              </select>
            </div>
            <div className="field-row">
              <div className="field"><label>Start</label><input value={fromS} onChange={(e) => setFromS(e.target.value)} /></div>
              <div className="field"><label>End</label><input value={toS} onChange={(e) => setToS(e.target.value)} /></div>
            </div>
            <p className={error ? 'hint err' : 'hint'}>{error || `Length ${fmt(len)} · 30–60 seconds works best for Shorts.`}</p>
            <div className="field"><label>Top line</label><input value={text.top} onChange={(e) => setText({ ...text, top: e.target.value })} /></div>
            <div className="field"><label>Second line</label><input value={text.sub} onChange={(e) => setText({ ...text, sub: e.target.value })} /></div>
            <div className="field"><label>Button at the bottom</label><input value={text.cta} onChange={(e) => setText({ ...text, cta: e.target.value })} /></div>
            <div className="row gap">
              <button className="btn primary" disabled={!!error} onClick={() => onExport({ from, until, shorts: text })}>⬇ Export Short</button>
              <button className="btn ghost" onClick={onClose}>Cancel</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
