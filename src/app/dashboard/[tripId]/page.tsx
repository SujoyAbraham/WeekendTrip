'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { TripHeader } from '@/components/TripHeader';
import { BotMessage } from '@/components/BotMessage';
import { LoadingDots } from '@/components/LoadingDots';
import { InviteCodeDisplay } from '@/components/InviteCodeDisplay';
import { ParticipantAvatar } from '@/components/ParticipantAvatar';
import { usePolling } from '@/hooks/usePolling';
import { toast } from 'sonner';
import { Send, Plus, Trash2, Check } from 'lucide-react';
import { format, eachDayOfInterval, parseISO } from 'date-fns';

// ---------- Types ----------
interface Trip { id: string; name: string; destination: string; start_date: string; end_date: string; description?: string; invite_code: string; }
interface Participant { id: string; name: string; email: string; role: string; joined_at: string; }
interface PackingItem { id: string; name: string; category: string; quantity: number; assigned_to: string | null; assigned_name: string | null; is_packed: boolean; }
interface PlanEntry { id: string; plan_date: string; time_slot: string | null; title: string; description: string | null; location: string | null; updated_by_name: string | null; }
interface ChatMessage { role: 'user' | 'assistant'; content: string; }

const CATEGORIES = ['Gear', 'Food & Drinks', 'Clothing', 'Essentials', 'Other'];
const TIME_SLOTS = ['Morning', 'Afternoon', 'Evening', 'Night'];
const QUICK_PROMPTS = ["What's the weather like?", "Best restaurants nearby", "Fun activities for a group", "What should I pack?"];

export default function DashboardPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<'overview' | 'packing' | 'itinerary' | 'bot'>('overview');
  const [trip, setTrip] = useState<Trip | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);

  // Load trip info
  useEffect(() => {
    fetch(`/api/trips/${tripId}`)
      .then(r => r.json())
      .then(d => { setTrip(d.trip); setParticipants(d.participants); })
      .catch(() => router.push('/login'));
  }, [tripId, router]);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  }

  if (!trip) {
    return <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center text-gray-400">Loading trip…</div>;
  }

  return (
    <div className="min-h-screen bg-[#fdf8f0] flex flex-col">
      <TripHeader
        name={trip.name}
        destination={trip.destination}
        startDate={trip.start_date}
        endDate={trip.end_date}
        inviteCode={trip.invite_code}
        participants={participants}
      />

      {/* Tab bar */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 flex justify-between items-center">
          <div className="flex">
            {(['overview', 'packing', 'itinerary', 'bot'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-3 text-sm font-medium capitalize border-b-2 transition-colors ${
                  tab === t ? 'border-green-700 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {t === 'bot' ? 'TripBot' : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <button onClick={logout} className="text-xs text-gray-400 hover:text-gray-600 py-3">Sign out</button>
        </div>
      </div>

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        {tab === 'overview' && <OverviewTab trip={trip} participants={participants} tripId={tripId} />}
        {tab === 'packing' && <PackingTab tripId={tripId} participants={participants} />}
        {tab === 'itinerary' && <ItineraryTab tripId={tripId} trip={trip} participants={participants} />}
        {tab === 'bot' && <BotTab tripId={tripId} trip={trip} />}
      </div>
    </div>
  );
}

// ---------- Overview Tab ----------
function OverviewTab({ trip, participants, tripId }: { trip: Trip; participants: Participant[]; tripId: string }) {
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm">
        <h2 className="font-semibold text-green-800 text-lg mb-2" style={{ fontFamily: 'var(--font-playfair, serif)' }}>{trip.destination}</h2>
        <p className="text-sm text-gray-500">{trip.start_date} → {trip.end_date}</p>
        {trip.description && <p className="mt-3 text-gray-600 text-sm leading-relaxed">{trip.description}</p>}
        <div className="mt-4">
          <p className="text-xs text-gray-400 mb-2">Invite code</p>
          <InviteCodeDisplay code={trip.invite_code} />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-amber-100 p-5 shadow-sm">
        <h3 className="font-semibold text-green-800 mb-3">Crew ({participants.length})</h3>
        <div className="space-y-2">
          {participants.map(p => (
            <div key={p.id} className="flex items-center gap-3">
              <ParticipantAvatar name={p.name} size="sm" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">{p.name}</p>
                <p className="text-xs text-gray-400">{p.email}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${p.role === 'organizer' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500'}`}>
                {p.role}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Packing Tab ----------
function PackingTab({ tripId, participants }: { tripId: string; participants: Participant[] }) {
  const fetchItems = useCallback(() =>
    fetch(`/api/packing?tripId=${tripId}`).then(r => r.json()), [tripId]);
  const { data: items, refetch } = usePolling<PackingItem[]>(fetchItems, 10000);

  const [newItem, setNewItem] = useState({ name: '', category: 'Essentials', quantity: 1, assignedTo: '' });
  const [adding, setAdding] = useState(false);

  async function addItem() {
    if (!newItem.name.trim()) return;
    setAdding(true);
    try {
      const res = await fetch('/api/packing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId, ...newItem, assignedTo: newItem.assignedTo || undefined }),
      });
      if (!res.ok) throw new Error();
      setNewItem({ name: '', category: 'Essentials', quantity: 1, assignedTo: '' });
      refetch();
    } catch {
      toast.error('Failed to add item');
    } finally {
      setAdding(false);
    }
  }

  async function togglePacked(item: PackingItem) {
    await fetch(`/api/packing/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPacked: !item.is_packed }),
    });
    refetch();
  }

  async function assignTo(itemId: string, participantId: string) {
    await fetch(`/api/packing/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignedTo: participantId || null }),
    });
    refetch();
  }

  async function deleteItem(itemId: string) {
    await fetch(`/api/packing/${itemId}`, { method: 'DELETE' });
    refetch();
  }

  const grouped = CATEGORIES.reduce((acc, cat) => {
    acc[cat] = (items ?? []).filter(i => i.category === cat);
    return acc;
  }, {} as Record<string, PackingItem[]>);

  const otherItems = (items ?? []).filter(i => !CATEGORIES.includes(i.category));
  if (otherItems.length) grouped['Other'] = [...(grouped['Other'] ?? []), ...otherItems];

  const packedCount = (items ?? []).filter(i => i.is_packed).length;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-amber-100 p-4 shadow-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="text"
            placeholder="Item name"
            value={newItem.name}
            onChange={e => setNewItem(n => ({ ...n, name: e.target.value }))}
            onKeyDown={e => e.key === 'Enter' && addItem()}
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-600 min-w-[120px]"
          />
          <select
            value={newItem.category}
            onChange={e => setNewItem(n => ({ ...n, category: e.target.value }))}
            className="border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none"
          >
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <input
            type="number"
            min={1}
            value={newItem.quantity}
            onChange={e => setNewItem(n => ({ ...n, quantity: Number(e.target.value) }))}
            className="w-16 border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none"
          />
          <select
            value={newItem.assignedTo}
            onChange={e => setNewItem(n => ({ ...n, assignedTo: e.target.value }))}
            className="border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none"
          >
            <option value="">Unassigned</option>
            {participants.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button
            onClick={addItem}
            disabled={adding || !newItem.name.trim()}
            className="bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500 text-right">{packedCount} / {(items ?? []).length} packed</p>

      {CATEGORIES.map(cat => {
        const catItems = grouped[cat] ?? [];
        if (!catItems.length) return null;
        return (
          <div key={cat} className="bg-white rounded-2xl border border-amber-100 shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-100">
              <h3 className="text-sm font-semibold text-amber-800">{cat}</h3>
            </div>
            <div className="divide-y divide-gray-100">
              {catItems.map(item => (
                <div key={item.id} className={`flex items-center gap-3 px-4 py-3 ${item.is_packed ? 'opacity-50' : ''}`}>
                  <button onClick={() => togglePacked(item)} className={`w-5 h-5 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors ${item.is_packed ? 'bg-green-600 border-green-600' : 'border-gray-300'}`}>
                    {item.is_packed && <Check className="w-3 h-3 text-white" />}
                  </button>
                  <span className={`flex-1 text-sm ${item.is_packed ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                    {item.name}
                    {item.quantity > 1 && <span className="ml-1 text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">×{item.quantity}</span>}
                  </span>
                  <select
                    value={item.assigned_to ?? ''}
                    onChange={e => assignTo(item.id, e.target.value)}
                    className="text-xs border border-gray-200 rounded px-1.5 py-1 text-gray-500 focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {participants.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <button onClick={() => deleteItem(item.id)} className="text-gray-300 hover:text-red-400 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------- Itinerary Tab ----------
function ItineraryTab({ tripId, trip, participants }: { tripId: string; trip: Trip; participants: Participant[] }) {
  const fetchPlans = useCallback(() =>
    fetch(`/api/itinerary?tripId=${tripId}`).then(r => r.json()), [tripId]);
  const { data: plans, refetch } = usePolling<PlanEntry[]>(fetchPlans, 10000);

  const tripDays = trip.start_date && trip.end_date
    ? eachDayOfInterval({ start: parseISO(trip.start_date), end: parseISO(trip.end_date) })
    : [];
  const [activeDay, setActiveDay] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [newEntry, setNewEntry] = useState({ timeSlot: 'Morning', title: '', description: '', location: '' });
  const [saving, setSaving] = useState(false);

  const currentDate = tripDays[activeDay] ? format(tripDays[activeDay], 'yyyy-MM-dd') : '';
  const dayPlans = (plans ?? []).filter(p => p.plan_date === currentDate);

  async function addEntry() {
    if (!newEntry.title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/itinerary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId, planDate: currentDate, ...newEntry }),
      });
      if (!res.ok) throw new Error();
      setNewEntry({ timeSlot: 'Morning', title: '', description: '', location: '' });
      setShowForm(false);
      refetch();
    } catch {
      toast.error('Failed to add entry');
    } finally {
      setSaving(false);
    }
  }

  async function deleteEntry(planId: string) {
    await fetch(`/api/itinerary/${planId}`, { method: 'DELETE' });
    refetch();
  }

  return (
    <div className="space-y-4">
      {/* Day tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tripDays.map((day, i) => (
          <button
            key={i}
            onClick={() => setActiveDay(i)}
            className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeDay === i ? 'bg-green-700 text-white' : 'bg-white border border-gray-200 text-gray-600'
            }`}
          >
            Day {i + 1} — {format(day, 'EEE MMM d')}
          </button>
        ))}
      </div>

      {/* Entries */}
      <div className="space-y-3">
        {dayPlans.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">No plans yet for this day</div>
        )}
        {dayPlans.map(entry => (
          <div key={entry.id} className="bg-white rounded-xl border border-amber-100 p-4 shadow-sm flex gap-3">
            <div className="w-20 flex-shrink-0">
              {entry.time_slot && (
                <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{entry.time_slot}</span>
              )}
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-800 text-sm">{entry.title}</p>
              {entry.location && <p className="text-xs text-gray-500 mt-0.5">📍 {entry.location}</p>}
              {entry.description && <p className="text-xs text-gray-500 mt-1 leading-relaxed">{entry.description}</p>}
            </div>
            <button onClick={() => deleteEntry(entry.id)} className="text-gray-300 hover:text-red-400 transition-colors flex-shrink-0">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Add form */}
      {showForm ? (
        <div className="bg-white rounded-2xl border border-amber-100 p-4 shadow-sm space-y-3">
          <div className="flex gap-3">
            <select
              value={newEntry.timeSlot}
              onChange={e => setNewEntry(n => ({ ...n, timeSlot: e.target.value }))}
              className="border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none"
            >
              {TIME_SLOTS.map(s => <option key={s}>{s}</option>)}
            </select>
            <input
              type="text"
              placeholder="Activity title *"
              value={newEntry.title}
              onChange={e => setNewEntry(n => ({ ...n, title: e.target.value }))}
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-600"
            />
          </div>
          <input
            type="text"
            placeholder="Location (optional)"
            value={newEntry.location}
            onChange={e => setNewEntry(n => ({ ...n, location: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-600"
          />
          <textarea
            placeholder="Notes (optional)"
            rows={2}
            value={newEntry.description}
            onChange={e => setNewEntry(n => ({ ...n, description: e.target.value }))}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-600 resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={addEntry}
              disabled={saving || !newEntry.title.trim()}
              className="flex-1 bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white py-2 rounded-lg text-sm font-medium"
            >
              {saving ? 'Saving…' : 'Add Activity'}
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-500 border border-gray-200 rounded-lg">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-green-200 rounded-2xl text-green-700 hover:bg-green-50 transition-colors text-sm"
        >
          <Plus className="w-4 h-4" /> Add Activity
        </button>
      )}
    </div>
  );
}

// ---------- Bot Tab ----------
function BotTab({ tripId, trip }: { tripId: string; trip: Trip }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Hi! I'm TripBot. Ask me about ${trip.destination} — restaurants, weather, things to do, packing tips, or anything else for your trip!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = { role: 'user', content: text };
    setMessages(m => [...m, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/bot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tripId, message: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages(m => [...m, { role: 'assistant', content: data.reply }]);
    } catch {
      setMessages(m => [...m, { role: 'assistant', content: "Sorry, I couldn't fetch a response. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-200px)]">
      {/* Quick prompts */}
      <div className="flex gap-2 overflow-x-auto pb-2 flex-shrink-0">
        {QUICK_PROMPTS.map(p => (
          <button
            key={p}
            onClick={() => sendMessage(p)}
            className="flex-shrink-0 text-xs bg-white border border-gray-200 text-gray-600 hover:border-green-400 hover:text-green-700 px-3 py-1.5 rounded-full transition-colors"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto py-3 space-y-1">
        {messages.map((m, i) => <BotMessage key={i} role={m.role} content={m.content} />)}
        {loading && (
          <div className="flex justify-start mb-3">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
              <span className="text-xs text-gray-400 mr-2">TripBot is thinking</span>
              <LoadingDots />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex-shrink-0 flex gap-2 pt-3 border-t border-gray-200">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
          placeholder="Ask TripBot anything…"
          disabled={loading}
          className="flex-1 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-green-600 disabled:opacity-50"
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={loading || !input.trim()}
          className="bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white p-2.5 rounded-xl transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
