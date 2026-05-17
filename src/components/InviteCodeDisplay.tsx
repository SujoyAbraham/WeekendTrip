'use client';
import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

export function InviteCodeDisplay({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center gap-3 bg-amber-50 border-2 border-amber-300 rounded-xl px-5 py-3">
      <span className="text-2xl font-bold tracking-[0.3em] text-green-800 font-mono">{code}</span>
      <button
        onClick={copy}
        className="ml-auto flex items-center gap-1.5 text-sm text-amber-700 hover:text-amber-900 transition-colors"
      >
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        {copied ? 'Copied!' : 'Copy'}
      </button>
    </div>
  );
}
