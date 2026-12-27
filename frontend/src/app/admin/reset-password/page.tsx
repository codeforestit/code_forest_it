'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { NextInput } from '@/components/ui/NextFields';
import { adminApi, ApiClientError } from '@/lib/api';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminApi.post('/auth/reset-password', { token, password });
      setDone(true);
      setTimeout(() => router.replace('/admin/login'), 1500);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-blue-500/20 bg-[#080e1e] p-8 shadow-2xl">
      <h1 className="text-xl font-bold text-white">Choose New Password</h1>
      {error && (
        <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}
      {done ? (
        <p className="mt-4 text-sm text-sky-300">Password updated! Redirecting to login...</p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <NextInput
            label="New Password (min 8 chars)"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            startIcon={<KeyRound className="h-4 w-4" />}
          />
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] py-2.5 text-sm font-extrabold text-white disabled:opacity-60"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Suspense fallback={<div className="text-sm text-slate-400">Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
