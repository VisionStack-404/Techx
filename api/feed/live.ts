import { runLiveIngestionPipeline } from '../../src/server/pipeline.js';
import {
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../../src/server/vercelAdapter.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  try {
    const rawUrl = req.url || '';
    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const refreshParam = req.query?.refresh ?? parsedUrl.searchParams.get('refresh');
    const force = refreshParam === '1' || (Array.isArray(refreshParam) && refreshParam[0] === '1');
    const result = await runLiveIngestionPipeline(force);
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
    sendJson(res, 200, result);
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Failed to run ingestion pipeline',
    });
  }
}
