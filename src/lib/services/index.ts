import type { DataMode } from '@/types/cutbox';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { DemoCutboxRepository } from '@/lib/services/demoRepository';
import type { CutboxRepository } from '@/lib/services/repository';
import { SupabaseCutboxRepository } from '@/lib/services/supabaseRepository';

const demoRepo = new DemoCutboxRepository();
const supabaseRepo = new SupabaseCutboxRepository();

export function getActiveDataMode(): DataMode {
  return isSupabaseConfigured() ? 'supabase' : 'preview';
}

export function getCutboxRepository(): CutboxRepository {
  return isSupabaseConfigured() ? supabaseRepo : demoRepo;
}
