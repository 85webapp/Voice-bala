import type { ServerResponse } from 'node:http';
import {
  type VercelRequest,
  buildServerConsentMetadata,
  commitOrConfirmGlobalDocId,
  getCurrentGlobalDocCount,
  readVercelJsonBody,
  reserveAtomicGlobalDocId,
  sendVercelJson
} from '../../lib/consentOrderServer.js';

export default async function handler(req: VercelRequest, res: ServerResponse) {
  let pathname = '';
  try {
    pathname = new URL(req.url || '/api/document-counter/reserve', 'http://localhost').pathname;
  } catch {
    pathname = String(req.url || '').split('?')[0];
  }
  const queryAction = req.query?.action;
  const action =
    (Array.isArray(queryAction) ? queryAction[0] : queryAction) ||
    pathname.split('/').filter(Boolean).pop() ||
    '';

  if (req.method === 'GET' && action === 'next') {
    try {
      const currentCount = await getCurrentGlobalDocCount();
      const nextSeq = currentCount + 1;
      sendVercelJson(res, 200, {
        success: true,
        currentCount,
        nextSeq,
        documentId: `cot_har_${nextSeq}`
      });
    } catch (err) {
      console.error('[Vercel Counter Next Error]:', err);
      sendVercelJson(res, 500, { success: false, error: 'Failed to read document counter' });
    }
    return;
  }

  if (req.method === 'POST' && action === 'reserve') {
    try {
      const reserved = await reserveAtomicGlobalDocId();
      const serverMeta = buildServerConsentMetadata(req.headers, req.socket?.remoteAddress);
      sendVercelJson(res, 200, {
        success: true,
        seq: reserved.seq,
        documentId: reserved.documentId,
        source: reserved.source,
        ...serverMeta
      });
    } catch (err) {
      console.error('[Vercel Counter Reserve Error]:', err);
      sendVercelJson(res, 500, { success: false, error: 'Failed to reserve sequential document ID' });
    }
    return;
  }

  if (req.method === 'POST' && action === 'commit') {
    try {
      const body = await readVercelJsonBody(req);
      const reservedOrderId =
        typeof body?.reservedOrderId === 'string' ? body.reservedOrderId : undefined;
      const result = await commitOrConfirmGlobalDocId(reservedOrderId);
      sendVercelJson(res, 200, {
        success: true,
        seq: result.seq,
        documentId: result.documentId,
        alreadyReserved: result.alreadyReserved
      });
    } catch (err) {
      console.error('[Vercel Counter Commit Error]:', err);
      sendVercelJson(res, 500, { success: false, error: 'Failed to commit document counter' });
    }
    return;
  }

  sendVercelJson(res, 404, { success: false, error: 'Document counter endpoint not found.' });
}
