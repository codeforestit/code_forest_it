import crypto from 'crypto';
import { env } from '../config/env';

/**
 * Verifies Calendly `Calendly-Webhook-Signature` header (`t=<ts>,v1=<hex>`).
 */
export function verifyCalendlySignature(
  signatureHeader: string | undefined,
  rawBody: Buffer | undefined,
): boolean {
  if (!signatureHeader || !rawBody) return false;

  const parts = signatureHeader.split(',').reduce<Record<string, string>>((acc, part) => {
    const [k, v] = part.split('=');
    if (k && v) acc[k.trim()] = v.trim();
    return acc;
  }, {});

  const timestamp = parts.t;
  const v1Signature = parts.v1;
  if (!timestamp || !v1Signature) return false;

  const signedPayload = `${timestamp}.${rawBody.toString('utf8')}`;
  const expected = crypto
    .createHmac('sha256', env.CALENDLY_WEBHOOK_SECRET)
    .update(signedPayload)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(v1Signature, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}
