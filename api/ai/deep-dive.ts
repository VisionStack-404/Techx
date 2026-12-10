import { handleDeepDiveRequest, type DeepDiveRequestBody } from '../../src/server/aiHandlers.js';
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
    const body = await readJsonBody<DeepDiveRequestBody>(req);
    const out = await handleDeepDiveRequest(body);
    sendJson(res, out.status, out.body);
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid request payload',
    });
  }
}
