'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Pencil, ShieldCheck, UploadCloud, UserPlus, X } from 'lucide-react';
import { AdminRole } from '@/components/admin/AdminShell';
import { adminApi, ApiClientError } from '@/lib/api';

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  role: AdminRole;
  status: 'invited' | 'active' | 'suspended';
  lastLoginAt?: string | null;
}

function AvatarCircle({
  name,
  avatarUrl,
  size = 'md',
}: {
  name: string;
  avatarUrl?: string | null;
  size?: 'md' | 'lg';
}) {
  const initials = (name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sizeClass = size === 'lg' ? 'h-16 w-16 text-base' : 'h-10 w-10 text-xs';

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full border border-blue-500/25 bg-[#04070f] object-cover object-[50%_20%] shadow-md`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-sky-400/30 bg-blue-500/15 font-extrabold text-sky-300`}
    >
      {initials}
    </span>
  );
}

interface SelectOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
  toneClass?: string;
}

const ROLE_OPTIONS: SelectOption<AdminRole>[] = [
  { value: 'super_admin', label: 'Super Admin', hint: 'Full Access' },
  { value: 'manager', label: 'Manager', hint: 'CRM & CMS Ops' },
  { value: 'content_editor', label: 'Content Editor', hint: 'CMS & SEO' },
  { value: 'sales_rep', label: 'Sales Rep', hint: 'Mini-CRM' },
];

const STATUS_OPTIONS: SelectOption<'active' | 'invited' | 'suspended'>[] = [
  { value: 'active', label: 'Active', toneClass: 'text-sky-300' },
  { value: 'invited', label: 'Invited', toneClass: 'text-amber-300' },
  { value: 'suspended', label: 'Suspended', toneClass: 'text-rose-300' },
];

function ThemedSelect<T extends string>({
  value,
  options,
  onChange,
  fullWidth = false,
}: {
  value: T;
  options: SelectOption<T>[];
  onChange: (next: T) => void;
  fullWidth?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const current = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={containerRef} className={`relative ${fullWidth ? 'w-full' : 'inline-block min-w-[155px]'}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border bg-[#04070f] px-3 py-2 text-xs font-semibold transition ${
          open
            ? 'border-sky-400 ring-1 ring-blue-500/35'
            : 'border-blue-500/25 hover:border-white/30'
        } ${current?.toneClass || 'text-white'}`}
      >
        <span className="truncate">{current?.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180 text-sky-300' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 z-40 mt-1.5 w-full min-w-[185px] overflow-hidden rounded-2xl border border-blue-500/25 bg-[#080e1e] p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.75)] ring-1 ring-white/5">
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (opt.value !== value) onChange(opt.value);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                  active
                    ? 'bg-blue-500/15 font-bold text-sky-300'
                    : 'text-zinc-200 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <div>
                  <div className={active ? 'text-sky-300' : opt.toneClass || 'text-white'}>
                    {opt.label}
                  </div>
                  {opt.hint && <div className="text-[10px] text-slate-500">{opt.hint}</div>}
                </div>
                {active && <Check className="h-3.5 w-3.5 shrink-0 text-sky-300" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  // Invite Modal
  const [showInvite, setShowInvite] = useState(false);
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invAvatar, setInvAvatar] = useState('');
  const [invRole, setInvRole] = useState<AdminRole>('content_editor');
  const [uploadingInv, setUploadingInv] = useState(false);

  // Edit Modal
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editRole, setEditRole] = useState<AdminRole>('content_editor');
  const [editStatus, setEditStatus] = useState<'invited' | 'active' | 'suspended'>('active');
  const [uploadingEdit, setUploadingEdit] = useState(false);
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    const res = await adminApi.get<AdminUserRow[]>('/admin/users');
    setUsers(res.data || []);
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const uploadAvatarFile = async (
    file: File,
    onUrl: (url: string) => void,
    setBusy: (b: boolean) => void,
  ) => {
    setModalError('');
    if (file.size > 5 * 1024 * 1024) {
      setModalError('Image size must be <= 5 MB.');
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    setBusy(true);
    try {
      const res = await adminApi.post<{ url: string }>('/admin/media', formData);
      if (res.data?.url) onUrl(res.data.url);
    } catch (err) {
      setModalError(
        err instanceof ApiClientError
          ? `${err.message} (You can also paste a direct image URL below.)`
          : 'Upload failed. Paste an image URL instead.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    setError('');
    setMsg('');
    setSaving(true);
    try {
      await adminApi.post('/admin/users/invite', {
        name: invName,
        email: invEmail,
        avatarUrl: invAvatar.trim() || null,
        role: invRole,
      });
      setShowInvite(false);
      setInvName('');
      setInvEmail('');
      setInvAvatar('');
      setMsg('Team member invited successfully.');
      await loadUsers();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : 'Invite failed.');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (u: AdminUserRow) => {
    setModalError('');
    setEditingUser(u);
    setEditName(u.name);
    setEditEmail(u.email);
    setEditAvatar(u.avatarUrl || '');
    setEditRole(u.role);
    setEditStatus(u.status);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setModalError('');
    setError('');
    setMsg('');
    setSaving(true);
    try {
      await adminApi.patch(`/admin/users/${editingUser.id}`, {
        name: editName,
        email: editEmail,
        avatarUrl: editAvatar.trim() || null,
        role: editRole,
        status: editStatus,
      });
      setEditingUser(null);
      setMsg('User updated successfully.');
      await loadUsers();
    } catch (err) {
      setModalError(err instanceof ApiClientError ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdate = async (
    id: string,
    payload: { role?: AdminRole; status?: 'active' | 'suspended' | 'invited' },
  ) => {
    setError('');
    setMsg('');
    try {
      await adminApi.patch(`/admin/users/${id}`, payload);
      setMsg('User updated.');
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Update failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
            <ShieldCheck className="h-3 w-3" /> RBAC Team Directory
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Manage Users & Roles</h1>
          <p className="mt-1 text-sm text-slate-400">
            Invite Managers, Content Editors & Sales Reps, update profile photos, and manage RBAC permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setModalError('');
            setShowInvite(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110"
        >
          <UserPlus className="h-4 w-4" /> Add / Invite User
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}
      {msg && (
        <div className="rounded-2xl border border-blue-400/30 bg-blue-500/15 px-4 py-3 text-sm text-sky-300">
          {msg}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-blue-500/20 bg-[#080e1e] md:overflow-visible">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-blue-500/20 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3.5">Member</th>
              <th className="px-5 py-3.5">Email</th>
              <th className="px-5 py-3.5">Role</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-500/10">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-white/[0.02]">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <AvatarCircle name={u.name} avatarUrl={u.avatarUrl} />
                    <span className="font-semibold text-white">{u.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-300">{u.email}</td>
                <td className="px-5 py-3.5">
                  <ThemedSelect
                    value={u.role}
                    options={ROLE_OPTIONS}
                    onChange={(role) => handleQuickUpdate(u.id, { role })}
                  />
                </td>
                <td className="px-5 py-3.5">
                  <ThemedSelect
                    value={u.status}
                    options={STATUS_OPTIONS}
                    onChange={(status) => handleQuickUpdate(u.id, { status })}
                  />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => openEditModal(u)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-sky-400/60 hover:text-sky-300"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Invite User Modal (Modern NextUI) */}
      {showInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleInvite}
            className="w-full max-w-lg space-y-5 rounded-3xl border border-blue-500/25 bg-[#080e1e] p-7 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-blue-500/20 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Add / Invite Team Member</h2>
                <p className="text-xs text-slate-400">
                  Create an account with role-based permissions & profile photo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                {modalError}
              </div>
            )}

            {/* Avatar Picker & Live Center-Face Preview */}
            <div className="flex items-center gap-4 rounded-2xl border border-blue-500/20 bg-[#04070f] p-4">
              <AvatarCircle name={invName || 'New User'} avatarUrl={invAvatar} size="lg" />
              <div className="flex-1 space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Profile Photo (Centered Face Preview)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-blue-500/25 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white hover:border-sky-400/60">
                    <UploadCloud className="h-3.5 w-3.5 text-sky-300" />
                    <span>{uploadingInv ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadAvatarFile(f, setInvAvatar, setUploadingInv);
                      }}
                    />
                  </label>
                  <input
                    type="url"
                    value={invAvatar}
                    onChange={(e) => setInvAvatar(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="flex-1 rounded-xl border border-blue-500/25 bg-[#080e1e] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Full Name *</label>
                <input
                  type="text"
                  required
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="e.g. Rafiqul Islam"
                  className="mt-1.5 w-full rounded-xl border border-blue-500/25 bg-[#04070f] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300">Email Address *</label>
                <input
                  type="email"
                  required
                  value={invEmail}
                  onChange={(e) => setInvEmail(e.target.value)}
                  placeholder="member@codeforestit.com"
                  className="mt-1.5 w-full rounded-xl border border-blue-500/25 bg-[#04070f] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">Assign Role *</label>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(
                  [
                    { value: 'content_editor', label: 'Content Editor', desc: 'CMS & SEO' },
                    { value: 'sales_rep', label: 'Sales Rep', desc: 'Mini-CRM' },
                    { value: 'manager', label: 'Manager', desc: 'CRM & CMS Ops' },
                    { value: 'super_admin', label: 'Super Admin', desc: 'Full Access' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setInvRole(r.value)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      invRole === r.value
                        ? 'border-sky-400 bg-blue-500/15'
                        : 'border-white/10 bg-[#04070f] hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{r.label}</p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{r.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="rounded-full border border-blue-500/25 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-6 py-2.5 text-xs font-extrabold text-white hover:brightness-110 disabled:opacity-60"
              >
                {saving ? 'Sending...' : 'Send Invite'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleEditSave}
            className="w-full max-w-lg space-y-5 rounded-3xl border border-blue-500/25 bg-[#080e1e] p-7 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-blue-500/20 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">Edit Team Member</h2>
                <p className="text-xs text-slate-400">Update profile details, photo, role, or status.</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                {modalError}
              </div>
            )}

            <div className="flex items-center gap-4 rounded-2xl border border-blue-500/20 bg-[#04070f] p-4">
              <AvatarCircle name={editName} avatarUrl={editAvatar} size="lg" />
              <div className="flex-1 space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Profile Photo (Centered Face Preview)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-blue-500/25 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white hover:border-sky-400/60">
                    <UploadCloud className="h-3.5 w-3.5 text-sky-300" />
                    <span>{uploadingEdit ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void uploadAvatarFile(f, setEditAvatar, setUploadingEdit);
                      }}
                    />
                  </label>
                  <input
                    type="url"
                    value={editAvatar}
                    onChange={(e) => setEditAvatar(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="flex-1 rounded-xl border border-blue-500/25 bg-[#080e1e] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-blue-500/25 bg-[#04070f] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300">Email Address *</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-blue-500/25 bg-[#04070f] px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Role</label>
                <ThemedSelect
                  value={editRole}
                  options={ROLE_OPTIONS}
                  onChange={setEditRole}
                  fullWidth
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Account Status
                </label>
                <ThemedSelect
                  value={editStatus}
                  options={STATUS_OPTIONS}
                  onChange={setEditStatus}
                  fullWidth
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-full border border-blue-500/25 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-6 py-2.5 text-xs font-extrabold text-white hover:brightness-110 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
