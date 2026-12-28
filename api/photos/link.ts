import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  readVercelJsonBody,
  sendVercelJson
} from '../../lib/consentOrderServer.js';
import { linkPhotoWithSiteTwo } from '../../lib/signedPhotoUpload.js';

export const config = {
  maxDuration: 30
};

export default async function handler(req: VercelRequest, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    sendVercelJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return;
  }

  try {
    const body = await readVercelJsonBody(req);
    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
    const publicId =
      typeof (body.public_id || body.publicId) === 'string'
        ? String(body.public_id || body.publicId).trim()
        : '';

    if (!orderId || !publicId) {
      sendVercelJson(res, 400, {
        success: false,
        error: 'Order reference and photo reference are required.'
      });
      return;
    }

    const linkRes = await linkPhotoWithSiteTwo({
      orderId,
      public_id: publicId,
      resource_type: typeof body.resource_type === 'string' ? body.resource_type : 'image',
      type: typeof body.type === 'string' ? body.type : 'authenticated',
      bytes: Number.isFinite(Number(body.bytes)) ? Number(body.bytes) : 0,
      format: typeof body.format === 'string' ? body.format : '',
      uploaded_at:
        typeof (body.uploaded_at || body.uploadedAtISO) === 'string'
          ? String(body.uploaded_at || body.uploadedAtISO)
          : new Date().toISOString(),
      slotLabel: typeof body.slotLabel === 'string' ? body.slotLabel : undefined,
      sessionId: typeof body.sessionId === 'string' ? body.sessionId : undefined,
      deviceCategory: typeof body.deviceCategory === 'string' ? body.deviceCategory : undefined,
      sha256: typeof body.sha256 === 'string' ? body.sha256 : undefined
    });

    if (!linkRes.linked) {
      sendVercelJson(res, linkRes.status === 'not_configured' ? 503 : 502, {
        success: false,
        error: 'Unable to link photo right now. Please try again.'
      });
      return;
    }

    sendVercelJson(res, 200, { success: true, linked: true });
  } catch {
    sendVercelJson(res, 502, {
      success: false,
      error: 'Unable to link photo right now. Please try again.'
    });
  }
}
