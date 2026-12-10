import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { runLiveIngestionPipeline } from './src/server/pipeline';

const PORT = 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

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
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in environment secrets. Showing grounded source breakdown instead.',
      });
      return;
    }

    const { headline, sourceName, summary, url, level, question } = req.body ?? {};
    if (typeof headline !== 'string' || headline.trim().length < 3) {
      res.status(400).json({ error: 'Invalid story headline.' });
      return;
    }

    const safeLevel =
      level === 'Simple' || level === 'Technical' || level === 'Advanced' ? level : 'Technical';

    const prompt = question
      ? `Answer this reader question clearly and concisely using only verifiable technical concepts grounded in the story below. Do not invent benchmarks, dates, or quotes.\nStory: ${headline}\nSource: ${sourceName || 'Unknown'}\nExcerpt: ${summary || ''}\nURL: ${url || ''}\nReader Level: ${safeLevel}\nQuestion: ${String(question).slice(0, 400)}`
      : `Produce a grounded ${safeLevel}-level technology intelligence breakdown for a developer/student based strictly on this story. Never invent fake statistics or attribute unverified claims as confirmed facts.\nHeadline: ${headline}\nSource: ${sourceName || 'Unknown'}\nExcerpt: ${summary || ''}\nURL: ${url || ''}`;

    try {
      if (question) {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are the Tech+ technical intelligence editor. Be concise, accurate, educational, and transparent about limitations.',
          },
        });
        res.json({ answer: response.text || 'No response generated.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are the Tech+ intelligence engine. Return structured JSON grounded strictly in the provided story details.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              whatHappened: { type: Type.STRING },
              whyItMatters: { type: Type.STRING },
              technicalExplanation: { type: Type.STRING },
              howItWorks: { type: Type.STRING },
              whatToLearn: { type: Type.STRING },
            },
            required: [
              'summary',
              'whatHappened',
              'whyItMatters',
              'technicalExplanation',
              'howItWorks',
              'whatToLearn',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gemini API request failed';
      res.status(502).json({ error: msg });
    }
  });

  // Server-side Gemini Deep Dive topic generator
  app.post('/api/ai/deep-dive', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in environment secrets.',
      });
      return;
    }

    const { topic, level } = req.body ?? {};
    if (typeof topic !== 'string' || topic.trim().length < 2) {
      res.status(400).json({ error: 'Please provide a valid technology topic.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a structured Deep Dive learning outline on "${topic.slice(0, 120)}" tailored for a ${String(level || 'Intermediate')} learner.`,
        config: {
          systemInstruction:
            'You are a senior technology educator. Return concise, accurate structured JSON without fabricated metrics.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              introduction: { type: Type.STRING },
              beginnerExplanation: { type: Type.STRING },
              technicalExplanation: { type: Type.STRING },
              workflowSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              realWorldApplications: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              limitations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'introduction',
              'beginnerExplanation',
              'technicalExplanation',
              'workflowSteps',
              'realWorldApplications',
              'limitations',
            ],
          },
        },
      });
      res.json(JSON.parse((response.text || '{}').trim()));
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to generate deep dive',
      });
    }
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
    console.log(`Tech+ server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
