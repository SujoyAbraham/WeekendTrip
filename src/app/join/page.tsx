'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface TripPreview {
  id: string;
  name: string;
  destination: string;
  start_date: string;
  end_date: string;
}

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [trip, setTrip] = useState<TripPreview | null>(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  async function lookupTrip(inviteCode: string) {
    if (inviteCode.length < 6) { setTrip(null); setError(''); return; }
    setChecking(true);
    setError('');
    try {
      const res = await fetch(`/api/trips/by-invite?code=${inviteCode.toUpperCase()}`);
      if (!res.ok) { setTrip(null); setError('Trip not found'); return; }
      const data = await res.json();
      setTrip(data);
    } catch {
      setError('Trip not found');
    } finally {
      setChecking(false);
    }
  }

  function handleCode(v: string) {
    const upper = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    setCode(upper);
    if (upper.length >= 6) lookupTrip(upper);
    else { setTrip(null); setError(''); }
  }

  function proceed() {
    router.push(`/login?invite=${code}`);
  }

  return (
    <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-amber-100 p-8">
        <h1
          className="text-2xl font-bold text-green-800 mb-1 text-center"
          style={{ fontFamily: 'var(--font-playfair, serif)' }}
        >
          Join a Trip
        </h1>
        <p className="text-gray-500 text-sm text-center mb-7">Enter the 8-character invite code</p>

        <input
          type="text"
          placeholder="e.g. XTRIP42A"
          value={code}
          onChange={e => handleCode(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-4 py-3 text-center text-xl font-mono font-bold tracking-widest uppercase focus:outline-none focus:border-green-600"
          maxLength={8}
        />

        {checking && <p className="text-xs text-gray-400 text-center mt-2">Looking up trip…</p>}

        {error && <p className="text-xs text-red-500 text-center mt-2">{error}</p>}

        {trip && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-xl p-4">
            <p className="font-semibold text-green-800">{trip.name}</p>
            <p className="text-sm text-gray-600">{trip.destination}</p>
            <p className="text-xs text-gray-400 mt-1">{trip.start_date} → {trip.end_date}</p>
            <button
              onClick={proceed}
              className="mt-3 w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-2.5 rounded-lg transition-colors text-sm"
            >
              Join this trip →
            </button>
          </div>
        )}

        <p className="text-center mt-5 text-xs text-gray-400">
          Creating a new trip?{' '}
          <a href="/create" className="text-green-700 underline">Create one here</a>
        </p>
      </div>
    </div>
  );
}
