'use client';

import { useEffect, useState } from 'react';
import { Trash2, UploadCloud } from 'lucide-react';
import { adminApi, ApiClientError } from '@/lib/api';

interface MediaItem {
  _id: string;
  url: string;
  publicId: string;
  mimeType: string;
  sizeBytes: number;
}

export default function AdminMediaPage() {
  const [assets, setAssets] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadAssets = async () => {
    const res = await adminApi.get<MediaItem[]>('/admin/media');
    setAssets(res.data || []);
  };

  useEffect(() => {
    void loadAssets();
  }, []);

  const handleUpload = async (file: File) => {
    setError('');
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be <= 5 MB.');
      return;
    }
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      await adminApi.post('/admin/media', formData);
      await loadAssets();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this image from Cloudinary & Media Library?')) return;
    await adminApi.del(`/admin/media/${id}`);
    await loadAssets();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Media Library</h1>
        <p className="mt-1 text-sm text-slate-400">
          Upload JPEG, PNG, or WebP screenshots (&lt;= 5 MB) for Case Studies & SaaS Previews.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files?.[0];
          if (file) void handleUpload(file);
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-500/25 bg-[#080e1e] p-10 text-center transition hover:border-sky-400/60"
      >
        <UploadCloud className="h-10 w-10 text-sky-300" />
        <p className="mt-3 text-sm font-semibold text-white">
          {uploading ? 'Uploading...' : 'Drag & drop an image or click to browse'}
        </p>
        <p className="mt-1 text-xs text-slate-400">JPEG, PNG, WebP up to 5 MB</p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleUpload(file);
          }}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {assets.map((asset) => (
          <div
            key={asset._id}
            className="overflow-hidden rounded-2xl border border-blue-500/20 bg-[#080e1e]"
          >
            <img src={asset.url} alt={asset.publicId} className="h-40 w-full object-cover" />
            <div className="flex items-center justify-between p-3 text-xs">
              <span className="truncate text-slate-300">
                {(asset.sizeBytes / 1024).toFixed(0)} KB
              </span>
              <button
                type="button"
                onClick={() => handleDelete(asset._id)}
                className="rounded p-1 text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
