import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  processOrdersOpsRequest,
  readVercelJsonBody,
  sendVercelJson
} from '../../lib/consentOrderServer.js';

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendVercelJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return;
  }
  try {
    const body = await readVercelJsonBody(req);
    const result = await processOrdersOpsRequest(body, {
      headers: req.headers,
      remoteAddress: req.socket?.remoteAddress
    });
    sendVercelJson(res, result.statusCode, result.payload);
  } catch (err) {
    console.error('[Orders Ops Error]:', err);
    sendVercelJson(res, 500, { success: false, error: 'Internal server error.' });
  }
}
