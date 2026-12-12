import { MESES_LOWER, PAYMENT_FREQ_LABEL } from '../data/constants';
import type { PaymentFreq, PaymentItem, PaymentLogEntry } from '../types/universe';
import { dayDiff, fmtS, today, uid } from './dates';

export function formatEuro(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return '';
  const hasDecimals = Math.abs(amount - Math.round(amount)) > 0.001;
  return `${amount.toLocaleString('es-ES', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })} €`;
}

export function freqMonthsStep(freq: PaymentFreq): number {
  switch (freq) {
    case 'monthly':
      return 1;
    case 'bimonthly':
      return 2;
    case 'quarterly':
      return 3;
    case 'semiannual':
      return 6;
    case 'yearly':
      return 12;
    default:
      return 0;
  }
}

export function nextCycleDate(dueDate: string, freq: PaymentFreq, anchorDay?: number): string {
  const step = freqMonthsStep(freq);
  if (!step) return dueDate;
  const y = Number(dueDate.slice(0, 4));
  const m = Number(dueDate.slice(5, 7)); // 1..12
  const origDay = anchorDay && anchorDay >= 1 && anchorDay <= 31 ? anchorDay : Number(dueDate.slice(8, 10));
  const totalMonths = y * 12 + (m - 1) + step;
  const ny = Math.floor(totalMonths / 12);
  const nm = (totalMonths % 12) + 1;
  const maxD = new Date(ny, nm, 0).getDate();
  const nd = Math.min(origDay, maxD);
  return `${ny}-${String(nm).padStart(2, '0')}-${String(nd).padStart(2, '0')}`;
}

export function paymentFreqDetail(
  p: Pick<PaymentItem, 'freq' | 'dueDate' | 'dayOfMonth'>
): string {
  if (p.freq === 'once') return 'Puntual';
  const dayNum = p.dayOfMonth || Number(p.dueDate.slice(8, 10));
  const monthIdx = Math.max(0, Math.min(11, Number(p.dueDate.slice(5, 7)) - 1));
  if (p.freq === 'monthly') return `Día ${dayNum} de cada mes`;
  if (p.freq === 'yearly') return `Cada año · ${dayNum} ${MESES_LOWER[monthIdx]}`;
  return `${PAYMENT_FREQ_LABEL[p.freq]} · día ${dayNum}`;
}

export function paymentUrgency(
  dueDate: string,
  refDate: string = today()
): { text: string; kind: 'overdue' | 'today' | 'soon' | 'later' } {
  const diff = dayDiff(refDate, dueDate);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return {
      text: abs === 1 ? 'Venció ayer' : `Vencido hace ${abs} días`,
      kind: 'overdue',
    };
  }
  if (diff === 0) return { text: 'Vence hoy', kind: 'today' };
  if (diff === 1) return { text: 'Mañana', kind: 'soon' };
  if (diff <= 7) return { text: `En ${diff} días`, kind: 'soon' };
  return { text: fmtS(dueDate), kind: 'later' };
}

export function paymentMatchesDate(p: PaymentItem, targetDate: string): boolean {
  if (p.done || p.showInCal === false || !p.dueDate) return false;
  if (p.freq === 'once') return targetDate === p.dueDate;
  if (targetDate < p.dueDate) return false;
  if (targetDate === p.dueDate) return true;

  let probe = p.dueDate;
  const anchor = p.dayOfMonth || Number(p.dueDate.slice(8, 10));
  for (let i = 0; i < 48; i++) {
    probe = nextCycleDate(probe, p.freq, anchor);
    if (probe === targetDate) return true;
    if (probe > targetDate) return false;
  }
  return false;
}

export function paymentsOn(payments: PaymentItem[], d: string): PaymentItem[] {
  return payments
    .filter((p) => paymentMatchesDate(p, d))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function markPaymentPaid(p: PaymentItem, paidAtDate: string = today()): PaymentItem {
  if (p.freq === 'once') {
    return {
      ...p,
      done: true,
      paidAt: paidAtDate,
    };
  }
  const anchor = p.dayOfMonth || Number(p.dueDate.slice(8, 10));
  const entry: PaymentLogEntry = {
    id: uid(),
    dueDate: p.dueDate,
    paidAt: paidAtDate,
    amount: p.amount,
  };
  const nextHistory = [entry, ...(p.history || [])].slice(0, 24);
  return {
    ...p,
    dueDate: nextCycleDate(p.dueDate, p.freq, anchor),
    history: nextHistory,
  };
}

export function undoLastPayment(p: PaymentItem): PaymentItem {
  if (p.freq === 'once') {
    return { ...p, done: false, paidAt: null };
  }
  const hist = p.history || [];
  if (hist.length === 0) return p;
  const [latest, ...rest] = hist;
  return {
    ...p,
    dueDate: latest.dueDate,
    history: rest,
  };
}
