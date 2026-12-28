import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  readVercelJsonBody,
  sendVercelJson
} from '../../lib/consentOrderServer.js';
import { requestSiteTwoSignedPhotoUrl } from '../../lib/signedPhotoUpload.js';

export const config = {
  maxDuration: 30
};

export default async function handler(req: VercelRequest, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    sendVercelJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return;
  }

  try {
    let publicId = '';
    let orderId = '';
    let resourceType = 'image';

    if (req.method === 'GET') {
      const parsed = new URL(req.url || '/', 'https://placeholder.local');
      publicId = (parsed.searchParams.get('public_id') || parsed.searchParams.get('publicId') || '').trim();
      orderId = (parsed.searchParams.get('orderId') || '').trim();
      resourceType = (parsed.searchParams.get('resource_type') || 'image').trim();
    } else {
      const body = await readVercelJsonBody(req);
      publicId = String(body.public_id || body.publicId || '').trim();
      orderId = String(body.orderId || '').trim();
      resourceType = String(body.resource_type || 'image').trim();
    }

    if (!publicId) {
      sendVercelJson(res, 400, {
        success: false,
        error: 'Photo reference is required.'
      });
      return;
    }

    const signedUrl = await requestSiteTwoSignedPhotoUrl({
      public_id: publicId,
      orderId,
      resource_type: resourceType,
      method: req.method === 'GET' ? 'GET' : 'POST'
    });

    sendVercelJson(res, 200, { success: true, url: signedUrl });
  } catch (err: any) {
    const code = typeof err?.message === 'string' ? err.message : 'VIEW_URL_FAILED';
    if (code === 'PHOTO_SERVICE_NOT_CONFIGURED') {
      sendVercelJson(res, 503, {
        success: false,
        error: 'Photo preview service is temporarily unavailable.'
      });
      return;
    }
    sendVercelJson(res, 502, {
      success: false,
      error: 'Unable to generate photo preview right now.'
    });
  }
}
