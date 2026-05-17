import crypto from 'crypto';
import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { query, queryOne } from './db';

export function generateOTP(): string {
  return crypto.randomInt(100000, 999999).toString();
}

export function hashCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export async function sendOTPEmail(to: string, code: string, tripName?: string): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });

  const context = tripName ? `for <strong>${tripName}</strong>` : '';

  await transporter.sendMail({
    from: `"WeekendTrip" <${process.env.GMAIL_USER}>`,
    to,
    subject: `Your WeekendTrip login code: ${code}`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; background: #fdf8f0; border-radius: 12px;">
        <h2 style="color: #1a3d2b; margin-bottom: 8px;">WeekendTrip</h2>
        <p style="color: #555; margin-bottom: 24px;">Your login code ${context}:</p>
        <div style="font-size: 40px; font-weight: bold; letter-spacing: 12px; color: #1a3d2b; background: #fff; border-radius: 8px; padding: 20px; text-align: center;">
          ${code}
        </div>
        <p style="color: #888; margin-top: 24px; font-size: 14px;">This code expires in <strong>10 minutes</strong> and can only be used once.</p>
        <p style="color: #aaa; font-size: 12px; margin-top: 16px;">If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}

export interface SessionPayload {
  jti: string;
  sub: string;
  tripId: string;
  email: string;
  exp: number;
}

export async function createSession(
  participantId: string,
  tripId: string,
  email: string,
  cookieCallback: (token: string) => void
): Promise<string> {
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

  cookieCallback(token);
  return token;
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const secret = process.env.JWT_SECRET!;
    const payload = jwt.verify(token, secret) as SessionPayload;

    const session = await queryOne(
      'SELECT id FROM sessions WHERE jti = ? AND expires_at > NOW()',
      [payload.jti]
    );

    if (!session) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function revokeSession(jti: string): Promise<void> {
  await query('DELETE FROM sessions WHERE jti = ?', [jti]);
}

export async function checkOTPRateLimit(email: string): Promise<void> {
  const rows = await query<{ cnt: number }>(
    "SELECT COUNT(*) as cnt FROM otp_codes WHERE email = ? AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)",
    [email]
  );
  if (rows[0]?.cnt >= 3) {
    throw new Error('Too many OTP requests. Please wait 15 minutes.');
  }
}
