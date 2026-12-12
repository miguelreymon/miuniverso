import type {
  AppState,
  BackupPayload,
  CineMusicaData,
  LaboresData,
  LibrosData,
  MomentosData,
} from '../../types/universe';
import { uid } from '../../utils/dates';

export const STORAGE_KEY = 'mi-universo-v1';
export const SCHEMA_VERSION = 3;

export function createDefaultState(): AppState {
  return {
    v: SCHEMA_VERSION,
    name: 'Reynisa',
    theme: 'auto',
    tasks: [],
    habits: [],
    diary: [],
    grat: [],
    affirm: [],
    events: [],
    payments: [],
    widgets: [],
    goals: [],
    dreams: [],
    reflex: {},
    reflexM: {},
    balances: {},
    breaths: [],
    remind: {},
    qa: {},
    mood: {},
    cierre: {},
    intent: {},
    affirmHoyId: null,
    cycle: {
      on: false,
      len: 28,
      plen: 5,
      remind: false,
      remindOv: false,
      notified: '',
    },
    cyclePeriods: [],
    cycleSymptoms: [],
    carta: null,
    cartas: [],
    cartasInv: false,
  };
}

export function createEmptyLabores(): LaboresData {
  return { proyectos: [], meta: {} };
}

export function createEmptyLibros(): LibrosData {
  return { books: [], meta: { objetivo: null } };
}

export function createEmptyCineMusica(): CineMusicaData {
  return { cine: [], musica: [], meta: {} };
}

export function createEmptyMomentos(): MomentosData {
  return { momentos: [], meta: {} };
}

export function migrateState(raw: unknown): AppState {
  const d = createDefaultState();
  const src = (raw && typeof raw === 'object' ? raw : {}) as Partial<AppState> & Record<string, unknown>;
  const r = Object.assign(d, src) as AppState;
  r.cycle = Object.assign(createDefaultState().cycle, (src.cycle as object) || {});

  if (!src.v || Number(src.v) < 3) {
    r.diary = [];
    r.goals = [];
    r.dreams = [];
  }
  if (!src.v || Number(src.v) < 2) {
    const now = new Date().toISOString();
    r.tasks = (r.tasks || []).map((t) =>
      Object.assign({ time: null, pri: 0, notes: '', subs: [], doneAt: null, createdAt: now }, t)
    );
    r.habits = (r.habits || []).map((h) =>
      Object.assign({ freq: { n: 1, per: 'day' as const }, days: null, paused: false, archived: false, createdAt: now }, h)
    );
    if (r.cycle.start) {
      if (!(r.cyclePeriods || []).length) {
        r.cyclePeriods = [
          { id: uid(), start: r.cycle.start, end: null, intensity: 'media', createdAt: now },
        ];
      }
      delete r.cycle.start;
    }
  }

  const arrayKeys = [
    'tasks',
    'habits',
    'diary',
    'grat',
    'affirm',
    'events',
    'payments',
    'widgets',
    'goals',
    'dreams',
    'breaths',
    'cyclePeriods',
    'cycleSymptoms',
    'cartas',
  ] as const;
  arrayKeys.forEach((k) => {
    if (!Array.isArray(r[k])) {
      (r as unknown as Record<string, unknown>)[k] = [];
    }
  });

  const objKeys = ['reflex', 'reflexM', 'balances', 'remind', 'qa', 'mood', 'cierre', 'intent'] as const;
  objKeys.forEach((k) => {
    const val = r[k];
    if (!val || typeof val !== 'object' || Array.isArray(val)) {
      (r as unknown as Record<string, unknown>)[k] = {};
    }
  });

  r.tasks.forEach((t) => {
    if (!Array.isArray(t.subs)) t.subs = [];
    if (t.pri == null) t.pri = 0;
  });
  r.habits.forEach((h) => {
    if (!h.freq || !h.freq.per) h.freq = { n: 1, per: 'day' };
    if (!h.log) h.log = {};
  });
  r.goals.forEach((g) => {
    if (!g.hab) g.hab = [];
    if (!g.tsk) g.tsk = [];
    if (!g.hitos) g.hitos = [];
  });

  r.v = SCHEMA_VERSION;
  return r;
}

export function sortKeys(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(sortKeys);
  if (x && typeof x === 'object') {
    const obj = x as Record<string, unknown>;
    const res: Record<string, unknown> = {};
    Object.keys(obj)
      .sort()
      .forEach((k) => {
        res[k] = sortKeys(obj[k]);
      });
    return res;
  }
  return x;
}

export function canon(x: unknown): string {
  return JSON.stringify(sortKeys(x));
}

export function buildBackupJson(
  state: AppState,
  labores?: LaboresData | null,
  libros?: LibrosData | null,
  cineMusica?: CineMusicaData | null,
  momentos?: MomentosData | null
): string {
  const payload: BackupPayload = {
    app: 'mi-universo',
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
  };
  if (labores) payload.labores = labores;
  if (libros) payload.libros = libros;
  if (cineMusica) payload.cineMusica = cineMusica;
  if (momentos) payload.momentos = momentos;
  return JSON.stringify(payload, null, 1);
}

export function parseBackupText(txt: string): {
  data: AppState;
  labores: LaboresData | null;
  libros: LibrosData | null;
  cineMusica: CineMusicaData | null;
  momentos: MomentosData | null;
} {
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(txt) as Record<string, unknown>;
  } catch {
    throw new Error('El archivo no se puede leer como copia de Mi Universo.');
  }
  if (!o || o.app !== 'mi-universo' || !o.data || typeof o.data !== 'object') {
    throw new Error('Este archivo no es una copia de Mi Universo.');
  }
  const labores =
    o.labores &&
    typeof o.labores === 'object' &&
    Array.isArray((o.labores as LaboresData).proyectos)
      ? (o.labores as LaboresData)
      : null;
  const libros =
    o.libros &&
    typeof o.libros === 'object' &&
    Array.isArray((o.libros as LibrosData).books)
      ? (o.libros as LibrosData)
      : null;
  const cineMusica =
    o.cineMusica &&
    typeof o.cineMusica === 'object' &&
    Array.isArray((o.cineMusica as CineMusicaData).cine) &&
    Array.isArray((o.cineMusica as CineMusicaData).musica)
      ? (o.cineMusica as CineMusicaData)
      : null;
  const momentos =
    o.momentos &&
    typeof o.momentos === 'object' &&
    Array.isArray((o.momentos as MomentosData).momentos)
      ? (o.momentos as MomentosData)
      : null;

  return {
    data: migrateState(o.data),
    labores,
    libros,
    cineMusica,
    momentos,
  };
}
