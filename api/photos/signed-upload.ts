import type { ServerResponse } from 'node:http';
import type { VercelRequest } from '../../lib/consentOrderServer.js';
import { handleSignedPhotoUpload } from '../../lib/signedPhotoUpload.js';

export const config = {
  api: {
    bodyParser: false
  },
  maxDuration: 60
};

function adaptResponse(res: ServerResponse) {
  return {
    setHeader(name: string, value: string | number | readonly string[]) {
      res.setHeader(name, value);
      return this;
    },
    status(code: number) {
      res.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      if (!res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify(payload));
      return this;
    }
  };
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ success: false, error: 'Method Not Allowed' }));
    return;
  }
  await handleSignedPhotoUpload(req as any, adaptResponse(res) as any);
}
