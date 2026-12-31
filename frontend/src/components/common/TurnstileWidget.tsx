'use client';

import { useEffect, useRef } from 'react';
import { publicApi } from '@/lib/api';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          callback: (token: string) => void;
          'expired-callback'?: () => void;
        },
      ) => string;
      reset: (widgetId: string) => void;
    };
  }
}

const TEST_SITE_KEY = '1x00000000000000000000AA';

export function TurnstileWidget({ onToken }: { onToken: (token: string) => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    let cancelled = false;
    const buildTimeKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || '';

    const loadScript = (onReady: () => void) => {
      if (window.turnstile) {
        onReady();
        return;
      }
      const existingScript = document.querySelector('script[src*="turnstile/v0/api.js"]');
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = onReady;
        document.head.appendChild(script);
      } else {
        existingScript.addEventListener('load', onReady);
      }
    };

    const resolveAndRender = async () => {
      let siteKey = buildTimeKey;
      if (!siteKey || siteKey === TEST_SITE_KEY) {
        try {
          const settings = await publicApi.getSiteSettings('en');
          if (settings.data?.turnstileSiteKey) {
            siteKey = settings.data.turnstileSiteKey;
          }
        } catch {
          // Keep fallback if settings fetch fails
        }
      }
      if (!siteKey) siteKey = TEST_SITE_KEY;
      if (cancelled) return;

      loadScript(() => {
        if (cancelled || !containerRef.current || !window.turnstile || widgetIdRef.current) return;
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'dark',
          callback: (token: string) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(''),
        });
      });
    };

    void resolveAndRender();

    return () => {
      cancelled = true;
    };
  }, []);

  return <div ref={containerRef} className="min-h-[65px]" />;
}
