# Security Summary

This document summarizes the security audit and hardening applied across the Website A frontend, Express/Vercel server relay, and example backend receiver.

## Findings Addressed

1. **Client-Side Secret Exposure & Hardcoded Fallback Keys**
   - **What was found**: `src/services/encryptionService.ts` previously held hardcoded fallback AES encryption passphrases and HMAC signing keys, exposed `VITE_*` key variables in client code, and allowed direct browser requests to the Website B submission URL. Server helpers in `lib/consentOrderServer.ts` and `website-b-admin-server.example.js` also carried a hardcoded fallback HMAC key string and `VITE_*` fallback env reads.
   - **Fix**: Moved single-pass AES-256 encryption (`PUBLIC_KEY`) and HMAC-SHA256 signing (`WEBSITE_SECRET_KEY`) exclusively into server-side `processWebsiteBRelay` in `lib/consentOrderServer.ts` behind `POST /api/website-b/relay`. Removed all hardcoded fallback secrets, removed client-side decryption helpers, removed `VITE_PUBLIC_ENCRYPTION_KEY`, `VITE_SUBMISSION_HMAC_SECRET`, and `VITE_WEBSITE_B_URL` from `.env.example` and client bundles, and updated `processWebsiteBRelay` to return `503` when server credentials (`PUBLIC_KEY` or `WEBSITE_SECRET_KEY`) are not configured.

2. **Plaintext Password Storage in Client Demo Auth (`localStorage`)**
   - **What was found**: `src/components/AuthModal.tsx` stored demo user account passwords in plaintext under `ctc_registered_users` in `localStorage`.
   - **Fix**: Replaced plaintext password persistence with SHA-256 hashing via the Web Crypto API (`window.crypto.subtle.digest`) stored in `passwordHash`, and added transparent legacy migration on login.

3. **Unbounded Input & Unvalidated Language Parameter on TTS Proxy**
   - **What was found**: `GET` and `POST /api/tts-audio` in `server.ts` and `api/tts-audio.ts` accepted arbitrary text lengths and unchecked language codes before proxying upstream.
   - **Fix**: Enforced a strict maximum text length (`MAX_TTS_TEXT_LENGTH = 2000`) and a language code allowlist (`en`, `hi`, `mr`, `ta`, `te`, `kn`, `bn`, `gu`, `pa`, `ml`) with HTTP `400` rejection on oversized inputs and safe clamping to `en` for unknown codes.

## Safeguards Verified

| Control | Scope | Verification Result |
| --- | --- | --- |
| Zero secrets in client bundle | `src/`, `.env.example` | Verified no `PUBLIC_KEY`, `WEBSITE_SECRET_KEY`, or hardcoded key literals remain in `src/` |
| Server-only AES-256 & HMAC signing | `lib/consentOrderServer.ts`, `/api/website-b/relay` | Confirmed encryption and HMAC headers execute exclusively on the server and fail closed (`503`) if env vars are unset |
| Remote endpoint SSRF guard | `isAllowedRemoteEndpoint()` in `lib/consentOrderServer.ts` | Verified loopback and private RFC1918/link-local addresses are rejected |
| Atomic global ID reservation | `/api/document-counter/reserve` | Verified row-locked PostgreSQL counter with in-process mutex fallback |
| Dependency vulnerability scan | `package.json` / `bun.lock` | Ran `bun audit`: 0 vulnerabilities across 280 checked packages |

## PoC Verification

1. **Relay Confidentiality & Fail-Closed Behavior**:
   - Calling `POST /api/website-b/relay` without `PUBLIC_KEY` or `WEBSITE_SECRET_KEY` set in the server environment returns HTTP `503` (`Server encryption key (PUBLIC_KEY) or signing secret (WEBSITE_SECRET_KEY) is not configured.`) rather than falling back to hardcoded credentials.
   - Configuring `PUBLIC_KEY` and `WEBSITE_SECRET_KEY` exclusively on the server causes `processWebsiteBRelay` to enrich `consentProof` and `documentSections.proofOfDocument` with authoritative server UTC/IST timestamps and client IP, encrypt the unified payload once with `PUBLIC_KEY`, sign `encryptedPayload` with `WEBSITE_SECRET_KEY`, and transmit to Website B server-to-server.
2. **TTS Input Bounds**:
   - Sending `text` longer than `2000` characters to `GET /api/tts-audio` or `POST /api/tts-audio` is rejected cleanly before any upstream request is made; non-allowlisted language parameters normalize safely to `en`.
3. **Structured 5-Block & Dual-Section Order Payload**:
   - All document wizards (`DocumentWizardView`, `RentLeaseWizardView`, `GstNocWizardView`, `CommercialNocWizardView`, and `DocumentOrderModal`) pass structured party addresses (including optional `Landmark`), First/Second Party prefixed step labels, and unified `documentSections` (`Main Document` + `Proof of Document`) through `/api/website-b/relay`.
