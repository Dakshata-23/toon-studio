import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage } from 'node:http';

// Only these ElevenLabs endpoints are reachable through the dev server
const ALLOWED = [/^GET \/voices(\?|$)/, /^GET \/user\/subscription$/, /^POST \/text-to-speech\/[A-Za-z0-9]+(\?.*)?$/];

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

// Keeps the ElevenLabs key on this machine: the browser calls /api/eleven/*, the dev server adds the key
function elevenRelay(key: string | undefined): Plugin {
  return {
    name: 'eleven-relay',
    configureServer(server) {
      server.middlewares.use('/api/eleven', async (req, res) => {
        res.setHeader('content-type', 'application/json');
        // A key from the app's Settings wins over the one in .env.local
        const userKey = req.headers['x-eleven-key'];
        const useKey = (typeof userKey === 'string' && userKey) || key;
        if (!useKey) {
          res.statusCode = 503;
          res.end(JSON.stringify({ error: 'missing_key', message: 'Add your ElevenLabs API key in ⚙ Settings' }));
          return;
        }
        const path = req.url ?? '/';
        if (!ALLOWED.some((re) => re.test(`${req.method} ${path}`))) {
          res.statusCode = 403;
          res.end(JSON.stringify({ error: 'not_allowed' }));
          return;
        }
        try {
          const body = req.method === 'POST' ? await readBody(req) : undefined;
          const r = await fetch('https://api.elevenlabs.io/v1' + path, {
            method: req.method,
            headers: { 'xi-api-key': useKey, 'content-type': 'application/json', accept: req.headers.accept ?? '*/*' },
            body,
          });
          res.statusCode = r.status;
          res.setHeader('content-type', r.headers.get('content-type') ?? 'application/octet-stream');
          res.end(Buffer.from(await r.arrayBuffer()));
        } catch (e) {
          res.statusCode = 502;
          res.end(JSON.stringify({ error: 'relay_failed', message: String(e) }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), elevenRelay(env.ELEVENLABS_API_KEY)],
  };
});
