import type {
  AppState,
  CineMusicaData,
  LaboresData,
  LibrosData,
  MomentosData,
} from '../../types/universe';
import type { ModuleStore, UniverseRepository } from './types';
import { LocalRepository } from './localRepository';

/**
 * Adaptador preparado para conectar Supabase en el futuro sin modificar la UI ni la lógica de negocio.
 *
 * Pasos para activarlo más adelante:
 * 1. Instalar `@supabase/supabase-js` y configurar `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.
 * 2. Crear las tablas en Supabase (esquema sugerido abajo):
 *    - `user_universe_state` (user_id uuid PK, schema_version int, state_json jsonb, updated_at timestamptz)
 *    - `labores_projects` (id uuid PK, user_id uuid, data jsonb, updated_at timestamptz) o `labores_meta`
 *    - `libros_items` (id uuid PK, user_id uuid, data jsonb, updated_at timestamptz) o `libros_meta`
 *    - `cine_musica_items` (id uuid PK, user_id uuid, kind text, data jsonb, updated_at timestamptz)
 *    - `momentos_items` (id uuid PK, user_id uuid, data jsonb, updated_at timestamptz)
 *    - `storage` buckets para fotos de `labores`, portadas de `libros`, pósters/portadas de `cine_musica` y fotos de `momentos` (opcional, o base64/URL).
 * 3. Habilitar Row Level Security (RLS) por `auth.uid() = user_id`.
 * 4. Implementar `pullFromSupabase()` / `pushToSupabase()` manteniendo respaldo local offline-first.
 */
export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export class SupabaseRepository implements UniverseRepository {
  readonly mode = 'supabase' as const;
  private readonly fallback = new LocalRepository();
  private readonly config: SupabaseConfig;

  readonly laboresStore: ModuleStore<LaboresData>;
  readonly librosStore: ModuleStore<LibrosData>;
  readonly cineMusicaStore: ModuleStore<CineMusicaData>;
  readonly momentosStore: ModuleStore<MomentosData>;

  constructor(config: SupabaseConfig) {
    this.config = config;
    // Offline-first: lee/escribe primero en local y sincroniza en segundo plano cuando el cliente esté conectado.
    this.laboresStore = {
      load: () => this.fallback.laboresStore.load(),
      save: async (data) => {
        await this.fallback.laboresStore.save(data);
        // Hook futuro: await supabase.from('user_labores').upsert(...)
      },
    };
    this.librosStore = {
      load: () => this.fallback.librosStore.load(),
      save: async (data) => {
        await this.fallback.librosStore.save(data);
        // Hook futuro: await supabase.from('user_libros').upsert(...)
      },
    };
    this.cineMusicaStore = {
      load: () => this.fallback.cineMusicaStore.load(),
      save: async (data) => {
        await this.fallback.cineMusicaStore.save(data);
        // Hook futuro: await supabase.from('user_cine_musica').upsert(...)
      },
    };
    this.momentosStore = {
      load: () => this.fallback.momentosStore.load(),
      save: async (data) => {
        await this.fallback.momentosStore.save(data);
        // Hook futuro: await supabase.from('user_momentos').upsert(...)
      },
    };
  }

  getConfig(): SupabaseConfig {
    return this.config;
  }

  loadState(): AppState {
    return this.fallback.loadState();
  }

  saveState(state: AppState, onQuotaError?: () => void): void {
    this.fallback.saveState(state, onQuotaError);
    // Hook futuro: debounce push de `state` a tabla `user_universe_state` en Supabase.
  }

  exportBackup(
    state: AppState,
    labores?: LaboresData | null,
    libros?: LibrosData | null,
    cineMusica?: CineMusicaData | null,
    momentos?: MomentosData | null
  ): string {
    return this.fallback.exportBackup(state, labores, libros, cineMusica, momentos);
  }

  parseBackup(txt: string) {
    return this.fallback.parseBackup(txt);
  }

  verifyBackup(
    state: AppState,
    labores?: LaboresData | null,
    libros?: LibrosData | null,
    cineMusica?: CineMusicaData | null,
    momentos?: MomentosData | null
  ): boolean {
    return this.fallback.verifyBackup(state, labores, libros, cineMusica, momentos);
  }
}
