'use client';

import { useCallback, useState } from 'react';
import { Briefcase, CheckCircle2, Clock, Mail, Phone, User, Wallet } from 'lucide-react';
import { useLocale } from 'next-intl';
import { TurnstileWidget } from '@/components/common/TurnstileWidget';
import { NextInput, NextSelect, NextTextarea } from '@/components/ui/NextFields';
import { ApiClientError, publicApi } from '@/lib/api';

interface InquiryFormProps {
  mode: 'service_quote' | 'support';
  defaultService?: string;
}

export function InquiryForm({ mode, defaultService = '' }: InquiryFormProps) {
  const locale = useLocale() as 'en' | 'bn';

  const [market, setMarket] = useState<'BD' | 'Foreign'>('BD');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceType, setServiceType] = useState(defaultService);
  const [budgetRange, setBudgetRange] = useState('');
  const [timeline, setTimeline] = useState('');
  const [message, setMessage] = useState('');
  const [websiteHp, setWebsiteHp] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<{ referenceId: string; message: string } | null>(
    null,
  );

  const handleTurnstileToken = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});

    if (!turnstileToken) {
      setErrorMsg(
        locale === 'bn'
          ? 'অনুগ্রহ করে বট ভেরিফিকেশন সম্পন্ন করুন।'
          : 'Please complete the bot verification check.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.submitLead({
        type: mode,
        market,
        name,
        email,
        phone,
        serviceType: mode === 'service_quote' ? serviceType : 'Support Inquiry',
        budgetRange: mode === 'service_quote' ? budgetRange : undefined,
        timeline: mode === 'service_quote' ? timeline : undefined,
        message,
        locale,
        turnstileToken,
        website_hp: websiteHp,
      });

      if (res.data) {
        setConfirmed(res.data);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMsg(err.message);
        if (err.details) {
          const map: Record<string, string> = {};
          for (const d of err.details) {
            if (d.field) map[d.field] = d.message;
          }
          setFieldErrors(map);
        }
      } else {
        setErrorMsg(
          locale === 'bn'
            ? 'সার্ভারে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'Something went wrong. Please try again.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="rounded-3xl border border-blue-400/35 bg-blue-500/10 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-sky-400" />
        <h3 className="mt-4 text-xl font-bold text-white">{confirmed.message}</h3>
        <p className="mt-2 text-sm text-slate-300">
          Reference ID:{' '}
          <span className="rounded bg-white/10 px-2.5 py-0.5 font-mono font-bold text-sky-300">
            {confirmed.referenceId}
          </span>
        </p>
        <button
          type="button"
          onClick={() => {
            setConfirmed(null);
            setMessage('');
          }}
          className="mt-6 rounded-full border border-white/20 px-5 py-2 text-xs font-semibold text-white hover:bg-white/10"
        >
          Send Another Request
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-3xl border border-blue-500/25 bg-[#080e1e]/95 p-6 shadow-[0_24px_60px_rgba(3,10,30,0.85)] sm:p-8"
    >
      <input
        type="text"
        name="website_hp"
        value={websiteHp}
        onChange={(e) => setWebsiteHp(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
      />

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <NextSelect
          accent="blue"
          label="Market *"
          value={market}
          onChange={setMarket}
          options={[
            { value: 'BD', label: 'Bangladesh (Local)', hint: 'BDT ৳ & WhatsApp' },
            { value: 'Foreign', label: 'Global / International', hint: 'USD $ & Discovery Call' },
          ]}
        />

        <NextInput
          accent="blue"
          label="Full Name *"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          startIcon={<User className="h-4 w-4" />}
          error={fieldErrors.name}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <NextInput
          accent="blue"
          label="Email (or Phone required)"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          startIcon={<Mail className="h-4 w-4" />}
          error={fieldErrors.email}
        />

        <NextInput
          accent="blue"
          label="Phone / WhatsApp (+8801... or +E.164)"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+8801711000000"
          startIcon={<Phone className="h-4 w-4" />}
          error={fieldErrors.phone}
        />
      </div>

      {mode === 'service_quote' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <NextInput
            accent="blue"
            label="Service / SaaS"
            type="text"
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
            placeholder="e.g. ForestPOS / SaaS"
            startIcon={<Briefcase className="h-4 w-4" />}
          />
          <NextInput
            accent="blue"
            label="Budget Range"
            type="text"
            value={budgetRange}
            onChange={(e) => setBudgetRange(e.target.value)}
            placeholder="e.g. 50k-100k BDT"
            startIcon={<Wallet className="h-4 w-4" />}
          />
          <NextInput
            accent="blue"
            label="Timeline"
            type="text"
            value={timeline}
            onChange={(e) => setTimeline(e.target.value)}
            placeholder="e.g. 2-4 weeks"
            startIcon={<Clock className="h-4 w-4" />}
          />
        </div>
      )}

      <NextTextarea
        accent="blue"
        label={mode === 'support' ? 'Describe your issue *' : 'Project / Business Goal'}
        rows={4}
        required={mode === 'support'}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={
          mode === 'support'
            ? 'How can our support team help?'
            : 'Tell us what manual process you want to automate or which SaaS you need...'
        }
      />

      <TurnstileWidget onToken={handleTurnstileToken} />

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(59,130,246,0.4)] transition hover:brightness-110 disabled:opacity-60"
      >
        {submitting
          ? 'Submitting...'
          : mode === 'support'
            ? 'Submit Support Ticket'
            : 'Send Request'}
      </button>
    </form>
  );
}
