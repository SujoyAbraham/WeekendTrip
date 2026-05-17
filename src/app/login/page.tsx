'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { OtpInput } from '@/components/OtpInput';
import { toast } from 'sonner';

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const inviteCode = params.get('invite') ?? '';

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    if (resendCountdown > 0) {
      const t = setTimeout(() => setResendCountdown(v => v - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendCountdown]);

  async function sendOtp() {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name: name || undefined, tripInviteCode: inviteCode || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStep('otp');
      setResendCountdown(30);
      toast.success('Code sent! Check your inbox.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send code');
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(code: string) {
    if (code.length < 6) return;
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, name: name || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success('Welcome!');
      router.push(`/dashboard/${data.trip.id}`);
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

  return (
    <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-amber-100 p-8">
        <h1
          className="text-2xl font-bold text-green-800 mb-1 text-center"
          style={{ fontFamily: 'var(--font-playfair, serif)' }}
        >
          WeekendTrip
        </h1>
        <p className="text-gray-500 text-sm text-center mb-7">
          {step === 'email' ? 'Sign in to join your trip' : 'Enter the 6-digit code we sent you'}
        </p>

        {step === 'email' ? (
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Your name"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-green-600"
            />
            <input
              type="email"
              placeholder="Your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendOtp()}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-green-600"
            />
            {inviteCode && (
              <p className="text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">
                Joining with invite code: <strong>{inviteCode}</strong>
              </p>
            )}
            <button
              onClick={sendOtp}
              disabled={!email || loading}
              className="w-full bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors"
            >
              {loading ? 'Sending…' : 'Send Code'}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <p className="text-xs text-gray-500 text-center">Sent to <strong>{email}</strong></p>
            <OtpInput value={otp} onChange={v => { setOtp(v); }} />
            {loading && <p className="text-xs text-center text-gray-400">Verifying…</p>}
            <div className="text-center">
              {resendCountdown > 0 ? (
                <p className="text-xs text-gray-400">Resend in {resendCountdown}s</p>
              ) : (
                <button
                  onClick={() => { setOtp(''); sendOtp(); }}
                  className="text-xs text-green-700 underline"
                >
                  Resend code
                </button>
              )}
            </div>
            <button
              onClick={() => setStep('email')}
              className="w-full text-sm text-gray-500 hover:text-gray-700"
            >
              ← Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}
