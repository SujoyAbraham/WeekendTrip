import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query } from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest) {
  const tripId = req.nextUrl.searchParams.get('tripId');
  if (!tripId) return NextResponse.json({ error: 'tripId required' }, { status: 400 });

  const items = await query(
    `SELECT pi.id, pi.name, pi.category, pi.quantity, pi.assigned_to, pi.is_packed,
            pi.added_by, pi.created_at, p.name as assigned_name
     FROM packing_items pi
     LEFT JOIN participants p ON pi.assigned_to = p.id
     WHERE pi.trip_id = ?
     ORDER BY pi.category, pi.created_at ASC`,
    [tripId]
  );

  return NextResponse.json(items);
}

const createSchema = z.object({
  tripId: z.string(),
  name: z.string().min(1).max(200),
  category: z.string().default('General'),
  quantity: z.number().int().min(1).default(1),
  assignedTo: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const participantId = req.headers.get('X-Participant-Id');
  if (!participantId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { tripId, name, category, quantity, assignedTo } = createSchema.parse(body);
    const id = uuidv4();

    await query(
      'INSERT INTO packing_items (id, trip_id, name, category, quantity, assigned_to, added_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, tripId, name, category, quantity, assignedTo || null, participantId]
    );

    return NextResponse.json({ id, tripId, name, category, quantity, assignedTo, isPacked: false });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed' }, { status: 400 });
  }
}
