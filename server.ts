import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { handleDeepDiveRequest, handleExplainRequest } from './src/server/aiHandlers.js';
import { runLiveIngestionPipeline } from './src/server/pipeline.js';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & source connector diagnostics
  app.get('/api/feed/live', async (req, res) => {
    try {
      const force = req.query.refresh === '1';
      const result = await runLiveIngestionPipeline(force);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to run ingestion pipeline',
      });
    }
  });

  // Server-side Gemini AI intelligence breakdown grounded in story source metadata
  app.post('/api/ai/explain', async (req, res) => {
    const out = await handleExplainRequest(req.body ?? {});
    res.status(out.status).json(out.body);
  });

  // Server-side Gemini Deep Dive topic generator
  app.post('/api/ai/deep-dive', async (req, res) => {
    const out = await handleDeepDiveRequest(req.body ?? {});
    res.status(out.status).json(out.body);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TXP server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
