'use client';

import { useState } from 'react';
import { Calendar, CheckCircle2, Clock, ExternalLink, Video } from 'lucide-react';

function buildCalendlyEmbedUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    if (!url.searchParams.has('hide_gdpr_banner')) url.searchParams.set('hide_gdpr_banner', '1');
    if (!url.searchParams.has('background_color')) url.searchParams.set('background_color', '060b16');
    if (!url.searchParams.has('text_color')) url.searchParams.set('text_color', 'f8fafc');
    if (!url.searchParams.has('primary_color')) url.searchParams.set('primary_color', '3b82f6');
    return url.toString();
  } catch {
    return rawUrl;
  }
}

export function CalendlyPanel({
  calendlyUrl,
  whatsappUrl = 'https://wa.me/8801700000000',
}: {
  calendlyUrl: string;
  whatsappUrl?: string;
}) {
  const isPlaceholder = !calendlyUrl || calendlyUrl.includes('calendly.com/codeforestit/');
  const [showEmbed, setShowEmbed] = useState(!isPlaceholder);
  const [embedFailed, setEmbedFailed] = useState(false);

  const embedSrc = buildCalendlyEmbedUrl(calendlyUrl);

  return (
    <div className="overflow-hidden rounded-3xl border border-blue-500/25 bg-[#080e1e] p-6 shadow-[0_24px_60px_rgba(3,10,30,0.85)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Book a Discovery Call</h2>
          <p className="mt-1 text-xs text-slate-400">
            Ideal for international clients & SaaS onboarding walkthroughs.
          </p>
        </div>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-400/25 bg-blue-500/15 text-sky-400">
          <Calendar className="h-4 w-4" />
        </span>
      </div>

      {showEmbed && !embedFailed ? (
        <div className="mt-4 space-y-3">
          <iframe
            src={embedSrc}
            title="Calendly Discovery Call Scheduler"
            onError={() => setEmbedFailed(true)}
            className="h-[480px] w-full rounded-2xl border border-blue-500/20 bg-[#060b16]"
          />
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Having trouble loading the calendar?</span>
            <a
              href={calendlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-sky-400 hover:underline"
            >
              Open in New Tab <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-5 rounded-2xl border border-blue-500/20 bg-[#050a18] p-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#38bdf8] text-white shadow-[0_0_24px_rgba(59,130,246,0.4)]">
              <Video className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-white">30-Min Strategy & ROI Walkthrough</p>
              <p className="text-xs text-slate-400">Google Meet / Zoom · Free Consultation</p>
            </div>
          </div>

          <ul className="space-y-2.5 border-y border-blue-500/15 py-4 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
              Live walkthrough of relevant SaaS & productized packages
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
              Clear scope, fixed BDT/USD pricing & delivery timeline
            </li>
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-sky-400" />
              Available Sat–Thu · 10:00 AM – 8:00 PM (GMT+6 / Flexible Global)
            </li>
          </ul>

          <div className="space-y-2.5">
            {!isPlaceholder ? (
              <a
                href={calendlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_22px_rgba(59,130,246,0.35)] transition hover:brightness-110"
              >
                <span>Open Calendly Scheduler</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_22px_rgba(59,130,246,0.35)] transition hover:brightness-110"
              >
                <span>Schedule via WhatsApp Desk</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            <p className="text-center text-[11px] text-slate-500">
              {isPlaceholder
                ? 'Connect your live Calendly link in Admin → Site & SEO to show the inline calendar.'
                : 'Or submit the quote form on the left for an instant confirmation ID.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
