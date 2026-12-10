import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { VercelLikeRequest, VercelLikeResponse } from './vercelAdapter';
import { extractGeminiError } from './aiHandlers';
import explainHandler from '../../api/ai/explain';
import deepDiveHandler from '../../api/ai/deep-dive';
import liveFeedHandler from '../../api/feed/live';

function createMockResponse() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = null;

  const res = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
      return res;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
    },
    end(chunk?: string) {
      if (chunk) body = JSON.parse(chunk);
    },
  } as unknown as VercelLikeResponse;

  return {
    res,
    getResult: () => ({ statusCode, headers, body }),
  };
}

test('vercel.json configures Vite build, PWA service-worker/manifest headers, and safe SPA rewrites', () => {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
  const config = JSON.parse(raw) as {
    framework: string;
    buildCommand: string;
    outputDirectory: string;
    headers: { source: string; headers: { key: string; value: string }[] }[];
    rewrites: { source: string; destination: string }[];
  };

  assert.equal(config.framework, 'vite');
  assert.equal(config.buildCommand, 'npm run build');
  assert.equal(config.outputDirectory, 'dist');

  const swHeader = config.headers.find((h) => h.source === '/sw.js');
  assert.ok(swHeader);
  assert.ok(
    swHeader.headers.some((h) => h.key === 'Service-Worker-Allowed' && h.value === '/')
  );

  const manifestHeader = config.headers.find((h) => h.source === '/manifest.webmanifest');
  assert.ok(manifestHeader);
  assert.ok(
    manifestHeader.headers.some(
      (h) => h.key === 'Content-Type' && h.value.includes('application/manifest+json')
    )
  );

  const spaRewrite = config.rewrites[0];
  assert.ok(spaRewrite);
  const rewritePattern = new RegExp(`^${spaRewrite.source}$`);
  assert.equal(rewritePattern.test('/profile'), true);
  assert.equal(rewritePattern.test('/api/feed/live'), false);
  assert.equal(rewritePattern.test('/sw.js'), false);
  assert.equal(rewritePattern.test('/manifest.webmanifest'), false);
});

test('Vercel serverless handlers enforce HTTP methods and input validation', async () => {
  const livePost = createMockResponse();
  await liveFeedHandler({ method: 'POST', url: '/api/feed/live' } as VercelLikeRequest, livePost.res);
  assert.equal(livePost.getResult().statusCode, 405);

  const explainGet = createMockResponse();
  await explainHandler({ method: 'GET' } as VercelLikeRequest, explainGet.res);
  assert.equal(explainGet.getResult().statusCode, 405);

  const deepDiveGet = createMockResponse();
  await deepDiveHandler({ method: 'GET' } as VercelLikeRequest, deepDiveGet.res);
  assert.equal(deepDiveGet.getResult().statusCode, 405);

  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';
  try {
    const explainMissingKey = createMockResponse();
    await explainHandler(
      { method: 'POST', body: { headline: 'Valid Story Headline' } } as VercelLikeRequest,
      explainMissingKey.res
    );
    assert.equal(explainMissingKey.getResult().statusCode, 503);

    const deepDiveMissingKey = createMockResponse();
    await deepDiveHandler(
      { method: 'POST', body: { topic: 'Kubernetes eBPF' } } as VercelLikeRequest,
      deepDiveMissingKey.res
    );
    assert.equal(deepDiveMissingKey.getResult().statusCode, 503);
  } finally {
    process.env.GEMINI_API_KEY = prevKey;
  }
});

test('all backend and Vercel API relative imports use explicit .js ESM extensions', () => {
  const targetFiles = [
    'api/feed/live.ts',
    'api/ai/explain.ts',
    'api/ai/deep-dive.ts',
    'src/server/pipeline.ts',
    'src/server/connectors.ts',
    'src/server/aiHandlers.ts',
    'src/server/vercelAdapter.ts',
    'src/utils/intelligence.ts',
    'server.ts',
  ];

  const relativeImportRegex = /from\s+['"](\.[^'"]+)['"]/g;
  for (const relPath of targetFiles) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    let match: RegExpExecArray | null;
    while ((match = relativeImportRegex.exec(content)) !== null) {
      const specifier = match[1];
      assert.ok(
        specifier.endsWith('.js'),
        `Relative import "${specifier}" in ${relPath} must end with .js for Node.js ESM`
      );
    }
  }
});

test('extractGeminiError parses GenAI JSON errors into clean status codes and messages', () => {
  const busy = extractGeminiError(
    new Error(
      '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}'
    )
  );
  assert.equal(busy.status, 503);
  assert.match(busy.message, /temporarily busy/i);

  const quota = extractGeminiError(
    new Error('{"error":{"code":429,"message":"RESOURCE_EXHAUSTED","status":"RESOURCE_EXHAUSTED"}}')
  );
  assert.equal(quota.status, 429);
  assert.match(quota.message, /quota|rate limit/i);

  const invalidKey = extractGeminiError(
    new Error('{"error":{"code":400,"message":"API_KEY_INVALID"}}')
  );
  assert.equal(invalidKey.status, 400);
  assert.match(invalidKey.message, /GEMINI_API_KEY/);
});

