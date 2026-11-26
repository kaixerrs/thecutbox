import { NextResponse, type NextRequest } from 'next/server';
import { OWNER_COOKIE_NAME, verifyOwnerSessionToken } from '@/lib/auth/ownerSession';

type HostRole = 'owner' | 'branch' | 'root';

function resolveHostRole(hostHeader: string | null): HostRole {
  if (!hostHeader) return 'root';
  const hostname = hostHeader.split(':')[0].toLowerCase();
  const firstLabel = hostname.split('.')[0];

  const ownerSub = (process.env.NEXT_PUBLIC_OWNER_SUBDOMAIN || 'owner').toLowerCase();
  const branchSub = (process.env.NEXT_PUBLIC_BRANCH_SUBDOMAIN || 'kiosk').toLowerCase();

  if (firstLabel === ownerSub) return 'owner';
  if (firstLabel === branchSub || firstLabel === 'cabang') return 'branch';
  return 'root';
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hostHeader = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const hostRole = resolveHostRole(hostHeader);

  // Portal Cabang: isolasi penuh hanya untuk Kiosk dan Mode Kapster.
  if (hostRole === 'branch') {
    if (pathname === '/') {
      return NextResponse.rewrite(new URL(`/kiosk${search}`, request.url));
    }
    if (pathname.startsWith('/owner') || pathname.startsWith('/setup')) {
      return NextResponse.redirect(new URL('/kiosk', request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/setup')) {
    return NextResponse.redirect(new URL('/owner/settings', request.url));
  }

  const isOwnerProtected = pathname.startsWith('/owner') && pathname !== '/owner/login';

  // Portal Owner: blokir halaman cabang, wajib sesi Owner.
  if (hostRole === 'owner') {
    if (pathname.startsWith('/kiosk') || pathname.startsWith('/barber')) {
      return NextResponse.redirect(new URL('/owner', request.url));
    }

    const token = request.cookies.get(OWNER_COOKIE_NAME)?.value;
    const isAuthenticated = await verifyOwnerSessionToken(token);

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

  // Root host: lindungi /owner dengan sesi Owner.
  const token = request.cookies.get(OWNER_COOKIE_NAME)?.value;
  const isAuthenticated = await verifyOwnerSessionToken(token);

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
