import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { query, queryOne } from '@/lib/db';
import { generateOTP, hashCode, sendOTPEmail, checkOTPRateLimit } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

const schema = z.object({
  name: z.string().min(1).max(120),
  destination: z.string().min(1).max(200),
  startDate: z.string(),
  endDate: z.string(),
  description: z.string().optional(),
  organizerName: z.string().min(1).max(80),
  organizerEmail: z.string().email(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, destination, startDate, endDate, description, organizerName, organizerEmail } = schema.parse(body);

    await checkOTPRateLimit(organizerEmail);

    // Generate unique invite code
    let inviteCode = generateInviteCode();
    for (let i = 0; i < 10; i++) {
      const existing = await queryOne('SELECT id FROM trips WHERE invite_code = ?', [inviteCode]);
      if (!existing) break;
      inviteCode = generateInviteCode();
    }

    const tripId = uuidv4();
    const organizerId = uuidv4();

    // Create trip
    await query(
      'INSERT INTO trips (id, name, destination, start_date, end_date, description, invite_code, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [tripId, name, destination, startDate, endDate, description || null, inviteCode, organizerId]
    );

    // Create organizer participant
    await query(
      "INSERT INTO participants (id, trip_id, name, email, role) VALUES (?, ?, ?, ?, 'organizer')",
      [organizerId, tripId, organizerName, organizerEmail]
    );

    // Invalidate old unused OTPs for this email
    await query(
      "UPDATE otp_codes SET used = 1 WHERE email = ? AND used = 0 AND expires_at > NOW()",
      [organizerEmail]
    );

    // Send OTP linked to this trip
    const code = generateOTP();
    const codeHash = hashCode(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await query(
      "INSERT INTO otp_codes (email, code, trip_id, purpose, expires_at) VALUES (?, ?, ?, 'login', ?)",
      [organizerEmail, codeHash, tripId, expiresAt]
    );

    await sendOTPEmail(organizerEmail, code, name);

    return NextResponse.json({ tripId, name, inviteCode });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create trip';
    const status = message.includes('Too many') ? 429 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
