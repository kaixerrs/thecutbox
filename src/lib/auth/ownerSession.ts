export const OWNER_COOKIE_NAME = 'cutbox_owner_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const DEFAULT_DEV_PIN = '000000';
const DEFAULT_DEV_SECRET = 'cutbox-local-preview-session-secret-change-me';

export function getConfiguredOwnerPin(): string {
  const configured = process.env.OWNER_PIN?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_DEV_PIN;
}

export function isUsingDefaultOwnerPin(): boolean {
  const configured = process.env.OWNER_PIN?.trim();
  return !configured || configured === DEFAULT_DEV_PIN;
}

function getSessionSecret(): string {
  const secret = process.env.OWNER_SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  return `${DEFAULT_DEV_SECRET}:${getConfiguredOwnerPin()}`;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function signPayload(payloadB64: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(getSessionSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  return toBase64Url(new Uint8Array(sig));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function createOwnerSessionToken(): Promise<string> {
  const exp = Date.now() + SESSION_TTL_MS;
  const payloadBytes = new TextEncoder().encode(JSON.stringify({ role: 'owner', exp }));
  const payloadB64 = toBase64Url(payloadBytes);
  const sigB64 = await signPayload(payloadB64);
  return `${payloadB64}.${sigB64}`;
}

export async function verifyOwnerSessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payloadB64, sigB64] = parts;
  const expectedSig = await signPayload(payloadB64);
  if (!timingSafeEqual(sigB64, expectedSig)) return false;

  try {
    const padded = payloadB64.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(padded);
    const parsed = JSON.parse(json) as { role?: string; exp?: number };
    if (parsed.role !== 'owner' || typeof parsed.exp !== 'number') return false;
    return parsed.exp > Date.now();
  } catch {
    return false;
  }
}
