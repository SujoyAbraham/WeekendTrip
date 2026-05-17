import { NextRequest, NextResponse } from 'next/server';
import { query, queryOne } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ tripId: string }> }
) {
  const { tripId } = await params;

  const trip = await queryOne(
    'SELECT id, name, destination, start_date, end_date, description, invite_code, created_at FROM trips WHERE id = ?',
    [tripId]
  );

  if (!trip) {
    return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
  }

  const participants = await query(
    'SELECT id, name, email, role, joined_at FROM participants WHERE trip_id = ? ORDER BY joined_at ASC',
    [tripId]
  );

  return NextResponse.json({ trip, participants });
}
