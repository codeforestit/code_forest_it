'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, MonitorPlay, X } from 'lucide-react';
import { useLocale } from 'next-intl';
import { API_BASE_URL } from '@/lib/api';

interface SaasLiveDemoModalProps {
  slug: string;
  productTitle: string;
  prototypeUrl?: string;
  fallbackImages?: Array<{ url: string; label?: string }>;
  buttonLabel?: string;
}

export function SaasLiveDemoModal({
  slug,
  productTitle,
  prototypeUrl,
  fallbackImages = [],
  buttonLabel = 'Try Live Demo',
}: SaasLiveDemoModalProps) {
  const locale = useLocale() as 'en' | 'bn';
  const [open, setOpen] = useState(false);
  const [iframeFailed, setIframeFailed] = useState(false);

  const handleOpenDemo = () => {
    setIframeFailed(false);
    setOpen(true);

    const payload = JSON.stringify({
      eventType: 'saas_demo_click',
      targetId: slug,
      locale,
    });
    const endpoint = `${API_BASE_URL}/public/events`;

    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      navigator.sendBeacon(endpoint, new Blob([payload], { type: 'application/json' }));
    } else {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => undefined);
    }
  };

  useEffect(() => {
    if (!open || !prototypeUrl) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, prototypeUrl]);

  return (
    <>
      <button
        type="button"
        onClick={handleOpenDemo}
        className="inline-flex items-center gap-2 rounded-full border border-blue-400/40 bg-blue-500/15 px-5 py-2.5 text-sm font-bold text-sky-300 transition hover:bg-blue-600 hover:text-white"
      >
        <MonitorPlay className="h-4 w-4" />
        <span>{buttonLabel}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-blue-500/25 bg-[#080e1e] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <p className="text-sm font-bold text-white">{productTitle} — Interactive Demo</p>
                <p className="text-xs text-slate-400">
                  Test the interactive prototype before subscribing or booking a call.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {prototypeUrl && (
                  <a
                    href={prototypeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:border-sky-400/50"
                  >
                    <span>Open in New Tab</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close Demo"
                  className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {prototypeUrl && !iframeFailed ? (
                <div className="space-y-3">
                  <iframe
                    src={prototypeUrl}
                    title={`${productTitle} Live Prototype`}
                    onError={() => setIframeFailed(true)}
                    className="h-[62vh] w-full rounded-xl border border-white/10 bg-white"
                  />
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Having trouble viewing the embedded prototype?</span>
                    <button
                      type="button"
                      onClick={() => setIframeFailed(true)}
                      className="font-semibold text-lime-300 hover:underline"
                    >
                      View Fallback Preview Gallery
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-200">
                    {prototypeUrl
                      ? 'Embedded prototype preview could not load in this frame. You can inspect the platform previews below or open the prototype in a new tab.'
                      : 'Interactive prototype URL is not attached yet. Preview the platform screens below.'}
                  </div>
                  {fallbackImages.length > 0 ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {fallbackImages.map((img, i) => (
                        <div
                          key={i}
                          className="overflow-hidden rounded-xl border border-white/10 bg-[#121a1f]"
                        >
                          <img
                            src={img.url}
                            alt={img.label || `${productTitle} preview ${i + 1}`}
                            className="h-52 w-full object-cover"
                          />
                          {img.label && (
                            <p className="px-3 py-2 text-xs font-medium text-slate-300">
                              {img.label}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-3">
                      {['Web Admin Portal', 'Android Mobile App', 'iOS Mobile App'].map((label) => (
                        <div
                          key={label}
                          className="flex h-40 items-center justify-center rounded-xl border border-white/10 bg-[#121a1f] p-4 text-center text-sm font-semibold text-slate-300"
                        >
                          {label}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
