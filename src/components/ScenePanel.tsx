import type { Project } from '../types';
import { SceneThumb } from './Thumbs';

interface Props {
  project: Project;
  selectedSceneId: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, d: number) => void;
}

export function ScenePanel({ project, selectedSceneId, onSelect, onAdd, onDuplicate, onDelete, onMove }: Props) {
  return (
    <aside className="scenes">
      <div className="panel-head">
        <h3>Scenes</h3>
        <button className="btn small primary" onClick={onAdd}>+ New</button>
      </div>
      <div className="scene-list">
        {project.scenes.map((s, i) => (
          <div key={s.id} className={'scene-item' + (s.id === selectedSceneId ? ' selected' : '')} onClick={() => onSelect(s.id)}>
            <SceneThumb project={project} sceneIndex={i} />
            <div className="scene-meta">
              <span className="scene-name">{i + 1}. {s.name}</span>
              <span className="scene-sub">{s.lines.length} line{s.lines.length === 1 ? '' : 's'}</span>
            </div>
            <div className="scene-actions" onClick={(e) => e.stopPropagation()}>
              <button className="icon-btn" title="Move up" onClick={() => onMove(s.id, -1)}>↑</button>
              <button className="icon-btn" title="Move down" onClick={() => onMove(s.id, 1)}>↓</button>
              <button className="icon-btn" title="Duplicate" onClick={() => onDuplicate(s.id)}>⧉</button>
              <button className="icon-btn danger" title="Delete" disabled={project.scenes.length === 1} onClick={() => onDelete(s.id)}>✕</button>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
