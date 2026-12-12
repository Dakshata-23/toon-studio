import { useEffect, useRef } from 'react';
import type { Project } from '../types';
import type { Timeline } from '../engine/timeline';
import { computeFrame, drawFrame, hitActor, stageToWorld } from '../engine/render';
import { H, W } from '../engine/backgrounds';

interface Props {
  project: Project;
  timeline: Timeline | null;
  time: number;
  layoutScene?: number;
  playing: boolean;
  selectedActorId?: string;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onSelectActor: (id?: string) => void;
  onMoveActor: (id: string, x: number) => void;
}

export function Stage({ project, timeline, time, layoutScene, playing, selectedActorId, canvasRef, onSelectActor, onMoveActor }: Props) {
  const drag = useRef<{ id: string; dx: number } | null>(null);

  useEffect(() => {
    if (playing) return;
    const c = canvasRef.current;
    if (!c) return;
    let raf = 0;
    const draw = () => {
      const f = computeFrame(project, timeline, time, layoutScene);
      if (f) drawFrame(c.getContext('2d')!, f, performance.now() / 1000, { subtitles: project.subtitles && layoutScene === undefined, selectedActorId });
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [project, timeline, time, layoutScene, playing, selectedActorId, canvasRef]);

  function toStage(e: React.PointerEvent) {
    const r = canvasRef.current!.getBoundingClientRect();
    return { sx: ((e.clientX - r.left) / r.width) * W, sy: ((e.clientY - r.top) / r.height) * H };
  }

  function down(e: React.PointerEvent) {
    if (playing) return;
    const f = computeFrame(project, timeline, time, layoutScene);
    if (!f) return;
    const { sx, sy } = toStage(e);
    const w = stageToWorld(f.camera, sx, sy);
    const hit = hitActor(f, w.x, w.y);
    onSelectActor(hit?.actor.id);
    if (hit) {
      drag.current = { id: hit.actor.id, dx: hit.actor.x * W - w.x };
      (e.target as Element).setPointerCapture(e.pointerId);
    }
  }

  function moveP(e: React.PointerEvent) {
    if (!drag.current) return;
    const f = computeFrame(project, timeline, time, layoutScene);
    if (!f) return;
    const { sx, sy } = toStage(e);
    const w = stageToWorld(f.camera, sx, sy);
    onMoveActor(drag.current.id, Math.max(0.03, Math.min(0.97, (w.x + drag.current.dx) / W)));
  }

  return (
    <div className="stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className={'stage' + (playing ? '' : ' editable')}
        onPointerDown={down}
        onPointerMove={moveP}
        onPointerUp={() => { drag.current = null; }}
      />
      {layoutScene !== undefined && !playing && <div className="stage-badge">Layout · drag characters to place them</div>}
    </div>
  );
}

export function Transport({ time, total, mode, onToggle, onStop, onSeek }: {
  time: number; total: number; mode: 'stopped' | 'playing' | 'paused'; onToggle: () => void; onStop: () => void; onSeek: (t: number) => void;
}) {
  const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  return (
    <div className="transport">
      <button id="btn-toggle" className="btn round primary" onClick={onToggle} disabled={total <= 0}
        title={total <= 0 ? 'Loading sounds…' : mode === 'playing' ? 'Pause (Space)' : 'Play (Space)'}>
        {total <= 0 ? '…' : mode === 'playing' ? '❚❚' : '▶'}
      </button>
      <button className="btn round" onClick={onStop} disabled={mode === 'stopped'} title="Stop">■</button>
      <input className="scrub" type="range" min={0} max={Math.max(0.01, total)} step={0.01} value={Math.min(time, total)} onChange={(e) => onSeek(Number(e.target.value))} />
      <span className="time">{total <= 0 ? 'Loading…' : `${fmt(time)} / ${fmt(total)}`}</span>
    </div>
  );
}
