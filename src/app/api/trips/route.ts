import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query, queryOne } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

const createSchema = z.object({
  name: z.string().min(1).max(120),
  destination: z.string().min(1).max(200),
  startDate: z.string(),
  endDate: z.string(),
  description: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const participantId = req.headers.get('X-Participant-Id');
  const email = req.headers.get('X-Email');

  if (!participantId || !email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { name, destination, startDate, endDate, description } = createSchema.parse(body);

    // Generate unique invite code
    let inviteCode = generateInviteCode();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await queryOne('SELECT id FROM trips WHERE invite_code = ?', [inviteCode]);
      if (!existing) break;
      inviteCode = generateInviteCode();
      attempts++;
    }

    const tripId = uuidv4();

    await query(
      'INSERT INTO trips (id, name, destination, start_date, end_date, description, invite_code, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [tripId, name, destination, startDate, endDate, description || null, inviteCode, participantId]
    );

    // Add creator as organizer
    const newParticipantId = uuidv4();
    await query(
      "INSERT INTO participants (id, trip_id, name, email, role) VALUES (?, ?, ?, ?, 'organizer') ON DUPLICATE KEY UPDATE role = 'organizer'",
      [newParticipantId, tripId, email.split('@')[0], email]
    );

    return NextResponse.json({
      id: tripId,
      name,
      destination,
      startDate,
      endDate,
      description,
      inviteCode,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create trip';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
