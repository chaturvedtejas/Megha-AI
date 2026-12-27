import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { attachLive, geminiLive } from './server/live';

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || '127.0.0.1';
const key = process.env.GEMINI_API_KEY;

const app = express();
const server = http.createServer(app);
attachLive(server, key ? geminiLive(key) : null);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', hasApiKey: Boolean(key) });
});

if (process.env.NODE_ENV === 'production') {
  const dist = path.resolve('dist');
  app.use(express.static(dist));
  app.get('/{*page}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true, hmr: { server } }, appType: 'spa' });
  app.use(vite.middlewares);
}

server.listen(port, host, () => console.log(`Megha is running: http://${host}:${port}${key ? '' : '  (GEMINI_API_KEY is not set)'}`));
