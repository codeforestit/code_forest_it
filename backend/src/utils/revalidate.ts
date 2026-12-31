import { env } from '../config/env';

/**
 * Triggers Next.js On-Demand ISR Revalidation without blocking the CMS response.
 */
export function triggerIsrRevalidation(paths: string[] = ['/']): void {
  const baseUrl = (process.env.INTERNAL_API_ORIGIN || env.FRONTEND_URL).replace(/\/$/, '');
  const url = `${baseUrl}/api/revalidate`;

  fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-revalidate-secret': env.REVALIDATE_SECRET,
    },
    body: JSON.stringify({ paths }),
  }).catch((err) => {
    console.warn('⚠️ Next.js ISR revalidation failed (non-blocking):', err?.message || err);
  });
}
