'use client';

import { useEffect, useState } from 'react';
import { Calendar, Globe, Languages, Mail, MessageCircle, Sparkles } from 'lucide-react';
import { NextInput, NextTextarea } from '@/components/ui/NextFields';
import { adminApi, ApiClientError, publicApi } from '@/lib/api';

export default function AdminSettingsPage() {
  const [langTab, setLangTab] = useState<'en' | 'bn'>('en');
  const [heroEn, setHeroEn] = useState('');
  const [heroBn, setHeroBn] = useState('');
  const [heroSubEn, setHeroSubEn] = useState('');
  const [heroSubBn, setHeroSubBn] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [calendlyUrl, setCalendlyUrl] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.allSettled([publicApi.getSiteSettings('en'), publicApi.getSiteSettings('bn')]).then(
      ([enRes, bnRes]) => {
        if (enRes.status === 'fulfilled' && enRes.value.data) {
          setHeroEn(enRes.value.data.heroTitle || '');
          setHeroSubEn(enRes.value.data.heroSubtitle || '');
          setWhatsappUrl(enRes.value.data.whatsappUrl || '');
          setCalendlyUrl(enRes.value.data.calendlyUrl || '');
          setContactEmail(enRes.value.data.contactEmail || '');
        }
        if (bnRes.status === 'fulfilled' && bnRes.value.data) {
          setHeroBn(bnRes.value.data.heroTitle || '');
          setHeroSubBn(bnRes.value.data.heroSubtitle || '');
        }
      },
    );
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSaving(true);
    try {
      await adminApi.put('/admin/site-settings', {
        heroTitle: { en: heroEn, bn: heroBn },
        heroSubtitle: { en: heroSubEn, bn: heroSubBn },
        whatsappUrl,
        calendlyUrl,
        contactEmail,
      });
      setMsg('Global Home & SEO settings saved and live site revalidated.');
    } catch (error) {
      setErr(error instanceof ApiClientError ? error.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
            <Sparkles className="h-3 w-3" /> Home & Global Settings
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Site, Hero & Conversion Links</h1>
          <p className="mt-1 text-sm text-slate-400">
            Edit bilingual EN/BN Hero messaging, floating WhatsApp link, Calendly URL, and contact
            email.
          </p>
        </div>

        {/* NextUI Language Switcher Tabs */}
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
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6 sm:p-8"
      >
        {/* Bilingual Hero Section */}
        <div className="space-y-4 rounded-2xl border border-blue-500/15 bg-[#04070f]/60 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">
              Home Hero Content ({langTab === 'en' ? 'English' : 'বাংলা'})
            </h2>
            <span className="text-[11px] text-slate-500">Shown on Home Page</span>
          </div>

          {langTab === 'en' ? (
            <>
              <NextInput
                label="Hero Title (EN)"
                type="text"
                value={heroEn}
                onChange={(e) => setHeroEn(e.target.value)}
                placeholder="Software engineering,"
                startIcon={<Globe className="h-4 w-4" />}
              />
              <NextTextarea
                label="Hero Subtitle (EN)"
                rows={2}
                value={heroSubEn}
                onChange={(e) => setHeroSubEn(e.target.value)}
                placeholder="Productized software, custom builds & multi-platform SaaS..."
              />
            </>
          ) : (
            <>
              <NextInput
                label="Hero Title (BN)"
                type="text"
                value={heroBn}
                onChange={(e) => setHeroBn(e.target.value)}
                placeholder="সফটওয়্যার নির্মাণ,"
                startIcon={<Globe className="h-4 w-4" />}
              />
              <NextTextarea
                label="Hero Subtitle (BN)"
                rows={2}
                value={heroSubBn}
                onChange={(e) => setHeroSubBn(e.target.value)}
                placeholder="ব্যবসায়িক ROI-এর জন্য আধুনিক সফটওয়্যার ও ক্রস-প্ল্যাটফর্ম SaaS সমাধান..."
              />
            </>
          )}
        </div>

        {/* Global Conversion & Contact Links */}
        <div className="grid gap-4 sm:grid-cols-2">
          <NextInput
            label="WhatsApp URL (wa.me)"
            type="url"
            value={whatsappUrl}
            onChange={(e) => setWhatsappUrl(e.target.value)}
            placeholder="https://wa.me/8801700000000"
            startIcon={<MessageCircle className="h-4 w-4" />}
          />
          <NextInput
            label="Calendly Embed URL"
            type="url"
            value={calendlyUrl}
            onChange={(e) => setCalendlyUrl(e.target.value)}
            placeholder="https://calendly.com/codeforestit/discovery"
            startIcon={<Calendar className="h-4 w-4" />}
          />
        </div>

        <NextInput
          label="Contact Email"
          type="email"
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          placeholder="hello@codeforestit.com"
          startIcon={<Mail className="h-4 w-4" />}
        />

        <div className="flex items-center justify-end border-t border-blue-500/15 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-7 py-2.5 text-sm font-extrabold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110 disabled:opacity-60"
          >
            {saving ? 'Saving & Revalidating...' : 'Save Global Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
