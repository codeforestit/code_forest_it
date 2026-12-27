'use client';

import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { NextInput } from '@/components/ui/NextFields';
import { adminApi } from '@/lib/api';

interface AuditItem {
  _id: string;
  role: string;
  action: string;
  entityType: string;
  entityId: string;
  diffSummary?: string;
  ip?: string;
  createdAt: string;
  actorId?: { name?: string; email?: string };
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');

  const loadLogs = useCallback(async () => {
    const res = await adminApi.get<AuditItem[]>(`/admin/audit-logs?page=${page}&limit=25`);
    setLogs(res.data || []);
    setTotal(res.meta?.total || 0);
  }, [page]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const filtered = search
    ? logs.filter(
        (l) =>
          l.action.toLowerCase().includes(search.toLowerCase()) ||
          l.entityType.toLowerCase().includes(search.toLowerCase()) ||
          (l.diffSummary || '').toLowerCase().includes(search.toLowerCase()),
      )
    : logs;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Immutable Audit Logs</h1>
          <p className="mt-1 text-sm text-slate-400">
            Append-only chronological record of all admin, CMS, CRM, and security actions.
          </p>
        </div>
        <NextInput
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search action / entity..."
          startIcon={<Search className="h-4 w-4" />}
          containerClassName="w-full sm:w-64"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-blue-500/20 bg-[#080e1e]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-blue-500/20 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Details</th>
              <th className="px-4 py-3">IP / Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filtered.map((log) => (
              <tr key={log._id} className="hover:bg-white/5">
                <td className="px-4 py-3 font-mono text-xs font-bold text-sky-300">
                  {log.action}
                </td>
                <td className="px-4 py-3 text-xs text-zinc-200">
                  {log.actorId?.name || 'System'}{' '}
                  <span className="text-slate-500">({log.role})</span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-300">{log.entityType}</td>
                <td className="px-4 py-3 text-xs text-slate-400">{log.diffSummary || '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {log.ip} · {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Total Logs: {total}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-blue-500/25 px-3 py-1 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            type="button"
            disabled={page * 25 >= total}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-blue-500/25 px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
