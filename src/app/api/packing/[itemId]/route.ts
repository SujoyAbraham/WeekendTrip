import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const { itemId } = await params;
  const body = await req.json();
  const fields: string[] = [];
  const values: unknown[] = [];

  if (body.name !== undefined) { fields.push('name = ?'); values.push(body.name); }
  if (body.category !== undefined) { fields.push('category = ?'); values.push(body.category); }
  if (body.quantity !== undefined) { fields.push('quantity = ?'); values.push(body.quantity); }
  if (body.assignedTo !== undefined) { fields.push('assigned_to = ?'); values.push(body.assignedTo || null); }
  if (body.isPacked !== undefined) { fields.push('is_packed = ?'); values.push(body.isPacked ? 1 : 0); }

  if (fields.length === 0) return NextResponse.json({ error: 'No fields to update' }, { status: 400 });

  values.push(itemId);
  await query(`UPDATE packing_items SET ${fields.join(', ')} WHERE id = ?`, values);

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  const { itemId } = await params;
  await query('DELETE FROM packing_items WHERE id = ?', [itemId]);
  return NextResponse.json({ success: true });
}
