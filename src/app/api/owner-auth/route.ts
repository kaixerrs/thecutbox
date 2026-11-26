import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  OWNER_COOKIE_NAME,
  createOwnerSessionToken,
  getConfiguredOwnerPin,
  isUsingDefaultOwnerPin,
  verifyOwnerSessionToken,
} from '@/lib/auth/ownerSession';

const loginSchema = z.object({
  pin: z.string().trim().min(4, 'Masukkan PIN Owner.').max(24),
  verifyOnly: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const token = request.cookies.get(OWNER_COOKIE_NAME)?.value;
  const authenticated = await verifyOwnerSessionToken(token);
  return NextResponse.json({
    authenticated,
    usingDefaultPin: isUsingDefaultOwnerPin(),
  });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format permintaan tidak valid.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'PIN wajib diisi.' },
      { status: 400 },
    );
  }

  if (parsed.data.pin !== getConfiguredOwnerPin()) {
    return NextResponse.json({ error: 'PIN Owner salah.' }, { status: 401 });
  }

  if (parsed.data.verifyOnly) {
    return NextResponse.json({ ok: true });
  }

  const isHttps =
    request.nextUrl.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https';

  const token = await createOwnerSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 12 * 60 * 60,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  const isHttps =
    request.nextUrl.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https';

  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 0,
  });
  return response;
}
