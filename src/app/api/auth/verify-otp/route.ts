import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { hashCode } from '@/lib/auth';
import { query, queryOne } from '@/lib/db';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

const schema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  name: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, code, name } = schema.parse(body);

    const codeHash = hashCode(code);

    const otpRow = await queryOne<{ id: string; trip_id: string | null; purpose: string }>(
      "SELECT id, trip_id, purpose FROM otp_codes WHERE email = ? AND code = ? AND used = 0 AND expires_at > NOW() LIMIT 1",
      [email, codeHash]
    );

    if (!otpRow) {
      return NextResponse.json({ error: 'Invalid or expired code' }, { status: 401 });
    }

    // Mark used
    await query('UPDATE otp_codes SET used = 1 WHERE id = ?', [otpRow.id]);

    const tripId = otpRow.trip_id;
    if (!tripId) {
      return NextResponse.json({ error: 'No trip associated with this code' }, { status: 400 });
    }

    // Upsert participant
    const existing = await queryOne<{ id: string; name: string; role: string }>(
      'SELECT id, name, role FROM participants WHERE trip_id = ? AND email = ?',
      [tripId, email]
    );

    let participantId: string;
    let participantName: string;
    let role: string;

    if (existing) {
      participantId = existing.id;
      participantName = existing.name;
      role = existing.role;
    } else {
      participantId = uuidv4();
      participantName = name || email.split('@')[0];
      role = 'member';
      await query(
        'INSERT INTO participants (id, trip_id, name, email, role) VALUES (?, ?, ?, ?, ?)',
        [participantId, tripId, participantName, email, role]
      );
    }

    const trip = await queryOne<{ id: string; name: string; destination: string }>(
      'SELECT id, name, destination FROM trips WHERE id = ?',
      [tripId]
    );

    // Create JWT session
    const jti = uuidv4();
    const secret = process.env.JWT_SECRET!;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const token = jwt.sign(
      { jti, sub: participantId, tripId, email },
      secret,
      { expiresIn: '7d' }
    );

    await query(
      'INSERT INTO sessions (jti, participant_id, trip_id, expires_at) VALUES (?, ?, ?, ?)',
      [jti, participantId, tripId, expiresAt]
    );

    const res = NextResponse.json({
      success: true,
      participant: { id: participantId, name: participantName, email, role },
      trip,
    });

    res.cookies.set('wt_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
      path: '/',
    });

    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Verification failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
