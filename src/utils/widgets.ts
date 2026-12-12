import { DIA, DL, EVC, MESES, MESES_LOWER, MON, SUG } from '../data/constants';
import type {
  AppState,
  CalendarEvent,
  PaymentItem,
  TaskItem,
  WidgetConfig,
  WidgetKind,
  WidgetOrnament,
  WidgetSize,
  WidgetTheme,
} from '../types/universe';
import { cycModelNow, cycleMarks, type CycleMarks } from './cycle';
import { addDays, dayDiff, fmt, fmtS, getMoonPhase, monday, today, uid } from './dates';
import { hApplies, hDoneToday } from './habits';
import { formatEuro, paymentsOn, paymentUrgency } from './payments';
import {
  birthdayAgeOn,
  evOn,
  formatBirthdayTitle,
  getBirthdaysSorted,
  isBirthdayEvent,
  taskCmp,
  tasksOn,
} from './tasks';

export interface WidgetKindMeta {
  kind: WidgetKind;
  label: string;
  shortLabel: string;
  desc: string;
  isCalendar: boolean;
  defaultTitle: string;
}

export const WIDGET_KINDS: WidgetKindMeta[] = [
  {
    kind: 'cal-mes',
    label: 'Calendario del mes',
    shortLabel: 'Mes',
    desc: 'Vista mensual con citas, cumpleaños, pagos y resumen al tocar un día.',
    isCalendar: true,
    defaultTitle: 'Mi mes',
  },
  {
    kind: 'cal-agenda',
    label: 'Agenda de próximos días',
    shortLabel: 'Agenda',
    desc: 'Lista cronológica de tus próximos eventos, cumpleaños, pagos y tareas.',
    isCalendar: true,
    defaultTitle: 'Próximos días',
  },
  {
    kind: 'cal-semana',
    label: 'Semana de un vistazo',
    shortLabel: 'Semana',
    desc: 'Tira de 7 días con indicadores y el detalle del día elegido.',
    isCalendar: true,
    defaultTitle: 'Esta semana',
  },
  {
    kind: 'cal-cuenta',
    label: 'Cuenta atrás del calendario',
    shortLabel: 'Cuenta atrás',
    desc: 'Días que faltan para un cumpleaños, evento o fecha especial.',
    isCalendar: true,
    defaultTitle: 'Cuenta atrás',
  },
  {
    kind: 'habitos',
    label: 'Hábitos de hoy',
    shortLabel: 'Hábitos',
    desc: 'Tus hábitos activos para marcar con un toque.',
    isCalendar: false,
    defaultTitle: 'Mis hábitos',
  },
  {
    kind: 'pagos',
    label: 'Próximos pagos',
    shortLabel: 'Pagos',
    desc: 'Pagos y recibos pendientes con su fecha e importe.',
    isCalendar: false,
    defaultTitle: 'Pagos próximos',
  },
  {
    kind: 'frase',
    label: 'Frase y luna de hoy',
    shortLabel: 'Frase',
    desc: 'Tu frase del día y la fase lunar actual.',
    isCalendar: false,
    defaultTitle: 'Inspiración de hoy',
  },
];

export const WIDGET_SIZES: [WidgetSize, string][] = [
  ['sm', 'Pequeño'],
  ['md', 'Mediano'],
  ['lg', 'Grande'],
];

export interface WidgetThemePalette {
  id: WidgetTheme;
  label: string;
  bg: string;
  surface: string;
  ink: string;
  soft: string;
  acc: string;
  line: string;
}

export const WIDGET_THEMES: WidgetThemePalette[] = [
  {
    id: 'crema',
    label: 'Papel crema',
    bg: '#FFFCF7',
    surface: '#F7F2EA',
    ink: '#5d4a3f',
    soft: '#8f7d70',
    acc: '#B9826B',
    line: '#E6DDD0',
  },
  {
    id: 'terracota',
    label: 'Terracota',
    bg: '#F8EFE8',
    surface: '#F0E1D6',
    ink: '#533B30',
    soft: '#866758',
    acc: '#B9826B',
    line: '#E2CFC2',
  },
  {
    id: 'salvia',
    label: 'Salvia',
    bg: '#F4F6F0',
    surface: '#E8ECE1',
    ink: '#3F4736',
    soft: '#6E7763',
    acc: '#7C8565',
    line: '#D6DDD0',
  },
  {
    id: 'rosa',
    label: 'Rosa suave',
    bg: '#FAF3F3',
    surface: '#F2E4E4',
    ink: '#5B4042',
    soft: '#8D6B6E',
    acc: '#B57B80',
    line: '#E5D3D4',
  },
  {
    id: 'noche',
    label: 'Noche cálida',
    bg: '#302721',
    surface: '#241D19',
    ink: '#EFE4D6',
    soft: '#B9A999',
    acc: '#D59C84',
    line: '#453830',
  },
];

export const WIDGET_ORNAMENTS: [WidgetOrnament, string][] = [
  ['none', 'Limpio'],
  ['washi', 'Washi tape'],
  ['pin', 'Chinche'],
  ['pinza', 'Pinza'],
];

export interface WidgetPreset {
  id: string;
  name: string;
  desc: string;
  config: Partial<WidgetConfig> & { kind: WidgetKind };
}

export const WIDGET_PRESETS: WidgetPreset[] = [
  {
    id: 'preset-mes',
    name: 'Calendario del mes',
    desc: 'Mini calendario interactivo con citas, cumples y pagos.',
    config: {
      kind: 'cal-mes',
      title: 'Mi calendario',
      size: 'md',
      theme: 'crema',
      ornament: 'washi',
      showEvents: true,
      showBirthdays: true,
      showPayments: true,
      showTasks: true,
      showCycle: false,
    },
  },
  {
    id: 'preset-agenda7',
    name: 'Agenda 7 días',
    desc: 'Tus próximos 7 días de eventos y recordatorios.',
    config: {
      kind: 'cal-agenda',
      title: 'Esta semana en agenda',
      size: 'md',
      theme: 'salvia',
      ornament: 'pin',
      horizonDays: 7,
      showEvents: true,
      showBirthdays: true,
      showPayments: true,
      showTasks: false,
      showCycle: false,
    },
  },
  {
    id: 'preset-semana',
    name: 'Tira semanal',
    desc: 'Los 7 días de la semana para consultar de un vistazo.',
    config: {
      kind: 'cal-semana',
      title: 'Semana actual',
      size: 'md',
      theme: 'crema',
      ornament: 'none',
      showEvents: true,
      showBirthdays: true,
      showPayments: true,
      showTasks: true,
      showCycle: false,
    },
  },
  {
    id: 'preset-cuenta',
    name: 'Cuenta atrás especial',
    desc: 'Días que faltan para tu próximo cumple o fecha señalada.',
    config: {
      kind: 'cal-cuenta',
      title: 'Próximo cumple',
      size: 'sm',
      theme: 'rosa',
      ornament: 'pinza',
      showEvents: true,
      showBirthdays: true,
    },
  },
  {
    id: 'preset-pagos',
    name: 'Pagos del mes',
    desc: 'Próximos vencimientos e importes pendientes.',
    config: {
      kind: 'pagos',
      title: 'Pagos próximos',
      size: 'sm',
      theme: 'terracota',
      ornament: 'none',
      horizonDays: 30,
    },
  },
  {
    id: 'preset-habitos',
    name: 'Hábitos de hoy',
    desc: 'Tus hábitos activos en formato compacto.',
    config: {
      kind: 'habitos',
      title: 'Hábitos de hoy',
      size: 'sm',
      theme: 'salvia',
      ornament: 'none',
    },
  },
];

export function getWidgetMeta(kind: WidgetKind): WidgetKindMeta {
  return WIDGET_KINDS.find((k) => k.kind === kind) || WIDGET_KINDS[0];
}

export function getWidgetPalette(theme: WidgetTheme): WidgetThemePalette {
  return WIDGET_THEMES.find((t) => t.id === theme) || WIDGET_THEMES[0];
}

export function createWidgetConfig(
  overrides: Partial<WidgetConfig> = {}
): WidgetConfig {
  const kind: WidgetKind = overrides.kind || 'cal-mes';
  const meta = getWidgetMeta(kind);
  return {
    id: uid(),
    kind,
    title: overrides.title ?? meta.defaultTitle,
    size: overrides.size ?? 'md',
    theme: overrides.theme ?? 'crema',
    ornament: overrides.ornament ?? 'none',
    pinToHoy: overrides.pinToHoy ?? true,
    showEvents: overrides.showEvents ?? true,
    showBirthdays: overrides.showBirthdays ?? true,
    showPayments: overrides.showPayments ?? true,
    showTasks: overrides.showTasks ?? true,
    showCycle: overrides.showCycle ?? false,
    horizonDays: overrides.horizonDays ?? 7,
    targetEventId: overrides.targetEventId ?? null,
    targetDate: overrides.targetDate ?? null,
    targetLabel: overrides.targetLabel ?? '',
    createdAt: new Date().toISOString(),
  };
}

export interface WidgetDaySummary {
  normalEvents: CalendarEvent[];
  birthdays: CalendarEvent[];
  payments: PaymentItem[];
  pendingTasks: TaskItem[];
  allTasks: TaskItem[];
  cycle: CycleMarks | null;
}

export function getDaySummaryForWidget(
  state: AppState,
  dateStr: string,
  cfg: Pick<
    WidgetConfig,
    'showEvents' | 'showBirthdays' | 'showPayments' | 'showTasks' | 'showCycle'
  >
): WidgetDaySummary {
  const evs = evOn(state.events, dateStr);
  const birthdays = cfg.showBirthdays ? evs.filter(isBirthdayEvent) : [];
  const normalEvents = cfg.showEvents ? evs.filter((e) => !isBirthdayEvent(e)) : [];
  const payments = cfg.showPayments ? paymentsOn(state.payments || [], dateStr) : [];
  const allTasks = cfg.showTasks
    ? tasksOn(state.tasks, dateStr).slice().sort((a, b) => Number(a.done) - Number(b.done) || taskCmp(a, b, dateStr))
    : [];
  const pendingTasks = allTasks.filter((t) => !t.done);
  const cm = cfg.showCycle && state.cycle.on ? cycModelNow(state) : null;
  const cycle = cm ? cycleMarks(dateStr, cm.m, cm.preds, cm.t) : null;

  return { normalEvents, birthdays, payments, pendingTasks, allTasks, cycle };
}

export interface WidgetAgendaDay {
  date: string;
  label: string;
  normalEvents: CalendarEvent[];
  birthdays: CalendarEvent[];
  payments: PaymentItem[];
  tasks: TaskItem[];
}

export function getAgendaRangeForWidget(
  state: AppState,
  startDate: string,
  cfg: WidgetConfig
): WidgetAgendaDay[] {
  const days = Math.max(1, Math.min(60, cfg.horizonDays || 7));
  const out: WidgetAgendaDay[] = [];
  for (let i = 0; i < days; i++) {
    const dStr = addDays(startDate, i);
    const sum = getDaySummaryForWidget(state, dStr, cfg);
    if (
      sum.normalEvents.length === 0 &&
      sum.birthdays.length === 0 &&
      sum.payments.length === 0 &&
      sum.allTasks.length === 0
    ) {
      continue;
    }
    const dt = new Date(dStr + 'T12:00:00');
    const prefix = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : DIA[dt.getDay()];
    const label = `${prefix} · ${dt.getDate()} ${MON[dt.getMonth()]}`;
    out.push({
      date: dStr,
      label,
      normalEvents: sum.normalEvents,
      birthdays: sum.birthdays,
      payments: sum.payments,
      tasks: sum.allTasks,
    });
  }
  return out;
}

export interface CountdownResolved {
  label: string;
  targetDate: string;
  daysLeft: number;
  subtitle: string;
  kind: 'cumple' | 'evento' | 'custom' | 'empty';
  accentColor?: string;
}

export function getCountdownForWidget(
  state: AppState,
  cfg: WidgetConfig,
  refDate: string = today()
): CountdownResolved {
  if (cfg.targetEventId) {
    const ev = state.events.find((x) => x.id === cfg.targetEventId);
    if (ev) {
      if (isBirthdayEvent(ev)) {
        const bItem = getBirthdaysSorted([ev], refDate)[0];
        if (bItem) {
          const ageTxt =
            bItem.age !== null ? ` · cumple ${bItem.age} ${bItem.age === 1 ? 'año' : 'años'}` : '';
          return {
            label: formatBirthdayTitle(ev),
            targetDate: bItem.nextDate,
            daysLeft: bItem.daysUntil,
            subtitle: `${fmtS(bItem.nextDate)}${ageTxt}`,
            kind: 'cumple',
            accentColor: EVC[ev.c],
          };
        }
      }
      const diff = dayDiff(refDate, ev.date);
      return {
        label: ev.title,
        targetDate: ev.date,
        daysLeft: diff,
        subtitle: `${fmtS(ev.date)}${ev.allDay ? '' : ` · ${ev.start}`}`,
        kind: 'evento',
        accentColor: EVC[ev.c],
      };
    }
  }

  if (cfg.targetDate) {
    const diff = dayDiff(refDate, cfg.targetDate);
    return {
      label: (cfg.targetLabel || cfg.title || 'Fecha especial').trim(),
      targetDate: cfg.targetDate,
      daysLeft: diff,
      subtitle: fmtS(cfg.targetDate),
      kind: 'custom',
    };
  }

  // Fallback to nearest upcoming birthday or future event
  const nextBday = getBirthdaysSorted(state.events, refDate)[0];
  const nextFutureEv = state.events
    .filter((e) => !isBirthdayEvent(e) && e.date >= refDate)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  if (nextBday && (!nextFutureEv || nextBday.nextDate <= nextFutureEv.date)) {
    const ageTxt =
      nextBday.age !== null
        ? ` · cumple ${nextBday.age} ${nextBday.age === 1 ? 'año' : 'años'}`
        : '';
    return {
      label: formatBirthdayTitle(nextBday.event),
      targetDate: nextBday.nextDate,
      daysLeft: nextBday.daysUntil,
      subtitle: `${fmtS(nextBday.nextDate)}${ageTxt}`,
      kind: 'cumple',
      accentColor: EVC[nextBday.event.c],
    };
  }

  if (nextFutureEv) {
    return {
      label: nextFutureEv.title,
      targetDate: nextFutureEv.date,
      daysLeft: dayDiff(refDate, nextFutureEv.date),
      subtitle: `${fmtS(nextFutureEv.date)}${nextFutureEv.allDay ? '' : ` · ${nextFutureEv.start}`}`,
      kind: 'evento',
      accentColor: EVC[nextFutureEv.c],
    };
  }

  return {
    label: 'Elige una fecha o evento',
    targetDate: refDate,
    daysLeft: 0,
    subtitle: 'Edita este widget para vincular un cumpleaños o cita',
    kind: 'empty',
  };
}

export function getWidgetStandaloneUrl(widgetId: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set('widget', widgetId);
  url.hash = '';
  return url.toString();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function clipText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export async function exportWidgetAsPng(
  cfg: WidgetConfig,
  state: AppState,
  refDate: string = today()
): Promise<boolean> {
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const pal = getWidgetPalette(cfg.theme);
    const width = cfg.size === 'sm' ? 720 : 880;
    const height = cfg.kind === 'cal-mes' || cfg.size === 'lg' ? 880 : cfg.size === 'sm' ? 540 : 620;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Outer ambient surface
    ctx.fillStyle = pal.surface;
    ctx.fillRect(0, 0, width, height);

    // Card frame
    const pad = 34;
    const cw = width - pad * 2;
    const ch = height - pad * 2;

    ctx.save();
    ctx.shadowColor = 'rgba(60, 45, 35, 0.14)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    drawRoundedRect(ctx, pad, pad, cw, ch, 36);
    ctx.fillStyle = pal.bg;
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, pad, pad, cw, ch, 36);
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 2;
    ctx.stroke();

    const ix = pad + 40;
    const iw = cw - 80;
    let cy = pad + 52;

    // Header label + title
    ctx.fillStyle = pal.acc;
    ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText(getWidgetMeta(cfg.kind).shortLabel.toUpperCase(), ix, cy);
    cy += 38;

    ctx.fillStyle = pal.ink;
    ctx.font = '600 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(clipText(ctx, cfg.title || getWidgetMeta(cfg.kind).defaultTitle, iw), ix, cy);
    cy += 22;

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ix, cy);
    ctx.lineTo(ix + iw, cy);
    ctx.stroke();
    cy += 32;

    const tNow = today();

    if (cfg.kind === 'cal-mes') {
      const mDate = new Date(refDate + 'T12:00:00');
      const monthLabel = `${MESES[mDate.getMonth()]} ${mDate.getFullYear()}`;
      ctx.fillStyle = pal.ink;
      ctx.font = '600 28px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(monthLabel, ix, cy);
      cy += 28;

      const cellW = iw / 7;
      ctx.font = '600 17px "DM Sans", system-ui, sans-serif';
      ctx.fillStyle = pal.soft;
      ctx.textAlign = 'center';
      DL.forEach((dLbl, i) => {
        ctx.fillText(dLbl, ix + cellW * i + cellW / 2, cy);
      });
      cy += 18;

      const st = monday(refDate.slice(0, 8) + '01');
      const cellH = (pad + ch - 44 - cy) / 6;
      for (let i = 0; i < 42; i++) {
        const dStr = addDays(st, i);
        const col = i % 7;
        const row = Math.floor(i / 7);
        const cx = ix + col * cellW;
        const ry = cy + row * cellH;
        const inMonth = dStr.slice(0, 7) === refDate.slice(0, 7);
        const isTd = dStr === tNow;
        const sum = getDaySummaryForWidget(state, dStr, cfg);

        if (isTd) {
          drawRoundedRect(ctx, cx + 6, ry + 2, cellW - 12, cellH - 8, 16);
          ctx.fillStyle = pal.surface;
          ctx.fill();
          ctx.strokeStyle = pal.acc;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.fillStyle = isTd ? pal.acc : inMonth ? pal.ink : pal.soft;
        ctx.globalAlpha = inMonth ? 1 : 0.4;
        ctx.font = `${isTd ? '700' : '500'} 22px "DM Sans", system-ui, sans-serif`;
        ctx.fillText(String(Number(dStr.slice(8, 10))), cx + cellW / 2, ry + 32);

        // Dots
        const dots: string[] = [];
        if (sum.birthdays.length > 0) dots.push('#C9898D');
        if (sum.normalEvents.length > 0) dots.push(pal.acc);
        if (sum.payments.length > 0) dots.push('#C9A24D');
        if (sum.pendingTasks.length > 0) dots.push('#7C8565');
        if (sum.cycle?.period) dots.push('#B5566F');
        else if (sum.cycle?.ov) dots.push('#C9A24D');

        const dotGap = 11;
        const startDotX = cx + cellW / 2 - ((dots.length - 1) * dotGap) / 2;
        dots.slice(0, 4).forEach((colHex, di) => {
          ctx.beginPath();
          ctx.arc(startDotX + di * dotGap, ry + 50, 4, 0, Math.PI * 2);
          ctx.fillStyle = colHex;
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = 'left';
    } else if (cfg.kind === 'cal-semana') {
      const mStart = monday(refDate);
      const cellW = iw / 7;
      for (let i = 0; i < 7; i++) {
        const dStr = addDays(mStart, i);
        const cx = ix + i * cellW;
        const isTd = dStr === tNow;
        if (isTd) {
          drawRoundedRect(ctx, cx + 4, cy, cellW - 8, 92, 18);
          ctx.fillStyle = pal.surface;
          ctx.fill();
          ctx.strokeStyle = pal.acc;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = pal.soft;
        ctx.font = '500 17px "DM Sans", system-ui, sans-serif';
        ctx.fillText(DL[i], cx + cellW / 2, cy + 28);
        ctx.fillStyle = isTd ? pal.acc : pal.ink;
        ctx.font = '600 26px "DM Sans", system-ui, sans-serif';
        ctx.fillText(String(Number(dStr.slice(8, 10))), cx + cellW / 2, cy + 62);
      }
      ctx.textAlign = 'left';
      cy += 126;

      const sum = getDaySummaryForWidget(state, refDate, cfg);
      ctx.fillStyle = pal.soft;
      ctx.font = '500 19px "DM Sans", system-ui, sans-serif';
      ctx.fillText(fmt(refDate), ix, cy);
      cy += 34;

      const lines: string[] = [
        ...sum.birthdays.map((b) => `Cumpleaños: ${b.title}`),
        ...sum.normalEvents.map((e) => `${e.allDay ? 'Todo el día' : e.start} · ${e.title}`),
        ...sum.payments.map((p) => `Pago: ${p.title}${p.amount != null ? ` (${formatEuro(p.amount)})` : ''}`),
        ...sum.allTasks.map((t) => `${t.done ? '✓' : '○'} ${t.t}`),
      ];
      if (lines.length === 0) {
        ctx.fillStyle = pal.soft;
        ctx.font = '400 22px "DM Sans", system-ui, sans-serif';
        ctx.fillText('Día despejado en tu calendario.', ix, cy);
      } else {
        lines.slice(0, 6).forEach((ln) => {
          ctx.fillStyle = pal.ink;
          ctx.font = '500 22px "DM Sans", system-ui, sans-serif';
          ctx.fillText(clipText(ctx, ln, iw), ix, cy);
          cy += 38;
        });
      }
    } else if (cfg.kind === 'cal-agenda') {
      const groups = getAgendaRangeForWidget(state, tNow, cfg);
      if (groups.length === 0) {
        ctx.fillStyle = pal.soft;
        ctx.font = '400 22px "DM Sans", system-ui, sans-serif';
        ctx.fillText(`Sin citas ni recordatorios en los próximos ${cfg.horizonDays} días.`, ix, cy + 16);
      } else {
        for (const grp of groups) {
          if (cy > pad + ch - 76) break;
          ctx.fillStyle = pal.acc;
          ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
          ctx.fillText(grp.label.toUpperCase(), ix, cy);
          cy += 28;
          const rows = [
            ...grp.birthdays.map((b) => `Cumpleaños: ${b.title}`),
            ...grp.normalEvents.map((e) => `${e.allDay ? 'Todo el día' : e.start} · ${e.title}`),
            ...grp.payments.map((p) => `Pago: ${p.title}${p.amount != null ? ` · ${formatEuro(p.amount)}` : ''}`),
            ...grp.tasks.map((t) => `${t.done ? '✓' : '○'} ${t.t}`),
          ];
          for (const r of rows.slice(0, 3)) {
            if (cy > pad + ch - 48) break;
            ctx.fillStyle = pal.ink;
            ctx.font = '500 21px "DM Sans", system-ui, sans-serif';
            ctx.fillText(clipText(ctx, r, iw), ix + 10, cy);
            cy += 32;
          }
          cy += 12;
        }
      }
    } else if (cfg.kind === 'cal-cuenta') {
      const cd = getCountdownForWidget(state, cfg, tNow);
      const bigTxt =
        cd.kind === 'empty'
          ? '—'
          : cd.daysLeft === 0
            ? '¡Hoy!'
            : cd.daysLeft === 1
              ? '1 día'
              : cd.daysLeft > 1
                ? `${cd.daysLeft} días`
                : `Hace ${Math.abs(cd.daysLeft)} d`;
      ctx.fillStyle = cd.accentColor && !cd.accentColor.startsWith('var(') ? cd.accentColor : pal.acc;
      ctx.font = '600 84px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(bigTxt, ix, cy + 68);
      cy += 108;
      ctx.fillStyle = pal.ink;
      ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(clipText(ctx, cd.label, iw), ix, cy);
      cy += 34;
      ctx.fillStyle = pal.soft;
      ctx.font = '400 21px "DM Sans", system-ui, sans-serif';
      ctx.fillText(clipText(ctx, cd.subtitle, iw), ix, cy);
    } else if (cfg.kind === 'habitos') {
      const habs = state.habits.filter(hApplies);
      if (habs.length === 0) {
        ctx.fillStyle = pal.soft;
        ctx.font = '400 22px "DM Sans", system-ui, sans-serif';
        ctx.fillText('No tienes hábitos activos para hoy.', ix, cy + 16);
      } else {
        habs.slice(0, 7).forEach((h) => {
          const done = hDoneToday(h);
          ctx.fillStyle = done ? pal.acc : pal.ink;
          ctx.font = '500 23px "DM Sans", system-ui, sans-serif';
          ctx.fillText(clipText(ctx, `${done ? '✓' : '○'}  ${h.n}`, iw), ix, cy + 12);
          cy += 42;
        });
      }
    } else if (cfg.kind === 'pagos') {
      const horizon = Math.max(7, cfg.horizonDays || 30);
      const list = (state.payments || [])
        .filter((p) => !p.done && dayDiff(tNow, p.dueDate) <= horizon)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      if (list.length === 0) {
        ctx.fillStyle = pal.soft;
        ctx.font = '400 22px "DM Sans", system-ui, sans-serif';
        ctx.fillText('Todo al día en este periodo.', ix, cy + 16);
      } else {
        list.slice(0, 6).forEach((p) => {
          const amt = formatEuro(p.amount);
          const urg = paymentUrgency(p.dueDate, tNow);
          ctx.fillStyle = pal.ink;
          ctx.font = '500 22px "DM Sans", system-ui, sans-serif';
          ctx.fillText(clipText(ctx, p.title, iw - 150), ix, cy + 10);
          ctx.textAlign = 'right';
          ctx.fillStyle = pal.acc;
          ctx.fillText(amt || urg.text, ix + iw, cy + 10);
          ctx.textAlign = 'left';
          ctx.fillStyle = pal.soft;
          ctx.font = '400 17px "DM Sans", system-ui, sans-serif';
          ctx.fillText(urg.text, ix, cy + 34);
          cy += 58;
        });
      }
    } else {
      const dn = Math.floor(new Date(tNow + 'T12:00:00').getTime() / 86400000);
      const phrase =
        (state.affirmHoyId && state.affirm.find((a) => a.id === state.affirmHoyId)?.text) ||
        (state.affirm.length > 0 ? state.affirm[dn % state.affirm.length].text : SUG[dn % SUG.length]);
      const moon = getMoonPhase(new Date(tNow + 'T12:00:00'));
      ctx.fillStyle = pal.soft;
      ctx.font = '500 20px "DM Sans", system-ui, sans-serif';
      ctx.fillText(`${fmtS(tNow)} · ${moon.nombre}`, ix, cy + 10);
      cy += 58;
      ctx.fillStyle = pal.ink;
      ctx.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
      const words = `“${phrase}”`.split(/\s+/);
      let line = '';
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > iw) {
          ctx.fillText(line, ix, cy);
          cy += 44;
          line = w;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, ix, cy);
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return false;

    const slug = (cfg.title || cfg.kind)
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '') || 'widget';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mi-universo-${slug}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

export function formatMonthYearTitle(ymOrDate: string): string {
  const m = Number(ymOrDate.slice(5, 7)) - 1;
  const y = Number(ymOrDate.slice(0, 4));
  return `${MESES[m] || MESES_LOWER[0]} ${y}`;
}
