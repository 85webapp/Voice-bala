import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  processWebsiteBRelay,
  readVercelJsonBody,
  sendVercelJson
} from '../../lib/consentOrderServer.js';

export const config = {
  maxDuration: 60
};

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    sendVercelJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return;
  }
  try {
    const body = await readVercelJsonBody(req);
    const result = await processWebsiteBRelay(body, {
      headers: req.headers,
      remoteAddress: req.socket?.remoteAddress
    });
    sendVercelJson(res, result.statusCode, result.payload);
  } catch (err: any) {
    const causeMsg = err?.cause?.message || err?.message || 'Failed to relay order to Website B';
    console.error('[Vercel Website B Relay Error]:', {
      name: err?.name,
      code: err?.code || err?.cause?.code,
      message: causeMsg
    });
    sendVercelJson(res, 502, {
      success: false,
      deliveredToWebsiteB: false,
      error: String(causeMsg).slice(0, 220)
    });
  }
}
