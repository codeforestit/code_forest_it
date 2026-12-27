'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Quote } from 'lucide-react';

interface TestimonialEntry {
  id: string;
  name: string;
  role: string;
  quote: string;
  initials: string;
}

const DEFAULT_TESTIMONIALS: TestimonialEntry[] = [
  {
    id: 't1',
    name: 'Tariqul Islam',
    role: 'Managing Director, Metro Retail BD',
    quote:
      'Code Forest IT replaced our messy Excel sheets across 6 branches with ForestPOS. Inventory leakage dropped 30% in two months and our managers control everything from Android & iOS.',
    initials: 'TI',
  },
  {
    id: 't2',
    name: 'Sarah L.',
    role: 'Operations Lead, FinScale UK',
    quote:
      'Working with this team was an absolute pleasure. They focused on measurable ROI from day one—automating our Calendly-to-CRM pipeline and saving 22 hours every week.',
    initials: 'SL',
  },
  {
    id: 't3',
    name: 'Dr. Mahmud Hasan',
    role: 'Director, CarePoint Diagnostics',
    quote:
      'Our patient billing speed improved by 60% and digital QR lab reports completely eliminated lost slips. Fixed-tier pricing made the entire rollout predictable.',
    initials: 'MH',
  },
];

export function TestimonialsCarousel() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = DEFAULT_TESTIMONIALS[activeIdx] || DEFAULT_TESTIMONIALS[0];

  const prev = () =>
    setActiveIdx((i) => (i - 1 + DEFAULT_TESTIMONIALS.length) % DEFAULT_TESTIMONIALS.length);
  const next = () => setActiveIdx((i) => (i + 1) % DEFAULT_TESTIMONIALS.length);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-gradient-to-br from-[#09142f] via-[#060c1c] to-[#04070f] p-7 shadow-2xl sm:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl"
      />

      <div className="relative grid items-center gap-8 md:grid-cols-12">
        <div className="md:col-span-8">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            <Quote className="h-4 w-4" /> Happy Customers
          </div>
          <blockquote className="mt-4 text-lg font-medium leading-relaxed text-white sm:text-2xl">
            “{current.quote}”
          </blockquote>
          <p className="mt-4 text-sm font-semibold text-sky-300">
            — {current.name}, <span className="font-normal text-slate-400">{current.role}</span>
          </p>
        </div>

        <div className="flex justify-center md:col-span-4 md:justify-end">
          <div className="flex h-44 w-44 flex-col items-center justify-center rounded-3xl border border-blue-400/30 bg-gradient-to-br from-[#10224f] to-[#070d1e] shadow-[0_0_40px_rgba(37,99,235,0.25)]">
            <span className="text-4xl font-black tracking-tight text-sky-300">
              {current.initials}
            </span>
            <span className="mt-2 text-xs font-semibold text-slate-300">{current.name}</span>
            <span className="text-[10px] text-slate-400">Verified Client</span>
          </div>
        </div>
      </div>

      {/* Bottom Avatar Strip + Arrows */}
      <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-blue-500/15 pt-5">
        <div className="flex items-center gap-2.5">
          {DEFAULT_TESTIMONIALS.map((t, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`flex h-10 w-10 items-center justify-center rounded-full border text-xs font-bold transition ${
                  active
                    ? 'scale-110 border-sky-400 bg-blue-600 text-white shadow-[0_0_16px_rgba(56,189,248,0.45)]'
                    : 'border-white/15 bg-[#080e1f] text-slate-400 hover:border-blue-400/40 hover:text-white'
                }`}
                title={t.name}
              >
                {t.initials}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous testimonial"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-blue-400/25 bg-[#050914] text-slate-300 transition hover:border-sky-400 hover:text-sky-300"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next testimonial"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-blue-400/25 bg-[#050914] text-slate-300 transition hover:border-sky-400 hover:text-sky-300"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
