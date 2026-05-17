import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const PUBLIC_PATHS = ['/', '/login', '/join', '/create', '/api/auth', '/api/trips/init', '/api/trips/by-invite'];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isPublic = PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'));
  if (isPublic) return NextResponse.next();

  const isApiProtected =
    pathname.startsWith('/api/trips') ||
    pathname.startsWith('/api/packing') ||
    pathname.startsWith('/api/itinerary') ||
    pathname.startsWith('/api/bot');

  const isDashboard = pathname.startsWith('/dashboard');

  if (!isApiProtected && !isDashboard) return NextResponse.next();

  const token = req.cookies.get('wt_session')?.value;

  if (!token) {
    if (isApiProtected) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/login', req.url));
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
    const { payload } = await jwtVerify(token, secret);

    const res = NextResponse.next();
    res.headers.set('X-Participant-Id', payload.sub as string);
    res.headers.set('X-Trip-Id', payload.tripId as string);
    res.headers.set('X-Email', payload.email as string);
    return res;
  } catch {
    if (isApiProtected) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const res = NextResponse.redirect(new URL('/login', req.url));
    res.cookies.delete('wt_session');
    return res;
  }
}

export const config = {
  matcher: ['/dashboard/:path*', '/api/trips/:path*', '/api/packing/:path*', '/api/itinerary/:path*', '/api/bot/:path*'],
};
