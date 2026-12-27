'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, Lock, Mail } from 'lucide-react';
import { NextInput } from '@/components/ui/NextFields';
import { adminApi, ApiClientError } from '@/lib/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminApi.post('/auth/login', { email, password });
      router.replace('/admin');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Unable to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-blue-500/20 bg-[#080e1e] p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-lg font-bold text-white">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] text-xs font-black text-white">
              CF
            </span>
            <span>Code Forest IT</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-sky-300">
            <Lock className="h-3 w-3" /> RBAC Auth
          </span>
        </div>

        <h1 className="mt-6 text-2xl font-bold text-white">Admin Control Center</h1>
        <p className="mt-1 text-xs text-slate-400">
          Protected workspace. Failed attempts and IPs are monitored.
        </p>

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <NextInput
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@codeforestit.com"
            startIcon={<Mail className="h-4 w-4" />}
          />
          <NextInput
            label="Password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            startIcon={<KeyRound className="h-4 w-4" />}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] py-2.5 text-sm font-extrabold text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] transition hover:brightness-110 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link href="/admin/forgot-password" className="text-xs text-sky-300 hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  );
}
