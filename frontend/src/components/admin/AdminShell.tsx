'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  CheckCheck,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelTop,
  ScrollText,
  Search,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { adminApi } from '@/lib/api';

export type AdminRole = 'super_admin' | 'manager' | 'content_editor' | 'sales_rep';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: AdminRole;
}

const AdminUserContext = createContext<AdminUser | null>(null);

export function useAdminUser() {
  return useContext(AdminUserContext);
}

const AUTH_ROUTES = new Set([
  '/admin/login',
  '/admin/accept-invite',
  '/admin/forgot-password',
  '/admin/reset-password',
]);

interface NotificationEntry {
  id: string;
  kind: 'lead' | 'security';
  title: string;
  subtitle: string;
  href: string;
  createdAt: string;
}

const NOTIF_SEEN_KEY = 'cf_admin_notif_seen_at';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = AUTH_ROUTES.has(pathname);

  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(!isAuthPage);
  const [collapsed, setCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationEntry[]>([]);
  const [lastSeenAt, setLastSeenAt] = useState<number>(0);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = Number(window.localStorage.getItem(NOTIF_SEEN_KEY) || '0');
      if (!Number.isNaN(saved)) setLastSeenAt(saved);
    }
  }, []);

  const fetchNotifications = useCallback(async (role: AdminRole) => {
    const canSeeLeads = role === 'super_admin' || role === 'manager' || role === 'sales_rep';
    const canSeeSecurity = role === 'super_admin';
    if (!canSeeLeads && !canSeeSecurity) return;

    const entries: NotificationEntry[] = [];
    const [leadsRes, secRes] = await Promise.allSettled([
      canSeeLeads
        ? adminApi.get<
            Array<{
              _id: string;
              referenceId: string;
              name: string;
              type: string;
              serviceType?: string;
              pipelineStatus: string;
              createdAt: string;
            }>
          >('/admin/leads?limit=8')
        : Promise.resolve(null),
      canSeeSecurity
        ? adminApi.get<
            Array<{
              _id: string;
              eventType: string;
              ip: string;
              createdAt: string;
            }>
          >('/admin/security/events?limit=4')
        : Promise.resolve(null),
    ]);

    if (leadsRes.status === 'fulfilled' && leadsRes.value?.data) {
      for (const l of leadsRes.value.data) {
        if (l.pipelineStatus === 'new' || l.pipelineStatus === 'open') {
          entries.push({
            id: `lead-${l._id}`,
            kind: 'lead',
            title: `${l.referenceId} · ${l.name}`,
            subtitle: `${l.type.replace('_', ' ')}${l.serviceType ? ` · ${l.serviceType}` : ''}`,
            href: '/admin/leads',
            createdAt: l.createdAt,
          });
        }
      }
    }

    if (secRes.status === 'fulfilled' && secRes.value?.data) {
      for (const ev of secRes.value.data) {
        entries.push({
          id: `sec-${ev._id}`,
          kind: 'security',
          title: `Security: ${ev.eventType}`,
          subtitle: `IP ${ev.ip}`,
          href: '/admin/security',
          createdAt: ev.createdAt,
        });
      }
    }

    entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setNotifications(entries.slice(0, 8));
  }, []);

  useEffect(() => {
    if (!user) return;
    void fetchNotifications(user.role);
    const timer = setInterval(() => {
      void fetchNotifications(user.role);
    }, 20000);
    return () => clearInterval(timer);
  }, [user, fetchNotifications]);

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [notifOpen]);

  const unreadCount = notifications.filter(
    (n) => new Date(n.createdAt).getTime() > lastSeenAt,
  ).length;

  const markAllSeen = () => {
    const now = Date.now();
    setLastSeenAt(now);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NOTIF_SEEN_KEY, String(now));
    }
  };

  useEffect(() => {
    if (isAuthPage) {
      setLoading(false);
      return;
    }

    let active = true;
    adminApi
      .get<{ user: AdminUser }>('/auth/me')
      .then((res) => {
        if (!active) return;
        if (res.data?.user) {
          setUser(res.data.user);
        } else {
          router.replace('/admin/login');
        }
      })
      .catch(() => {
        if (active) router.replace('/admin/login');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthPage, pathname, router]);

  const handleLogout = async () => {
    await adminApi.post('/auth/logout').catch(() => undefined);
    setUser(null);
    router.replace('/admin/login');
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (user?.role === 'content_editor') {
      router.push('/admin/cms');
    } else {
      router.push('/admin/leads');
    }
  };

  if (isAuthPage) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-[#04070f] text-zinc-100">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.16),_transparent_65%)]" />
        <div className="relative">{children}</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#04070f] text-sm text-slate-400">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#080e1e] px-4 py-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-sky-400" />
          Verifying admin session...
        </span>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const generalNav: Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: AdminRole[];
  }> = [
    {
      href: '/admin',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['super_admin', 'manager', 'content_editor', 'sales_rep'],
    },
    {
      href: '/admin/leads',
      label: 'Mini-CRM Inbox',
      icon: Inbox,
      roles: ['super_admin', 'manager', 'sales_rep'],
    },
    {
      href: '/admin/emails',
      label: 'Email Studio',
      icon: Mail,
      roles: ['super_admin', 'manager', 'sales_rep'],
    },
    {
      href: '/admin/cms',
      label: 'CMS Content',
      icon: FileText,
      roles: ['super_admin', 'manager', 'content_editor', 'sales_rep'],
    },
    {
      href: '/admin/media',
      label: 'Media Library',
      icon: ImageIcon,
      roles: ['super_admin', 'manager', 'content_editor'],
    },
    {
      href: '/admin/settings',
      label: 'Site & SEO',
      icon: Settings,
      roles: ['super_admin', 'manager', 'content_editor'],
    },
    {
      href: '/admin/header-footer',
      label: 'Header & Footer',
      icon: PanelTop,
      roles: ['super_admin', 'manager', 'content_editor'],
    },
  ];

  const accountNav: Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: AdminRole[];
  }> = [
    {
      href: '/admin/security',
      label: 'Security Center',
      icon: ShieldAlert,
      roles: ['super_admin'],
    },
    {
      href: '/admin/audit-logs',
      label: 'Audit Logs',
      icon: ScrollText,
      roles: ['super_admin'],
    },
    {
      href: '/admin/users',
      label: 'Manage Users',
      icon: Users,
      roles: ['super_admin'],
    },
  ];

  const visibleGeneral = generalNav.filter((item) => item.roles.includes(user.role));
  const visibleAccount = accountNav.filter((item) => item.roles.includes(user.role));

  const initials = user.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AdminUserContext.Provider value={user}>
      <div className="flex min-h-screen bg-[#04070f] text-zinc-100">
        {/* Left Grouped Sidebar (Sticky Viewport Height so Logout is always visible) */}
        <aside
          className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-blue-500/20 bg-[#060b18] p-4 transition-all ${
            collapsed ? 'w-20' : 'w-64'
          }`}
        >
          <div className="flex shrink-0 items-center justify-between px-1 py-1">
            <Link href="/admin" className="flex items-center gap-2.5 text-base font-bold">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-xs font-black text-white shadow-[0_0_18px_rgba(59,130,246,0.4)]">
                CF
              </span>
              {!collapsed && <span className="tracking-tight text-white">Code Forest</span>}
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle Sidebar"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 flex-1 space-y-5 overflow-y-auto pr-0.5">
            {/* GENERAL Group */}
            <div>
              {!collapsed && (
                <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  General
                </p>
              )}
              <nav className="mt-1.5 space-y-1">
                {visibleGeneral.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={item.label}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                        active
                          ? 'border border-blue-400/30 bg-[#0d1936] font-semibold text-sky-300 shadow-sm'
                          : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* ACCOUNT & SECURITY Group */}
            {visibleAccount.length > 0 && (
              <div>
                {!collapsed && (
                  <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    Account & Security
                  </p>
                )}
                <nav className="mt-1.5 space-y-1">
                  {visibleAccount.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={item.label}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                          active
                            ? 'border border-blue-400/30 bg-[#0d1936] font-semibold text-sky-300 shadow-sm'
                            : 'text-slate-400 hover:bg-white/[0.04] hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && <span>{item.label}</span>}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            )}
          </div>

          <div className="mt-3 shrink-0 border-t border-blue-500/20 pt-3">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-300 transition hover:bg-rose-500/15 hover:text-rose-300"
            >
              <LogOut className="h-4 w-4 shrink-0 text-rose-400" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </aside>

        {/* Main Column with Top Header Bar */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-blue-500/20 bg-[#04070f]/90 px-6 py-3.5 backdrop-blur-xl">
            <form onSubmit={handleGlobalSearch} className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search leads, CMS, logs..."
                className="w-full rounded-xl border border-blue-500/20 bg-[#080e1e] py-2 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:border-sky-400/60 focus:outline-none"
              />
            </form>

            <div className="flex items-center gap-2.5">
              <Link
                href="/en"
                target="_blank"
                title="Open Public Website"
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/20 bg-[#080e1e] px-3 py-2 text-xs font-medium text-slate-300 hover:border-sky-400/50 hover:text-white"
              >
                <span className="hidden sm:inline">Live Site</span>
                <ExternalLink className="h-3.5 w-3.5 text-sky-300" />
              </Link>

              {(user.role === 'super_admin' ||
                user.role === 'manager' ||
                user.role === 'sales_rep') && (
                <div ref={notifRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    title="Notifications"
                    aria-label="Notifications"
                    className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border bg-[#080e1e] transition ${
                      notifOpen
                        ? 'border-sky-400/60 text-sky-300'
                        : 'border-blue-500/20 text-slate-300 hover:border-sky-400/50 hover:text-sky-300'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-80" />
                        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-[#080e1e]" />
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-3xl border border-blue-500/25 bg-[#080e1e] shadow-[0_20px_50px_rgba(0,0,0,0.8)] ring-1 ring-white/5">
                      <div className="flex items-center justify-between border-b border-blue-500/20 px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">Notifications</span>
                          {unreadCount > 0 && (
                            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                              {unreadCount} new
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllSeen}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:underline"
                          >
                            <CheckCheck className="h-3 w-3" /> Mark seen
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 divide-y divide-blue-500/10 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="px-4 py-8 text-center text-xs text-slate-500">
                            No new requests or alerts right now.
                          </div>
                        ) : (
                          notifications.map((item) => {
                            const isUnread = new Date(item.createdAt).getTime() > lastSeenAt;
                            return (
                              <Link
                                key={item.id}
                                href={item.href}
                                onClick={() => setNotifOpen(false)}
                                className="flex items-start gap-3 px-4 py-3 transition hover:bg-white/[0.04]"
                              >
                                <span
                                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                    isUnread
                                      ? item.kind === 'lead'
                                        ? 'bg-rose-500'
                                        : 'bg-amber-400'
                                      : 'bg-zinc-600'
                                  }`}
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold text-white">
                                    {item.title}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-400">
                                    {item.subtitle}
                                  </p>
                                  <p className="mt-0.5 text-[10px] text-slate-500">
                                    {new Date(item.createdAt).toLocaleString()}
                                  </p>
                                </div>
                              </Link>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2.5 rounded-xl border border-blue-500/20 bg-[#080e1e] py-1.5 pl-2 pr-3">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-7 w-7 rounded-lg object-cover object-[50%_20%] ring-1 ring-white/15"
                  />
                ) : (
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-xs font-black text-white">
                    {initials || 'AD'}
                  </span>
                )}
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold leading-tight text-white">{user.name}</p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-400">
                    {user.role.replace('_', ' ')}
                  </p>
                </div>
              </div>
            </div>
          </header>

          <main className="relative flex-1 overflow-y-auto p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </AdminUserContext.Provider>
  );
}
