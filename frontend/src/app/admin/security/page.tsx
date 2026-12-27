'use client';

import { useCallback, useEffect, useState } from 'react';
import { Ban, ShieldAlert, Trash2 } from 'lucide-react';
import { NextInput } from '@/components/ui/NextFields';
import { adminApi, ApiClientError } from '@/lib/api';

interface SecurityEventItem {
  _id: string;
  eventType: string;
  ip: string;
  emailAttempted?: string;
  details?: string;
  createdAt: string;
}

interface ActiveSessionItem {
  _id: string;
  ip: string;
  userAgent: string;
  expiresAt: string;
  createdAt: string;
  userId?: { name?: string; email?: string; role?: string };
}

interface BlockedIpItem {
  _id: string;
  cidrOrIp: string;
  reason: string;
  expiresAt: string | null;
  createdAt: string;
  createdBy?: { name?: string; email?: string };
}

export default function AdminSecurityPage() {
  const [tab, setTab] = useState<'events' | 'sessions' | 'blocked'>('events');
  const [events, setEvents] = useState<SecurityEventItem[]>([]);
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [blockedIps, setBlockedIps] = useState<BlockedIpItem[]>([]);

  const [cidrOrIp, setCidrOrIp] = useState('');
  const [reason, setReason] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const loadAll = useCallback(async () => {
    const [evRes, sesRes, blkRes] = await Promise.allSettled([
      adminApi.get<SecurityEventItem[]>('/admin/security/events?limit=50'),
      adminApi.get<ActiveSessionItem[]>('/admin/security/sessions?limit=50'),
      adminApi.get<BlockedIpItem[]>('/admin/security/blocked-ips'),
    ]);
    if (evRes.status === 'fulfilled') setEvents(evRes.value.data || []);
    if (sesRes.status === 'fulfilled') setSessions(sesRes.value.data || []);
    if (blkRes.status === 'fulfilled') setBlockedIps(blkRes.value.data || []);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleRevokeSession = async (id: string) => {
    setError('');
    setMsg('');
    await adminApi.del(`/admin/security/sessions/${id}`);
    setMsg('Session revoked.');
    await loadAll();
  };

  const handleBlockIp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await adminApi.post('/admin/security/blocked-ips', {
        cidrOrIp,
        reason,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      setCidrOrIp('');
      setReason('');
      setExpiresAt('');
      setMsg('IP/CIDR rule added.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to block IP.');
    }
  };

  const handleUnblockIp = async (id: string) => {
    setError('');
    setMsg('');
    await adminApi.del(`/admin/security/blocked-ips/${id}`);
    setMsg('IP unblocked.');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Security Center</h1>
        <p className="mt-1 text-sm text-slate-400">
          Monitor failed logins, bot rejections, active sessions, and IP/CIDR block rules.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}
      {msg && (
        <div className="rounded-xl border border-blue-400/30 bg-blue-500/15 px-4 py-3 text-sm text-sky-300">
          {msg}
        </div>
      )}

      <div className="flex gap-2 border-b border-blue-500/20 pb-3">
        {(
          [
            { key: 'events', label: `Security Events (${events.length})` },
            { key: 'sessions', label: `Active Sessions (${sessions.length})` },
            { key: 'blocked', label: `Blocked IPs (${blockedIps.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === t.key
                ? 'bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-white'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'events' && (
        <div className="overflow-x-auto rounded-2xl border border-blue-500/20 bg-[#080e1e]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-blue-500/20 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No security events logged.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev._id} className="hover:bg-white/5">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                        <ShieldAlert className="h-3 w-3" /> {ev.eventType}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-zinc-200">{ev.ip}</td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {ev.emailAttempted ? `${ev.emailAttempted} — ` : ''}
                      {ev.details}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setCidrOrIp(ev.ip);
                          setReason(`Blocked after ${ev.eventType}`);
                          setTab('blocked');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                      >
                        <Ban className="h-3 w-3" /> Block IP
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sessions' && (
        <div className="overflow-x-auto rounded-2xl border border-blue-500/20 bg-[#080e1e]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-blue-500/20 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">IP Address</th>
                <th className="px-4 py-3">User Agent</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3 text-right">Revoke</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sessions.map((s) => (
                <tr key={s._id} className="hover:bg-white/5">
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-white">{s.userId?.name || 'Admin'}</p>
                    <p className="text-slate-400">{s.userId?.email}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-200">{s.ip}</td>
                  <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-400">
                    {s.userAgent || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">
                    {new Date(s.expiresAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(s._id)}
                      className="rounded-lg bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                    >
                      Force Revoke
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'blocked' && (
        <div className="space-y-6">
          <form
            onSubmit={handleBlockIp}
            className="grid items-end gap-4 rounded-3xl border border-blue-500/20 bg-[#080e1e] p-5 sm:grid-cols-4"
          >
            <NextInput
              label="IP / CIDR *"
              type="text"
              required
              value={cidrOrIp}
              onChange={(e) => setCidrOrIp(e.target.value)}
              placeholder="IPv4 / IPv6 / CIDR"
            />
            <NextInput
              label="Reason *"
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Brute force attempts"
            />
            <NextInput
              label="Expires At (Optional)"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
            <button
              type="submit"
              className="h-[42px] rounded-full bg-rose-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-rose-600"
            >
              Block IP / CIDR
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-blue-500/20 bg-[#080e1e]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-blue-500/20 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">IP / CIDR</th>
                  <th className="px-4 py-3">Reason</th>
                  <th className="px-4 py-3">Expires</th>
                  <th className="px-4 py-3 text-right">Unblock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {blockedIps.map((b) => (
                  <tr key={b._id} className="hover:bg-white/5">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-rose-300">
                      {b.cidrOrIp}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{b.reason}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">
                      {b.expiresAt ? new Date(b.expiresAt).toLocaleString() : 'Permanent'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleUnblockIp(b._id)}
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
