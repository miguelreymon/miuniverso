import type { AppState, CycleConfig, CyclePeriod } from '../types/universe';
import { MON } from '../data/constants';
import { addDays, avg, dayDiff, today } from './dates';

export interface CycleModel {
  ps: CyclePeriod[];
  lens: number[];
  len: number;
  plen: number;
  useLen: boolean;
  usePl: boolean;
  minL: number;
  maxL: number;
  varies: boolean;
  last: CyclePeriod | null;
}

export interface CyclePrediction {
  k: number;
  start: string;
  end: string;
  ov: string;
  fw: [string, string];
  rStart?: string;
  rEnd?: string;
  rEndP?: string;
  rOv?: [string, string];
}

export interface CycleMarks {
  period: boolean;
  est: boolean;
  fertile: boolean;
  ov: boolean;
}

export interface CycleDayInfo {
  day: number;
  start: string;
  nextStart: string;
  ov: string;
  phase: string;
}

export function cycleModel(periods: CyclePeriod[], cfg?: CycleConfig): CycleModel {
  const ps = (periods || [])
    .filter((p) => p && p.start)
    .slice()
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));

  const lens: number[] = [];
  for (let i = 1; i < ps.length; i++) {
    const L = dayDiff(ps[i - 1].start, ps[i].start);
    if (L >= 15 && L <= 60) lens.push(L);
  }

  const pls = ps
    .filter((p) => p.end && p.end >= p.start)
    .map((p) => dayDiff(p.start, p.end as string) + 1)
    .filter((x) => x >= 1 && x <= 14);

  const useLen = lens.length >= 3;
  const usePl = pls.length >= 3;
  const len = useLen ? Math.round(avg(lens)) : (cfg && cfg.len) || 28;
  const plen = usePl ? Math.round(avg(pls)) : (cfg && cfg.plen) || 5;
  const rec = lens.slice(-6);
  const minL = useLen ? Math.min(...rec) : len;
  const maxL = useLen ? Math.max(...rec) : len;

  return {
    ps,
    lens,
    len,
    plen,
    useLen,
    usePl,
    minL,
    maxL,
    varies: useLen && maxL - minL >= 2,
    last: ps.length ? ps[ps.length - 1] : null,
  };
}

export function cyclePredict(m: CycleModel, toStr: string): CyclePrediction[] {
  const out: CyclePrediction[] = [];
  if (!m.last) return out;
  for (let k = 1; k <= 30; k++) {
    const st = addDays(m.last.start, m.len * k);
    if (addDays(st, -19) > toStr) break;
    const ov = addDays(st, -14);
    const c: CyclePrediction = {
      k,
      start: st,
      end: addDays(st, m.plen - 1),
      ov,
      fw: [addDays(ov, -5), addDays(ov, 1)],
    };
    if (k === 1 && m.varies) {
      c.rStart = addDays(m.last.start, m.minL);
      c.rEnd = addDays(m.last.start, m.maxL);
      c.rEndP = addDays(c.rEnd, m.plen - 1);
      c.rOv = [addDays(c.rStart, -14), addDays(c.rEnd, -14)];
    }
    out.push(c);
  }
  return out;
}

export function periodEnd(p: CyclePeriod, m: CycleModel, t: string): string {
  if (p.end) return p.end;
  const pl = addDays(p.start, m.plen - 1);
  return t < p.start ? p.start : t < pl ? t : pl;
}

export function cycleMarks(
  d: string,
  m: CycleModel,
  preds: CyclePrediction[],
  t: string
): CycleMarks {
  const r: CycleMarks = { period: false, est: false, fertile: false, ov: false };
  m.ps.forEach((p) => {
    const e = periodEnd(p, m, t);
    if (d >= p.start && d <= e) r.period = true;
    else if (!p.end && d > e && d <= addDays(p.start, m.plen - 1)) r.est = true;
  });
  for (let i = 1; i < m.ps.length; i++) {
    const ov = addDays(m.ps[i].start, -14);
    if (d >= addDays(ov, -5) && d <= addDays(ov, 1)) r.fertile = true;
    if (d === ov) r.ov = true;
  }
  preds.forEach((c) => {
    if (!r.period && d >= c.start && d <= c.end) r.est = true;
    if (d >= c.fw[0] && d <= c.fw[1]) r.fertile = true;
    if (d === c.ov) r.ov = true;
  });
  return r;
}

export function cycleInfo(
  m: CycleModel,
  preds: CyclePrediction[],
  d: string
): CycleDayInfo | null {
  const st = m.ps
    .map((p) => ({ s: p.start, p }))
    .concat(preds.map((c) => ({ s: c.start, p: undefined as unknown as CyclePeriod })))
    .sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : 0));

  let cur: { s: string; p?: CyclePeriod } | null = null;
  let nxt: { s: string; p?: CyclePeriod } | null = null;
  for (const x of st) {
    if (x.s <= d) cur = x;
    else {
      nxt = x;
      break;
    }
  }
  if (!cur) return null;
  const day = dayDiff(cur.s, d) + 1;
  const nextStart = nxt ? nxt.s : addDays(cur.s, m.len);
  const ov = addDays(nextStart, -14);
  const pe = cur.p && cur.p.end ? cur.p.end : addDays(cur.s, m.plen - 1);
  return {
    day,
    start: cur.s,
    nextStart,
    ov,
    phase:
      d <= pe
        ? 'fase menstrual'
        : d < ov
          ? 'fase folicular'
          : d === ov
            ? 'ovulación'
            : 'fase lútea',
  };
}

export interface CycleSummary {
  m: CycleModel;
  none?: boolean;
  preds: CyclePrediction[];
  info?: CycleDayInfo | null;
  nxt?: CyclePrediction;
  toNext?: number | null;
  toOv?: number | null;
  ovDate?: string | null;
}

export function cycleSummary(t: string, st: AppState): CycleSummary | null {
  if (!st.cycle.on) return null;
  const m = cycleModel(st.cyclePeriods, st.cycle);
  if (!m.last) return { m, none: true, preds: [] };
  const preds = cyclePredict(m, addDays(t, 92));
  const info = cycleInfo(m, preds, t);
  const nxt = preds[0];
  const oc = preds.find((c) => c.ov >= t) || null;
  return {
    m,
    preds,
    info,
    nxt,
    toNext: nxt ? dayDiff(t, nxt.start) : null,
    toOv: oc ? dayDiff(t, oc.ov) : null,
    ovDate: oc ? oc.ov : null,
  };
}

const dm = (s: string) => +s.slice(8) + ' ' + MON[+s.slice(5, 7) - 1];

export function rangeTxt(a: string, b: string): string {
  return a.slice(0, 7) === b.slice(0, 7)
    ? `entre el ${+a.slice(8)} y el ${+b.slice(8)} ${MON[+a.slice(5, 7) - 1]}`
    : `entre el ${dm(a)} y el ${dm(b)}`;
}

export function cycModelNow(st: AppState) {
  const t = today();
  const m = cycleModel(st.cyclePeriods, st.cycle);
  return { t, m, preds: cyclePredict(m, addDays(t, 92)) };
}
