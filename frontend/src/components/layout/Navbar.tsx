'use client';

import { useState } from 'react';
import { Globe, Menu, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { useCurrency } from '@/context/CurrencyContext';
import type { PublicSiteSettings } from '@/lib/api';

export function Navbar({ header }: { header?: PublicSiteSettings['header'] }) {
  const t = useTranslations('nav');
  const locale = useLocale() as 'en' | 'bn';
  const pathname = usePathname();
  const router = useRouter();
  const { currency, setCurrency } = useCurrency();
  const [mobileOpen, setMobileOpen] = useState(false);

  const defaultNavLinks = [
    { href: '/', label: t('home') },
    { href: '/services', label: t('services') },
    { href: '/saas', label: t('saas') },
    { href: '/portfolio', label: t('portfolio') },
    { href: '/pricing', label: t('pricing') },
    { href: '/about', label: t('about') },
    { href: '/blog', label: t('blog') },
  ];

  const navLinks =
    header?.navLinks && header.navLinks.length > 0 ? header.navLinks : defaultNavLinks;
  const brandName = header?.brandName || 'Code Forest IT';
  const logoBadge = header?.logoBadge || 'CF';
  const logoUrl = header?.logoUrl || '';
  const ctaLabel = header?.ctaLabel || t('contact');
  const ctaHref = header?.ctaHref || '/contact';

  const switchLocale = (nextLocale: 'en' | 'bn') => {
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-blue-500/15 bg-[#04070f]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-base font-bold text-white">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={brandName}
              className="h-8 w-8 rounded-xl border border-blue-400/30 bg-[#091022] object-cover"
            />
          ) : (
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#3b82f6] to-[#06b6d4] text-xs font-black text-white shadow-[0_0_22px_rgba(59,130,246,0.45)]">
              {logoBadge}
            </span>
          )}
          <span className="tracking-tight">{brandName}</span>
        </Link>

        {/* Centered Floating Pill Nav (Agency Reference Style) */}
        <nav className="hidden items-center gap-1 rounded-full border border-blue-400/15 bg-[#090f20]/80 px-2 py-1 backdrop-blur-md lg:flex">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'bg-blue-500/20 text-sky-300 shadow-[inset_0_0_0_1px_rgba(59,130,246,0.35)]'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {/* Language Switcher */}
          <div className="flex items-center rounded-full border border-blue-400/20 bg-[#090f20] p-0.5 text-[11px] font-semibold">
            <Globe className="ml-2 mr-1 h-3.5 w-3.5 text-sky-400" />
            <button
              type="button"
              onClick={() => switchLocale('en')}
              className={`rounded-full px-2.5 py-1 transition ${
                locale === 'en'
                  ? 'bg-blue-500/25 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => switchLocale('bn')}
              className={`rounded-full px-2.5 py-1 transition ${
                locale === 'bn'
                  ? 'bg-blue-500/25 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              বাং
            </button>
          </div>

          {/* Currency Switcher */}
          <div className="flex items-center rounded-full border border-blue-400/20 bg-[#090f20] p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setCurrency('BDT')}
              className={`rounded-full px-2.5 py-1 transition ${
                currency === 'BDT'
                  ? 'bg-gradient-to-r from-[#2563eb] to-[#38bdf8] text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ৳ BDT
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`rounded-full px-2.5 py-1 transition ${
                currency === 'USD'
                  ? 'bg-gradient-to-r from-[#2563eb] to-[#38bdf8] text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              $ USD
            </button>
          </div>

          <Link
            href={ctaHref}
            className="rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-4 py-1.5 text-xs font-bold text-white shadow-[0_0_22px_rgba(59,130,246,0.45)] transition hover:brightness-110"
          >
            {ctaLabel}
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle Menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-blue-500/20 bg-[#04070f] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-300 hover:text-sky-400"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={ctaHref}
              onClick={() => setMobileOpen(false)}
              className="mt-1 rounded-full bg-gradient-to-r from-[#2563eb] to-[#38bdf8] px-4 py-2 text-center text-sm font-bold text-white"
            >
              {ctaLabel}
            </Link>
            <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3">
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => switchLocale('en')}
                  className={`rounded-full border border-blue-400/25 px-3 py-1 text-xs font-semibold ${
                    locale === 'en' ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => switchLocale('bn')}
                  className={`rounded-full border border-blue-400/25 px-3 py-1 text-xs font-semibold ${
                    locale === 'bn' ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  বাং
                </button>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setCurrency('BDT')}
                  className={`rounded-full border border-blue-400/25 px-3 py-1 text-xs font-semibold ${
                    currency === 'BDT' ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  ৳ BDT
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`rounded-full border border-blue-400/25 px-3 py-1 text-xs font-semibold ${
                    currency === 'USD' ? 'bg-blue-600 text-white' : 'text-slate-400'
                  }`}
                >
                  $ USD
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
