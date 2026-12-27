'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Mail, Plus, X } from 'lucide-react';
import { NextInput, NextSelect } from '@/components/ui/NextFields';
import { adminApi, ApiClientError } from '@/lib/api';

interface LeadItem {
  _id: string;
  referenceId: string;
  type: string;
  market: 'BD' | 'Foreign';
  name: string;
  email?: string;
  phone?: string;
  serviceType?: string;
  budgetRange?: string;
  message?: string;
  booking?: {
    date?: string;
    slot?: string;
    timezone?: string;
    platform?: string;
  };
  pipelineStatus: string;
  possibleDuplicateOf?: { _id: string; referenceId: string; name: string } | null;
  notes: Array<{ text: string; createdAt: string; authorId?: { name?: string } }>;
  createdAt: string;
}

const PIPELINE_STATUSES = [
  'new',
  'contacted',
  'proposal_sent',
  'won',
  'lost',
  'open',
  'in_progress',
  'resolved',
];

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [market, setMarket] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<LeadItem | null>(null);
  const [noteText, setNoteText] = useState('');
  const [showManualModal, setShowManualModal] = useState(false);

  // Manual WhatsApp Lead Form
  const [mName, setMName] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mMarket, setMMarket] = useState<'BD' | 'Foreign'>('BD');
  const [mService, setMService] = useState('');
  const [mBudget, setMBudget] = useState('');
  const [manualErr, setManualErr] = useState('');

  const loadLeads = useCallback(async () => {
    const qs = new URLSearchParams({ limit: '50' });
    if (market) qs.set('market', market);
    if (type) qs.set('type', type);
    if (status) qs.set('pipelineStatus', status);
    const res = await adminApi.get<LeadItem[]>(`/admin/leads?${qs.toString()}`);
    setLeads(res.data || []);
  }, [market, type, status]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const openLeadDetail = async (id: string) => {
    const res = await adminApi.get<LeadItem>(`/admin/leads/${id}`);
    if (res.data) setSelected(res.data);
  };

  const handleStatusChange = async (id: string, nextStatus: string) => {
    await adminApi.patch(`/admin/leads/${id}`, { pipelineStatus: nextStatus });
    await loadLeads();
    if (selected?._id === id) {
      await openLeadDetail(id);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    await adminApi.post(`/admin/leads/${selected._id}/notes`, { text: noteText });
    setNoteText('');
    await openLeadDetail(selected._id);
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualErr('');
    try {
      await adminApi.post('/admin/leads', {
        market: mMarket,
        name: mName,
        phone: mPhone,
        serviceType: mService,
        budgetRange: mBudget,
      });
      setShowManualModal(false);
      setMName('');
      setMPhone('');
      setMService('');
      setMBudget('');
      await loadLeads();
    } catch (err) {
      setManualErr(err instanceof ApiClientError ? err.message : 'Failed to create lead.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Mini-CRM Unified Inbox</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track quote requests, Calendly bookings, Support tickets, and WhatsApp leads.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowManualModal(true)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-4 py-2 text-sm font-bold text-white hover:brightness-110"
        >
          <Plus className="h-4 w-4" /> Create Lead Manually (wa.me)
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <NextSelect
          value={market}
          onChange={setMarket}
          fullWidth={false}
          size="sm"
          options={[
            { value: '', label: 'All Markets' },
            { value: 'BD', label: 'Bangladesh (BD)' },
            { value: 'Foreign', label: 'Foreign (Global)' },
          ]}
        />
        <NextSelect
          value={type}
          onChange={setType}
          fullWidth={false}
          size="sm"
          options={[
            { value: '', label: 'All Types' },
            { value: 'service_quote', label: 'Service Quote' },
            { value: 'discovery_booking', label: 'Discovery Booking' },
            { value: 'calendly_booking', label: 'Calendly Booking' },
            { value: 'support', label: 'Support Ticket' },
            { value: 'whatsapp_manual', label: 'WhatsApp Manual' },
          ]}
        />
        <NextSelect
          value={status}
          onChange={setStatus}
          fullWidth={false}
          size="sm"
          options={[
            { value: '', label: 'All Statuses' },
            ...PIPELINE_STATUSES.map((s) => ({ value: s, label: s })),
          ]}
        />
      </div>

      {/* Inbox Table */}
      <div className="overflow-x-auto rounded-2xl border border-blue-500/20 bg-[#080e1e] md:overflow-visible">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-blue-500/20 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Ref ID</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Market / Type</th>
              <th className="px-4 py-3">Service</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  No leads found.
                </td>
              </tr>
            ) : (
              leads.map((lead) => (
                <tr key={lead._id} className="hover:bg-white/5">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-sky-300">
                    {lead.referenceId}
                    {lead.possibleDuplicateOf && (
                      <span className="ml-2 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        Possible Duplicate
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{lead.name}</p>
                    <p className="text-xs text-slate-400">{lead.email || lead.phone}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">
                    {lead.market} · {lead.type}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-300">
                    <div>{lead.serviceType || '—'}</div>
                    {lead.booking?.date && (
                      <div className="mt-1 text-[11px] text-sky-300">
                        {lead.booking.date} · {lead.booking.slot} ({lead.booking.platform})
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <NextSelect
                      value={lead.pipelineStatus}
                      onChange={(val) => handleStatusChange(lead._id, val)}
                      fullWidth={false}
                      size="sm"
                      options={PIPELINE_STATUSES.map((s) => ({
                        value: s,
                        label: s,
                        toneClass:
                          s === 'Won'
                            ? 'text-sky-300'
                            : s === 'Lost'
                              ? 'text-rose-300'
                              : 'text-white',
                      }))}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openLeadDetail(lead._id)}
                      className="rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      View / Notes
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Lead Detail & Notes Drawer/Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-blue-500/25 bg-[#060b18] p-6">
            <div className="flex items-center justify-between border-b border-blue-500/20 pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-sky-300">{selected.referenceId}</p>
                <h2 className="text-lg font-bold text-white">{selected.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selected.possibleDuplicateOf && (
              <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
                Possible Duplicate of{' '}
                <strong>{selected.possibleDuplicateOf.referenceId}</strong> (
                {selected.possibleDuplicateOf.name})
              </div>
            )}

            <div className="mt-4 space-y-1 text-xs text-slate-300">
              <p>Email: {selected.email || '—'}</p>
              <p>Phone: {selected.phone || '—'}</p>
              <p>Budget: {selected.budgetRange || '—'}</p>
              {selected.booking?.date && (
                <p className="pt-1 font-semibold text-sky-300">
                  Booked Call: {selected.booking.date} at {selected.booking.slot} (
                  {selected.booking.timezone}) · {selected.booking.platform}
                </p>
              )}
              <p className="pt-2 text-zinc-200">{selected.message || 'No message.'}</p>
              {selected.email && (
                <div className="pt-3">
                  <Link
                    href={`/admin/emails?leadId=${selected._id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-4 py-1.5 text-xs font-bold text-white shadow-[0_0_16px_rgba(59,130,246,0.3)] hover:brightness-110"
                  >
                    <Mail className="h-3.5 w-3.5" /> Send Custom HTML Email
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-blue-500/20 pt-4">
              <h3 className="text-sm font-bold text-white">Internal Follow-Up Notes</h3>
              <div className="mt-3 space-y-2">
                {selected.notes.map((n, idx) => (
                  <div key={idx} className="rounded-xl bg-white/5 p-3 text-xs text-zinc-200">
                    <p>{n.text}</p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {n.authorId?.name || 'Staff'} · {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddNote} className="mt-3 flex gap-2">
                <NextInput
                  type="text"
                  required
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add follow-up note..."
                  containerClassName="flex-1"
                />
                <button
                  type="submit"
                  className="rounded-2xl bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-4 py-2 text-xs font-extrabold text-white transition hover:brightness-110"
                >
                  Save Note
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Manual WhatsApp Lead Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={handleCreateManual}
            className="w-full max-w-md space-y-4 rounded-2xl border border-blue-500/25 bg-[#060b18] p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Log Manual WhatsApp Lead</h2>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {manualErr && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {manualErr}
              </div>
            )}

            <NextInput
              label="Client Name *"
              type="text"
              required
              value={mName}
              onChange={(e) => setMName(e.target.value)}
              placeholder="Client Name *"
            />
            <NextInput
              label="WhatsApp (+8801... or +E.164) *"
              type="tel"
              required
              value={mPhone}
              onChange={(e) => setMPhone(e.target.value)}
              placeholder="WhatsApp (+8801... or +E.164) *"
            />
            <NextSelect
              label="Market"
              value={mMarket}
              onChange={setMMarket}
              options={[
                { value: 'BD', label: 'BD (Local)' },
                { value: 'Foreign', label: 'Foreign (Global)' },
              ]}
            />
            <NextInput
              label="Requested Service / SaaS"
              type="text"
              value={mService}
              onChange={(e) => setMService(e.target.value)}
              placeholder="Requested Service / SaaS"
            />
            <NextInput
              label="Budget Range"
              type="text"
              value={mBudget}
              onChange={(e) => setMBudget(e.target.value)}
              placeholder="Budget Range"
            />

            <button
              type="submit"
              className="w-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] py-2.5 text-sm font-bold text-white"
            >
              Save WhatsApp Lead
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
