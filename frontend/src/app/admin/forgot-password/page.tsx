'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { NextInput } from '@/components/ui/NextFields';
import { adminApi, ApiClientError } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminApi.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-blue-500/20 bg-[#080e1e] p-8 shadow-2xl">
        <h1 className="text-xl font-bold text-white">Reset Admin Password</h1>
        {error && (
          <div className="mt-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}
        {sent ? (
          <p className="mt-4 text-sm text-sky-300">
            If an active account matches that email, a reset link has been sent.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <NextInput
              label="Email Address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@codeforestit.com"
              startIcon={<Mail className="h-4 w-4" />}
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#38bdf8] py-2.5 text-sm font-extrabold text-white"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}
        <div className="mt-5 text-center">
          <Link href="/admin/login" className="text-xs text-sky-300 hover:underline">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
