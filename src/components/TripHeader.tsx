'use client';
import { MapPin, Calendar } from 'lucide-react';
import { ParticipantAvatar } from './ParticipantAvatar';
import { InviteCodeDisplay } from './InviteCodeDisplay';
import { useState } from 'react';

interface Participant {
  id: string;
  name: string;
  role: string;
}

interface TripHeaderProps {
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  inviteCode: string;
  participants: Participant[];
}

export function TripHeader({ name, destination, startDate, endDate, inviteCode, participants }: TripHeaderProps) {
  const [showInvite, setShowInvite] = useState(false);

  return (
    <div className="bg-green-800 text-white px-6 py-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Playfair Display, serif' }}>{name}</h1>
            <div className="flex items-center gap-4 mt-1 text-green-200 text-sm">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{destination}</span>
              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{startDate} → {endDate}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="flex -space-x-2">
              {participants.slice(0, 5).map(p => (
                <div key={p.id} title={p.name} className="ring-2 ring-green-800 rounded-full">
                  <ParticipantAvatar name={p.name} size="sm" />
                </div>
              ))}
              {participants.length > 5 && (
                <div className="w-7 h-7 bg-green-600 rounded-full ring-2 ring-green-800 flex items-center justify-center text-xs text-white">
                  +{participants.length - 5}
                </div>
              )}
            </div>
            <button
              onClick={() => setShowInvite(v => !v)}
              className="text-xs bg-amber-500 hover:bg-amber-400 text-white px-3 py-1.5 rounded-lg transition-colors"
            >
              Share
            </button>
          </div>
        </div>
        {showInvite && (
          <div className="mt-3 max-w-xs">
            <p className="text-green-200 text-xs mb-1.5">Share this code with your crew:</p>
            <InviteCodeDisplay code={inviteCode} />
          </div>
        )}
      </div>
    </div>
  );
}
