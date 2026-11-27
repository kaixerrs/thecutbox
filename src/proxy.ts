import { NextResponse, type NextRequest } from 'next/server';
import { OWNER_COOKIE_NAME, verifyOwnerSessionToken } from '@/lib/auth/ownerSession';

type HostRole = 'owner' | 'branch';

function resolveHostRole(hostHeader: string | null): HostRole {
  if (!hostHeader) return 'branch';
  const hostname = hostHeader.split(':')[0].toLowerCase();
  const firstLabel = hostname.split('.')[0];
  const ownerSub = (process.env.NEXT_PUBLIC_OWNER_SUBDOMAIN || 'owner').toLowerCase();

  return firstLabel === ownerSub ? 'owner' : 'branch';
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hostHeader = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const hostRole = resolveHostRole(hostHeader);

  // Domain utama (Kiosk & Kapster): isolasi penuh tanpa akses halaman Owner.
  if (hostRole === 'branch') {
    if (pathname === '/') {
      return NextResponse.rewrite(new URL(`/kiosk${search}`, request.url));
    }
    if (pathname === '/kiosk') {
      return NextResponse.redirect(new URL(`/${search}`, request.url));
    }
    if (pathname.startsWith('/owner') || pathname.startsWith('/setup')) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // Portal Owner: blokir halaman cabang, wajib sesi Owner.
  if (pathname.startsWith('/kiosk') || pathname.startsWith('/barber')) {
    return NextResponse.redirect(new URL('/owner', request.url));
  }

  if (pathname.startsWith('/setup')) {
    return NextResponse.redirect(new URL('/owner/settings', request.url));
  }

  const token = request.cookies.get(OWNER_COOKIE_NAME)?.value;
  const isAuthenticated = await verifyOwnerSessionToken(token);
  const isOwnerProtected = pathname.startsWith('/owner') && pathname !== '/owner/login';

  if (pathname === '/') {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL('/owner/login', request.url));
    }
    return NextResponse.rewrite(new URL(`/owner${search}`, request.url));
  }

  if (pathname === '/owner/login' && isAuthenticated) {
    return NextResponse.redirect(new URL('/owner', request.url));
  }

  if (isOwnerProtected && !isAuthenticated) {
    return NextResponse.redirect(new URL('/owner/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api/owner-auth|_next/static|_next/image|favicon.ico|manifest.json|icon.svg).*)',
  ],
};
