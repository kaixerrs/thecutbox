export const OWNER_COOKIE_NAME = 'cutbox_owner_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const DEFAULT_DEV_PIN = '000000';
const DEFAULT_DEV_SECRET = 'cutbox-local-session-signing-key-change-in-prod';

export function getConfiguredOwnerPin(): string {
  const configured = process.env.OWNER_PIN?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_DEV_PIN;
}

function getSessionSecret(): string {
  const secret = process.env.OWNER_SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  return DEFAULT_DEV_SECRET;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(hex.length / 2);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePbkdf2Hex(plain: string, saltBytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(plain),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  return toHex(new Uint8Array(bits));
}

export async function hashOwnerSecret(plain: string): Promise<string> {
  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);
  const hashHex = await derivePbkdf2Hex(plain, salt);
  return `v1:${toHex(salt)}:${hashHex}`;
}

export async function verifyOwnerSecret(plain: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'v1') return false;
  const [, saltHex, expectedHex] = parts;
  if (!saltHex || !expectedHex || saltHex.length % 2 !== 0) return false;
  const derivedHex = await derivePbkdf2Hex(plain, fromHex(saltHex));
  return timingSafeEqual(derivedHex, expectedHex);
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
