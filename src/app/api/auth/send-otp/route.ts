import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateOTP, hashCode, sendOTPEmail, checkOTPRateLimit } from '@/lib/auth';
import { query, queryOne } from '@/lib/db';

const schema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  tripInviteCode: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, name: _name, tripInviteCode } = schema.parse(body);

    await checkOTPRateLimit(email);

    let tripId: string | null = null;
    let tripName: string | undefined;

    if (tripInviteCode) {
      const trip = await queryOne<{ id: string; name: string }>(
        'SELECT id, name FROM trips WHERE invite_code = ?',
        [tripInviteCode.toUpperCase()]
      );
      if (trip) {
        tripId = trip.id;
        tripName = trip.name;
      }
    }

    // Invalidate old unused codes for this email
    await query(
      "UPDATE otp_codes SET used = 1 WHERE email = ? AND used = 0 AND expires_at > NOW()",
      [email]
    );

    const code = generateOTP();
    const codeHash = hashCode(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await query(
      'INSERT INTO otp_codes (email, code, trip_id, purpose, expires_at) VALUES (?, ?, ?, ?, ?)',
      [email, codeHash, tripId, tripInviteCode ? 'join' : 'login', expiresAt]
    );

    await sendOTPEmail(email, code, tripName);

    return NextResponse.json({ success: true, message: 'Code sent' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send OTP';
    const status = message.includes('Too many') ? 429 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
