import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  OWNER_COOKIE_NAME,
  createOwnerSessionToken,
  verifyOwnerSessionToken,
} from '@/lib/auth/ownerSession';
import {
  updateOwnerPassword,
  verifyCurrentOwnerPassword,
} from '@/lib/auth/ownerPasswordStore';

const loginSchema = z.object({
  password: z.string().trim().min(4, 'Masukin password atau PIN minimal 4 karakter ya.').max(64).optional(),
  pin: z.string().trim().min(4, 'Masukin password atau PIN minimal 4 karakter ya.').max(64).optional(),
  verifyOnly: z.boolean().optional(),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().trim().min(1, 'Masukin password yang sekarang dulu.').max(64),
    newPassword: z.string().trim().min(4, 'Password baru minimal 4 karakter ya.').max(64),
    confirmPassword: z.string().trim().min(4, 'Ulangi password barunya dulu.').max(64),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Password barunya nggak sama, coba cek lagi.',
    path: ['confirmPassword'],
  });

function getCookieOptions(request: NextRequest, maxAge: number) {
  const isHttps =
    request.nextUrl.protocol === 'https:' ||
    request.headers.get('x-forwarded-proto') === 'https';
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps,
    path: '/',
    maxAge,
  };
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(OWNER_COOKIE_NAME)?.value;
  const authenticated = await verifyOwnerSessionToken(token);
  return NextResponse.json({ authenticated });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format datanya nggak valid.' }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  const candidate = parsed.success ? (parsed.data.password ?? parsed.data.pin ?? '') : '';
  if (!parsed.success || !candidate) {
    return NextResponse.json(
      { error: parsed.success ? 'Masukin password atau PIN Owner dulu.' : parsed.error.issues[0]?.message ?? 'Isiannya belum pas.' },
      { status: 400 },
    );
  }

  const valid = await verifyCurrentOwnerPassword(candidate);
  if (!valid) {
    return NextResponse.json({ error: 'Password atau PIN salah.' }, { status: 401 });
  }

  if (parsed.data.verifyOnly) {
    return NextResponse.json({ ok: true });
  }

  const token = await createOwnerSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_COOKIE_NAME, token, getCookieOptions(request, 12 * 60 * 60));
  return response;
}

export async function PUT(request: NextRequest) {
  const token = request.cookies.get(OWNER_COOKIE_NAME)?.value;
  const authenticated = await verifyOwnerSessionToken(token);
  if (!authenticated) {
    return NextResponse.json({ error: 'Sesi login udah habis, masuk lagi ya.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format datanya nggak valid.' }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Cek lagi isian passwordnya.' },
      { status: 400 },
    );
  }

  const validCurrent = await verifyCurrentOwnerPassword(parsed.data.currentPassword);
  if (!validCurrent) {
    return NextResponse.json({ error: 'Password sekarang salah.' }, { status: 401 });
  }

  try {
    await updateOwnerPassword(parsed.data.newPassword);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memperbarui password.' },
      { status: 500 },
    );
  }

  const nextToken = await createOwnerSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_COOKIE_NAME, nextToken, getCookieOptions(request, 12 * 60 * 60));
  return response;
}

export async function DELETE(request: NextRequest) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_COOKIE_NAME, '', getCookieOptions(request, 0));
  return response;
}
