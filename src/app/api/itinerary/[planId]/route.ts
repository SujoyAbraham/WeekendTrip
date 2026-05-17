import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ planId: string }> }
) {
  const { planId } = await params;
  const participantId = req.headers.get('X-Participant-Id');
  const body = await req.json();

  const fields: string[] = [];
  const values: unknown[] = [];

  if (body.title !== undefined) { fields.push('title = ?'); values.push(body.title); }
  if (body.description !== undefined) { fields.push('description = ?'); values.push(body.description); }
  if (body.location !== undefined) { fields.push('location = ?'); values.push(body.location); }
  if (body.timeSlot !== undefined) { fields.push('time_slot = ?'); values.push(body.timeSlot); }
  if (participantId) { fields.push('updated_by = ?'); values.push(participantId); }

  if (fields.length === 0) return NextResponse.json({ error: 'No fields to update' }, { status: 400 });

  values.push(planId);
  await query(`UPDATE daily_plans SET ${fields.join(', ')} WHERE id = ?`, values);

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ planId: string }> }
) {
  const { planId } = await params;
  await query('DELETE FROM daily_plans WHERE id = ?', [planId]);
  return NextResponse.json({ success: true });
}
