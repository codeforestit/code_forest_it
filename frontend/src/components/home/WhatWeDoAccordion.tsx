'use client';

import { useState } from 'react';
import {
  ChevronDown,
  Code2,
  CreditCard,
  Layers,
  Package,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

const CAPABILITIES = [
  {
    id: 'productized',
    title: 'Productized Software Packages',
    desc: 'Standardized, fixed-scope, and fixed-price web, e-commerce, and CRM launches with predictable 10–21 day timelines.',
    metric: 'Fixed Scope · Zero Surprises',
    icon: Package,
  },
  {
    id: 'saas',
    title: 'Proprietary SaaS (Web + Android + iOS)',
    desc: 'Ready-to-deploy subscription ecosystems built for retail POS, clinics, and SME operations with native mobile control.',
    metric: 'Web + Android + iOS',
    icon: Layers,
  },
  {
    id: 'custom',
    title: 'Custom Web & Mobile Engineering',
    desc: 'Tailored Next.js, Express.js, and Flutter applications engineered around measurable Business ROI and automation.',
    metric: '15+ hrs/week Saved',
    icon: Code2,
  },
  {
    id: 'payments',
    title: 'bKash, SSLCommerz, Stripe & Courier Sync',
    desc: 'Seamless local & international payment gateways paired with 1-click Steadfast, Pathao, and custom booking integrations.',
    metric: 'BDT ৳ & USD $ Ready',
    icon: CreditCard,
  },
  {
    id: 'support',
    title: '24/7 Security, Analytics & SLA Support',
    desc: 'Role-protected Admin Control Center with audit logs, IP blocking, bot defense, and ongoing SLA monitoring.',
    metric: '99.9% Uptime Focus',
    icon: ShieldCheck,
  },
];

export function WhatWeDoAccordion() {
  const [openId, setOpenId] = useState<string>('productized');

  const activeItem = CAPABILITIES.find((c) => c.id === openId) || CAPABILITIES[0];

  return (
    <div className="grid items-center gap-8 lg:grid-cols-12">
      {/* Left: Interactive NextUI Accordions */}
      <div className="space-y-3 lg:col-span-6">
        {CAPABILITIES.map((item) => {
          const Icon = item.icon;
          const isOpen = item.id === openId;
          return (
            <div
              key={item.id}
              className={`overflow-hidden rounded-2xl border transition-all duration-200 ${
                isOpen
                  ? 'border-blue-500/60 bg-gradient-to-r from-[#0b1736] to-[#080f23] shadow-[0_0_28px_rgba(37,99,235,0.22)]'
                  : 'border-white/10 bg-[#080d1a] hover:border-blue-400/30'
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenId(item.id)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                      isOpen
                        ? 'bg-blue-500/25 text-sky-300'
                        : 'bg-white/[0.05] text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span
                    className={`text-sm font-bold sm:text-base ${
                      isOpen ? 'text-sky-300' : 'text-white'
                    }`}
                  >
                    {item.title}
                  </span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-sky-300' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-5 pb-4 pl-16">
                  <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">{item.desc}</p>
                  <span className="mt-2.5 inline-block rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
                    {item.metric}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Right: Studio Visual Showcase Card */}
      <div className="lg:col-span-6">
        <div className="relative overflow-hidden rounded-3xl border border-blue-500/25 bg-[#080e1e] p-6 shadow-[0_24px_60px_rgba(3,10,30,0.85)] sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-blue-500/20 blur-3xl"
          />
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-blue-400/20 bg-[#04070f]">
            <img
              src="/images/hero-3d.jpg"
              alt={activeItem.title}
              className="h-full w-full object-cover opacity-90 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#04070f] via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#070d1d]/85 p-3.5 backdrop-blur-md">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  Active Capability
                </p>
                <p className="text-sm font-bold text-white">{activeItem.title}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-sky-300">
                <Smartphone className="h-3.5 w-3.5" />
                {activeItem.metric}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
