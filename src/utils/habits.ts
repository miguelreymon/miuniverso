import type { HabitFreq, HabitItem } from '../types/universe';
import { DL, HABIT_ICONS, HABIT_KEYWORDS, PER, PL, UN } from '../data/constants';
import { addDays, dow, iso, monday, today } from './dates';

export const hFreq = (h: HabitItem): HabitFreq =>
  h.freq && h.freq.per ? h.freq : { n: 1, per: 'day' };

export const logN = (h: HabitItem, d: string): number => +(h.log[d] || 0);

export function perRange(h: HabitItem, d: string): [string, string] {
  const p = hFreq(h).per;
  if (p === 'day') return [d, d];
  if (p === 'week') {
    const s = monday(d);
    return [s, addDays(s, 6)];
  }
  if (p === 'month') {
    return [d.slice(0, 8) + '01', iso(new Date(+d.slice(0, 4), +d.slice(5, 7), 0, 12))];
  }
  return [d.slice(0, 4) + '-01-01', d.slice(0, 4) + '-12-31'];
}

export function perCount(h: HabitItem, d: string): number {
  const r = perRange(h, d);
  let n = 0;
  Object.keys(h.log).forEach((k) => {
    if (k >= r[0] && k <= r[1]) n += logN(h, k);
  });
  return n;
}

export function onSched(h: HabitItem, d: string): boolean {
  const f = hFreq(h);
  return f.per !== 'day' || !h.days || !h.days.length || h.days.indexOf(dow(d)) >= 0;
}

export const hMet = (h: HabitItem, d: string): boolean => perCount(h, d) >= hFreq(h).n;

export function hApplies(h: HabitItem): boolean {
  if (h.paused || h.archived) return false;
  const t = today();
  const f = hFreq(h);
  if (f.per === 'day') return onSched(h, t);
  return !hMet(h, t) || logN(h, t) > 0;
}

export const hDoneToday = (h: HabitItem): boolean => {
  const f = hFreq(h);
  const t = today();
  return f.per === 'day' ? logN(h, t) >= f.n : hMet(h, t);
};

export function tapHabitLog(h: HabitItem): HabitItem {
  const t = today();
  const f = hFreq(h);
  const c = logN(h, t);
  const nextLog = { ...h.log };
  if (f.per === 'day' && f.n > 1) {
    const nc = c >= f.n ? 0 : c + 1;
    if (nc) nextLog[t] = nc;
    else delete nextLog[t];
  } else {
    if (c) delete nextLog[t];
    else nextLog[t] = 1;
  }
  return { ...h, log: nextLog };
}

export function toggleHabitDateLog(h: HabitItem, dateStr: string): HabitItem {
  if (h.paused) return h;
  const f = hFreq(h);
  const c = logN(h, dateStr);
  const nextLog = { ...h.log };
  if (f.per === 'day' && f.n > 1) {
    const nc = c >= f.n ? 0 : c + 1;
    if (nc) nextLog[dateStr] = nc;
    else delete nextLog[dateStr];
  } else {
    if (c > 0) delete nextLog[dateStr];
    else nextLog[dateStr] = 1;
  }
  return { ...h, log: nextLog };
}

export function setHabitFrequencyDot(
  h: HabitItem,
  targetStep: number,
  dateStr: string = today()
): HabitItem {
  if (h.paused) return h;
  const f = hFreq(h);
  const clampedStep = Math.max(0, Math.min(f.n, targetStep));
  const currentTotal = perCount(h, dateStr);
  const nextTotal = clampedStep === currentTotal ? Math.max(0, clampedStep - 1) : clampedStep;
  const delta = nextTotal - currentTotal;
  if (delta === 0) return h;

  const nextLog = { ...h.log };
  if (f.per === 'day') {
    if (nextTotal > 0) nextLog[dateStr] = nextTotal;
    else delete nextLog[dateStr];
    return { ...h, log: nextLog };
  }

  const curOnDate = logN(h, dateStr);
  const adjustedOnDate = curOnDate + delta;
  if (adjustedOnDate >= 0) {
    if (adjustedOnDate > 0) nextLog[dateStr] = adjustedOnDate;
    else delete nextLog[dateStr];
    return { ...h, log: nextLog };
  }

  // Need to subtract remaining count from other logged days in this period
  delete nextLog[dateStr];
  let rem = -adjustedOnDate;
  const [rangeStart, rangeEnd] = perRange(h, dateStr);
  const periodKeys = Object.keys(nextLog)
    .filter((k) => k >= rangeStart && k <= rangeEnd)
    .sort()
    .reverse();

  for (const k of periodKeys) {
    if (rem <= 0) break;
    const val = +(nextLog[k] || 0);
    if (val <= 0) continue;
    const take = Math.min(val, rem);
    const left = val - take;
    if (left > 0) nextLog[k] = left;
    else delete nextLog[k];
    rem -= take;
  }

  return { ...h, log: nextLog };
}

function prevStart(h: HabitItem, d: string): string {
  const p = hFreq(h).per;
  if (p === 'day') return addDays(d, -1);
  if (p === 'week') return addDays(monday(d), -7);
  if (p === 'month') return iso(new Date(+d.slice(0, 4), +d.slice(5, 7) - 2, 1, 12));
  return +d.slice(0, 4) - 1 + '-06-15';
}

function nextStart(h: HabitItem, d: string): string {
  const p = hFreq(h).per;
  if (p === 'day') return addDays(d, 1);
  if (p === 'week') return addDays(monday(d), 7);
  if (p === 'month') return iso(new Date(+d.slice(0, 4), +d.slice(5, 7), 1, 12));
  return +d.slice(0, 4) + 1 + '-06-15';
}

function stepBack(h: HabitItem, d: string): string {
  let x = prevStart(h, d);
  if (hFreq(h).per === 'day') {
    let g = 0;
    while (!onSched(h, x) && g++ < 7) x = addDays(x, -1);
  }
  return x;
}

export function streak(h: HabitItem): number {
  const ks = Object.keys(h.log);
  if (!ks.length) return 0;
  let d = today();
  let n = 0;
  let g = 0;
  if (!hMet(h, d)) d = stepBack(h, d);
  while (g++ < 4000 && hMet(h, d)) {
    n++;
    d = stepBack(h, d);
  }
  return n;
}

export function habBest(h: HabitItem): number {
  const ks = Object.keys(h.log).sort();
  if (!ks.length) return 0;
  let d = perRange(h, ks[0])[0];
  let best = 0;
  let cur = 0;
  let g = 0;
  const end = today();
  while (d <= end && g++ < 4000) {
    if (hFreq(h).per === 'day' && !onSched(h, d)) {
      d = nextStart(h, d);
      continue;
    }
    if (hMet(h, d)) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
    d = nextStart(h, d);
  }
  return best;
}

export function pctMonth(h: HabitItem): number {
  const t = today();
  const ms = t.slice(0, 8) + '01';
  const f = hFreq(h);
  let tot = 0;
  let ok = 0;
  if (f.per === 'day') {
    for (let d = ms; d <= t; d = addDays(d, 1)) {
      if (onSched(h, d)) {
        tot++;
        if (logN(h, d) >= f.n) ok++;
      }
    }
  } else if (f.per === 'week') {
    let w = monday(ms);
    while (w <= t) {
      tot++;
      if (hMet(h, w)) ok++;
      w = addDays(w, 7);
    }
  } else if (f.per === 'month') {
    return Math.min(1, perCount(h, t) / f.n);
  } else {
    let n = 0;
    Object.keys(h.log).forEach((k) => {
      if (k.slice(0, 4) === t.slice(0, 4)) n += logN(h, k);
    });
    return Math.min(1, n / f.n);
  }
  return tot ? ok / tot : 0;
}

export function habRate(h: HabitItem): number {
  const f = hFreq(h);
  const t = today();
  let n = 0;
  for (let i = 0; i < 30; i++) n += logN(h, addDays(t, -i));
  if (f.per === 'day') {
    let tot = 0;
    let ok = 0;
    for (let i = 0; i < 30; i++) {
      const d = addDays(t, -i);
      if (onSched(h, d)) {
        tot++;
        if (logN(h, d) >= f.n) ok++;
      }
    }
    return tot ? ok / tot : 0;
  }
  const len = { week: 7, month: 30, year: 365 }[f.per];
  return Math.min(1, n / ((f.n * 30) / len));
}

export const habProg = (h: HabitItem): string =>
  `${perCount(h, today())} de ${hFreq(h).n} ${PL[hFreq(h).per]}`;

export const unitTxt = (h: HabitItem, n: number): string => UN[hFreq(h).per][n === 1 ? 0 : 1];

export function freqTxt(h: HabitItem): string {
  const f = hFreq(h);
  let s = f.n + (f.n === 1 ? ' vez ' : ' veces ') + PER[f.per];
  if (f.per === 'day' && h.days && h.days.length) {
    s += ' (' + h.days.slice().sort().map((i) => DL[i]).join(' ') + ')';
  }
  return s;
}

export function hIcon(h: HabitItem): keyof typeof HABIT_ICONS {
  const n = (h.n || '').toLowerCase();
  for (let i = 0; i < HABIT_KEYWORDS.length; i++) {
    if (n.indexOf(HABIT_KEYWORDS[i][0]) >= 0) {
      return HABIT_KEYWORDS[i][1] as keyof typeof HABIT_ICONS;
    }
  }
  const ks = Object.keys(HABIT_ICONS) as (keyof typeof HABIT_ICONS)[];
  let x = 0;
  for (const c of h.id) x += c.charCodeAt(0);
  return ks[x % (ks.length - 1)];
}
