export const uid = (): string =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const moduleUid = (prefix = 'id'): string => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
};

export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

export const iso = (d: Date | number | string): string => {
  const x = new Date(d);
  return (
    x.getFullYear() +
    '-' +
    String(x.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(x.getDate()).padStart(2, '0')
  );
};

export const addDays = (s: string, n: number): string => {
  const d = new Date(s + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return iso(d);
};

export const today = (): string => iso(new Date());

export const dow = (s: string): number => (new Date(s + 'T12:00:00').getDay() + 6) % 7;

export const monday = (s: string): string => addDays(s, -dow(s));

export const fmt = (s: string): string =>
  new Date(s + 'T12:00:00').toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

export const fmtS = (s: string): string =>
  new Date(s + 'T12:00:00').toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

export const dayDiff = (a: string, b: string): number =>
  Math.round((new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / 86400000);

export const avg = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length;

export const capFirst = (s: string): string =>
  String(s).charAt(0).toUpperCase() + String(s).slice(1);

export const capName = (n: string): string => {
  const trimmed = String(n || '').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : '';
};

export function aleatorio(n: number): number {
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    const a = new Uint32Array(1);
    window.crypto.getRandomValues(a);
    return a[0] % n;
  }
  return Math.floor(Math.random() * n);
}

export interface MoonPhaseInfo {
  nombre: string;
  litPath: string;
  crescent: boolean;
}

export function getMoonPhase(d: Date): MoonPhaseInfo {
  const syn = 29.530588853;
  const ref = Date.UTC(2000, 0, 6, 18, 14);
  const dias = (d.getTime() - ref) / 86400000;
  const p = (((dias % syn) + syn) % syn) / syn;
  const nombre =
    p < 0.03 || p > 0.97
      ? 'Luna nueva'
      : p < 0.22
        ? 'Creciente'
        : p < 0.28
          ? 'Cuarto creciente'
          : p < 0.47
            ? 'Gibosa creciente'
            : p < 0.53
              ? 'Luna llena'
              : p < 0.72
                ? 'Gibosa menguante'
                : p < 0.78
                  ? 'Cuarto menguante'
                  : 'Menguante';
  const k = Math.cos(2 * Math.PI * p);
  const rx = Math.abs(k) * 16;
  const crescent = p < 0.5;
  const sweep = k > 0 ? 0 : 1;
  const litPath = `M20 4 A16 16 0 0 1 20 36 A${rx.toFixed(2)} 16 0 0 ${sweep} 20 4 Z`;
  return { nombre, litPath, crescent };
}

export const formatDecimal = (n: number): string => (n ? n.toFixed(1).replace('.', ',') : '0');

export function parsePartialDate(s: string | null | undefined): { y: number; m: number; d: number } | null {
  if (!s) return null;
  const p = String(s).split('-');
  return { y: +p[0], m: +p[1] || 0, d: +p[2] || 0 };
}

export function fechaOrden(s: string | null | undefined): number {
  const f = parsePartialDate(s);
  return f ? f.y * 10000 + (f.m || 0) * 100 + (f.d || 0) : 0;
}

const MESES_LOWER = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function fmtPartialFecha(s: string | null | undefined): string {
  const f = parsePartialDate(s);
  if (!f) return '';
  if (f.d) return `${f.d} de ${MESES_LOWER[f.m - 1]} de ${f.y}`;
  if (f.m) return `${MESES_LOWER[f.m - 1]} de ${f.y}`;
  return String(f.y);
}

export function fmtCortaFecha(s: string | null | undefined): string {
  const f = parsePartialDate(s);
  if (!f) return '';
  if (f.d) return `${f.d} ${MESES_LOWER[f.m - 1].slice(0, 3)}`;
  return MESES_LOWER[f.m - 1] ? `${MESES_LOWER[f.m - 1].slice(0, 3)} ${f.y}` : String(f.y);
}

export function yearOfPartialDate(s: string | null | undefined): number | null {
  const f = parsePartialDate(s);
  return f ? f.y : null;
}

export function simpleHash(t: string): number {
  let h = 0;
  const str = String(t);
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
