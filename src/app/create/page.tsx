'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { InviteCodeDisplay } from '@/components/InviteCodeDisplay';
import { OtpInput } from '@/components/OtpInput';
import { toast } from 'sonner';

type Step = 'form' | 'otp' | 'done';

export default function CreatePage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('form');
  const [form, setForm] = useState({
    name: '', destination: '', startDate: '', endDate: '', description: '',
    organizerName: '', organizerEmail: '',
  });
  const [pending, setPending] = useState<{ tripId: string; inviteCode: string; name: string } | null>(null);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    if (resendCountdown > 0) {
      const t = setTimeout(() => setResendCountdown(v => v - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendCountdown]);

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function createTrip(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/trips/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          destination: form.destination,
          startDate: form.startDate,
          endDate: form.endDate,
          description: form.description || undefined,
          organizerName: form.organizerName,
          organizerEmail: form.organizerEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPending({ tripId: data.tripId, inviteCode: data.inviteCode, name: data.name });
      setStep('otp');
      setResendCountdown(30);
      toast.success('Trip created! Check your email for the login code.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create trip');
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(code: string) {
    if (code.length < 6 || !pending) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.organizerEmail, code, name: form.organizerName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStep('done');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid code');
      setOtp('');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (otp.length === 6) verifyOtp(otp);
  }, [otp]);

  async function resend() {
    if (!pending) return;
    setOtp('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.organizerEmail, name: form.organizerName }),
      });
      if (!res.ok) throw new Error();
      setResendCountdown(30);
      toast.success('New code sent!');
    } catch {
      toast.error('Failed to resend code');
    } finally {
      setLoading(false);
    }
  }

  // Done screen
  if (step === 'done' && pending) {
    return (
      <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-amber-100 p-8 text-center">
          <div className="text-4xl mb-3">🎉</div>
          <h2 className="text-xl font-bold text-green-800 mb-1" style={{ fontFamily: 'var(--font-playfair, serif)' }}>
            {pending.name} is ready!
          </h2>
          <p className="text-gray-500 text-sm mb-5">Share this code with your crew:</p>
          <InviteCodeDisplay code={pending.inviteCode} />
          <button
            onClick={() => router.push(`/dashboard/${pending.tripId}`)}
            className="mt-6 w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-2.5 rounded-lg transition-colors"
          >
            Open Dashboard →
          </button>
        </div>
      </div>
    );
  }

  // OTP step
  if (step === 'otp' && pending) {
    return (
      <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-amber-100 p-8">
          <h1 className="text-2xl font-bold text-green-800 mb-1 text-center" style={{ fontFamily: 'var(--font-playfair, serif)' }}>
            Verify your email
          </h1>
          <p className="text-gray-500 text-sm text-center mb-6">
            We sent a 6-digit code to <strong>{form.organizerEmail}</strong>
          </p>
          <OtpInput value={otp} onChange={setOtp} />
          {loading && <p className="text-xs text-center text-gray-400 mt-3">Verifying…</p>}
          <div className="text-center mt-4">
            {resendCountdown > 0 ? (
              <p className="text-xs text-gray-400">Resend in {resendCountdown}s</p>
            ) : (
              <button onClick={resend} className="text-xs text-green-700 underline">Resend code</button>
            )}
          </div>
          <button onClick={() => setStep('form')} className="w-full mt-4 text-sm text-gray-400 hover:text-gray-600">
            ← Back
          </button>
        </div>
      </div>
    );
  }

  // Form step
  return (
    <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-amber-100 p-8">
        <h1 className="text-2xl font-bold text-green-800 mb-1 text-center" style={{ fontFamily: 'var(--font-playfair, serif)' }}>
          Plan a New Trip
        </h1>
        <p className="text-gray-500 text-sm text-center mb-7">Fill in the details below</p>

        <form onSubmit={createTrip} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Your name *</label>
              <input
                required
                type="text"
                placeholder="Alex"
                value={form.organizerName}
                onChange={e => set('organizerName', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Your email *</label>
              <input
                required
                type="email"
                placeholder="alex@gmail.com"
                value={form.organizerEmail}
                onChange={e => set('organizerEmail', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
          </div>

          <div className="border-t border-gray-100 pt-4">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Trip name *</label>
              <input
                required
                type="text"
                placeholder="e.g. Coorg Weekend"
                value={form.name}
                onChange={e => set('name', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-600 mb-1 block">Destination *</label>
            <input
              required
              type="text"
              placeholder="e.g. Coorg, Karnataka"
              value={form.destination}
              onChange={e => set('destination', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-green-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">Start date *</label>
              <input
                required
                type="date"
                value={form.startDate}
                onChange={e => set('startDate', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 mb-1 block">End date *</label>
              <input
                required
                type="date"
                min={form.startDate}
                value={form.endDate}
                onChange={e => set('endDate', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-600 mb-1 block">Description (optional)</label>
            <textarea
              rows={2}
              placeholder="What's the vibe?"
              value={form.description}
              onChange={e => set('description', e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-green-600 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors"
          >
            {loading ? 'Creating…' : 'Create Trip & Verify Email'}
          </button>
        </form>
      </div>
    </div>
  );
}
