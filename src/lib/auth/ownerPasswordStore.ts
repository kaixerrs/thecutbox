import { createClient } from '@supabase/supabase-js';
import {
  getConfiguredOwnerPin,
  hashOwnerSecret,
  verifyOwnerSecret,
} from '@/lib/auth/ownerSession';

const OWNER_PASSWORD_KEY = 'owner_password_hash';
let memoryFallbackHash: string | null = null;

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key || !url.startsWith('http')) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function verifyCurrentOwnerPassword(input: string): Promise<boolean> {
  const db = getServerSupabase();
  if (db) {
    const { data, error } = await db
      .from('app_settings')
      .select('value')
      .eq('key', OWNER_PASSWORD_KEY)
      .maybeSingle();

    if (!error && data?.value) {
      return verifyOwnerSecret(input, data.value);
    }
  } else if (memoryFallbackHash) {
    return verifyOwnerSecret(input, memoryFallbackHash);
  }

  return input === getConfiguredOwnerPin();
}

export async function updateOwnerPassword(newPassword: string): Promise<void> {
  const hashed = await hashOwnerSecret(newPassword);
  const db = getServerSupabase();

  if (!db) {
    memoryFallbackHash = hashed;
    return;
  }

  const { error } = await db.from('app_settings').upsert(
    {
      key: OWNER_PASSWORD_KEY,
      value: hashed,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  );

  if (error) {
    throw new Error('Gagal menyimpan password baru. Silakan coba lagi.');
  }
}
