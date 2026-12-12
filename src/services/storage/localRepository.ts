import type {
  AppState,
  CineMusicaData,
  LaboresData,
  LibrosData,
  MomentosData,
} from '../../types/universe';
import type { ModuleStore, UniverseRepository } from './types';
import {
  STORAGE_KEY,
  buildBackupJson,
  canon,
  createDefaultState,
  createEmptyCineMusica,
  createEmptyLabores,
  createEmptyLibros,
  createEmptyMomentos,
  migrateState,
  parseBackupText,
} from './migration';

function safeReadFallback<T>(key: string): T | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteFallback<T>(key: string, data: T): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function makeIndexedDbStore<T>(
  dbName: string,
  emptyFactory: () => T,
  normalize?: (raw: unknown) => T,
  hasContent?: (data: T) => boolean
): ModuleStore<T> {
  const fallbackKey = `mi-universo-idb-fallback:${dbName}`;
  let mem = emptyFactory();
  const norm = (raw: unknown): T => (normalize ? normalize(raw) : ((raw as T) || emptyFactory()));

  function openDb(version?: number): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = version ? indexedDB.open(dbName, version) : indexedDB.open(dbName, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('kv')) {
          req.result.createObjectStore('kv');
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('kv')) {
          const nextVersion = (db.version || 1) + 1;
          db.close();
          openDb(nextVersion).then(resolve, reject);
          return;
        }
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('IndexedDB bloqueada'));
    });
  }

  return {
    async load(): Promise<T> {
      const fb = safeReadFallback<T>(fallbackKey);
      if (typeof window === 'undefined' || !window.indexedDB) {
        if (fb) mem = norm(fb);
        return mem;
      }
      try {
        const db = await openDb();
        try {
          const result = await new Promise<unknown>((resolve, reject) => {
            const tx = db.transaction('kv', 'readonly');
            const q = tx.objectStore('kv').get('data');
            q.onsuccess = () => resolve(q.result);
            q.onerror = () => reject(q.error);
            tx.onerror = () => reject(tx.error);
          });
          if (result !== undefined && result !== null) {
            const normalized = norm(result);
            if (hasContent && !hasContent(normalized) && fb) {
              const fbNorm = norm(fb);
              if (hasContent(fbNorm)) {
                mem = fbNorm;
                return fbNorm;
              }
            }
            mem = normalized;
            return normalized;
          }
          if (fb) {
            mem = norm(fb);
            return mem;
          }
          mem = emptyFactory();
          return mem;
        } finally {
          db.close();
        }
      } catch {
        if (fb) {
          mem = norm(fb);
          return mem;
        }
        return mem;
      }
    },
    async save(data: T): Promise<void> {
      const normalized = norm(data);
      mem = normalized;
      const fbSaved = safeWriteFallback(fallbackKey, normalized);
      if (typeof window === 'undefined' || !window.indexedDB) {
        if (!fbSaved) {
          throw new Error('No hay almacenamiento local disponible');
        }
        return;
      }
      try {
        const db = await openDb();
        try {
          await new Promise<void>((resolve, reject) => {
            const tx = db.transaction('kv', 'readwrite');
            tx.objectStore('kv').put(normalized, 'data');
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error('Transacción cancelada'));
          });
        } finally {
          db.close();
        }
      } catch (err) {
        if (!fbSaved) {
          throw err;
        }
      }
    },
  };
}

function normalizeLabores(raw: unknown): LaboresData {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<LaboresData>) : {};
  return {
    proyectos: Array.isArray(obj.proyectos) ? obj.proyectos : [],
    meta: obj.meta && typeof obj.meta === 'object' ? obj.meta : {},
  };
}

function normalizeLibros(raw: unknown): LibrosData {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<LibrosData>) : {};
  const metaObj = obj.meta && typeof obj.meta === 'object' ? obj.meta : { objetivo: null };
  return {
    books: Array.isArray(obj.books) ? obj.books : [],
    meta: { objetivo: metaObj.objetivo ?? null },
  };
}

function normalizeCineMusica(raw: unknown): CineMusicaData {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<CineMusicaData>) : {};
  return {
    cine: Array.isArray(obj.cine) ? obj.cine : [],
    musica: Array.isArray(obj.musica) ? obj.musica : [],
    meta: obj.meta && typeof obj.meta === 'object' ? obj.meta : {},
  };
}

function normalizeMomentos(raw: unknown): MomentosData {
  const obj = raw && typeof raw === 'object' ? (raw as Partial<MomentosData>) : {};
  return {
    momentos: Array.isArray(obj.momentos) ? obj.momentos : [],
    meta: obj.meta && typeof obj.meta === 'object' ? obj.meta : {},
  };
}

export class LocalRepository implements UniverseRepository {
  readonly mode = 'local' as const;
  private saveWarned = false;

  readonly laboresStore: ModuleStore<LaboresData> = makeIndexedDbStore<LaboresData>(
    'mi-universo-labores',
    createEmptyLabores,
    normalizeLabores,
    (d) => d.proyectos.length > 0
  );

  readonly librosStore: ModuleStore<LibrosData> = makeIndexedDbStore<LibrosData>(
    'mi-universo-libros',
    createEmptyLibros,
    normalizeLibros,
    (d) => d.books.length > 0 || Boolean(d.meta?.objetivo)
  );

  readonly cineMusicaStore: ModuleStore<CineMusicaData> = makeIndexedDbStore<CineMusicaData>(
    'mu-cine-musica',
    createEmptyCineMusica,
    normalizeCineMusica,
    (d) => d.cine.length > 0 || d.musica.length > 0
  );

  readonly momentosStore: ModuleStore<MomentosData> = makeIndexedDbStore<MomentosData>(
    'mu-momentos',
    createEmptyMomentos,
    normalizeMomentos,
    (d) => d.momentos.length > 0
  );

  loadState(): AppState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return migrateState(JSON.parse(raw));
      }
    } catch {
      // ignore corrupted local storage and recover defaults
    }
    return createDefaultState();
  }

  saveState(state: AppState, onQuotaError?: () => void): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      if (!this.saveWarned) {
        this.saveWarned = true;
        onQuotaError?.();
      }
    }
  }

  exportBackup(
    state: AppState,
    labores?: LaboresData | null,
    libros?: LibrosData | null,
    cineMusica?: CineMusicaData | null,
    momentos?: MomentosData | null
  ): string {
    return buildBackupJson(state, labores, libros, cineMusica, momentos);
  }

  parseBackup(txt: string) {
    return parseBackupText(txt);
  }

  verifyBackup(
    state: AppState,
    labores?: LaboresData | null,
    libros?: LibrosData | null,
    cineMusica?: CineMusicaData | null,
    momentos?: MomentosData | null
  ): boolean {
    try {
      const txt = this.exportBackup(state, labores, libros, cineMusica, momentos);
      const parsed = this.parseBackup(txt);
      const mainOk =
        canon(parsed.data) === canon(migrateState(JSON.parse(JSON.stringify(state))));
      if (!mainOk) return false;
      if (labores && canon(parsed.labores) !== canon(labores)) return false;
      if (libros && canon(parsed.libros) !== canon(libros)) return false;
      if (cineMusica && canon(parsed.cineMusica) !== canon(cineMusica)) return false;
      if (momentos && canon(parsed.momentos) !== canon(momentos)) return false;
      return true;
    } catch {
      return false;
    }
  }
}
