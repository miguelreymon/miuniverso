import { LocalRepository } from './localRepository';
import { SupabaseRepository } from './supabaseRepository';
import type { UniverseRepository } from './types';

export type { ModuleStore, ParsedBackup, UniverseRepository } from './types';
export {
  STORAGE_KEY,
  SCHEMA_VERSION,
  createDefaultState,
  createEmptyCineMusica,
  createEmptyLabores,
  createEmptyLibros,
  createEmptyMomentos,
  migrateState,
  canon,
} from './migration';

export function createUniverseRepository(): UniverseRepository {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (supabaseUrl && supabaseAnonKey) {
    return new SupabaseRepository({ url: supabaseUrl, anonKey: supabaseAnonKey });
  }

  return new LocalRepository();
}

export const universeRepository: UniverseRepository = createUniverseRepository();
