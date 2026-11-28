import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  buildServerConsentMetadata,
  sendVercelJson
} from '../../lib/consentOrderServer.js';

export default async function handler(req: VercelRequest, res: ServerResponse) {
  let pathname = '';
  try {
    pathname = new URL(req.url || '/api/consent/config', 'http://localhost').pathname;
  } catch {
    pathname = String(req.url || '').split('?')[0];
  }
  const queryAction = req.query?.action;
  const action =
    (Array.isArray(queryAction) ? queryAction[0] : queryAction) ||
    pathname.split('/').filter(Boolean).pop() ||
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
