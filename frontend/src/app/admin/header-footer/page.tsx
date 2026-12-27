'use client';

import { useEffect, useState } from 'react';
import {
  Globe,
  Languages,
  Link2,
  PanelBottom,
  PanelTop,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { NextInput, NextTextarea } from '@/components/ui/NextFields';
import { adminApi, ApiClientError, publicApi } from '@/lib/api';

interface BilingualNavItem {
  label: { en: string; bn: string };
  href: string;
  visible?: boolean;
}

const DEFAULT_NAV: BilingualNavItem[] = [
  { label: { en: 'Home', bn: 'হোম' }, href: '/', visible: true },
  { label: { en: 'Services', bn: 'সার্ভিস' }, href: '/services', visible: true },
  { label: { en: 'SaaS Products', bn: 'SaaS প্রোডাক্ট' }, href: '/saas', visible: true },
  { label: { en: 'Portfolio', bn: 'পোর্টফোলিও' }, href: '/portfolio', visible: true },
  { label: { en: 'Pricing', bn: 'প্রাইসিং' }, href: '/pricing', visible: true },
  { label: { en: 'About', bn: 'আমাদের সম্পর্কে' }, href: '/about', visible: true },
  { label: { en: 'Blog', bn: 'ব্লগ' }, href: '/blog', visible: true },
];

const DEFAULT_COMPANY_LINKS: BilingualNavItem[] = [
  { label: { en: 'Services', bn: 'সার্ভিস' }, href: '/services', visible: true },
  { label: { en: 'SaaS Products', bn: 'SaaS প্রোডাক্ট' }, href: '/saas', visible: true },
  { label: { en: 'Portfolio', bn: 'পোর্টফোলিও' }, href: '/portfolio', visible: true },
  { label: { en: 'Pricing', bn: 'প্রাইসিং' }, href: '/pricing', visible: true },
  { label: { en: 'Blog', bn: 'ব্লগ' }, href: '/blog', visible: true },
];

const DEFAULT_LEGAL_LINKS: BilingualNavItem[] = [
  { label: { en: 'Support & FAQ', bn: 'সাপোর্ট ও FAQ' }, href: '/support', visible: true },
  { label: { en: 'Privacy Policy', bn: 'গোপনীয়তা নীতি' }, href: '/legal/privacy-policy', visible: true },
  { label: { en: 'Terms of Service', bn: 'শর্তাবলী' }, href: '/legal/terms-of-service', visible: true },
  { label: { en: 'Refund & SLA Policy', bn: 'রিফান্ড ও SLA' }, href: '/legal/refund-sla-policy', visible: true },
];

export default function AdminHeaderFooterPage() {
  const [sectionTab, setSectionTab] = useState<'header' | 'footer'>('header');
  const [langTab, setLangTab] = useState<'en' | 'bn'>('en');

  // Header state
  const [brandName, setBrandName] = useState('Code Forest IT');
  const [logoBadge, setLogoBadge] = useState('CF');
  const [logoUrl, setLogoUrl] = useState('');
  const [ctaLabelEn, setCtaLabelEn] = useState('Contact');
  const [ctaLabelBn, setCtaLabelBn] = useState('যোগাযোগ');
  const [ctaHref, setCtaHref] = useState('/contact');
  const [navLinks, setNavLinks] = useState<BilingualNavItem[]>(DEFAULT_NAV);

  // Footer state
  const [taglineEn, setTaglineEn] = useState(
    'ROI-First Software Development, Productized Packages & Multi-Platform SaaS across Web, Android, and iOS.',
  );
  const [taglineBn, setTaglineBn] = useState(
    'ওয়েব, অ্যান্ড্রয়েড ও আইওএস-এ ROI-ভিত্তিক সফটওয়্যার এবং SaaS সমাধান।',
  );
  const [copyrightEn, setCopyrightEn] = useState('© 2026 Code Forest IT. All rights reserved.');
  const [copyrightBn, setCopyrightBn] = useState('© ২০২৬ Code Forest IT. সর্বস্বত্ব সংরক্ষিত।');
  const [facebook, setFacebook] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [companyLinks, setCompanyLinks] = useState<BilingualNavItem[]>(DEFAULT_COMPANY_LINKS);
  const [legalLinks, setLegalLinks] = useState<BilingualNavItem[]>(DEFAULT_LEGAL_LINKS);

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.allSettled([publicApi.getSiteSettings('en'), publicApi.getSiteSettings('bn')]).then(
      ([enRes, bnRes]) => {
        const en = enRes.status === 'fulfilled' ? enRes.value.data : undefined;
        const bn = bnRes.status === 'fulfilled' ? bnRes.value.data : undefined;

        if (en?.header) {
          if (en.header.brandName) setBrandName(en.header.brandName);
          if (en.header.logoBadge) setLogoBadge(en.header.logoBadge);
          if (en.header.logoUrl) setLogoUrl(en.header.logoUrl);
          if (en.header.ctaLabel) setCtaLabelEn(en.header.ctaLabel);
          if (en.header.ctaHref) setCtaHref(en.header.ctaHref);
          if (en.header.navLinks && en.header.navLinks.length > 0) {
            setNavLinks(
              en.header.navLinks.map((item, idx) => ({
                label: {
                  en: item.label,
                  bn: bn?.header?.navLinks?.[idx]?.label || '',
                },
                href: item.href,
                visible: item.visible !== false,
              })),
            );
          }
        }
        if (bn?.header?.ctaLabel) setCtaLabelBn(bn.header.ctaLabel);

        if (en?.socialLinks) {
          setFacebook(en.socialLinks.facebook || '');
          setLinkedin(en.socialLinks.linkedin || '');
          setGithub(en.socialLinks.github || '');
        }
        if (en?.footer) {
          if (en.footer.tagline) setTaglineEn(en.footer.tagline);
          if (en.footer.copyrightText) setCopyrightEn(en.footer.copyrightText);
          if (en.footer.companyLinks && en.footer.companyLinks.length > 0) {
            setCompanyLinks(
              en.footer.companyLinks.map((item, idx) => ({
                label: {
                  en: item.label,
                  bn: bn?.footer?.companyLinks?.[idx]?.label || '',
                },
                href: item.href,
                visible: true,
              })),
            );
          }
          if (en.footer.legalLinks && en.footer.legalLinks.length > 0) {
            setLegalLinks(
              en.footer.legalLinks.map((item, idx) => ({
                label: {
                  en: item.label,
                  bn: bn?.footer?.legalLinks?.[idx]?.label || '',
                },
                href: item.href,
                visible: true,
              })),
            );
          }
        }
        if (bn?.footer?.tagline) setTaglineBn(bn.footer.tagline);
        if (bn?.footer?.copyrightText) setCopyrightBn(bn.footer.copyrightText);
      },
    );
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      await adminApi.put('/admin/site-settings', {
        socialLinks: { facebook, linkedin, github },
        header: {
          brandName,
          logoBadge,
          logoUrl,
          navLinks: navLinks.filter((l) => l.href.trim() !== ''),
          ctaLabel: { en: ctaLabelEn, bn: ctaLabelBn },
          ctaHref,
        },
        footer: {
          tagline: { en: taglineEn, bn: taglineBn },
          copyrightText: { en: copyrightEn, bn: copyrightBn },
          companyLinks: companyLinks.filter((l) => l.href.trim() !== ''),
          legalLinks: legalLinks.filter((l) => l.href.trim() !== ''),
        },
      });
      setMsg('Header & Footer updated and live site cache revalidated.');
    } catch (error) {
      setErr(error instanceof ApiClientError ? error.message : 'Failed to save Header & Footer.');
    } finally {
      setSaving(false);
    }
  };

  const renderLinkBuilder = (
    title: string,
    list: BilingualNavItem[],
    setList: React.Dispatch<React.SetStateAction<BilingualNavItem[]>>,
    withVisibility = false,
  ) => (
    <div className="space-y-3 rounded-2xl border border-blue-500/20 bg-[#04070f]/60 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <button
          type="button"
          onClick={() =>
            setList((prev) => [...prev, { label: { en: '', bn: '' }, href: '/', visible: true }])
          }
          className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-3 py-1 text-[11px] font-bold text-white hover:brightness-110"
        >
          <Plus className="h-3.5 w-3.5" /> Add Link
        </button>
      </div>

      <div className="space-y-2.5">
        {list.map((item, idx) => (
          <div
            key={idx}
            className="grid items-end gap-2.5 rounded-2xl border border-blue-500/15 bg-[#080e1e] p-3 sm:grid-cols-12"
          >
            <NextInput
              label={`Label (${langTab.toUpperCase()})`}
              type="text"
              value={langTab === 'en' ? item.label.en : item.label.bn}
              onChange={(e) => {
                const next = [...list];
                next[idx] = {
                  ...item,
                  label:
                    langTab === 'en'
                      ? { ...item.label, en: e.target.value }
                      : { ...item.label, bn: e.target.value },
                };
                setList(next);
              }}
              placeholder={langTab === 'en' ? 'Menu label' : 'বাংলা নাম'}
              containerClassName={withVisibility ? 'sm:col-span-4' : 'sm:col-span-5'}
            />
            <NextInput
              label="Target URL"
              type="text"
              value={item.href}
              onChange={(e) => {
                const next = [...list];
                next[idx] = { ...item, href: e.target.value };
                setList(next);
              }}
              placeholder="/services"
              startIcon={<Link2 className="h-3.5 w-3.5" />}
              containerClassName={withVisibility ? 'sm:col-span-4' : 'sm:col-span-5'}
            />
            {withVisibility && (
              <div className="flex h-[42px] items-center justify-center sm:col-span-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = [...list];
                    next[idx] = { ...item, visible: item.visible === false };
                    setList(next);
                  }}
                  className={`w-full rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                    item.visible !== false
                      ? 'border-sky-400/50 bg-blue-500/15 text-sky-300'
                      : 'border-white/10 bg-white/[0.04] text-slate-500'
                  }`}
                >
                  {item.visible !== false ? 'Visible' : 'Hidden'}
                </button>
              </div>
            )}
            <div className="flex h-[42px] items-center justify-end sm:col-span-2">
              <button
                type="button"
                onClick={() => setList(list.filter((_, i) => i !== idx))}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
            <Sparkles className="h-3 w-3" /> NextUI Layout Studio
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Header & Footer Studio</h1>
          <p className="mt-1 text-sm text-slate-400">
            Customize navbar branding, menu links, CTA button, footer tagline, social links &
            copyright in EN & BN.
          </p>
        </div>

        {/* Language Toggle */}
        <div className="inline-flex rounded-2xl border border-white/10 bg-[#080e1e] p-1">
          {(
            [
              { key: 'en', label: 'English (EN)' },
              { key: 'bn', label: 'বাংলা (BN)' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setLangTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                langTab === t.key
                  ? 'bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-white shadow-[0_0_16px_rgba(59,130,246,0.35)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Header / Footer Section Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setSectionTab('header')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition ${
            sectionTab === 'header'
              ? 'bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-white shadow-[0_0_18px_rgba(59,130,246,0.35)]'
              : 'border border-white/10 bg-[#080e1e] text-slate-300 hover:border-white/25'
          }`}
        >
          <PanelTop className="h-4 w-4" /> Header Studio
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('footer')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition ${
            sectionTab === 'footer'
              ? 'bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-white shadow-[0_0_18px_rgba(59,130,246,0.35)]'
              : 'border border-white/10 bg-[#080e1e] text-slate-300 hover:border-white/25'
          }`}
        >
          <PanelBottom className="h-4 w-4" /> Footer Studio
        </button>
      </div>

      {msg && (
        <div className="rounded-2xl border border-blue-400/30 bg-blue-500/15 px-4 py-3 text-sm text-sky-300">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {err}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 sm:p-8"
      >
        {sectionTab === 'header' ? (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <NextInput
                label="Brand Name"
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                startIcon={<Globe className="h-4 w-4" />}
              />
              <NextInput
                label="Logo Badge Text"
                type="text"
                value={logoBadge}
                onChange={(e) => setLogoBadge(e.target.value)}
                placeholder="CF"
              />
              <NextInput
                label="Logo Image URL (Optional)"
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://.../logo.png"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <NextInput
                label={`Header CTA Button (${langTab.toUpperCase()})`}
                type="text"
                value={langTab === 'en' ? ctaLabelEn : ctaLabelBn}
                onChange={(e) =>
                  langTab === 'en'
                    ? setCtaLabelEn(e.target.value)
                    : setCtaLabelBn(e.target.value)
                }
              />
              <NextInput
                label="Header CTA Target URL"
                type="text"
                value={ctaHref}
                onChange={(e) => setCtaHref(e.target.value)}
                placeholder="/contact"
                startIcon={<Link2 className="h-4 w-4" />}
              />
            </div>

            {renderLinkBuilder('Navbar Menu Links', navLinks, setNavLinks, true)}
          </>
        ) : (
          <>
            <NextTextarea
              label={`Footer Tagline (${langTab.toUpperCase()})`}
              rows={2}
              value={langTab === 'en' ? taglineEn : taglineBn}
              onChange={(e) =>
                langTab === 'en' ? setTaglineEn(e.target.value) : setTaglineBn(e.target.value)
              }
            />

            <NextInput
              label={`Copyright Text (${langTab.toUpperCase()})`}
              type="text"
              value={langTab === 'en' ? copyrightEn : copyrightBn}
              onChange={(e) =>
                langTab === 'en'
                  ? setCopyrightEn(e.target.value)
                  : setCopyrightBn(e.target.value)
              }
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <NextInput
                label="Facebook URL"
                type="url"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="https://facebook.com/..."
              />
              <NextInput
                label="LinkedIn URL"
                type="url"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="https://linkedin.com/company/..."
              />
              <NextInput
                label="GitHub URL"
                type="url"
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                placeholder="https://github.com/..."
              />
            </div>

            {renderLinkBuilder('Footer Company Column Links', companyLinks, setCompanyLinks)}
            {renderLinkBuilder('Footer Legal & Support Links', legalLinks, setLegalLinks)}
          </>
        )}

        <div className="flex justify-end border-t border-blue-500/20 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-7 py-2.5 text-sm font-extrabold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110 disabled:opacity-60"
          >
            {saving ? 'Saving & Revalidating...' : 'Save Header & Footer'}
          </button>
        </div>
      </form>
    </div>
  );
}
