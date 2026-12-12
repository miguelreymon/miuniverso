import { DL, REMINDER_OPTS } from '../data/constants';
import type { CalendarEvent, TaskItem } from '../types/universe';
import { addDays, dayDiff, dow, fmtS, monday, today, uid } from './dates';

export function createTaskItem(
  t: string,
  date: string | null,
  o?: Partial<TaskItem>
): TaskItem {
  return Object.assign(
    {
      id: uid(),
      t,
      done: false,
      doneAt: null,
      date: date || null,
      time: null,
      pri: 0,
      notes: '',
      subs: [],
      createdAt: new Date().toISOString(),
    },
    o || {}
  );
}

export function taskCmp(a: TaskItem, b: TaskItem, d: string): number {
  const ak = a.time || '99:99';
  const bk = b.time || '99:99';
  return (
    b.pri - a.pri ||
    ((a.date && a.date < d ? 0 : 1) - (b.date && b.date < d ? 0 : 1)) ||
    (ak < bk ? -1 : ak > bk ? 1 : 0) ||
    (a.createdAt < b.createdAt ? -1 : 1)
  );
}

export function taskMeta(t: TaskItem, showDate?: boolean): string {
  const p: string[] = [];
  if (showDate && t.date) {
    p.push(
      t.date === today()
        ? 'hoy'
        : t.date === addDays(today(), 1)
          ? 'mañana'
          : fmtS(t.date)
    );
  }
  if (t.time) p.push(t.time);
  if (t.subs && t.subs.length) {
    p.push(`${t.subs.filter((s) => s.done).length}/${t.subs.length} subtareas`);
  }
  return p.join(' · ');
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '09:00').split(':').map((x) => Number(x) || 0);
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export function minutesToTime(mins: number): string {
  const clamped = ((Math.round(mins) % 1440) + 1440) % 1440;
  return (
    String(Math.floor(clamped / 60)).padStart(2, '0') +
    ':' +
    String(clamped % 60).padStart(2, '0')
  );
}

export function endT(e: Pick<CalendarEvent, 'start' | 'dur'>): string {
  return minutesToTime(timeToMinutes(e.start) + (e.dur || 60));
}

export function formatDuration(durMin: number): string {
  const d = Math.max(15, Math.round(durMin || 60));
  const h = Math.floor(d / 60);
  const m = d % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return h === 1 ? '1 hora' : `${h} horas`;
  return `${h} h ${m} min`;
}

export function eventReminders(e: Pick<CalendarEvent, 'rem' | 'rems'>): string[] {
  if (Array.isArray(e.rems) && e.rems.length > 0) return e.rems.filter(Boolean);
  return e.rem ? [e.rem] : [];
}

export function reminderLabel(val: string): string {
  const found = REMINDER_OPTS.find(([k]) => k === val);
  if (found) return found[1];
  const mins = Number(val);
  if (!Number.isFinite(mins)) return val;
  if (mins === 0) return 'A la hora';
  if (mins < 60) return `${mins} min antes`;
  if (mins < 1440) return `${Math.round(mins / 60)} h antes`;
  return `${Math.round(mins / 1440)} d antes`;
}

export function repeatSummary(e: Pick<CalendarEvent, 'rep' | 'repRule'>): string {
  switch (e.rep) {
    case 'none':
      return 'No se repite';
    case 'daily':
      return 'Cada día';
    case 'weekdays':
      return 'De lunes a viernes';
    case 'weekly':
      return 'Cada semana';
    case 'monthly':
      return 'Cada mes';
    case 'yearly':
      return 'Cada año';
    case 'custom': {
      const r = e.repRule;
      if (!r) return 'Personalizado';
      const n = Math.max(1, r.interval || 1);
      const unitMap = {
        daily: n === 1 ? 'día' : 'días',
        weekly: n === 1 ? 'semana' : 'semanas',
        monthly: n === 1 ? 'mes' : 'meses',
        yearly: n === 1 ? 'año' : 'años',
      };
      let txt = n === 1 ? `Cada ${unitMap[r.freq]}` : `Cada ${n} ${unitMap[r.freq]}`;
      if (r.freq === 'weekly' && r.byDays && r.byDays.length > 0) {
        const sortedDays = [...r.byDays].sort((a, b) => a - b);
        txt += ` (${sortedDays.map((idx) => DL[idx]).join(', ')})`;
      }
      if (r.until) txt += ` · hasta ${fmtS(r.until)}`;
      else if (r.count && r.count > 0) txt += ` · ${r.count} veces`;
      return txt;
    }
    default:
      return 'No se repite';
  }
}

export function isBirthdayEvent(e: CalendarEvent): boolean {
  return e.kind === 'cumple';
}

export function formatBirthdayTitle(e: CalendarEvent): string {
  const raw = e.title.trim();
  if (!isBirthdayEvent(e)) return raw;
  return /^cumple/i.test(raw) ? raw : `Cumpleaños de ${raw}`;
}

export function birthdayAgeOn(e: CalendarEvent, dateStr: string): number | null {
  if (!isBirthdayEvent(e) || !e.birthYear || e.birthYear < 1900) return null;
  const targetYear = Number(dateStr.slice(0, 4));
  const age = targetYear - e.birthYear;
  return age >= 0 && age <= 130 ? age : null;
}

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function matchesMonthDay(eventDate: string, targetDate: string): boolean {
  const em = Number(eventDate.slice(5, 7));
  const ed = Number(eventDate.slice(8, 10));
  const ty = Number(targetDate.slice(0, 4));
  const tm = Number(targetDate.slice(5, 7));
  const td = Number(targetDate.slice(8, 10));
  if (em === tm && ed === td) return true;
  if (em === 2 && ed === 29 && !isLeapYear(ty) && tm === 2 && td === 28) return true;
  return false;
}

function matchesCustomBase(e: CalendarEvent, occStart: string): boolean {
  const r = e.repRule;
  if (!r) return occStart === e.date;
  const interval = Math.max(1, r.interval || 1);
  if (r.until && occStart > r.until) return false;
  if (occStart < e.date) return false;

  if (r.freq === 'daily') {
    return dayDiff(e.date, occStart) % interval === 0;
  }
  if (r.freq === 'weekly') {
    const wDiff = Math.round(dayDiff(monday(e.date), monday(occStart)) / 7);
    if (wDiff < 0 || wDiff % interval !== 0) return false;
    const days = r.byDays && r.byDays.length > 0 ? r.byDays : [dow(e.date)];
    return days.includes(dow(occStart));
  }
  if (r.freq === 'monthly') {
    const y1 = Number(e.date.slice(0, 4));
    const m1 = Number(e.date.slice(5, 7));
    const d1 = Number(e.date.slice(8, 10));
    const y2 = Number(occStart.slice(0, 4));
    const m2 = Number(occStart.slice(5, 7));
    const d2 = Number(occStart.slice(8, 10));
    const mDiff = (y2 - y1) * 12 + (m2 - m1);
    return mDiff >= 0 && mDiff % interval === 0 && d1 === d2;
  }
  if (r.freq === 'yearly') {
    const y1 = Number(e.date.slice(0, 4));
    const y2 = Number(occStart.slice(0, 4));
    return y2 >= y1 && (y2 - y1) % interval === 0 && matchesMonthDay(e.date, occStart);
  }
  return false;
}

function matchesRecurrenceStart(e: CalendarEvent, occStart: string): boolean {
  if (occStart < e.date) return false;
  if (e.exDates && e.exDates.includes(occStart)) return false;

  if (!e.rep || e.rep === 'none') {
    return occStart === e.date;
  }
  if (e.rep === 'daily') return true;
  if (e.rep === 'weekdays') return dow(occStart) < 5;
  if (e.rep === 'weekly') return dow(occStart) === dow(e.date);
  if (e.rep === 'monthly') return Number(occStart.slice(8, 10)) === Number(e.date.slice(8, 10));
  if (e.rep === 'yearly') return matchesMonthDay(e.date, occStart);

  if (e.rep === 'custom') {
    if (!matchesCustomBase(e, occStart)) return false;
    const maxCount = e.repRule?.count;
    if (maxCount && maxCount > 0) {
      let seen = 0;
      const totalSpan = Math.min(3650, Math.max(0, dayDiff(e.date, occStart)));
      for (let i = 0; i <= totalSpan; i++) {
        const probe = addDays(e.date, i);
        if (matchesCustomBase(e, probe)) {
          seen++;
          if (seen > maxCount) return false;
        }
      }
      return seen <= maxCount;
    }
    return true;
  }
  return false;
}

export interface EventDaySpan {
  isMulti: boolean;
  dayNum: number;
  totalDays: number;
  occStart: string;
  occEnd: string;
}

export function eventDaySpanInfo(e: CalendarEvent, d: string): EventDaySpan | null {
  if (isBirthdayEvent(e)) {
    const ty = Number(d.slice(0, 4));
    if (e.birthYear && ty < e.birthYear) return null;
    if (e.exDates && e.exDates.includes(d)) return null;
    if (!matchesMonthDay(e.date, d)) return null;
    return { isMulti: false, dayNum: 1, totalDays: 1, occStart: d, occEnd: d };
  }

  const spanDays =
    e.endDate && e.endDate > e.date ? Math.min(60, Math.max(0, dayDiff(e.date, e.endDate))) : 0;

  if (!e.rep || e.rep === 'none') {
    const end = spanDays > 0 ? addDays(e.date, spanDays) : e.date;
    if (d < e.date || d > end) return null;
    if (e.exDates && e.exDates.includes(e.date)) return null;
    const totalDays = spanDays + 1;
    const dayNum = dayDiff(e.date, d) + 1;
    return { isMulti: totalDays > 1, dayNum, totalDays, occStart: e.date, occEnd: end };
  }

  for (let offset = 0; offset <= spanDays; offset++) {
    const occStart = addDays(d, -offset);
    if (matchesRecurrenceStart(e, occStart)) {
      const occEnd = addDays(occStart, spanDays);
      return {
        isMulti: spanDays > 0,
        dayNum: offset + 1,
        totalDays: spanDays + 1,
        occStart,
        occEnd,
      };
    }
  }
  return null;
}

export function evOn(events: CalendarEvent[], d: string): CalendarEvent[] {
  return events
    .filter((e) => eventDaySpanInfo(e, d) !== null)
    .sort((a, b) => {
      if (isBirthdayEvent(a) !== isBirthdayEvent(b)) return isBirthdayEvent(a) ? -1 : 1;
      const aInfo = eventDaySpanInfo(a, d);
      const bInfo = eventDaySpanInfo(b, d);
      const aAll = a.allDay || Boolean(aInfo?.isMulti);
      const bAll = b.allDay || Boolean(bInfo?.isMulti);
      if (aAll !== bAll) return aAll ? -1 : 1;
      return (aAll ? '' : a.start).localeCompare(bAll ? '' : b.start);
    });
}

export interface UpcomingBirthday {
  event: CalendarEvent;
  nextDate: string;
  daysUntil: number;
  age: number | null;
}

function nextOccurrenceDate(e: CalendarEvent, fromDate: string): string {
  const fromYear = Number(fromDate.slice(0, 4));
  const mm = Number(e.date.slice(5, 7));
  const dd = Number(e.date.slice(8, 10));
  const makeForYear = (y: number) => {
    const day = mm === 2 && dd === 29 && !isLeapYear(y) ? 28 : dd;
    return `${y}-${String(mm).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };
  let cand = makeForYear(fromYear);
  if (cand < fromDate) {
    cand = makeForYear(fromYear + 1);
  }
  return cand;
}

export function getBirthdaysSorted(events: CalendarEvent[], fromDate: string): UpcomingBirthday[] {
  const msPerDay = 86400000;
  const fromMs = new Date(fromDate + 'T12:00:00').getTime();
  return events
    .filter(isBirthdayEvent)
    .map((event) => {
      const nextDate = nextOccurrenceDate(event, fromDate);
      const nextMs = new Date(nextDate + 'T12:00:00').getTime();
      const daysUntil = Math.round((nextMs - fromMs) / msPerDay);
      return {
        event,
        nextDate,
        daysUntil,
        age: birthdayAgeOn(event, nextDate),
      };
    })
    .sort((a, b) => a.daysUntil - b.daysUntil || a.event.title.localeCompare(b.event.title));
}

export const tasksOn = (tasks: TaskItem[], d: string): TaskItem[] =>
  tasks.filter((t) => t.date === d);

/**
 * Parses quick text like:
 * - "Dentista 17:30"
 * - "Reunión 10:00-11:30"
 * - "09:15 Café con Laura"
 * - "Clase 18h"
 */
export function parseQuickEventText(raw: string): {
  title: string;
  allDay: boolean;
  start: string;
  dur: number;
} {
  let text = raw.trim();
  if (!text) return { title: '', allDay: true, start: '09:00', dur: 60 };

  const pad = (h: number, m: number) =>
    `${String(Math.max(0, Math.min(23, h))).padStart(2, '0')}:${String(Math.max(0, Math.min(59, m))).padStart(2, '0')}`;

  // Range e.g. 10:00-11:30 or 10:00 a 11:30
  const rangeMatch = text.match(
    /(?:^|\s)(\d{1,2}):(\d{2})\s*(?:-|a|hasta)\s*(\d{1,2}):(\d{2})(?=$|\s)/i
  );
  if (rangeMatch) {
    const sh = Number(rangeMatch[1]);
    const sm = Number(rangeMatch[2]);
    const eh = Number(rangeMatch[3]);
    const em = Number(rangeMatch[4]);
    if (sh < 24 && eh < 24 && sm < 60 && em < 60) {
      const sMin = sh * 60 + sm;
      const eMin = eh * 60 + em;
      const dur = eMin > sMin ? eMin - sMin : 60;
      const clean = text.replace(rangeMatch[0], ' ').replace(/\s+/g, ' ').trim();
      return {
        title: clean || raw.trim(),
        allDay: false,
        start: pad(sh, sm),
        dur,
      };
    }
  }

  // Single HH:MM
  const hmMatch = text.match(/(?:^|\s)(\d{1,2}):(\d{2})(?=$|\s)/);
  if (hmMatch) {
    const sh = Number(hmMatch[1]);
    const sm = Number(hmMatch[2]);
    if (sh < 24 && sm < 60) {
      const clean = text.replace(hmMatch[0], ' ').replace(/\s+/g, ' ').trim();
      return {
        title: clean || raw.trim(),
        allDay: false,
        start: pad(sh, sm),
        dur: 60,
      };
    }
  }

  // Single 18h / 9h
  const hMatch = text.match(/(?:^|\s)(\d{1,2})h(?=$|\s)/i);
  if (hMatch) {
    const sh = Number(hMatch[1]);
    if (sh < 24) {
      const clean = text.replace(hMatch[0], ' ').replace(/\s+/g, ' ').trim();
      return {
        title: clean || raw.trim(),
        allDay: false,
        start: pad(sh, 0),
        dur: 60,
      };
    }
  }

  return { title: text, allDay: true, start: '09:00', dur: 60 };
}

export interface TimedLayoutInput {
  id: string;
  startMin: number;
  endMin: number;
}

export interface TimedLayoutResult extends TimedLayoutInput {
  col: number;
  cols: number;
}

/**
 * Computes Google Calendar-style non-overlapping column positions for concurrent events.
 */
export function layoutTimedBlocks<T extends TimedLayoutInput>(items: T[]): (T & TimedLayoutResult)[] {
  if (!items.length) return [];
  const sorted = [...items].sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);
  const results: (T & TimedLayoutResult)[] = [];

  let cluster: T[] = [];
  let clusterEnd = -1;

  const flushCluster = (grp: T[]) => {
    if (!grp.length) return;
    const colEnds: number[] = [];
    const assigned = grp.map((item) => {
      let col = colEnds.findIndex((end) => end <= item.startMin);
      if (col === -1) {
        col = colEnds.length;
        colEnds.push(item.endMin);
      } else {
        colEnds[col] = item.endMin;
      }
      return { ...item, col, cols: 1 };
    });
    const totalCols = Math.max(1, colEnds.length);
    assigned.forEach((x) => {
      x.cols = totalCols;
      results.push(x);
    });
  };

  sorted.forEach((item) => {
    if (cluster.length === 0 || item.startMin < clusterEnd) {
      cluster.push(item);
      clusterEnd = Math.max(clusterEnd, item.endMin);
    } else {
      flushCluster(cluster);
      cluster = [item];
      clusterEnd = item.endMin;
    }
  });
  flushCluster(cluster);

  return results;
}
