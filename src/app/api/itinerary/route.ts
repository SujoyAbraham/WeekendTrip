import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const tripId = req.nextUrl.searchParams.get('tripId');
  if (!tripId) return NextResponse.json({ error: 'tripId required' }, { status: 400 });

  const plans = await query(
    `SELECT dp.id, dp.plan_date, dp.time_slot, dp.title, dp.description, dp.location,
            dp.updated_by, dp.created_at, p.name as updated_by_name
     FROM daily_plans dp
     LEFT JOIN participants p ON dp.updated_by = p.id
     WHERE dp.trip_id = ?
     ORDER BY dp.plan_date ASC, dp.time_slot ASC`,
    [tripId]
  );

  return NextResponse.json(plans);
}

const createSchema = z.object({
  tripId: z.string(),
  planDate: z.string(),
  timeSlot: z.string().optional(),
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  location: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const participantId = req.headers.get('X-Participant-Id');
  if (!participantId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { tripId, planDate, timeSlot, title, description, location } = createSchema.parse(body);
    const id = uuidv4();

    await query(
      'INSERT INTO daily_plans (id, trip_id, plan_date, time_slot, title, description, location, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, tripId, planDate, timeSlot || null, title, description || null, location || null, participantId]
    );

    return NextResponse.json({ id, tripId, planDate, timeSlot, title, description, location });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed' }, { status: 400 });
  }
}
