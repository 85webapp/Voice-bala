import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  sendVercelJson
} from '../../lib/consentOrderServer.js';
import {
  ALLOWED_PHOTO_MIME_TYPES,
  getSiteTwoPhotoConfig
} from '../../lib/signedPhotoUpload.js';

export default function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'GET') {
    sendVercelJson(res, 405, { success: false, error: 'Method Not Allowed' });
    return;
  }
  const cfg = getSiteTwoPhotoConfig();
  res.setHeader('Cache-Control', 'no-store');
  sendVercelJson(res, 200, {
    success: true,
    maxPhotoBytes: cfg.maxPhotoBytes,
    allowedMimeTypes: [...ALLOWED_PHOTO_MIME_TYPES],
    uploadConfigured: cfg.configured
  });
}
