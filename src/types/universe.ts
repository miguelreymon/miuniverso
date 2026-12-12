export type ThemeMode = 'auto' | 'light' | 'dark';
export type MainTab = 'hoy' | 'calendario' | 'yo' | 'mundo';
export type CalViewMode = 'dia' | 'semana' | 'mes' | 'lista';
export type YoSubTab = 'preg' | 'bien' | 'grat';
export type MundoSubApp =
  | 'habitos'
  | 'pagos'
  | 'widgets'
  | 'libros'
  | 'cine'
  | 'momentos'
  | 'proyectos'
  | 'anio'
  | null;

export interface SubtaskItem {
  id: string;
  t: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  t: string;
  done: boolean;
  doneAt: string | null;
  date: string | null;
  time: string | null;
  pri: number; // 0: Sin prioridad, 1: Baja, 2: Media, 3: Alta
  notes: string;
  subs: SubtaskItem[];
  createdAt: string;
}

export type HabitPeriod = 'day' | 'week' | 'month' | 'year';

export interface HabitFreq {
  n: number;
  per: HabitPeriod;
}

export interface HabitItem {
  id: string;
  n: string;
  freq: HabitFreq;
  days: number[] | null; // 0=L .. 6=D
  paused: boolean;
  archived: boolean;
  log: Record<string, number>;
  createdAt: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  createdAt: string;
  mood: number | null;
  text: string;
  photo?: string;
}

export interface GratitudeEntry {
  id: string;
  date: string;
  text: string;
}

export interface AffirmationEntry {
  id: string;
  text: string;
}

export type EventColor = 'acc' | 'sage' | 'rose' | 'nude' | 'wine' | 'lav' | 'gold' | 'sky';
export type EventRepeat = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly' | 'custom';
export type EventKind = 'evento' | 'cumple';

export interface RecurrenceRule {
  freq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  byDays?: number[]; // 0=L .. 6=D
  until?: string | null;
  count?: number | null;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  allDay: boolean;
  start: string;
  dur: number;
  c: EventColor;
  loc: string;
  notes: string;
  rep: EventRepeat;
  repRule?: RecurrenceRule;
  exDates?: string[];
  rem: string;
  rems?: string[];
  guests?: string;
  url?: string;
  busy?: 'busy' | 'free';
  kind?: EventKind;
  birthYear?: number | null;
}

export type PaymentFreq =
  | 'once'
  | 'monthly'
  | 'bimonthly'
  | 'quarterly'
  | 'semiannual'
  | 'yearly';

export type PaymentCat =
  | 'casa'
  | 'familia'
  | 'regalos'
  | 'coche'
  | 'salud'
  | 'suscripciones'
  | 'otros';

export interface PaymentLogEntry {
  id: string;
  dueDate: string;
  paidAt: string;
  amount: number | null;
}

export interface PaymentItem {
  id: string;
  title: string;
  amount: number | null;
  dueDate: string;
  freq: PaymentFreq;
  dayOfMonth?: number;
  cat: PaymentCat;
  autopay?: boolean;
  done: boolean;
  paidAt: string | null;
  history?: PaymentLogEntry[];
  showInCal?: boolean;
  notes: string;
  createdAt: string;
}

export interface HitoSubstep {
  id: string;
  t: string;
  done: boolean;
}

export interface HitoItem {
  id: string;
  t: string;
  done: boolean;
  subs: HitoSubstep[];
}

export interface GoalItem {
  id: string;
  title: string;
  area: string;
  date: string;
  why: string;
  doneAt: string | null;
  hitos: HitoItem[];
  hab: string[];
  tsk: string[];
}

export interface DreamItem {
  id: string;
  k: 'i' | 't';
  src?: string;
  text?: string;
  x?: number;
  y?: number;
  r?: number;
  fr?: 'n' | 'p';
  c?: 'rose' | 'sage' | 'nude';
  z?: number;
  createdAt: string;
}

export interface MonthlyReflection {
  q0?: string;
  q1?: string;
  q2?: string;
  q3?: string;
  q4?: string;
  sp?: string;
  savedAt?: string;
}

export interface WeeklyBalance {
  a: string;
  b: string;
  savedAt: string;
  stats?: {
    tasks: number;
    habDays: number;
    mood: number;
    energy: number;
    grat: number;
  };
}

export interface QAEntry {
  q: number;
  a: number | null;
  skipped: boolean;
}

export interface MoodEntry {
  m?: number;
  e?: number;
}

export interface CierreEntry {
  sueno?: number; // 1: Mal, 2: Regular, 3: Bien, 4: Genial
  cumplido?: number; // 1: Hoy no, 2: En parte, 3: Sí, del todo
  bueno?: number; // 0..4 option index
}

export interface CycleConfig {
  on: boolean;
  len: number;
  plen: number;
  remind: boolean;
  remindOv: boolean;
  notified: string;
  start?: string;
}

export type PeriodIntensity = 'ligera' | 'media' | 'abundante';

export interface CyclePeriod {
  id: string;
  start: string;
  end: string | null;
  intensity: PeriodIntensity;
  createdAt?: string;
}

export interface CycleSymptom {
  id: string;
  date: string;
  kind: string;
}

export interface TarotCard {
  id: number;
  nombre: string;
  grupo: 'arcano mayor' | 'bastos' | 'copas' | 'espadas' | 'oros';
  numero: number;
  derecha: string;
  invertida: string;
  imagen: string;
}

export interface TarotDraw {
  fecha: string;
  id: number;
  inv: boolean;
}

export type WidgetKind =
  | 'cal-mes'
  | 'cal-semana'
  | 'cal-agenda'
  | 'cal-cuenta'
  | 'habitos'
  | 'pagos'
  | 'frase';

export type WidgetSize = 'sm' | 'md' | 'lg';
export type WidgetTheme = 'crema' | 'terracota' | 'salvia' | 'rosa' | 'noche';
export type WidgetOrnament = 'none' | 'washi' | 'pin' | 'pinza';

export interface WidgetConfig {
  id: string;
  kind: WidgetKind;
  title: string;
  size: WidgetSize;
  theme: WidgetTheme;
  ornament: WidgetOrnament;
  pinToHoy: boolean;
  showEvents: boolean;
  showBirthdays: boolean;
  showPayments: boolean;
  showTasks: boolean;
  showCycle: boolean;
  horizonDays: number;
  targetEventId?: string | null;
  targetDate?: string | null;
  targetLabel?: string;
  createdAt: string;
}

export interface AppState {
  v: number;
  name: string;
  theme: ThemeMode;
  tasks: TaskItem[];
  habits: HabitItem[];
  diary: DiaryEntry[];
  grat: GratitudeEntry[];
  affirm: AffirmationEntry[];
  events: CalendarEvent[];
  payments: PaymentItem[];
  widgets: WidgetConfig[];
  goals: GoalItem[];
  dreams: DreamItem[];
  reflex: Record<string, Record<string, string>>;
  reflexM: Record<string, MonthlyReflection>;
  balances: Record<string, WeeklyBalance>;
  breaths: string[];
  remind: Record<string, string>;
  qa: Record<string, QAEntry>;
  mood: Record<string, MoodEntry>;
  cierre: Record<string, CierreEntry>;
  intent: Record<string, string>;
  affirmHoyId: string | null;
  cycle: CycleConfig;
  cyclePeriods: CyclePeriod[];
  cycleSymptoms: CycleSymptom[];
  carta: TarotDraw | null;
  cartas: TarotDraw[];
  cartasInv: boolean;
}

/* ---------- Labores (Proyectos) ---------- */
export type LaborTipo = 'costura' | 'crochet' | 'otro';
export type LaborEstado = 'idea' | 'curso' | 'pausa' | 'terminado';

export interface LaborPhoto {
  src: string;
  fecha: string;
}

export interface LaborMaterial {
  id: string;
  texto: string;
  listo: boolean;
}

export interface LaborCounter {
  valor: number;
  etiqueta: string;
}

export interface LaborProject {
  id: string;
  nombre: string;
  tipo: LaborTipo;
  estado: LaborEstado;
  fotos: LaborPhoto[];
  paraQuien: string;
  patron: string;
  materiales: LaborMaterial[];
  medidas: string;
  nota: string;
  fechaInicio: string | null;
  fechaFin: string | null;
  contador: LaborCounter;
  creado: string;
}

export interface LaboresData {
  proyectos: LaborProject[];
  meta: Record<string, unknown>;
}

/* ---------- Libros ---------- */
export type LibroEstado = 'quiero' | 'leyendo' | 'leido';

export interface BookItem {
  id: string;
  titulo: string;
  autor: string;
  estado: LibroEstado;
  estrellas: number;
  portada: string | null;
  fechaInicio: string | null;
  fechaFin: string | null;
  nota: string;
  creado: string;
}

export interface LibrosData {
  books: BookItem[];
  meta: {
    objetivo: number | null;
  };
}

/* ---------- Cine y música ---------- */
export type CineTipo = 'pelicula' | 'serie';
export type CineEstado = 'quiero' | 'viendo' | 'vista';
export type MusicaTipo = 'cancion' | 'album' | 'artista';

export interface CineItem {
  id: string;
  titulo: string;
  tipo: CineTipo;
  estado: CineEstado;
  estrellas: number;
  poster: string | null;
  fechaVista: string | null;
  donde: string;
  conQuien: string;
  progreso: string;
  nota: string;
  creado: string;
}

export interface MusicaItem {
  id: string;
  titulo: string;
  artista: string;
  tipo: MusicaTipo;
  favorita: boolean;
  portada: string | null;
  tags: string[];
  enlace: string;
  nota: string;
  fecha: string;
  creado: string;
}

export interface CineMusicaData {
  cine: CineItem[];
  musica: MusicaItem[];
  meta: Record<string, unknown>;
}

/* ---------- Momentos (Viajes, vivencias y álbum) ---------- */
export interface MomentoFoto {
  src: string;
}

export interface MomentoItem {
  id: string;
  titulo: string;
  fecha: string | null;
  lugar: string;
  conQuien: string;
  tipo: string;
  sentimiento: string;
  fotos: MomentoFoto[];
  frase: string;
  paraSiempre: boolean;
  creado: string;
}

export interface MomentosData {
  momentos: MomentoItem[];
  meta: Record<string, unknown>;
}

export interface BackupPayload {
  app: 'mi-universo';
  version: number;
  exportedAt: string;
  data: AppState;
  labores?: LaboresData;
  libros?: LibrosData;
  cineMusica?: CineMusicaData;
  momentos?: MomentosData;
}
