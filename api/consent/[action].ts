import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  buildServerConsentMetadata,
  sendVercelJson
} from '../../lib/consentOrderServer.js';

export default async function handler(req: VercelRequest, res: ServerResponse) {
  const parsedUrl = new URL(req.url || '/api/consent/config', 'http://localhost');
  const queryAction = req.query?.action;
  const action =
    (Array.isArray(queryAction) ? queryAction[0] : queryAction) ||
    parsedUrl.pathname.split('/').filter(Boolean).pop() ||
    '';

  if (req.method === 'GET' && action === 'config') {
    const serverMeta = buildServerConsentMetadata(req.headers, req.socket?.remoteAddress);
    sendVercelJson(res, 200, {
      success: true,
      ...serverMeta
    });
    return;
  }

  sendVercelJson(res, 404, { success: false, error: 'Consent endpoint not found.' });
}
