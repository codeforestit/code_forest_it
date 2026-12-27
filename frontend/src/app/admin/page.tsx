'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Inbox,
  MessageCircle,
  MousePointerClick,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useAdminUser } from '@/components/admin/AdminShell';
import { NextSelect } from '@/components/ui/NextFields';
import { adminApi } from '@/lib/api';

interface KpisData {
  totalLeads: number;
  leads30d: {
    byStatus: Array<{ _id: string; count: number }>;
    byMarket: Array<{ _id: string; count: number }>;
    bySource: Array<{ _id: string; count: number }>;
  };
  topClicks30d: Array<{
    _id: { eventType: string; targetId: string };
    totalClicks: number;
  }>;
  securitySummary30d: Array<{ _id: string; count: number }>;
  recentAuditLogs: Array<{
    _id: string;
    action: string;
    entityType: string;
    diffSummary?: string;
    createdAt: string;
    actorId?: { name?: string; role?: string };
  }>;
}

interface RecentLeadRow {
  _id: string;
  referenceId: string;
  name: string;
  market: string;
  serviceType?: string;
  pipelineStatus: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const user = useAdminUser();
  const [kpis, setKpis] = useState<KpisData | null>(null);
  const [recentLeads, setRecentLeads] = useState<RecentLeadRow[]>([]);
  const [traffic, setTraffic] = useState<{ degraded: boolean; message?: string }>({
    degraded: false,
  });
  const [range, setRange] = useState<'30d' | 'all'>('30d');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const canReadLeads =
      user?.role === 'super_admin' || user?.role === 'manager' || user?.role === 'sales_rep';
    Promise.allSettled([
      adminApi.get<KpisData>('/admin/dashboard/kpis'),
      adminApi.get<unknown>('/admin/analytics/traffic'),
      canReadLeads
        ? adminApi.get<RecentLeadRow[]>('/admin/leads?limit=5')
        : Promise.resolve({ success: true, data: [] as RecentLeadRow[] }),
    ])
      .then(([kpiRes, trafficRes, leadsRes]) => {
        if (kpiRes.status === 'fulfilled' && kpiRes.value.data) {
          setKpis(kpiRes.value.data);
        }
        if (trafficRes.status === 'fulfilled') {
          setTraffic({
            degraded: Boolean(trafficRes.value.degraded),
            message: trafficRes.value.message,
          });
        }
        if (leadsRes.status === 'fulfilled' && leadsRes.value.data) {
          setRecentLeads(leadsRes.value.data);
        }
      })
      .finally(() => setLoading(false));
  }, [user?.role]);

  if (loading) {
    return <div className="text-sm text-slate-400">Loading dashboard metrics...</div>;
  }

  const newLeadsCount =
    kpis?.leads30d.byStatus.find((s) => s._id === 'new')?.count ?? 0;
  const demoClicksCount = (kpis?.topClicks30d || [])
    .filter((c) => c._id.eventType === 'saas_demo_click')
    .reduce((sum, c) => sum + c.totalClicks, 0);
  const waClicksCount = (kpis?.topClicks30d || [])
    .filter((c) => c._id.eventType === 'wa_click')
    .reduce((sum, c) => sum + c.totalClicks, 0);
  const totalThreats = (kpis?.securitySummary30d || []).reduce((sum, i) => sum + i.count, 0);

  const statCards = [
    {
      label: 'Total Leads',
      value: kpis?.totalLeads ?? 0,
      badge: 'All Time',
      tint: 'from-blue-500/15 to-transparent',
      accent: 'text-sky-300',
      icon: Inbox,
    },
    {
      label: 'New Inquiries',
      value: newLeadsCount,
      badge: 'Last 30d',
      tint: 'from-emerald-500/10 to-transparent',
      accent: 'text-emerald-400',
      icon: TrendingUp,
    },
    {
      label: 'SaaS Demo Clicks',
      value: demoClicksCount,
      badge: 'Interactive',
      tint: 'from-indigo-500/10 to-transparent',
      accent: 'text-indigo-400',
      icon: MousePointerClick,
    },
    {
      label: 'WhatsApp Clicks',
      value: waClicksCount,
      badge: 'wa.me',
      tint: 'from-sky-500/10 to-transparent',
      accent: 'text-sky-400',
      icon: MessageCircle,
    },
    {
      label: 'Security Events',
      value: totalThreats,
      badge: '30d Alerts',
      tint: 'from-amber-500/10 to-transparent',
      accent: 'text-amber-400',
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Row (Reference Style) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Welcome Back, {user?.name || 'Admin'}!
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Here&apos;s what&apos;s happening with Code Forest IT today.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <NextSelect
            value={range}
            onChange={(v) => setRange(v as '30d' | 'all')}
            fullWidth={false}
            size="sm"
            options={[
              { value: '30d', label: 'Last 30 Days' },
              { value: 'all', label: 'All Time' },
            ]}
          />
          <Link
            href="/admin/leads"
            className="rounded-xl bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110"
          >
            View All Leads
          </Link>
        </div>
      </div>

      {traffic.degraded && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            {traffic.message || 'Traffic analytics temporarily unavailable.'} Core CRM and CMS
            metrics remain operational.
          </span>
        </div>
      )}

      {/* 5-Column Bento KPI Strip (Reference Layout) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border border-blue-500/20 bg-[#080e1e] bg-gradient-to-br ${card.tint} p-5`}
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>{card.label}</span>
                <Icon className={`h-4 w-4 ${card.accent}`} />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-white">{card.value}</p>
              <div className="mt-3 flex items-center justify-between text-[11px]">
                <span className={`rounded-full bg-white/[0.06] px-2 py-0.5 font-semibold ${card.accent}`}>
                  {card.badge}
                </span>
                <span className="text-slate-500">{range === '30d' ? '30d' : 'Total'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: 8-Col Summary Chart + 4-Col Top Engaged Items */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-blue-500/20 bg-[#080e1e] p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">Summary</h2>
              <p className="text-xs text-slate-400">Lead & Demo Engagement Trend</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-full bg-sky-400" /> Leads
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" /> Demo Clicks
              </span>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-blue-500/10 bg-[#04070f] p-4">
            <svg viewBox="0 0 600 170" className="h-44 w-full">
              <line x1="0" y1="40" x2="600" y2="40" stroke="rgba(255,255,255,0.05)" />
              <line x1="0" y1="85" x2="600" y2="85" stroke="rgba(255,255,255,0.05)" />
              <line x1="0" y1="130" x2="600" y2="130" stroke="rgba(255,255,255,0.05)" />
              <path
                d="M 10 135 C 90 120, 140 70, 220 75 C 300 80, 350 35, 430 48 C 500 60, 540 30, 590 25"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M 10 145 C 85 135, 160 110, 240 118 C 320 125, 370 75, 450 85 C 515 92, 550 65, 590 58"
                fill="none"
                stroke="#34d399"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="430" cy="48" r="5" fill="#38bdf8" />
            </svg>
            <div className="mt-2 flex justify-between text-[11px] text-slate-500">
              <span>Week 1</span>
              <span>Week 2</span>
              <span>Week 3</span>
              <span>Week 4</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-500/20 bg-[#080e1e] p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Top Engaged Targets</h2>
            <Link href="/admin/cms" className="text-xs font-semibold text-sky-300 hover:underline">
              CMS →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {(kpis?.topClicks30d || []).length === 0 ? (
              <p className="text-xs text-slate-400">No demo or CTA clicks recorded yet.</p>
            ) : (
              kpis?.topClicks30d.slice(0, 4).map((c, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-blue-500/15 bg-[#04070f] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{c._id.targetId}</p>
                    <p className="text-[11px] text-slate-500">{c._id.eventType}</p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-bold text-sky-300">
                    {c.totalClicks} Clicks
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: 8-Col Recent Leads + 4-Col Recent Admin Activity */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-blue-500/20 bg-[#080e1e] p-6 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Recent Leads</h2>
            <Link
              href="/admin/leads"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-zinc-200 hover:border-sky-400/50 hover:text-sky-300"
            >
              View All <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-blue-500/20 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3">Ref ID</th>
                  <th className="py-2.5 pr-3">Client</th>
                  <th className="py-2.5 pr-3">Market</th>
                  <th className="py-2.5 pr-3">Service</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-500/10">
                {recentLeads.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      No leads in inbox yet.
                    </td>
                  </tr>
                ) : (
                  recentLeads.map((lead) => (
                    <tr key={lead._id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3 font-mono font-bold text-sky-300">
                        {lead.referenceId}
                      </td>
                      <td className="py-3 pr-3 font-medium text-white">{lead.name}</td>
                      <td className="py-3 pr-3 text-slate-400">{lead.market}</td>
                      <td className="py-3 pr-3 text-slate-300">{lead.serviceType || '—'}</td>
                      <td className="py-3 text-right">
                        <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-sky-300">
                          {lead.pipelineStatus.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-blue-500/20 bg-[#080e1e] p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white">Recent Activity</h2>
            {user?.role === 'super_admin' && (
              <Link
                href="/admin/audit-logs"
                className="text-xs font-semibold text-sky-300 hover:underline"
              >
                View
              </Link>
            )}
          </div>
          <div className="mt-4 space-y-3">
            {(kpis?.recentAuditLogs || []).length === 0 ? (
              <p className="text-xs text-slate-400">No recent activity logged yet.</p>
            ) : (
              kpis?.recentAuditLogs.slice(0, 5).map((log) => (
                <div
                  key={log._id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-blue-500/15 bg-[#04070f] p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{log.action}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {log.actorId?.name || 'System'} · {log.entityType}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-500">
                    {new Date(log.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
