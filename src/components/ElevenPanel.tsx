import { useState } from 'react';
import type { Project } from '../types';
import type { Timeline } from '../engine/timeline';
import { DEFAULT_MODEL, FALLBACK_MODEL, autoAssign, creditsFor, elevenAccount, elevenVoices, generateEleven, type ElevenAccount } from '../engine/eleven';

interface Props {
  project: Project;
  timeline: Timeline | null;
  update: (fn: (p: Project) => void) => void;
  onGenerated: () => void;
}

// Top-bar button: generates missing ElevenLabs lines only after the user sees the credit cost
export function ElevenPanel({ project, timeline, update, onGenerated }: Props) {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<ElevenAccount | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string>();
  const missing = timeline?.missingEleven ?? [];
  if (!missing.length && !open) return null;
  const credits = creditsFor(missing);
  const model = project.elevenModel ?? DEFAULT_MODEL;

  async function openPanel() {
    setOpen(true);
    setError(undefined);
    setAccount(null);
    setAccount(await elevenAccount());
  }

  async function run() {
    setError(undefined);
    let jobs = missing;
    if (jobs.some((j) => !j.voiceId)) {
      const map = autoAssign(project.characters, await elevenVoices());
      update((p) => { for (const c of p.characters) if (!c.elevenVoiceId && map.has(c.id)) c.elevenVoiceId = map.get(c.id); });
      jobs = jobs.map((j) => ({ ...j, voiceId: j.voiceId || map.get(j.characterId) || '' })).filter((j) => j.voiceId);
    }
    setProgress({ done: 0, total: jobs.length });
    const res = await generateEleven(jobs, (done, total) => setProgress({ done, total }));
    setProgress(null);
    if (res.error) setError(res.error);
    onGenerated();
    setAccount(await elevenAccount());
    if (!res.error) setOpen(false);
  }

  const left = account?.ok && account.limit !== undefined ? account.limit - (account.used ?? 0) : undefined;
  return (
    <>
      <button className="btn eleven" onClick={openPanel} title="Until generated, preview uses this device's Hindi voice; export needs the ElevenLabs voices">
        🎙 ElevenLabs voices ({missing.length} to make)
      </button>
      {open && (
        <div className="modal-bg" onClick={() => !progress && setOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>ElevenLabs voices</h2>
            {!account && <p>Checking your account…</p>}
            {account && !account.ok && (
              <>
                <p className="err">{account.message}</p>
                <p className="hint">Create a key at elevenlabs.io (Profile → API keys) and paste it in ⚙ Settings (top bar).</p>
              </>
            )}
            {account?.ok && (
              <>
                <p><strong>{missing.length}</strong> lines need a voice: about <strong>{credits.toLocaleString()}</strong> credits.</p>
                <p className="hint">Your account: {left?.toLocaleString()} of {account.limit?.toLocaleString()} credits left this month. Generated lines are saved, so replaying or exporting costs nothing; editing a line's text regenerates only that line.</p>
                {left !== undefined && credits > left && <p className="err">Not enough credits for all lines. Shorten the script or generate what fits (it stops when credits run out).</p>}
                <div className="field">
                  <label>Model</label>
                  <select value={model} onChange={(e) => update((p) => { p.elevenModel = e.target.value; })} disabled={!!progress}>
                    <option value={DEFAULT_MODEL}>Eleven v3: most expressive, understands [whispers] etc.</option>
                    <option value={FALLBACK_MODEL}>Multilingual v2: steadier, ignores tags</option>
                  </select>
                </div>
              </>
            )}
            {progress && <p>Generating… {progress.done} / {progress.total}</p>}
            {error && <p className="err">{error}</p>}
            <div className="row gap">
              <button className="btn primary" onClick={run} disabled={!account?.ok || !!progress || !missing.length}>Generate {missing.length} lines</button>
              <button className="btn ghost" onClick={() => setOpen(false)} disabled={!!progress}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
