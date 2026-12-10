import { handleExplainRequest, type ExplainRequestBody } from '../../src/server/aiHandlers.js';
import {
  readJsonBody,
  sendJson,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../../src/server/vercelAdapter.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  try {
    const body = await readJsonBody<ExplainRequestBody>(req);
    const out = await handleExplainRequest(body);
    sendJson(res, out.status, out.body);
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid request payload',
    });
  }
}
