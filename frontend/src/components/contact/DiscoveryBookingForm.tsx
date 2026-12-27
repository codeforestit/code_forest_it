'use client';

import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Mail, Phone, User, Video } from 'lucide-react';
import { useLocale } from 'next-intl';
import { TurnstileWidget } from '@/components/common/TurnstileWidget';
import { NextInput, NextSelect } from '@/components/ui/NextFields';
import { ApiClientError, publicApi } from '@/lib/api';

const TIME_SLOTS = [
  '10:00 AM',
  '11:30 AM',
  '02:00 PM',
  '04:00 PM',
  '06:00 PM',
  '08:00 PM',
];

const PLATFORMS = ['Google Meet', 'Zoom', 'WhatsApp Call'] as const;

function getDefaultTomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

export function DiscoveryBookingForm({
  defaultService = '',
}: {
  defaultService?: string;
}) {
  const locale = useLocale() as 'en' | 'bn';

  const [date, setDate] = useState(getDefaultTomorrow);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slot, setSlot] = useState('11:30 AM');
  const [timezone, setTimezone] = useState('Asia/Dhaka (GMT+6)');
  const [platform, setPlatform] = useState<'Google Meet' | 'Zoom' | 'WhatsApp Call'>('Google Meet');

  const [market, setMarket] = useState<'BD' | 'Foreign'>('BD');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [websiteHp, setWebsiteHp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmed, setConfirmed] = useState<{
    referenceId: string;
    date: string;
    slot: string;
    timezone: string;
    platform: string;
  } | null>(null);

  const handleTurnstile = useCallback((token: string) => {
    setTurnstileToken(token);
  }, []);

  const fetchBooked = useCallback(async (targetDate: string) => {
    if (!targetDate) return;
    setLoadingSlots(true);
    try {
      const res = await publicApi.getBookedSlots(targetDate);
      const taken = res.data || [];
      setBookedSlots(taken);
      setSlot((prev) => {
        if (!taken.includes(prev)) return prev;
        return TIME_SLOTS.find((s) => !taken.includes(s)) || '';
      });
    } catch {
      setBookedSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    void fetchBooked(date);
  }, [date, fetchBooked]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!slot) {
      setErrorMsg('Please select an available time slot.');
      return;
    }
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
        type: 'discovery_booking',
        market,
        name,
        email,
        phone,
        serviceType: defaultService || '30-Min Discovery Call',
        message: `Discovery call scheduled for ${date} at ${slot} (${timezone}) via ${platform}.`,
        booking: {
          date,
          slot,
          timezone,
          platform,
        },
        locale,
        turnstileToken,
        website_hp: websiteHp,
      });

      if (res.data) {
        setConfirmed({
          referenceId: res.data.referenceId,
          date,
          slot,
          timezone,
          platform,
        });
        void fetchBooked(date);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to book slot. Please try again.',
      );
      void fetchBooked(date);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="rounded-3xl border border-blue-400/35 bg-[#080e1e] p-7 text-center shadow-[0_24px_60px_rgba(3,10,30,0.85)]">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/20 text-sky-400">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h3 className="mt-4 text-xl font-bold text-white">Discovery Call Booked!</h3>
        <p className="mt-1.5 text-xs text-slate-300">
          Reference ID:{' '}
          <span className="rounded bg-white/10 px-2 py-0.5 font-mono font-bold text-sky-300">
            {confirmed.referenceId}
          </span>
        </p>

        <div className="mt-5 space-y-1.5 rounded-2xl border border-blue-500/20 bg-[#050a18] p-4 text-xs text-slate-300">
          <p>
            <strong className="text-white">Date:</strong> {confirmed.date}
          </p>
          <p>
            <strong className="text-white">Time:</strong> {confirmed.slot} ({confirmed.timezone})
          </p>
          <p>
            <strong className="text-white">Platform:</strong> {confirmed.platform}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmed(null)}
          className="mt-6 rounded-full border border-blue-400/30 bg-blue-500/10 px-5 py-2 text-xs font-semibold text-sky-300 hover:bg-blue-500/20"
        >
          Book Another Call
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-3xl border border-blue-500/25 bg-[#080e1e]/95 p-6 shadow-[0_24px_60px_rgba(3,10,30,0.85)]"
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

      <div className="flex items-start justify-between gap-3 border-b border-blue-500/15 pb-3.5">
        <div>
          <h2 className="text-lg font-bold text-white">Book a 30-Min Discovery Call</h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Pick your preferred date, time slot, and meeting platform.
          </p>
        </div>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-400/25 bg-blue-500/15 text-sky-400">
          <Calendar className="h-4 w-4" />
        </span>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Date & Timezone */}
      <div className="grid gap-3 sm:grid-cols-2">
        <NextInput
          accent="blue"
          label="Select Date *"
          type="date"
          required
          min={new Date().toISOString().split('T')[0]}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <NextSelect
          accent="blue"
          label="Timezone"
          value={timezone}
          onChange={setTimezone}
          options={[
            { value: 'Asia/Dhaka (GMT+6)', label: 'Bangladesh (GMT+6)' },
            { value: 'UTC', label: 'UTC (Global)' },
            { value: 'Europe/London (GMT)', label: 'London (GMT/BST)' },
            { value: 'America/New_York (EST)', label: 'New York (EST)' },
          ]}
        />
      </div>

      {/* Time Slot Grid */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-zinc-300">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-sky-400" /> Available Slots *
          </span>
          {loadingSlots && <span className="text-[11px] text-slate-400">Checking slots...</span>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {TIME_SLOTS.map((item) => {
            const isTaken = bookedSlots.includes(item);
            const active = slot === item && !isTaken;
            return (
              <button
                key={item}
                type="button"
                disabled={isTaken}
                onClick={() => setSlot(item)}
                className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                  isTaken
                    ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-600 line-through'
                    : active
                      ? 'border-sky-400 bg-blue-500/20 text-sky-300 shadow-[0_0_16px_rgba(59,130,246,0.25)]'
                      : 'border-blue-500/20 bg-[#050a18] text-slate-300 hover:border-blue-400/50 hover:text-white'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {/* Meeting Platform Pills */}
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
          <Video className="h-3.5 w-3.5 text-sky-400" /> Meeting Platform
        </label>
        <div className="grid grid-cols-3 gap-2">
          {PLATFORMS.map((p) => {
            const active = platform === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                className={`rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition ${
                  active
                    ? 'border-sky-400 bg-blue-500/20 text-sky-300'
                    : 'border-blue-500/20 bg-[#050a18] text-slate-400 hover:border-blue-400/40 hover:text-white'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      {/* Client Contact Details */}
      <div className="grid gap-3 sm:grid-cols-2">
        <NextInput
          accent="blue"
          label="Your Name *"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          startIcon={<User className="h-3.5 w-3.5" />}
        />
        <NextSelect
          accent="blue"
          label="Market"
          value={market}
          onChange={setMarket}
          options={[
            { value: 'BD', label: 'Bangladesh (BD)' },
            { value: 'Foreign', label: 'Global / Foreign' },
          ]}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <NextInput
          accent="blue"
          label="Email (or Phone) *"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          startIcon={<Mail className="h-3.5 w-3.5" />}
        />
        <NextInput
          accent="blue"
          label="WhatsApp / Phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+8801711000000"
          startIcon={<Phone className="h-3.5 w-3.5" />}
        />
      </div>

      <TurnstileWidget onToken={handleTurnstile} />

      <button
        type="submit"
        disabled={submitting || !slot}
        className="w-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] py-2.5 text-sm font-bold text-white shadow-[0_0_24px_rgba(59,130,246,0.4)] transition hover:brightness-110 disabled:opacity-60"
      >
        {submitting ? 'Confirming Booking...' : 'Confirm Discovery Call →'}
      </button>
    </form>
  );
}
