import { useEffect, useState } from 'react';
import type { Project } from '../types';
import { deleteProject, listProjects } from '../store';

export function ProjectsModal({ currentId, onOpen, onNew, onSample, onClose }: {
  currentId: string; onOpen: (p: Project) => void; onNew: () => void; onSample: () => void; onClose: () => void;
}) {
  const [items, setItems] = useState<Project[]>([]);
  const refresh = () => listProjects().then((l) => setItems(l.sort((a, b) => b.updatedAt - a.updatedAt)));
  useEffect(() => { refresh(); }, []);
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>My stories</h2>
        <div className="row gap">
          <button className="btn primary" onClick={onNew}>+ Blank story</button>
          <button className="btn" onClick={onSample}>+ Example story</button>
        </div>
        <div className="project-list">
          {items.map((p) => (
            <div key={p.id} className={'project-row' + (p.id === currentId ? ' selected' : '')}>
              <div className="grow" onClick={() => onOpen(p)}>
                <strong>{p.title || 'Untitled'}</strong>
                <span className="hint">{p.scenes.length} scenes · {new Date(p.updatedAt).toLocaleString()}</span>
              </div>
              {p.id !== currentId && <button className="icon-btn danger" title="Delete" onClick={async () => { await deleteProject(p.id); refresh(); }}>✕</button>}
            </div>
          ))}
        </div>
        <div className="row end"><button className="btn ghost" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

export function ExportModal({ progress, result, error, title, onClose }: {
  progress: number; result?: { url: string; ext: string }; error?: string; title: string; onClose: () => void;
}) {
  return (
    <div className="modal-bg">
      <div className="modal">
        <h2>Export video</h2>
        {error ? <p className="hint err">{error}</p> : result ? (
          <>
            <video src={result.url} controls className="export-preview" />
            <div className="row gap">
              <a className="btn primary" href={result.url} download={`${title || 'story'}.${result.ext}`}>Download .{result.ext}</a>
              <button className="btn ghost" onClick={onClose}>Close</button>
            </div>
          </>
        ) : (
          <>
            <p>Recording your story in real time… keep this tab open and visible.</p>
            <div className="progress"><div style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <p className="hint">{Math.round(progress * 100)}%</p>
          </>
        )}
      </div>
    </div>
  );
}
