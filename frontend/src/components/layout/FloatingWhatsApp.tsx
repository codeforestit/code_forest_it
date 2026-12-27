'use client';

import { MessageCircle } from 'lucide-react';
import { useLocale } from 'next-intl';
import { API_BASE_URL } from '@/lib/api';

export function FloatingWhatsApp({ whatsappUrl }: { whatsappUrl?: string }) {
  const locale = useLocale() as 'en' | 'bn';
  const targetUrl = whatsappUrl || 'https://wa.me/8801700000000';

  const handleClick = () => {
    const payload = JSON.stringify({
      eventType: 'wa_click',
      targetId: 'floating_whatsapp',
      locale,
    });
    const endpoint = `${API_BASE_URL}/public/events`;

    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon(endpoint, blob);
    } else {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => undefined);
    }
  };

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      aria-label="Chat on WhatsApp"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:scale-105 hover:bg-emerald-700"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
