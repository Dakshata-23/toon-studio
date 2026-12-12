import { predict, type VoiceId } from '@diffusionstudio/vits-web';

// Runs speech generation off the main thread; the page restarts this worker regularly to free its memory
const ctx = self as unknown as {
  postMessage(msg: unknown): void;
  onmessage: ((e: MessageEvent<{ text: string; voiceId: VoiceId }>) => void) | null;
};

ctx.onmessage = async (e) => {
  try {
    const blob = await predict(e.data, (p) => ctx.postMessage({ type: 'progress', loaded: p.loaded, total: p.total }));
    ctx.postMessage({ type: 'done', blob });
  } catch (err) {
    ctx.postMessage({ type: 'error', message: String((err as Error)?.message ?? err) });
  }
};
