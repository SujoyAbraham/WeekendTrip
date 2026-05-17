'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { InviteCodeDisplay } from '@/components/InviteCodeDisplay';
import { toast } from 'sonner';

export default function CreatePage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', destination: '', startDate: '', endDate: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<{ tripId: string; inviteCode: string; name: string } | null>(null);

  function set(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          destination: form.destination,
          startDate: form.startDate,
          endDate: form.endDate,
          description: form.description || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCreated({ tripId: data.id, inviteCode: data.inviteCode, name: data.name });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create trip');
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-amber-100 p-8 text-center">
          <div className="text-4xl mb-3">🎉</div>
          <h2 className="text-xl font-bold text-green-800 mb-1" style={{ fontFamily: 'var(--font-playfair, serif)' }}>
            {created.name} is ready!
          </h2>
          <p className="text-gray-500 text-sm mb-5">Share this code with your crew:</p>
          <InviteCodeDisplay code={created.inviteCode} />
          <button
            onClick={() => router.push(`/dashboard/${created.tripId}`)}
            className="mt-6 w-full bg-green-700 hover:bg-green-800 text-white font-semibold py-2.5 rounded-lg transition-colors"
          >
            Open Dashboard →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-amber-100 p-8">
        <h1
          className="text-2xl font-bold text-green-800 mb-1 text-center"
          style={{ fontFamily: 'var(--font-playfair, serif)' }}
        >
          Plan a New Trip
        </h1>
        <p className="text-gray-500 text-sm text-center mb-7">Fill in the details below</p>

        <form onSubmit={handleSubmit} className="space-y-4">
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
              rows={3}
              placeholder="What's the plan?"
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
            {loading ? 'Creating…' : 'Create Trip'}
          </button>
        </form>
      </div>
    </div>
  );
}
