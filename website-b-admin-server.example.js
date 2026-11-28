/**
 * =======================================================================
 * WEBSITE B (ADMIN PANEL SERVER) - COMBINED ORDER + CONSENT PROOF RECEIVER
 * =======================================================================
 *
 * Receives the single encrypted order payload (including `consentProof`)
 * signed with WEBSITE_SECRET_KEY and encrypted with the primary PUBLIC_KEY.
 *
 * Dependencies:
 *   npm install express crypto-js dotenv
 */

import crypto from 'node:crypto';
import express from 'express';
import CryptoJS from 'crypto-js';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json({ limit: '10mb' }));

const DECRYPT_PASSPHRASE = (
  process.env.DECRYPT_PASSPHRASE ||
  process.env.PUBLIC_KEY ||
  ''
).trim();

const HMAC_SECRET = (
  process.env.WEBSITE_SECRET_KEY ||
  process.env.HMAC_SECRET ||
  ''
).trim();

function timingSafeHexEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
  } catch {
    return false;
  }
}

function decryptOrderPayloadAndVerify(encryptedPayload, signature) {
  if (HMAC_SECRET) {
    const computedSignature = CryptoJS.HmacSHA256(encryptedPayload, HMAC_SECRET).toString(
      CryptoJS.enc.Hex
    );
    if (!timingSafeHexEqual(computedSignature, signature || '')) {
      throw new Error('HMAC Signature verification failed: Payload was altered or untrusted source.');
    }
  }
  if (!DECRYPT_PASSPHRASE) {
    throw new Error('DECRYPT_PASSPHRASE is not configured on Website B.');
  }
  const bytes = CryptoJS.AES.decrypt(encryptedPayload, DECRYPT_PASSPHRASE);
  const plainTextJson = bytes.toString(CryptoJS.enc.Utf8);
  if (!plainTextJson) {
    throw new Error('Decryption failed: Incorrect DECRYPT_PASSPHRASE or corrupted ciphertext.');
  }
  return JSON.parse(plainTextJson);
}

/**
 * Primary Combined Order + Consent Proof Receiver (POST /api/receive-order)
 */
async function handleReceiveOrder(req, res) {
  try {
    const { encryptedPayload, signature, metadata } = req.body || {};
    if (!encryptedPayload || !signature) {
      return res.status(400).json({ ok: false, error: 'Missing encryptedPayload or signature' });
    }

    const unlockedFormData = decryptOrderPayloadAndVerify(encryptedPayload, signature);
    const consentProof = unlockedFormData?.consentProof || null;

    if (!consentProof?.allAccepted) {
      return res.status(400).json({
        ok: false,
        error: 'Missing or unaccepted consentProof inside order payload.'
      });
    }

    return res.json({
      ok: true,
      success: true,
      message: 'Combined order and consentProof verified and decrypted.',
      orderId: metadata?.orderId || unlockedFormData?.orderId,
      noticeVersion: consentProof.noticeVersion,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('[Website B Order Error]', err.message);
    return res.status(401).json({ ok: false, error: err.message });
  }
}

app.post('/api/receive-order', handleReceiveOrder);
app.post('/api/orders/receive', handleReceiveOrder);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Website B (Admin Server) running on port ${PORT}`);
});
