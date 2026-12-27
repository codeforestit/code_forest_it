'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  FileEdit,
  FileText,
  Languages,
  Layers,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminUser } from '@/components/admin/AdminShell';
import { NextInput, NextSelect, NextTextarea } from '@/components/ui/NextFields';
import { adminApi, ApiClientError } from '@/lib/api';

interface RoiMetricAdmin {
  label: { en: string; bn: string };
  value: string;
}

interface CmsAdminItem {
  _id: string;
  entityType: string;
  slug: string;
  status: 'draft' | 'published' | 'hidden';
  sortOrder?: number;
  title: { en: string; bn: string };
  summary?: { en: string; bn: string };
  body?: { en: string; bn: string };
  pricing?: {
    bdt?: number;
    usd?: number;
    billingCycle?: 'one_time' | 'monthly' | 'yearly' | null;
    isStartingFrom?: boolean;
  };
  saasMeta?: {
    prototypeUrl?: string;
    webPreviewUrl?: string;
    androidPreviewUrl?: string;
    iosPreviewUrl?: string;
  };
  roiMetrics?: RoiMetricAdmin[];
  seo?: {
    metaTitle?: { en: string; bn: string };
    metaDescription?: { en: string; bn: string };
  };
  version: number;
  updatedAt: string;
}

const PAGE_TABS = [
  { key: '', label: 'All Pages' },
  { key: 'service', label: 'Services' },
  { key: 'package', label: 'Packages' },
  { key: 'saas_product', label: 'SaaS Products' },
  { key: 'case_study', label: 'Portfolio' },
  { key: 'pricing_tier', label: 'Pricing' },
  { key: 'blog_post', label: 'Blog' },
  { key: 'testimonial', label: 'Testimonials' },
  { key: 'faq', label: 'FAQ' },
  { key: 'legal_page', label: 'Legal' },
] as const;

const ENTITY_TYPES = PAGE_TABS.filter((t) => t.key !== '').map((t) => t.key);

export default function AdminCmsPage() {
  const user = useAdminUser();
  const canWrite =
    user?.role === 'super_admin' || user?.role === 'manager' || user?.role === 'content_editor';

  const [items, setItems] = useState<CmsAdminItem[]>([]);
  const [entityFilter, setEntityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Editor modal state
  const [editing, setEditing] = useState<CmsAdminItem | null>(null);
  const [editorLang, setEditorLang] = useState<'en' | 'bn'>('en');
  const [isNew, setIsNew] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewItem, setPreviewItem] = useState<CmsAdminItem | null>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '100' });
      if (entityFilter) qs.set('entityType', entityFilter);
      if (statusFilter) qs.set('status', statusFilter);
      const res = await adminApi.get<CmsAdminItem[]>(`/admin/cms?${qs.toString()}`);
      setItems(res.data || []);
    } finally {
      setLoading(false);
    }
  }, [entityFilter, statusFilter]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const openNew = () => {
    setIsNew(true);
    setDirty(false);
    setEditorLang('en');
    setFormError('');
    setEditing({
      _id: '',
      entityType: entityFilter || 'service',
      slug: '',
      status: 'draft',
      sortOrder: 0,
      title: { en: '', bn: '' },
      summary: { en: '', bn: '' },
      body: { en: '', bn: '' },
      pricing: { bdt: 0, usd: 0, billingCycle: 'one_time', isStartingFrom: false },
      saasMeta: {
        prototypeUrl: '',
        webPreviewUrl: '',
        androidPreviewUrl: '',
        iosPreviewUrl: '',
      },
      roiMetrics: [],
      seo: { metaTitle: { en: '', bn: '' }, metaDescription: { en: '', bn: '' } },
      version: 1,
      updatedAt: '',
    });
  };

  const openEdit = (item: CmsAdminItem) => {
    setIsNew(false);
    setDirty(false);
    setEditorLang('en');
    setFormError('');
    const cloned: CmsAdminItem = JSON.parse(JSON.stringify(item));
    cloned.body = cloned.body || { en: '', bn: '' };
    cloned.summary = cloned.summary || { en: '', bn: '' };
    cloned.saasMeta = cloned.saasMeta || {};
    cloned.roiMetrics = cloned.roiMetrics || [];
    cloned.seo = cloned.seo || {
      metaTitle: { en: '', bn: '' },
      metaDescription: { en: '', bn: '' },
    };
    setEditing(cloned);
  };

  const closeEditor = () => {
    if (dirty && !window.confirm('You have unsaved changes. Discard them?')) return;
    setEditing(null);
    setDirty(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError('');
    setSaving(true);
    try {
      const payloadCommon = {
        slug: editing.slug,
        status: editing.status,
        sortOrder: Number(editing.sortOrder ?? 0),
        title: editing.title,
        summary: editing.summary,
        body: editing.body,
        pricing: editing.pricing,
        saasMeta: editing.entityType === 'saas_product' ? editing.saasMeta : undefined,
        roiMetrics: editing.entityType === 'case_study' ? editing.roiMetrics : undefined,
        seo: editing.seo,
      };

      if (isNew) {
        await adminApi.post('/admin/cms', {
          entityType: editing.entityType,
          ...payloadCommon,
        });
        setToast('Content item created & live cache updated.');
      } else {
        await adminApi.patch(`/admin/cms/${editing._id}`, {
          ...payloadCommon,
          version: editing.version,
        });
        setToast('Content item updated & ISR revalidated.');
      }
      setEditing(null);
      setDirty(false);
      await loadItems();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'VERSION_CONFLICT') {
        setFormError(
          '409 VERSION_CONFLICT: Another admin modified this item. Reloading latest data...',
        );
        await loadItems();
      } else {
        setFormError(err instanceof ApiClientError ? err.message : 'Save failed.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this CMS item permanently?')) return;
    await adminApi.del(`/admin/cms/${id}`);
    setToast('CMS item deleted.');
    await loadItems();
  };

  const handlePreview = async (id: string) => {
    const res = await adminApi.get<CmsAdminItem>(`/admin/cms/${id}/preview`);
    if (res.data) setPreviewItem(res.data);
  };

  const publishedCount = items.filter((i) => i.status === 'published').length;
  const draftCount = items.filter((i) => i.status === 'draft').length;
  const hiddenCount = items.filter((i) => i.status === 'hidden').length;

  const filteredItems = searchTerm.trim()
    ? items.filter(
        (i) =>
          i.title.en.toLowerCase().includes(searchTerm.toLowerCase()) ||
          i.title.bn.toLowerCase().includes(searchTerm.toLowerCase()) ||
          i.slug.toLowerCase().includes(searchTerm.toLowerCase()) ||
          i.entityType.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    : items;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 text-[11px] font-semibold text-sky-300">
            <Layers className="h-3 w-3" /> NextUI Page & Content Studio
          </span>
          <h1 className="mt-2 text-2xl font-bold text-white">Frontend Pages & CMS Manager</h1>
          <p className="mt-1 text-sm text-slate-400">
            Edit Services, SaaS Products, Portfolio Case Studies, Pricing, Blog, FAQ & Legal pages
            in EN & BN.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/settings"
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/25 bg-[#080e1e] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400/60 hover:text-sky-300"
          >
            <Settings className="h-3.5 w-3.5 text-sky-400" /> Edit Home Hero & Links
          </Link>
          {canWrite && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-5 py-2 text-xs font-extrabold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" /> New Content Item
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className="rounded-2xl border border-blue-400/30 bg-blue-500/15 px-4 py-3 text-sm text-sky-300">
          {toast}
        </div>
      )}

      {/* NextUI 4-Card KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Entries',
            val: items.length,
            icon: FileText,
            tone: 'text-sky-400',
            bg: 'from-blue-500/15 to-transparent',
          },
          {
            label: 'Published Live',
            val: publishedCount,
            icon: CheckCircle2,
            tone: 'text-emerald-400',
            bg: 'from-emerald-500/10 to-transparent',
          },
          {
            label: 'Drafts',
            val: draftCount,
            icon: FileEdit,
            tone: 'text-amber-300',
            bg: 'from-amber-500/10 to-transparent',
          },
          {
            label: 'Hidden',
            val: hiddenCount,
            icon: EyeOff,
            tone: 'text-slate-400',
            bg: 'from-slate-500/10 to-transparent',
          },
        ].map(({ label, val, icon: Icon, tone, bg }) => (
          <div
            key={label}
            className={`rounded-2xl border border-blue-500/20 bg-[#080e1e] bg-gradient-to-br ${bg} p-4`}
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-400">
              <span>{label}</span>
              <Icon className={`h-4 w-4 ${tone}`} />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-white">{val}</p>
          </div>
        ))}
      </div>

      {/* NextUI Page Tabs + Search & Status Filter */}
      <div className="flex flex-col gap-4 rounded-3xl border border-blue-500/20 bg-[#080e1e] p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {PAGE_TABS.map((tab) => {
            const active = entityFilter === tab.key;
            return (
              <button
                key={tab.key || 'all'}
                type="button"
                onClick={() => setEntityFilter(tab.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-white shadow-[0_0_16px_rgba(59,130,246,0.35)]'
                    : 'border border-blue-500/15 bg-[#050a18] text-slate-400 hover:border-blue-400/40 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-500/15 pt-4">
          <NextInput
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title, slug, or page type..."
            startIcon={<Search className="h-4 w-4" />}
            containerClassName="w-full sm:w-80"
          />

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              Showing <strong className="text-white">{filteredItems.length}</strong> items
            </span>
            <NextSelect
              value={statusFilter}
              onChange={setStatusFilter}
              fullWidth={false}
              size="sm"
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'published', label: 'Published', toneClass: 'text-sky-300' },
                { value: 'draft', label: 'Draft', toneClass: 'text-amber-300' },
                { value: 'hidden', label: 'Hidden', toneClass: 'text-slate-400' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-3xl border border-blue-500/20 bg-[#080e1e]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-blue-500/20 bg-[#050a18]/60 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3.5">Title (EN / BN)</th>
              <th className="px-5 py-3.5">Page / Type</th>
              <th className="px-5 py-3.5">Pricing</th>
              <th className="px-5 py-3.5">Slug</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Ver</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-500/10">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                  Loading content...
                </td>
              </tr>
            ) : filteredItems.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                  No content items found matching your filter.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => (
                <tr key={item._id} className="transition hover:bg-blue-500/[0.04]">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-white">{item.title.en}</p>
                    {item.title.bn && <p className="text-xs text-slate-400">{item.title.bn}</p>}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-lg border border-blue-400/25 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                      {item.entityType}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-300">
                    {item.pricing?.bdt || item.pricing?.usd
                      ? `৳${item.pricing?.bdt ?? 0} / $${item.pricing?.usd ?? 0}`
                      : '—'}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-400">{item.slug}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.status === 'published'
                          ? 'bg-blue-500/15 text-sky-300'
                          : item.status === 'draft'
                            ? 'bg-amber-400/15 text-amber-300'
                            : 'bg-slate-700/60 text-slate-300'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.status === 'published'
                            ? 'bg-sky-400'
                            : item.status === 'draft'
                              ? 'bg-amber-300'
                              : 'bg-slate-400'
                        }`}
                      />
                      {item.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">v{item.version}</td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {canWrite && (
                        <>
                          <button
                            type="button"
                            onClick={() => handlePreview(item._id)}
                            title="Private Preview"
                            className="rounded-xl border border-blue-500/15 bg-[#050a18] p-1.5 text-slate-300 transition hover:border-sky-400/50 hover:text-sky-300"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="rounded-xl border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-semibold text-sky-300 transition hover:border-sky-400/60 hover:bg-blue-500/20"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item._id)}
                            className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-300 transition hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Rich Bilingual NextUI Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="max-h-[92vh] w-full max-w-4xl space-y-5 overflow-y-auto rounded-3xl border border-blue-500/25 bg-[#080e1e] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-500/20 pb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {isNew ? 'Create Page Content' : `Edit Content (v${editing.version})`}
                </h2>
                <p className="text-xs text-slate-400">
                  Changes sync live to public pages via ISR revalidation.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {/* EN / BN Modal Language Tabs */}
                <div className="inline-flex rounded-xl border border-white/10 bg-[#04070f] p-1">
                  {(['en', 'bn'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setEditorLang(lang)}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-bold transition ${
                        editorLang === lang
                          ? 'bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Languages className="h-3 w-3" />
                      {lang === 'en' ? 'EN' : 'বাংলা'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={closeEditor}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {formError && (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                {formError}
              </div>
            )}

            {/* Meta Row: Entity Type, Slug, Status, Sort Order */}
            <div className="grid gap-4 sm:grid-cols-4">
              {isNew ? (
                <NextSelect
                  label="Page / Entity Type"
                  value={editing.entityType}
                  onChange={(val) => {
                    setDirty(true);
                    setEditing({ ...editing, entityType: val });
                  }}
                  options={ENTITY_TYPES.map((t) => ({ value: t, label: t }))}
                />
              ) : (
                <NextInput
                  label="Page / Entity Type"
                  type="text"
                  disabled
                  value={editing.entityType}
                  className="opacity-60"
                />
              )}

              <NextInput
                label="Slug *"
                type="text"
                required
                value={editing.slug}
                onChange={(e) => {
                  setDirty(true);
                  setEditing({ ...editing, slug: e.target.value });
                }}
                placeholder="my-item-slug"
              />

              <NextSelect
                label="Status"
                value={editing.status}
                onChange={(val) => {
                  setDirty(true);
                  setEditing({
                    ...editing,
                    status: val as CmsAdminItem['status'],
                  });
                }}
                options={[
                  { value: 'draft', label: 'Draft', toneClass: 'text-amber-300' },
                  { value: 'published', label: 'Published', toneClass: 'text-sky-300' },
                  { value: 'hidden', label: 'Hidden', toneClass: 'text-slate-400' },
                ]}
              />

              <NextInput
                label="Sort Order"
                type="number"
                value={editing.sortOrder ?? 0}
                onChange={(e) => {
                  setDirty(true);
                  setEditing({ ...editing, sortOrder: Number(e.target.value) });
                }}
              />
            </div>

            {/* Bilingual Title, Summary & Full Body */}
            <div className="space-y-4 rounded-2xl border border-blue-500/15 bg-[#04070f]/50 p-4">
              <NextInput
                label={editorLang === 'en' ? 'Title (EN) *' : 'Title (BN)'}
                type="text"
                required={editorLang === 'en'}
                value={editorLang === 'en' ? editing.title.en : editing.title.bn}
                onChange={(e) => {
                  setDirty(true);
                  setEditing({
                    ...editing,
                    title:
                      editorLang === 'en'
                        ? { ...editing.title, en: e.target.value }
                        : { ...editing.title, bn: e.target.value },
                  });
                }}
              />

              <NextTextarea
                label={editorLang === 'en' ? 'Summary / Excerpt (EN)' : 'Summary / Excerpt (BN)'}
                rows={2}
                value={editorLang === 'en' ? editing.summary?.en || '' : editing.summary?.bn || ''}
                onChange={(e) => {
                  setDirty(true);
                  setEditing({
                    ...editing,
                    summary:
                      editorLang === 'en'
                        ? { en: e.target.value, bn: editing.summary?.bn || '' }
                        : { en: editing.summary?.en || '', bn: e.target.value },
                  });
                }}
              />

              <NextTextarea
                label={
                  editorLang === 'en'
                    ? 'Full Page Body / HTML Content (EN)'
                    : 'Full Page Body / HTML Content (BN)'
                }
                rows={5}
                value={editorLang === 'en' ? editing.body?.en || '' : editing.body?.bn || ''}
                onChange={(e) => {
                  setDirty(true);
                  setEditing({
                    ...editing,
                    body:
                      editorLang === 'en'
                        ? { en: e.target.value, bn: editing.body?.bn || '' }
                        : { en: editing.body?.en || '', bn: e.target.value },
                  });
                }}
                placeholder="<p>Detailed description, Problem -> Solution -> ROI, or article HTML...</p>"
              />
            </div>

            {/* Pricing Row */}
            <div className="grid gap-4 sm:grid-cols-3">
              <NextInput
                label="Price (BDT ৳)"
                type="number"
                min={0}
                value={editing.pricing?.bdt ?? 0}
                onChange={(e) => {
                  setDirty(true);
                  setEditing({
                    ...editing,
                    pricing: { ...editing.pricing, bdt: Number(e.target.value) },
                  });
                }}
              />
              <NextInput
                label="Price (USD $)"
                type="number"
                min={0}
                value={editing.pricing?.usd ?? 0}
                onChange={(e) => {
                  setDirty(true);
                  setEditing({
                    ...editing,
                    pricing: { ...editing.pricing, usd: Number(e.target.value) },
                  });
                }}
              />
              <NextSelect
                label="Billing Cycle"
                value={
                  (editing.pricing?.billingCycle || 'one_time') as
                    | 'one_time'
                    | 'monthly'
                    | 'yearly'
                }
                onChange={(val) => {
                  setDirty(true);
                  setEditing({
                    ...editing,
                    pricing: { ...editing.pricing, billingCycle: val },
                  });
                }}
                options={[
                  { value: 'one_time', label: 'One-time' },
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'yearly', label: 'Yearly' },
                ]}
              />
            </div>

            {/* SaaS Prototype & App URLs */}
            {editing.entityType === 'saas_product' && (
              <div className="space-y-3 rounded-2xl border border-sky-400/20 bg-sky-400/[0.03] p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                  <ExternalLink className="h-3.5 w-3.5" /> SaaS Live Demo & Multi-Platform Links
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <NextInput
                    label="Interactive Prototype URL"
                    type="url"
                    value={editing.saasMeta?.prototypeUrl || ''}
                    onChange={(e) => {
                      setDirty(true);
                      setEditing({
                        ...editing,
                        saasMeta: { ...editing.saasMeta, prototypeUrl: e.target.value },
                      });
                    }}
                    placeholder="https://demo.codeforestit.com/..."
                  />
                  <NextInput
                    label="Web App Preview URL"
                    type="url"
                    value={editing.saasMeta?.webPreviewUrl || ''}
                    onChange={(e) => {
                      setDirty(true);
                      setEditing({
                        ...editing,
                        saasMeta: { ...editing.saasMeta, webPreviewUrl: e.target.value },
                      });
                    }}
                  />
                  <NextInput
                    label="Android App URL"
                    type="url"
                    value={editing.saasMeta?.androidPreviewUrl || ''}
                    onChange={(e) => {
                      setDirty(true);
                      setEditing({
                        ...editing,
                        saasMeta: { ...editing.saasMeta, androidPreviewUrl: e.target.value },
                      });
                    }}
                  />
                  <NextInput
                    label="iOS App URL"
                    type="url"
                    value={editing.saasMeta?.iosPreviewUrl || ''}
                    onChange={(e) => {
                      setDirty(true);
                      setEditing({
                        ...editing,
                        saasMeta: { ...editing.saasMeta, iosPreviewUrl: e.target.value },
                      });
                    }}
                  />
                </div>
              </div>
            )}

            {/* Portfolio ROI Metrics Repeater */}
            {editing.entityType === 'case_study' && (
              <div className="space-y-3 rounded-2xl border border-sky-400/20 bg-sky-400/[0.03] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-sky-300">
                    Business ROI Metrics (e.g. Time Saved: 15 hrs/week)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDirty(true);
                      setEditing({
                        ...editing,
                        roiMetrics: [
                          ...(editing.roiMetrics || []),
                          { label: { en: '', bn: '' }, value: '' },
                        ],
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-3 py-1 text-[11px] font-bold text-white"
                  >
                    <Plus className="h-3 w-3" /> Add Metric
                  </button>
                </div>

                {(editing.roiMetrics || []).map((metric, idx) => (
                  <div key={idx} className="grid items-end gap-2 sm:grid-cols-7">
                    <NextInput
                      label="Label (EN)"
                      type="text"
                      value={metric.label.en}
                      onChange={(e) => {
                        setDirty(true);
                        const next = [...(editing.roiMetrics || [])];
                        next[idx] = { ...metric, label: { ...metric.label, en: e.target.value } };
                        setEditing({ ...editing, roiMetrics: next });
                      }}
                      containerClassName="sm:col-span-2"
                    />
                    <NextInput
                      label="Label (BN)"
                      type="text"
                      value={metric.label.bn}
                      onChange={(e) => {
                        setDirty(true);
                        const next = [...(editing.roiMetrics || [])];
                        next[idx] = { ...metric, label: { ...metric.label, bn: e.target.value } };
                        setEditing({ ...editing, roiMetrics: next });
                      }}
                      containerClassName="sm:col-span-2"
                    />
                    <NextInput
                      label="ROI Value"
                      type="text"
                      value={metric.value}
                      onChange={(e) => {
                        setDirty(true);
                        const next = [...(editing.roiMetrics || [])];
                        next[idx] = { ...metric, value: e.target.value };
                        setEditing({ ...editing, roiMetrics: next });
                      }}
                      placeholder="-30%"
                      containerClassName="sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setDirty(true);
                        setEditing({
                          ...editing,
                          roiMetrics: (editing.roiMetrics || []).filter((_, i) => i !== idx),
                        });
                      }}
                      className="h-[42px] rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* SEO Meta with Character Length Indicators */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <label className="font-semibold text-slate-300">
                    SEO Meta Title ({editorLang.toUpperCase()})
                  </label>
                  <span
                    className={
                      ((editorLang === 'en'
                        ? editing.seo?.metaTitle?.en.length
                        : editing.seo?.metaTitle?.bn.length) || 0) > 60
                        ? 'text-amber-400'
                        : 'text-slate-400'
                    }
                  >
                    {(editorLang === 'en'
                      ? editing.seo?.metaTitle?.en.length
                      : editing.seo?.metaTitle?.bn.length) || 0}
                    /60
                  </span>
                </div>
                <NextInput
                  type="text"
                  value={
                    editorLang === 'en'
                      ? editing.seo?.metaTitle?.en || ''
                      : editing.seo?.metaTitle?.bn || ''
                  }
                  onChange={(e) => {
                    setDirty(true);
                    setEditing({
                      ...editing,
                      seo: {
                        ...editing.seo,
                        metaTitle:
                          editorLang === 'en'
                            ? { en: e.target.value, bn: editing.seo?.metaTitle?.bn || '' }
                            : { en: editing.seo?.metaTitle?.en || '', bn: e.target.value },
                      },
                    });
                  }}
                />
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <label className="font-semibold text-slate-300">
                    SEO Meta Desc ({editorLang.toUpperCase()})
                  </label>
                  <span
                    className={
                      ((editorLang === 'en'
                        ? editing.seo?.metaDescription?.en.length
                        : editing.seo?.metaDescription?.bn.length) || 0) > 160
                        ? 'text-amber-400'
                        : 'text-slate-400'
                    }
                  >
                    {(editorLang === 'en'
                      ? editing.seo?.metaDescription?.en.length
                      : editing.seo?.metaDescription?.bn.length) || 0}
                    /160
                  </span>
                </div>
                <NextInput
                  type="text"
                  value={
                    editorLang === 'en'
                      ? editing.seo?.metaDescription?.en || ''
                      : editing.seo?.metaDescription?.bn || ''
                  }
                  onChange={(e) => {
                    setDirty(true);
                    setEditing({
                      ...editing,
                      seo: {
                        ...editing.seo,
                        metaDescription:
                          editorLang === 'en'
                            ? {
                                en: e.target.value,
                                bn: editing.seo?.metaDescription?.bn || '',
                              }
                            : {
                                en: editing.seo?.metaDescription?.en || '',
                                bn: e.target.value,
                              },
                      },
                    });
                  }}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-blue-500/20 pt-4">
              <button
                type="button"
                onClick={closeEditor}
                className="rounded-full border border-blue-500/25 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] px-7 py-2.5 text-xs font-extrabold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] hover:brightness-110 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save & Publish Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Private Draft Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-blue-500/25 bg-[#080e1e] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-blue-500/20 pb-3">
              <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                Private Preview ({previewItem.status})
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h2 className="mt-4 text-2xl font-bold text-white">{previewItem.title.en}</h2>
            <p className="mt-2 text-sm text-slate-300">{previewItem.summary?.en}</p>
            {previewItem.body?.en && (
              <div
                className="prose prose-invert mt-4 max-w-none text-sm"
                dangerouslySetInnerHTML={{ __html: previewItem.body.en }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
