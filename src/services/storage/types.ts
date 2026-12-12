import type {
  AppState,
  CineMusicaData,
  LaboresData,
  LibrosData,
  MomentosData,
} from '../../types/universe';

export interface ModuleStore<T> {
  load(): Promise<T>;
  save(data: T): Promise<void>;
}

export interface ParsedBackup {
  data: AppState;
  labores: LaboresData | null;
  libros: LibrosData | null;
  cineMusica: CineMusicaData | null;
  momentos: MomentosData | null;
}

export interface UniverseRepository {
  readonly mode: 'local' | 'supabase';
  loadState(): AppState;
  saveState(state: AppState, onQuotaError?: () => void): void;
  laboresStore: ModuleStore<LaboresData>;
  librosStore: ModuleStore<LibrosData>;
  cineMusicaStore: ModuleStore<CineMusicaData>;
  momentosStore: ModuleStore<MomentosData>;
  exportBackup(
    state: AppState,
    labores?: LaboresData | null,
    libros?: LibrosData | null,
    cineMusica?: CineMusicaData | null,
    momentos?: MomentosData | null
  ): string;
  parseBackup(txt: string): ParsedBackup;
  verifyBackup(
    state: AppState,
    labores?: LaboresData | null,
    libros?: LibrosData | null,
    cineMusica?: CineMusicaData | null,
    momentos?: MomentosData | null
  ): boolean;
}
