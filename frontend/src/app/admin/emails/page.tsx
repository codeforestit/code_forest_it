'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Eye,
  History,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { NextInput, NextSelect, NextTextarea } from '@/components/ui/NextFields';
import { adminApi, ApiClientError } from '@/lib/api';

interface LeadOption {
  _id: string;
  referenceId: string;
  name: string;
  email?: string;
  market: string;
  serviceType?: string;
  pipelineStatus: string;
}

interface OutboxItem {
  _id: string;
  to: string;
  subject: string;
  status: 'pending' | 'sent' | 'failed';
  attempts: number;
  lastError?: string;
  createdAt: string;
  relatedLeadId?: { referenceId?: string; name?: string };
}

const STARTER_TEMPLATES = [
  {
    key: 'proposal',
    label: 'Proposal & ROI Quote',
    subject: 'Your Project Proposal & ROI Roadmap — {{referenceId}}',
    html: `<div style="font-family:Inter,Arial,sans-serif;background:#04070f;color:#f8fafc;padding:32px;border-radius:16px;border:1px solid #1e3a8a;">
  <div style="display:inline-block;padding:6px 14px;border-radius:999px;background:#1d4ed8;color:#fff;font-size:12px;font-weight:700;">Code Forest IT</div>
  <h1 style="margin:20px 0 8px;font-size:24px;color:#ffffff;">Hello {{name}},</h1>
  <p style="color:#94a3b8;font-size:14px;line-height:1.6;">Thank you for reaching out regarding <strong style="color:#38bdf8;">{{serviceType}}</strong> (Ref: <strong>{{referenceId}}</strong>). We have prepared your fixed-scope roadmap focused on measurable business ROI.</p>
  <div style="margin:24px 0;padding:16px;border-radius:12px;background:#080e1e;border:1px solid #2563eb;">
    <p style="margin:0;color:#e2e8f0;font-size:13px;"><strong>Next Step:</strong> Reply to this email or book a 30-min walkthrough so we can lock your timeline and deliverables.</p>
  </div>
  <p style="margin-top:24px;color:#94a3b8;font-size:13px;">Best regards,<br/><strong style="color:#ffffff;">Code Forest IT Team</strong></p>
</div>`,
  },
  {
    key: 'saas_demo',
    label: 'SaaS Demo & Onboarding',
    subject: 'Live SaaS Demo & Trial Access for {{name}}',
    html: `<div style="font-family:Inter,Arial,sans-serif;background:#04070f;color:#f8fafc;padding:32px;border-radius:16px;border:1px solid #1e3a8a;">
  <h2 style="margin:0 0 12px;color:#38bdf8;">Explore Our Multi-Platform SaaS Ecosystem</h2>
  <p style="color:#cbd5e1;font-size:14px;line-height:1.6;">Hi {{name}}, your interactive demo environment for <strong>{{serviceType}}</strong> (Web + Android + iOS) is ready.</p>
  <p style="margin:20px 0;"><a href="https://codeforestit.com" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;">Launch Interactive Demo →</a></p>
  <p style="color:#64748b;font-size:12px;">Reference: {{referenceId}} · Code Forest IT</p>
</div>`,
  },
  {
    key: 'followup',
    label: 'Friendly Follow-Up',
    subject: 'Following up on {{serviceType}} ({{referenceId}})',
    html: `<div style="font-family:Inter,Arial,sans-serif;background:#080e1e;color:#f8fafc;padding:28px;border-radius:14px;">
  <p style="font-size:15px;color:#ffffff;">Hi <strong>{{name}}</strong>,</p>
  <p style="font-size:14px;color:#cbd5e1;line-height:1.6;">Just checking in to see if you had any questions about your inquiry (<strong>{{referenceId}}</strong>) for {{serviceType}}. Happy to share pricing tiers in BDT or USD anytime.</p>
  <p style="font-size:13px;color:#38bdf8;">— Code Forest IT Support & Advisory</p>
</div>`,
  },
];

function EmailStudioInner() {
  const searchParams = useSearchParams();
  const initialLeadId = searchParams.get('leadId') || '';

  const [tab, setTab] = useState<'compose' | 'history'>('compose');
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>(
    initialLeadId ? [initialLeadId] : [],
  );
  const [manualEmailsText, setManualEmailsText] = useState('');
  const [subject, setSubject] = useState(STARTER_TEMPLATES[0].subject);
  const [html, setHtml] = useState(STARTER_TEMPLATES[0].html);
  const [sending, setSending] = useState(false);

  const [history, setHistory] = useState<OutboxItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [smtpConfigured, setSmtpConfigured] = useState<boolean>(true);
  const [emailFrom, setEmailFrom] = useState('');
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');

  const loadData = useCallback(async () => {
    const qs = new URLSearchParams({ limit: '50' });
    if (statusFilter) qs.set('status', statusFilter);

    const [leadsRes, historyRes] = await Promise.allSettled([
      adminApi.get<LeadOption[]>('/admin/leads?limit=50'),
      adminApi.get<OutboxItem[]>(`/admin/emails?${qs.toString()}`),
    ]);

    if (leadsRes.status === 'fulfilled' && leadsRes.value.data) {
      setLeads(leadsRes.value.data.filter((l) => Boolean(l.email)));
    }
    if (historyRes.status === 'fulfilled') {
      setHistory(historyRes.value.data || []);
      const meta = historyRes.value.meta as
        | { smtpConfigured?: boolean; emailFrom?: string }
        | undefined;
      if (meta?.smtpConfigured !== undefined) setSmtpConfigured(meta.smtpConfigured);
      if (meta?.emailFrom) setEmailFrom(meta.emailFrom);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleLead = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setToast('');
    setErr('');

    const manualEmails = manualEmailsText
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (selectedLeadIds.length === 0 && manualEmails.length === 0) {
      setErr('Select at least one CRM client or enter a recipient email address.');
      return;
    }

    setSending(true);
    try {
      const res = await adminApi.post<{
        queuedCount: number;
        delivery: { sent: number; failed: number };
        smtpConfigured: boolean;
      }>('/admin/emails/send', {
        leadIds: selectedLeadIds,
        manualEmails,
        subject,
        html,
      });

      const d = res.data;
      if (d?.delivery.sent && d.delivery.sent > 0) {
        setToast(`Sent ${d.delivery.sent} custom HTML email(s) via cPanel SMTP!`);
      } else if (d && !d.smtpConfigured) {
        setToast(
          `Queued ${d.queuedCount} email(s) in Outbox. Add SMTP_HOST, SMTP_USER & SMTP_PASS in backend/.env to deliver via cPanel SMTP.`,
        );
      } else {
        setToast(`Queued ${d?.queuedCount || 1} email(s). Check Delivery History for status.`);
      }
      await loadData();
    } catch (error) {
      setErr(error instanceof ApiClientError ? error.message : 'Failed to send custom email.');
    } finally {
      setSending(false);
    }
  };

  const handleRetry = async (id: string) => {
    setToast('');
    setErr('');
    try {
      await adminApi.post(`/admin/emails/retry/${id}`);
      setToast('Retry triggered via cPanel SMTP.');
      await loadData();
    } catch (error) {
      setErr(error instanceof ApiClientError ? error.message : 'Retry failed.');
    }
  };

  const previewHtml = html
    .replace(/\{\{\s*name\s*\}\}/gi, 'Tanvir Hossain')
    .replace(/\{\{\s*referenceId\s*\}\}/gi, 'CF-2026-0042')
    .replace(/\{\{\s*serviceType\s*\}\}/gi, 'ForestPOS & Custom SaaS');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
            <Sparkles className="h-3 w-3" /> cPanel SMTP · Custom HTML Studio
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Client HTML Email Studio</h1>
          <p className="mt-1 text-sm text-slate-400">
            Compose & preview custom HTML emails for Mini-CRM clients or direct recipients via{' '}
            <span className="text-sky-300">{emailFrom || 'cPanel SMTP'}</span>.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('compose')}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition ${
              tab === 'compose'
                ? 'bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-white shadow-[0_0_18px_rgba(59,130,246,0.35)]'
                : 'border border-blue-500/20 bg-[#080e1e] text-slate-300 hover:border-sky-400/40'
            }`}
          >
            <Mail className="h-4 w-4" /> Compose HTML
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition ${
              tab === 'history'
                ? 'bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-white shadow-[0_0_18px_rgba(59,130,246,0.35)]'
                : 'border border-blue-500/20 bg-[#080e1e] text-slate-300 hover:border-sky-400/40'
            }`}
          >
            <History className="h-4 w-4" /> Delivery Log ({history.length})
          </button>
        </div>
      </div>

      {!smtpConfigured && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
          <span>
            cPanel SMTP credentials (<code>SMTP_HOST</code>, <code>SMTP_USER</code>,{' '}
            <code>SMTP_PASS</code>) are not configured in <code>backend/.env</code> yet. Emails
            will queue in <code>EmailOutbox</code> until configured.
          </span>
        </div>
      )}

      {toast && (
        <div className="rounded-2xl border border-blue-400/30 bg-blue-500/15 px-4 py-3 text-sm text-sky-300">
          {toast}
        </div>
      )}
      {err && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {err}
        </div>
      )}

      {tab === 'compose' ? (
        <form onSubmit={handleSend} className="grid gap-6 lg:grid-cols-12">
          {/* Left: Recipients & Starter Templates */}
          <div className="space-y-5 lg:col-span-5">
            {/* CRM Lead Picker */}
            <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                  <Users className="h-4 w-4 text-sky-400" /> Select CRM Clients
                </h2>
                <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                  {selectedLeadIds.length} selected
                </span>
              </div>

              <div className="mt-3 max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {leads.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    No CRM leads with email addresses yet.
                  </p>
                ) : (
                  leads.map((l) => {
                    const checked = selectedLeadIds.includes(l._id);
                    return (
                      <label
                        key={l._id}
                        className={`flex cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs transition ${
                          checked
                            ? 'border-sky-400/60 bg-blue-500/15'
                            : 'border-blue-500/15 bg-[#050a18] hover:border-blue-400/40'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleLead(l._id)}
                            className="h-3.5 w-3.5 rounded accent-[#3b82f6]"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">
                              {l.name} <span className="text-sky-300">({l.referenceId})</span>
                            </p>
                            <p className="truncate text-[11px] text-slate-400">{l.email}</p>
                          </div>
                        </div>
                        <span className="ml-2 shrink-0 rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-slate-300">
                          {l.market}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>

              <div className="mt-4 border-t border-blue-500/15 pt-4">
                <NextTextarea
                  label="Or Direct Email Addresses (comma or newline separated)"
                  rows={2}
                  value={manualEmailsText}
                  onChange={(e) => setManualEmailsText(e.target.value)}
                  placeholder="client1@company.com, client2@company.com"
                />
              </div>
            </div>

            {/* Starter HTML Templates */}
            <div className="rounded-3xl border border-blue-500/20 bg-[#080e1e] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Starter HTML Templates
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {STARTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => {
                      setSubject(tpl.subject);
                      setHtml(tpl.html);
                    }}
                    className="rounded-full border border-blue-400/25 bg-[#050a18] px-3.5 py-1.5 text-xs font-semibold text-sky-300 transition hover:border-sky-400 hover:bg-blue-500/15"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Variables: <code className="text-sky-300">{'{{name}}'}</code>,{' '}
                <code className="text-sky-300">{'{{referenceId}}'}</code>,{' '}
                <code className="text-sky-300">{'{{serviceType}}'}</code>
              </p>
            </div>
          </div>

          {/* Right: Subject, Custom HTML Code & Live Sandboxed Preview */}
          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-4 rounded-3xl border border-blue-500/20 bg-[#080e1e] p-6">
              <NextInput
                label="Email Subject *"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Your Proposal from Code Forest IT"
                startIcon={<Mail className="h-4 w-4" />}
              />

              <NextTextarea
                label="Custom HTML Body *"
                rows={9}
                required
                value={html}
                onChange={(e) => setHtml(e.target.value)}
                className="font-mono text-xs leading-relaxed"
              />

              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5 text-sky-400" /> Live HTML Preview
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Code2 className="h-3 w-3" /> Sanitized & Sandboxed
                  </span>
                </div>
                <iframe
                  title="Custom HTML Email Live Preview"
                  sandbox=""
                  srcDoc={previewHtml}
                  className="h-64 w-full rounded-2xl border border-blue-500/20 bg-[#04070f]"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-7 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_rgba(59,130,246,0.4)] transition hover:brightness-110 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {sending ? 'Sending via cPanel SMTP...' : 'Send Custom HTML Email'}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <NextSelect
              value={statusFilter}
              onChange={setStatusFilter}
              fullWidth={false}
              size="sm"
              options={[
                { value: '', label: 'All Delivery Statuses' },
                { value: 'sent', label: 'Sent', toneClass: 'text-sky-300' },
                { value: 'pending', label: 'Pending', toneClass: 'text-amber-300' },
                { value: 'failed', label: 'Failed', toneClass: 'text-rose-300' },
              ]}
            />
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/25 bg-[#080e1e] px-4 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400/50"
            >
              <RefreshCw className="h-3.5 w-3.5 text-sky-400" /> Refresh
            </button>
          </div>

          <div className="overflow-x-auto rounded-3xl border border-blue-500/20 bg-[#080e1e]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-blue-500/20 bg-[#050a18]/60 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Recipient</th>
                  <th className="px-5 py-3.5">Subject</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Error / Attempts</th>
                  <th className="px-5 py-3.5">Time</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-500/10">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                      No custom or automated emails queued yet.
                    </td>
                  </tr>
                ) : (
                  history.map((item) => (
                    <tr key={item._id} className="hover:bg-blue-500/[0.04]">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-white">{item.to}</p>
                        {item.relatedLeadId?.referenceId && (
                          <p className="text-[11px] text-sky-300">
                            {item.relatedLeadId.referenceId} · {item.relatedLeadId.name}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-200">{item.subject}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            item.status === 'sent'
                              ? 'bg-blue-500/15 text-sky-300'
                              : item.status === 'pending'
                                ? 'bg-amber-400/15 text-amber-300'
                                : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {item.status === 'sent' && <CheckCircle2 className="h-3 w-3" />}
                          {item.status}
                        </span>
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 text-xs text-slate-400">
                        {item.lastError || `Attempts: ${item.attempts}`}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {item.status !== 'sent' && (
                          <button
                            type="button"
                            onClick={() => handleRetry(item._id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-blue-500/25 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-sky-300 hover:bg-blue-500/20"
                          >
                            <RefreshCw className="h-3 w-3" /> Retry
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminEmailsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-400">Loading Email Studio...</div>}>
      <EmailStudioInner />
    </Suspense>
  );
}
