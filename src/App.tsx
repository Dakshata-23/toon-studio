import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Project, Scene } from './types';
import { downloadBlob, getProject, saveExport, saveProject, uid } from './store';
import { emptyProject, newScene, sampleProject } from './sample';
import { volcanoDisaster } from './stories/volcanoDisaster';
import { lastBench } from './stories/lastBench';
import { benchEp2, withSeriesVoices } from './stories/benchEp2';
import { ElevenPanel } from './components/ElevenPanel';
import { SettingsModal } from './components/Settings';
import { adoptLegacyImages } from './components/useAssets';
import { buildTimeline, type Timeline } from './engine/timeline';
import { Player, exportVideo } from './engine/player';
import { onVoiceChange, requestSpeech, voiceStatus } from './engine/voices';
import { ScenePanel } from './components/ScenePanel';
import { Stage, Transport } from './components/Stage';
import { DialoguePanel } from './components/DialoguePanel';
import { Inspector } from './components/Inspector';
import { ExportModal, ProjectsModal } from './components/Modals';
import { ShortsModal } from './components/ShortsModal';
import type { ShortsText } from './engine/shorts';

const LAST_KEY = 'toonstudio:last';

export default function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [sceneId, setSceneId] = useState('');
  const [lineId, setLineId] = useState<string>();
  const [actorId, setActorId] = useState<string>();
  const [layout, setLayout] = useState(true);
  const [time, setTime] = useState(0);
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [mode, setMode] = useState<'stopped' | 'playing' | 'paused'>('stopped');
  const playing = mode !== 'stopped';
  const [voice, setVoice] = useState({ ...voiceStatus });
  const [elevenGen, setElevenGen] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const projectId = project?.id;
  useEffect(() => { if (projectRef.current) adoptLegacyImages(projectRef.current); }, [projectId]);
  const [showProjects, setShowProjects] = useState(false);
  const [exporting, setExporting] = useState<{ progress: number; result?: { url: string; ext: string; blob: Blob }; error?: string } | null>(null);
  const [saved, setSaved] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const projectRef = useRef(project);
  const timelineRef = useRef(timeline);
  projectRef.current = project;
  timelineRef.current = timeline;
  const player = useMemo(() => new Player(() => projectRef.current!, () => timelineRef.current), []);

  const openProject = useCallback((p: Project) => {
    player.stop();
    setMode('stopped');
    setProject(p);
    setSceneId(p.scenes[0].id);
    setLineId(undefined);
    setActorId(undefined);
    setLayout(true);
    setTime(0);
    localStorage.setItem(LAST_KEY, p.id);
    setShowProjects(false);
  }, [player]);

  useEffect(() => {
    const last = localStorage.getItem(LAST_KEY);
    (last ? getProject(last) : Promise.resolve(undefined)).then((p) => openProject(p ?? sampleProject()));
  }, [openProject]);

  useEffect(() => onVoiceChange(() => setVoice({ ...voiceStatus })), []);

  useEffect(() => {
    if (!project) return;
    setSaved(false);
    const id = setTimeout(() => saveProject(project).then(() => setSaved(true)), 400);
    return () => clearTimeout(id);
  }, [project]);

  // Rebuild timings on edits and whenever a generated voice becomes ready
  useEffect(() => {
    if (!project) return;
    let cancelled = false;
    const tid = setTimeout(() => buildTimeline(project).then((tl) => {
      if (cancelled) return;
      setTimeline(tl);
      requestSpeech(tl.missingSpeech);
    }), 120);
    return () => { clearTimeout(tid); cancelled = true; };
  }, [project, voice.generated, elevenGen]);

  const update = useCallback((fn: (p: Project) => void) => {
    if (player.playing) { player.stop(); setTime(player.lastT); setMode('stopped'); }
    setProject((p) => {
      if (!p) return p;
      const n = structuredClone(p);
      fn(n);
      n.updatedAt = Date.now();
      return n;
    });
  }, [player]);

  const sceneIndex = Math.max(0, project?.scenes.findIndex((s) => s.id === sceneId) ?? 0);
  const scene = project?.scenes[sceneIndex];
  const updateScene = useCallback((fn: (s: Scene) => void) => {
    update((p) => { const s = p.scenes.find((x) => x.id === sceneId) ?? p.scenes[0]; fn(s); });
  }, [update, sceneId]);

  const lineSegment = useCallback((id: string) => {
    if (!timeline || !project) return undefined;
    const si = project.scenes.findIndex((s) => s.lines.some((l) => l.id === id));
    const li = si >= 0 ? project.scenes[si].lines.findIndex((l) => l.id === id) : -1;
    return timeline.segments.find((s) => s.sceneIndex === si && s.lineIndex === li);
  }, [timeline, project]);

  // Keep the stage on the selected line while editing
  useEffect(() => {
    if (playing || !lineId) return;
    const seg = lineSegment(lineId);
    if (seg) setTime(seg.start + Math.min(seg.duration - 0.01, seg.speechStart + 0.3));
  }, [lineId, lineSegment, playing]);

  const syncScene = useCallback((t: number) => {
    const tl = timelineRef.current, p = projectRef.current;
    if (!tl || !p) return;
    let si = 0;
    tl.sceneStarts.forEach((s, i) => { if (t >= s) si = i; });
    const s = p.scenes[si];
    if (s) setSceneId(s.id);
  }, []);

  function play(from?: number, until?: number) {
    if (!timeline || !canvasRef.current) return;
    const lineSeg = lineId ? lineSegment(lineId) : undefined;
    const start = from ?? lineSeg?.start ?? (layout ? timeline.sceneStarts[sceneIndex] ?? 0 : time >= timeline.total - 0.05 ? 0 : time);
    setMode('playing');
    setLayout(false);
    setLineId(undefined);
    let last = 0;
    player.play({
      from: start, until, canvas: canvasRef.current, useTts: true,
      onTime: (t) => {
        const now = performance.now();
        if (now - last > 80) { last = now; setTime(t); syncScene(t); }
      },
      onEnd: () => { setMode('stopped'); setTime(player.lastT); },
    });
  }

  function stop() {
    if (player.playing) setTime(player.lastT);
    player.stop();
    setMode('stopped');
  }

  function togglePlay() {
    if (mode === 'playing') { player.pause(); setTime(player.lastT); setMode('paused'); }
    else if (mode === 'paused') { player.resume(); setMode('playing'); }
    else play();
  }

  function seek(t: number) {
    if (playing) stop();
    setLayout(false);
    setLineId(undefined);
    setTime(t);
    syncScene(t);
  }

  const [exportAsk, setExportAsk] = useState(false);
  const [showShorts, setShowShorts] = useState(false);
  const [pendingShort, setPendingShort] = useState<{ from: number; until: number; shorts: ShortsText } | null>(null);
  async function doExport(force = false, clip = pendingShort) {
    if (!timeline || !project) return;
    setShowShorts(false);
    setPendingShort(clip);
    if (!force && timeline.missingEleven.length) { setExportAsk(true); return; }
    setExportAsk(false);
    stop();
    setExporting({ progress: 0 });
    try {
      const { blob, ext } = await exportVideo(project, timeline, (k) => setExporting((e) => (e && !e.result ? { ...e, progress: k } : e)), clip ?? {});
      // Only the full episode is kept under My stories
      if (!clip) await saveExport(project.id, blob).catch(() => undefined);
      downloadBlob(blob, clip ? `${project.title} – Short` : project.title);
      setExporting({ progress: 1, result: { url: URL.createObjectURL(blob), ext, blob } });
    } catch (err) {
      setExporting({ progress: 0, error: 'Export failed: ' + (err as Error).message });
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.code !== 'Space' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      document.getElementById('btn-toggle')?.click();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const voiceBusy = !!voice.busy || voice.pending > 0;
  const elevenMissing = timeline?.missingEleven.length ?? 0;
  if (!project || !scene) return <div className="loading">Loading…</div>;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">🎬 ToonStudio</div>
        <input className="title-input" value={project.title} onChange={(e) => update((p) => { p.title = e.target.value; })} />
        <span className="save-state">{saved ? 'Saved' : 'Saving…'}</span>
        {voiceBusy && (
          <span className="voice-state">
            {voice.download !== undefined ? `Downloading voice… ${Math.round(voice.download * 100)}%` : `Preparing voices… (${voice.pending + (voice.busy ? 1 : 0)} left)`}
          </span>
        )}
        {voice.error && <span className="voice-state err" title={voice.error}>Voice error</span>}
        <div className="grow" />
        <ElevenPanel project={project} timeline={timeline} update={update} onGenerated={() => setElevenGen((n) => n + 1)} />
        <label className="toggle">
          <input type="checkbox" checked={project.subtitles} onChange={(e) => update((p) => { p.subtitles = e.target.checked; })} />
          Subtitles
        </label>
        <button className="btn ghost" onClick={() => setShowProjects(true)}>My stories</button>
        <button className="btn ghost" onClick={() => setShowSettings(true)} title="Settings">⚙</button>
        <button className="btn" onClick={() => (playing ? stop() : play(0))}>{playing ? '■ Stop' : '▶ Play from start'}</button>
        <button className="btn" onClick={() => setShowShorts(true)} disabled={!timeline || voiceBusy}>📱 Short</button>
        <button className="btn primary" onClick={() => doExport(false, null)} disabled={!timeline || voiceBusy}
          title={!timeline ? 'Loading…' : voiceBusy ? 'Wait until voices are ready' : elevenMissing ? 'Some ElevenLabs voices are not made yet' : ''}>⬇ Export video</button>
      </header>

      <ScenePanel
        project={project}
        selectedSceneId={scene.id}
        onSelect={(id) => { stop(); setSceneId(id); setLineId(undefined); setActorId(undefined); setLayout(true); }}
        onAdd={() => {
          const s = newScene(project.scenes.length + 1, structuredClone(scene.actors).map((a) => ({ ...a, id: uid() })));
          s.background = scene.background;
          update((p) => { p.scenes.push(s); });
          setSceneId(s.id); setLayout(true); setLineId(undefined);
        }}
        onDuplicate={(id) => update((p) => {
          const i = p.scenes.findIndex((s) => s.id === id);
          const copy = structuredClone(p.scenes[i]);
          const ids = new Map(copy.actors.map((a) => [a.id, uid()]));
          copy.id = uid();
          copy.name += ' (copy)';
          copy.actors.forEach((a) => { a.id = ids.get(a.id)!; });
          copy.lines.forEach((l) => { l.id = uid(); l.actorId = ids.get(l.actorId) ?? l.actorId; });
          p.scenes.splice(i + 1, 0, copy);
        })}
        onDelete={(id) => {
          const rest = project.scenes.filter((s) => s.id !== id);
          update((p) => { p.scenes = p.scenes.filter((s) => s.id !== id); });
          if (id === scene.id && rest[0]) { setSceneId(rest[0].id); setLayout(true); }
        }}
        onMove={(id, d) => update((p) => {
          const i = p.scenes.findIndex((s) => s.id === id), j = i + d;
          if (j >= 0 && j < p.scenes.length) [p.scenes[i], p.scenes[j]] = [p.scenes[j], p.scenes[i]];
        })}
      />

      <main className="center">
        <Stage
          project={project}
          timeline={timeline}
          time={time}
          layoutScene={layout ? sceneIndex : undefined}
          playing={playing}
          selectedActorId={actorId}
          canvasRef={canvasRef}
          onSelectActor={setActorId}
          onMoveActor={(id, x) => update((p) => { for (const s of p.scenes) { const a = s.actors.find((y) => y.id === id); if (a) a.x = x; } })}
        />
        <Transport time={time} total={timeline?.total ?? 0} mode={mode} onToggle={togglePlay} onStop={stop} onSeek={seek} />
        <DialoguePanel
          project={project}
          scene={scene}
          selectedLineId={lineId}
          onSelectLine={(id) => { if (playing) stop(); setLineId(id); setLayout(false); }}
          updateScene={updateScene}
          onPlayLine={(id) => { const seg = lineSegment(id); if (seg) play(seg.start, seg.start + seg.duration); }}
        />
      </main>

      <Inspector project={project} scene={scene} selectedActorId={actorId} onSelectActor={setActorId} update={update} updateScene={updateScene} />

      {exportAsk && (
        <div className="modal-bg" onClick={() => setExportAsk(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Voices aren't ready yet</h2>
            <p>{timeline?.missingEleven.length} lines use an ElevenLabs voice that hasn't been made yet. In the video they would sound like gibberish.</p>
            <p className="hint">Add your ElevenLabs key in ⚙ Settings, then use the 🎙 ElevenLabs voices button. Or switch those lines to another voice (Cartoon, Real voice, My voice).</p>
            <div className="row gap">
              <button className="btn primary" onClick={() => { setExportAsk(false); setShowSettings(true); }}>Open Settings</button>
              <button className="btn" onClick={() => doExport(true)}>Export anyway</button>
              <button className="btn ghost" onClick={() => setExportAsk(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {showShorts && timeline && (
        <ShortsModal project={project} timeline={timeline} onClose={() => setShowShorts(false)} onExport={(o) => doExport(false, o)} />
      )}
      {showSettings && <SettingsModal onClose={() => { setShowSettings(false); setElevenGen((n) => n + 1); }} />}
      {showProjects && (
        <ProjectsModal
          currentId={project.id}
          onOpen={openProject}
          onNew={() => openProject(emptyProject())}
          onSample={() => openProject(sampleProject())}
          onStory={() => openProject(volcanoDisaster())}
          onHorror={() => openProject(lastBench())}
          onEp2={async () => openProject(await withSeriesVoices(benchEp2()))}
          onClose={() => setShowProjects(false)}
        />
      )}
      {exporting && (
        <ExportModal
          {...exporting}
          title={project.title}
          short={!!pendingShort}
          onDownload={() => exporting.result && downloadBlob(exporting.result.blob, pendingShort ? `${project.title} – Short` : project.title)}
          onClose={() => { if (exporting.result) URL.revokeObjectURL(exporting.result.url); setExporting(null); }}
        />
      )}
    </div>
  );
}
