'use client';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen bg-[#fdf8f0] flex items-center justify-center text-center px-4">
      <div>
        <p className="text-6xl mb-4">⚠️</p>
        <h1 className="text-2xl font-bold text-green-800 mb-2" style={{ fontFamily: 'var(--font-playfair, serif)' }}>
          Something went wrong
        </h1>
        <p className="text-gray-500 mb-6">An unexpected error occurred.</p>
        <button
          onClick={reset}
          className="bg-green-700 hover:bg-green-800 text-white px-6 py-2.5 rounded-xl font-medium transition-colors"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
