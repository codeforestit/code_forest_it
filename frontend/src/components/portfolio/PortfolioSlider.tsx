'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { PublicCmsItem } from '@/lib/api';

export function PortfolioSlider({
  items,
  compact = false,
}: {
  items: PublicCmsItem[];
  compact?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = items.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 5500);
    return () => clearInterval(timer);
  }, [count, paused]);

  useEffect(() => {
    if (index >= count && count > 0) {
      setIndex(0);
    }
  }, [count, index]);

  if (count === 0) return null;

  const goPrev = () => setIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setIndex((prev) => (prev + 1) % count);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    if (Math.abs(delta) > 45) {
      if (delta > 0) goPrev();
      else goNext();
    }
    touchStartX.current = null;
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden rounded-3xl border border-blue-500/25 bg-gradient-to-br from-[#091229] via-[#060c1b] to-[#04070f] shadow-[0_24px_60px_rgba(3,10,30,0.85)]"
    >
      {/* Subtle Top Electric-Blue Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-500/15 blur-3xl"
      />

      {/* Top Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-blue-500/15 px-6 py-4 sm:px-8">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-500/20 text-sky-400">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-semibold tracking-wide text-sky-300">
            {compact
              ? 'Featured Projects · Problem → Solution → Business ROI'
              : 'Interactive Case Study Showcase'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-slate-400">
            {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          {count > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous case study"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-blue-400/25 bg-[#050914] text-slate-300 transition hover:border-sky-400 hover:text-sky-300 hover:shadow-[0_0_16px_rgba(56,189,248,0.3)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next case study"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-blue-400/25 bg-[#050914] text-slate-300 transition hover:border-sky-400 hover:text-sky-300 hover:shadow-[0_0_16px_rgba(56,189,248,0.3)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sliding Track */}
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className={`w-full shrink-0 px-6 sm:px-8 ${compact ? 'py-6 sm:py-8' : 'py-8 sm:py-10'}`}
            >
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <h3 className="text-xl font-extrabold text-white sm:text-2xl">{item.title}</h3>
                  {item.summary && (
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-400 sm:text-base">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                  {item.roiMetrics?.map((m, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                      <span>
                        {m.label}: {m.value}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-blue-500/15 pt-4">
                <Link
                  href={`/portfolio/${item.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-5 py-2 text-xs font-bold text-white shadow-[0_0_22px_rgba(59,130,246,0.35)] transition hover:brightness-110"
                >
                  Read Full Case Study <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                {compact && (
                  <Link
                    href="/portfolio"
                    className="text-xs font-semibold text-slate-300 transition hover:text-sky-300"
                  >
                    View All Projects →
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Pill Pagination */}
      {count > 1 && (
        <div className="flex items-center justify-center gap-2 border-t border-blue-500/10 bg-[#04070f]/60 py-3">
          {items.map((item, i) => {
            const active = i === index;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  active ? 'w-7 bg-sky-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
