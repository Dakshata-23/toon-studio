import { useRef, useState } from 'react';
import { putBlob, uid } from '../store';

export function VoiceRecorder({ clipId, onClip }: { clipId?: string; onClip: (id: string) => void }) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const recRef = useRef<MediaRecorder | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function save(blob: Blob) {
    const id = uid();
    await putBlob(id, blob);
    onClip(id);
  }

  async function start() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        save(new Blob(chunks, { type: rec.mimeType }));
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch {
      setError('Microphone not available');
    }
  }

  function stop() {
    recRef.current?.stop();
    setRecording(false);
  }

  return (
    <div className="recorder">
      {recording ? (
        <button className="btn danger small" onClick={stop}>■ Stop</button>
      ) : (
        <button className="btn small" onClick={start}>● {clipId ? 'Re-record' : 'Record'}</button>
      )}
      <button className="btn small ghost" onClick={() => fileRef.current?.click()}>Upload</button>
      <input ref={fileRef} type="file" accept="audio/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) save(f); e.target.value = ''; }} />
      {clipId && !recording && <span className="hint ok">clip saved</span>}
      {recording && <span className="hint rec">recording…</span>}
      {error && <span className="hint err">{error}</span>}
    </div>
  );
}
