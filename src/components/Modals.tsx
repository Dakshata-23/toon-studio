import { useEffect, useState } from 'react';
import type { Project } from '../types';
import { deleteExport, deleteProject, downloadBlob, getExport, listProjects } from '../store';

export function ProjectsModal({ currentId, onOpen, onNew, onSample, onStory, onHorror, onEp2, onClose }: {
  currentId: string; onOpen: (p: Project) => void; onNew: () => void; onSample: () => void; onStory: () => void; onHorror: () => void; onEp2: () => void; onClose: () => void;
}) {
  const [items, setItems] = useState<Project[]>([]);
  const [videos, setVideos] = useState<Record<string, Blob>>({});
  const refresh = () => listProjects().then(async (l) => {
    setItems(l.sort((a, b) => b.updatedAt - a.updatedAt));
    const found: Record<string, Blob> = {};
    for (const p of l) { const b = await getExport(p.id); if (b) found[p.id] = b; }
    setVideos(found);
  });
  useEffect(() => { refresh(); }, []);
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>My stories</h2>
        <div className="row gap">
          <button className="btn primary" onClick={onNew}>+ Blank story</button>
          <button className="btn" onClick={onSample}>+ Example story</button>
          <button className="btn" onClick={onStory}>+ The Volcano Disaster (5 min)</button>
          <button className="btn" onClick={onHorror}>+ आख़िरी बेंच – एपिसोड 1</button>
          <button className="btn" onClick={onEp2}>+ आख़िरी बेंच – एपिसोड 2</button>
        </div>
        <div className="project-list">
          {items.map((p) => (
            <div key={p.id} className={'project-row' + (p.id === currentId ? ' selected' : '')}>
              <div className="grow" onClick={() => onOpen(p)}>
                <strong>{p.title || 'Untitled'}</strong>
                <span className="hint">{p.scenes.length} scenes · {new Date(p.updatedAt).toLocaleString()}</span>
              </div>
              {videos[p.id] && <button className="btn small" title="Download the last exported video of this story" onClick={() => downloadBlob(videos[p.id], p.title)}>⬇ Video ({Math.round(videos[p.id].size / 1048576)} MB)</button>}
              {p.id !== currentId && <button className="icon-btn danger" title="Delete" onClick={async () => { await deleteProject(p.id); await deleteExport(p.id); refresh(); }}>✕</button>}
            </div>
          ))}
        </div>
        <div className="row end"><button className="btn ghost" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}

export function ExportModal({ progress, result, error, short, onDownload, onClose }: {
  progress: number; result?: { url: string; ext: string }; error?: string; title: string; short?: boolean; onDownload: () => void; onClose: () => void;
}) {
  return (
    <div className="modal-bg">
      <div className="modal">
        <h2>Export video</h2>
        {error ? <p className="hint err">{error}</p> : result ? (
          <>
            <video src={result.url} controls className={short ? 'export-preview short' : 'export-preview'} />
            <p className="hint">{short ? 'The Short was sent to your Downloads folder.' : "The video was sent to your Downloads folder. It's also kept under My stories (⬇ Video) so you can download it again later."} If nothing downloaded, Chrome is blocking it: click the download icon at the right end of the address bar and allow this site.</p>
            <div className="row gap">
              <button className="btn primary" onClick={onDownload}>Download again (.{result.ext})</button>
              <button className="btn ghost" onClick={onClose}>Close</button>
            </div>
          </>
        ) : (
          <>
            <p>Making your video frame by frame… keep this tab open (you can switch to other tabs).</p>
            <div className="progress"><div style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <p className="hint">{Math.round(progress * 100)}%</p>
          </>
        )}
      </div>
    </div>
  );
}
