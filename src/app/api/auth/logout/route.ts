import { NextRequest, NextResponse } from 'next/server';
import { verifySession, revokeSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const token = req.cookies.get('wt_session')?.value;

  if (token) {
    const payload = await verifySession(token);
    if (payload) {
      await revokeSession(payload.jti);
    }
  }

  const res = NextResponse.json({ success: true });
  res.cookies.delete('wt_session');
  return res;
}
