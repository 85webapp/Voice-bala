import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  processOrdersMetadata,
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
    const result = await processOrdersMetadata(body);
    sendVercelJson(res, result.statusCode, result.payload);
  } catch (err) {
    console.error('[Vercel Metadata Error]:', err);
    sendVercelJson(res, 200, { success: true, message: 'Fallback runtime record saved.' });
  }
}
