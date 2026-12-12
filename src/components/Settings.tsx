import { useState } from 'react';
import { elevenAccount, getUserKey, setUserKey, type ElevenAccount } from '../engine/eleven';

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const [key, setKey] = useState(getUserKey());
  const [status, setStatus] = useState<ElevenAccount | 'checking' | null>(null);
  const saved = getUserKey();

  async function save() {
    setUserKey(key);
    setStatus('checking');
    setStatus(await elevenAccount());
  }

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>
        <div className="field">
          <label>ElevenLabs API key</label>
          <input type="password" autoComplete="off" placeholder="Paste your key from elevenlabs.io → Profile → API keys" value={key} onChange={(e) => setKey(e.target.value)} />
          <p className="hint">Used for Hindi and other ElevenLabs voices; your own credits are used. The key is saved only in this browser on this computer.</p>
        </div>
        {status === 'checking' && <p>Checking…</p>}
        {status && status !== 'checking' && (status.ok
          ? <p>✅ Connected. {((status.limit ?? 0) - (status.used ?? 0)).toLocaleString()} of {status.limit?.toLocaleString()} credits left this month.</p>
          : <p className="err">{status.message}</p>)}
        <div className="row gap">
          <button className="btn primary" onClick={save} disabled={!key.trim()}>Save &amp; test</button>
          {saved && <button className="btn danger" onClick={() => { setUserKey(''); setKey(''); setStatus(null); }}>Remove key</button>}
          <button className="btn ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
