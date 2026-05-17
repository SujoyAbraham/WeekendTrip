import Link from 'next/link';
import { MapPin, CheckSquare, Calendar, Bot } from 'lucide-react';

export default function Home() {
  return (
    <main className="min-h-screen bg-[#fdf8f0]">
      {/* Hero */}
      <div className="bg-green-800 text-white">
        <div className="max-w-4xl mx-auto px-6 py-20 text-center">
          <h1
            className="text-5xl md:text-6xl font-bold mb-4"
            style={{ fontFamily: 'var(--font-playfair, serif)' }}
          >
            WeekendTrip
          </h1>
          <p className="text-xl text-green-200 mb-10">Plan your next adventure, together.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/create"
              className="bg-amber-500 hover:bg-amber-400 text-white font-semibold px-8 py-3 rounded-xl transition-colors text-lg"
            >
              Create a Trip
            </Link>
            <Link
              href="/join"
              className="bg-white/10 hover:bg-white/20 text-white font-semibold px-8 py-3 rounded-xl transition-colors text-lg border border-white/30"
            >
              Join a Trip
            </Link>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-4xl mx-auto px-6 py-16">
        <h2
          className="text-3xl font-bold text-green-800 text-center mb-10"
          style={{ fontFamily: 'var(--font-playfair, serif)' }}
        >
          Everything your crew needs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: <CheckSquare className="w-7 h-7 text-amber-500" />,
              title: 'Packing List',
              desc: 'Assign who brings what. Check items off as you pack. No more double-packing.',
            },
            {
              icon: <Calendar className="w-7 h-7 text-amber-500" />,
              title: 'Itinerary',
              desc: 'Plan each day together. Add activities, locations, and time slots.',
            },
            {
              icon: <Bot className="w-7 h-7 text-amber-500" />,
              title: 'Trip Bot',
              desc: 'Ask TripBot anything — restaurants, weather, activities. Powered by AI.',
            },
          ].map(f => (
            <div key={f.title} className="bg-white rounded-2xl p-6 shadow-sm border border-amber-100">
              <div className="mb-3">{f.icon}</div>
              <h3 className="font-semibold text-green-800 text-lg mb-2">{f.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <p className="text-gray-500 text-sm">
            Already have a trip code?{' '}
            <Link href="/join" className="text-green-700 font-medium underline">
              Join here
            </Link>
          </p>
        </div>
      </div>

      <footer className="text-center py-8 text-gray-400 text-xs">
        <div className="flex items-center justify-center gap-1">
          <MapPin className="w-3 h-3" /> WeekendTrip — adventures made easy
        </div>
      </footer>
    </main>
  );
}
