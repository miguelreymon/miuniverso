import React, { useState } from 'react';
import type {
  AppState,
  CalendarEvent,
  CycleConfig,
  EventColor,
  EventKind,
  EventRepeat,
  HabitFreq,
  HabitPeriod,
  PaymentCat,
  PaymentFreq,
  PaymentItem,
  PeriodIntensity,
  RecurrenceRule,
  SubtaskItem,
  ThemeMode,
} from '../types/universe';
import {
  CAKE_SVG,
  CHECK_SVG,
  DL,
  EVC,
  EVC_LABEL,
  HABIT_ICONS,
  INT,
  MESES,
  PAYMENT_CAT_LIST,
  PAYMENT_FREQ_LIST,
  PRI,
  REMINDER_OPTS,
  RQ,
  RSP,
} from '../data/constants';
import { addDays, avg, dow, fmt, fmtS, formatDecimal, iso, today, uid } from '../utils/dates';
import { freqTxt, hFreq, hIcon, habBest, habProg, logN, pctMonth, streak, unitTxt } from '../utils/habits';
import { formatEuro, paymentFreqDetail } from '../utils/payments';
import {
  birthdayAgeOn,
  endT,
  eventReminders,
  formatBirthdayTitle,
  formatDuration,
  isBirthdayEvent,
  minutesToTime,
  reminderLabel,
  repeatSummary,
  timeToMinutes,
} from '../utils/tasks';
import {
  parseSpokenNote,
  useVoiceDictation,
  type ParsedVoiceNote,
  type VoiceNoteKind,
} from '../utils/voice';
import { VoiceMicButton } from './VoiceMicButton';

export interface TaskDraft {
  t: string;
  date: string | null;
  time: string | null;
  pri: number;
  notes: string;
  subs: SubtaskItem[];
  done: boolean;
}

export interface EventDraft {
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

export interface HabitDraft {
  n: string;
  freq: HabitFreq;
  days: number[] | null;
}

export interface PeriodDraft {
  start: string;
  end: string | null;
  intensity: PeriodIntensity;
}

export interface PaymentDraft {
  title: string;
  amountText: string;
  dueDate: string;
  freq: PaymentFreq;
  dayOfMonth: number;
  cat: PaymentCat;
  autopay: boolean;
  showInCal: boolean;
  notes: string;
}

export type ModalState =
  | { k: 'ask'; msg: string; ok?: string; fn: () => void }
  | { k: 'cap'; t: 'tarea' }
  | { k: 'name' }
  | { k: 'task'; id: string | null; e: TaskDraft }
  | { k: 'event'; id: string | null; e: EventDraft; occDate?: string }
  | { k: 'evd'; ev: CalendarEvent; occDate: string }
  | { k: 'habm'; id: string | null; e: HabitDraft }
  | { k: 'habd'; id: string; m: string }
  | { k: 'per'; id: string | null; e: PeriodDraft }
  | { k: 'pago'; id: string | null; e: PaymentDraft }
  | { k: 'voz'; defaultKind?: VoiceNoteKind; defaultDate?: string }
  | { k: 'bal'; ws: string }
  | { k: 'refm'; ym: string }
  | { k: 'set' };

interface ModalsProps {
  modal: ModalState | null;
  state: AppState;
  onClose: () => void;
  onAsk: (msg: string, fn: () => void, ok?: string) => void;
  onToast: (msg: string) => void;
  onSaveQuickTask: (title: string, date: string | null) => void;
  onSaveVoiceNote: (note: ParsedVoiceNote) => void;
  onSaveName: (name: string) => void;
  onSaveTask: (id: string | null, draft: TaskDraft) => void;
  onDeleteTask: (id: string) => void;
  onSaveEvent: (id: string | null, draft: EventDraft) => void;
  onDeleteEvent: (id: string) => void;
  onExcludeEventOccurrence: (id: string, occDate: string) => void;
  onMoveEventDate: (id: string, nextDate: string) => void;
  onDuplicateEvent: (ev: CalendarEvent, occDate: string) => void;
  onEditEventFromDetail: (ev: CalendarEvent, occDate: string) => void;
  onSaveHabit: (id: string | null, draft: HabitDraft) => void;
  onOpenEditHabit: (id: string) => void;
  onToggleHabitPause: (id: string) => void;
  onArchiveHabit: (id: string) => void;
  onDeleteHabit: (id: string) => void;
  onChangeHabitMonth: (nextMonth: string) => void;
  onSavePeriod: (id: string | null, draft: PeriodDraft) => void;
  onDeletePeriod: (id: string) => void;
  onSavePago: (id: string | null, draft: PaymentDraft) => void;
  onDeletePago: (id: string) => void;
  onMarkPagoPaid: (id: string) => void;
  onUndoPagoPaid: (id: string) => void;
  onSaveBalance: (ws: string, a: string, b: string) => void;
  onSaveMonthlyReflection: (ym: string, vals: Record<'q0' | 'q1' | 'q2' | 'q3' | 'q4' | 'sp', string>) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onToggleCartasInv: () => void;
  onSaveCycle: (cfg: Pick<CycleConfig, 'on' | 'len' | 'plen' | 'remind' | 'remindOv'>) => void;
  onExportBackup: () => void;
  onImportBackupFile: (file: File) => void;
  onVerifyBackup: () => void;
}

function weekStats(state: AppState, ws: string) {
  const we = addDays(ws, 6);
  let td = 0;
  let hdn = 0;
  state.tasks.forEach((t) => {
    if (t.done && t.doneAt && t.doneAt >= ws && t.doneAt <= we) td++;
  });
  const ms: number[] = [];
  const es: number[] = [];
  for (let i = 0; i < 7; i++) {
    const x = state.mood[addDays(ws, i)];
    if (x && x.m) ms.push(x.m);
    if (x && x.e) es.push(x.e);
  }
  state.habits.forEach((h) => {
    for (let i = 0; i < 7; i++) {
      if (logN(h, addDays(ws, i)) > 0) hdn++;
    }
  });
  return {
    tasks: td,
    habDays: hdn,
    mood: ms.length ? avg(ms) : 0,
    energy: es.length ? avg(es) : 0,
    grat: state.grat.filter((g) => g.date >= ws && g.date <= we).length,
  };
}

const CapModal: React.FC<{
  onSave: (title: string, date: string | null) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}> = ({ onSave, onToast, onClose }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today());

  return (
    <div className="ov">
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Nueva tarea"
        onSubmit={(e) => {
          e.preventDefault();
          const v = title.trim();
          if (!v) return;
          onSave(v, date || null);
        }}
      >
        <h2>Nueva tarea</h2>
        <label>
          ¿Qué quieres recordar?
          <div className="voz-field-row">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Escribe o dicta la tarea"
              autoComplete="off"
            />
            <VoiceMicButton
              onTranscript={(txt) => setTitle((prev) => (prev ? `${prev} ${txt}` : txt))}
              onError={onToast}
              ariaLabel="Dictar tarea"
            />
          </div>
        </label>
        <label>
          Fecha (opcional)
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <button className="btn">Guardar</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
};

const NameModal: React.FC<{
  initialName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}> = ({ initialName, onSave, onClose }) => {
  const [val, setVal] = useState(initialName);
  return (
    <div className="ov">
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Tu nombre"
        onSubmit={(e) => {
          e.preventDefault();
          const v = val.trim();
          if (!v) return;
          onSave(v);
        }}
      >
        <h2>¿Cómo te llamas?</h2>
        <label>
          Tu nombre
          <input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            required
            autoComplete="off"
          />
        </label>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button className="btn">Guardar</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
};

const TaskModal: React.FC<{
  id: string | null;
  initial: TaskDraft;
  onSave: (id: string | null, draft: TaskDraft) => void;
  onDelete: (id: string) => void;
  onAsk: (msg: string, fn: () => void) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}> = ({ id, initial, onSave, onDelete, onAsk, onToast, onClose }) => {
  const [draft, setDraft] = useState<TaskDraft>(() => ({
    ...initial,
    subs: initial.subs.map((s) => ({ ...s })),
  }));
  const [subInput, setSubInput] = useState('');

  const addSubtask = () => {
    const v = subInput.trim();
    if (!v) return;
    setDraft((prev) => ({
      ...prev,
      subs: [...prev.subs, { id: uid(), t: v, done: false }],
    }));
    setSubInput('');
  };

  const postponeBy = (days: number) => {
    const d = today();
    const base = draft.date && draft.date > d ? draft.date : d;
    setDraft((prev) => ({ ...prev, date: addDays(base, days) }));
  };

  return (
    <div className="ov">
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Tarea"
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.t.trim()) return;
          onSave(id, { ...draft, t: draft.t.trim() });
        }}
      >
        <h2>{id ? 'Editar tarea' : 'Nueva tarea'}</h2>
        <label>
          Título
          <div className="voz-field-row">
            <input
              value={draft.t}
              onChange={(e) => setDraft({ ...draft, t: e.target.value })}
              required
              autoComplete="off"
            />
            <VoiceMicButton
              onTranscript={(txt) =>
                setDraft((prev) => ({ ...prev, t: prev.t ? `${prev.t} ${txt}` : txt }))
              }
              onError={onToast}
              ariaLabel="Dictar título de la tarea"
            />
          </div>
        </label>
        <div className="two">
          <label>
            Fecha
            <input
              type="date"
              value={draft.date || ''}
              onChange={(e) => setDraft({ ...draft, date: e.target.value || null })}
            />
          </label>
          <label>
            Hora
            <input
              type="time"
              value={draft.time || ''}
              onChange={(e) => setDraft({ ...draft, time: e.target.value || null })}
            />
          </label>
        </div>
        <div className="two">
          <label>
            Prioridad
            <select
              value={draft.pri}
              onChange={(e) => setDraft({ ...draft, pri: Number(e.target.value) })}
            >
              {PRI.map((p, i) => (
                <option key={i} value={i}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="ck" style={{ marginTop: 26 }}>
            <input
              type="checkbox"
              checked={draft.done}
              onChange={(e) => setDraft({ ...draft, done: e.target.checked })}
            />{' '}
            Completada
          </label>
        </div>
        <div className="label" style={{ marginTop: 12 }}>
          Posponer
        </div>
        <div className="sy">
          <button type="button" className="pill" onClick={() => postponeBy(1)}>
            Mañana
          </button>
          <button type="button" className="pill" onClick={() => postponeBy(7)}>
            Dentro de una semana
          </button>
        </div>
        <label>
          Notas
          <div className="voz-textarea-wrap">
            <textarea
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              style={{ minHeight: 60 }}
            />
            <VoiceMicButton
              compact={false}
              label="Dictar nota"
              onTranscript={(txt) =>
                setDraft((prev) => ({
                  ...prev,
                  notes: prev.notes ? `${prev.notes} ${txt}` : txt,
                }))
              }
              onError={onToast}
              ariaLabel="Dictar notas de la tarea"
            />
          </div>
        </label>
        <div className="label" style={{ marginTop: 12 }}>
          Subtareas
        </div>
        {draft.subs.map((s) => (
          <div key={s.id} className={`row${s.done ? ' done' : ''}`}>
            <button
              type="button"
              className={`chk${s.done ? ' on' : ''}`}
              aria-label="Marcar subtarea"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  subs: prev.subs.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)),
                }))
              }
              dangerouslySetInnerHTML={{ __html: CHECK_SVG }}
            />
            <span className="t">{s.t}</span>
            <button
              type="button"
              className="x"
              aria-label="Quitar subtarea"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  subs: prev.subs.filter((x) => x.id !== s.id),
                }))
              }
            >
              ×
            </button>
          </div>
        ))}
        <div className="add">
          <input
            id="subin"
            value={subInput}
            onChange={(e) => setSubInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSubtask();
              }
            }}
            placeholder="Nueva subtarea"
            aria-label="Nueva subtarea"
            autoComplete="off"
          />
          <button type="button" className="btn ghost" onClick={addSubtask}>
            Añadir
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button className="btn">Guardar</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
          {id && (
            <button
              type="button"
              className="btn ghost"
              style={{ marginLeft: 'auto' }}
              onClick={() => onAsk('¿Borrar esta tarea?', () => onDelete(id))}
            >
              Borrar
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

function safeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
  } catch {
    return null;
  }
  return null;
}

const EventDetailModal: React.FC<{
  ev: CalendarEvent;
  occDate: string;
  onEdit: () => void;
  onDuplicate: () => void;
  onMoveDate: (nextDate: string) => void;
  onDeleteSeries: () => void;
  onDeleteOccurrence: () => void;
  onAsk: (msg: string, fn: () => void, ok?: string) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}> = ({
  ev,
  occDate,
  onEdit,
  onDuplicate,
  onMoveDate,
  onDeleteSeries,
  onDeleteOccurrence,
  onAsk,
  onToast,
  onClose,
}) => {
  const isBday = isBirthdayEvent(ev);
  const age = isBday ? birthdayAgeOn(ev, occDate) : null;
  const isRecurring = !isBday && ev.rep !== 'none';
  const rems = eventReminders(ev);
  const safeUrl = safeExternalUrl(ev.url);
  const hasMultiDay = !isBday && ev.endDate && ev.endDate > ev.date;

  const whenLine = (() => {
    if (isBday) {
      return `${fmt(occDate)}${age !== null ? ` · cumple ${age} ${age === 1 ? 'año' : 'años'}` : ''}`;
    }
    if (hasMultiDay && ev.endDate) {
      return ev.allDay
        ? `${fmtS(ev.date)} – ${fmtS(ev.endDate)} · Todo el día`
        : `${fmtS(ev.date)} ${ev.start} – ${fmtS(ev.endDate)} ${endT(ev)}`;
    }
    return ev.allDay
      ? `${fmt(occDate)} · Todo el día`
      : `${fmt(occDate)} · ${ev.start}–${endT(ev)} (${formatDuration(ev.dur)})`;
  })();

  return (
    <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet gcal-sheet" role="dialog" aria-modal="true" aria-label={ev.title}>
        <div className="gcal-det-head">
          <div className="gcal-det-title">
            <span className="gcal-color-dot" style={{ background: EVC[ev.c] }} />
            <div>
              <h2>
                {isBday ? (
                  <span className="ev-bday-title">
                    <span className="bday-ic" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
                    <span>{formatBirthdayTitle(ev)}</span>
                  </span>
                ) : (
                  ev.title
                )}
              </h2>
              <p className="gcal-det-when">{whenLine}</p>
            </div>
          </div>
          <button type="button" className="x" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </div>

        <div className="gcal-det-meta">
          {(isRecurring || isBday) && (
            <div className="gcal-det-row">
              <span className="gcal-det-k">Repetición</span>
              <span>{isBday ? 'Cada año' : repeatSummary(ev)}</span>
            </div>
          )}
          {!isBday && ev.busy && (
            <div className="gcal-det-row">
              <span className="gcal-det-k">Estado</span>
              <span>{ev.busy === 'free' ? 'Disponible' : 'Ocupado'}</span>
            </div>
          )}
          {ev.loc && (
            <div className="gcal-det-row">
              <span className="gcal-det-k">Lugar</span>
              <span>{ev.loc}</span>
            </div>
          )}
          {safeUrl && (
            <div className="gcal-det-row">
              <span className="gcal-det-k">Enlace</span>
              <button
                type="button"
                className="lnk"
                style={{ padding: 0 }}
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(safeUrl).catch(() => {});
                  }
                  onToast('Enlace copiado');
                }}
              >
                {ev.url} · Copiar
              </button>
            </div>
          )}
          {ev.guests && (
            <div className="gcal-det-row">
              <span className="gcal-det-k">Personas</span>
              <span>{ev.guests}</span>
            </div>
          )}
          {rems.length > 0 && (
            <div className="gcal-det-row">
              <span className="gcal-det-k">Avisos</span>
              <span>{rems.map(reminderLabel).join(' · ')}</span>
            </div>
          )}
          {ev.notes && (
            <div className="gcal-det-notes">
              <span className="gcal-det-k">{isBday ? 'Ideas o notas' : 'Notas'}</span>
              <p>{ev.notes}</p>
            </div>
          )}
        </div>

        {!isBday && !isRecurring && (
          <div className="gcal-quick-move">
            <span>Mover:</span>
            <button
              type="button"
              className="pill"
              onClick={() => {
                onMoveDate(addDays(ev.date, 1));
                onClose();
              }}
            >
              +1 día
            </button>
            <button
              type="button"
              className="pill"
              onClick={() => {
                onMoveDate(addDays(ev.date, 7));
                onClose();
              }}
            >
              +1 semana
            </button>
          </div>
        )}

        <div className="gcal-det-actions">
          <button type="button" className="btn" onClick={onEdit}>
            Editar
          </button>
          <button type="button" className="btn ghost" onClick={onDuplicate}>
            Duplicar
          </button>
          {isRecurring ? (
            <>
              <button
                type="button"
                className="btn ghost"
                onClick={() =>
                  onAsk('¿Quitar solo la repetición de este día?', () => {
                    onDeleteOccurrence();
                    onClose();
                  }, 'Quitar día')
                }
              >
                Quitar hoy
              </button>
              <button
                type="button"
                className="btn ghost danger-txt"
                onClick={() =>
                  onAsk('¿Borrar toda la serie de este evento?', () => {
                    onDeleteSeries();
                    onClose();
                  })
                }
              >
                Borrar serie
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn ghost danger-txt"
              style={{ marginLeft: 'auto' }}
              onClick={() =>
                onAsk(
                  isBday ? '¿Borrar este cumpleaños?' : '¿Borrar este evento?',
                  () => {
                    onDeleteSeries();
                    onClose();
                  }
                )
              }
            >
              Borrar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const EventModal: React.FC<{
  id: string | null;
  occDate?: string;
  initial: EventDraft;
  onSave: (id: string | null, draft: EventDraft) => void;
  onSaveAsTask: (draft: TaskDraft) => void;
  onDuplicate: (draft: EventDraft) => void;
  onDelete: (id: string) => void;
  onExcludeOccurrence?: (id: string, occDate: string) => void;
  onAsk: (msg: string, fn: () => void, ok?: string) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}> = ({
  id,
  occDate,
  initial,
  onSave,
  onSaveAsTask,
  onDuplicate,
  onDelete,
  onExcludeOccurrence,
  onAsk,
  onToast,
  onClose,
}) => {
  type SheetTab = 'evento' | 'tarea' | 'cumple';
  const [sheetTab, setSheetTab] = useState<SheetTab>(() =>
    initial.kind === 'cumple' ? 'cumple' : 'evento'
  );
  const [draft, setDraft] = useState<EventDraft>(() => ({
    ...initial,
    endDate: initial.endDate && initial.endDate >= initial.date ? initial.endDate : initial.date,
    kind: initial.kind === 'cumple' ? 'cumple' : 'evento',
    birthYear: initial.birthYear ?? null,
    rems: eventReminders(initial),
    repRule: initial.repRule || {
      freq: 'weekly',
      interval: 1,
      byDays: [dow(initial.date || today())],
      until: null,
      count: null,
    },
    guests: initial.guests || '',
    url: initial.url || '',
    busy: initial.busy || 'busy',
  }));
  const [endTime, setEndTime] = useState<string>(() => endT(initial));
  const [taskPri, setTaskPri] = useState<number>(0);
  const [birthYearText, setBirthYearText] = useState<string>(() =>
    initial.birthYear ? String(initial.birthYear) : ''
  );
  const [showMoreFields, setShowMoreFields] = useState<boolean>(() =>
    Boolean(initial.loc || initial.notes || initial.guests || initial.url || initial.busy === 'free')
  );

  const isBirthday = sheetTab === 'cumple';
  const isTaskTab = sheetTab === 'tarea';
  const curYear = Number(today().slice(0, 4));
  const parsedMonth = Math.max(1, Math.min(12, Number(draft.date.slice(5, 7)) || 1));
  const parsedDay = Math.max(1, Math.min(31, Number(draft.date.slice(8, 10)) || 1));
  const maxDayInMonth =
    parsedMonth === 2
      ? 29
      : [4, 6, 9, 11].includes(parsedMonth)
        ? 30
        : 31;
  const clampedDay = Math.min(parsedDay, maxDayInMonth);

  const setBirthdayMonthDay = (nextMonth: number, nextDay: number) => {
    const mMax = nextMonth === 2 ? 29 : [4, 6, 9, 11].includes(nextMonth) ? 30 : 31;
    const dFinal = Math.max(1, Math.min(mMax, nextDay));
    const yPart =
      Number(birthYearText) >= 1900 && Number(birthYearText) <= curYear + 1
        ? Number(birthYearText)
        : curYear;
    const safeYear = nextMonth === 2 && dFinal === 29 ? 2024 : yPart;
    setDraft((prev) => ({
      ...prev,
      date: `${safeYear}-${String(nextMonth).padStart(2, '0')}-${String(dFinal).padStart(2, '0')}`,
    }));
  };

  const parsedBirthYear = (() => {
    const n = Number(birthYearText.trim());
    return Number.isInteger(n) && n >= 1900 && n <= curYear + 1 ? n : null;
  })();

  const nextBirthdayAge = (() => {
    if (!parsedBirthYear) return null;
    const tStr = today();
    const mmdd = `${String(parsedMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
    const targetYear = mmdd >= tStr.slice(5) ? curYear : curYear + 1;
    const age = targetYear - parsedBirthYear;
    return age >= 0 && age <= 130 ? age : null;
  })();

  const handleStartDateChange = (nextStartDate: string) => {
    setDraft((prev) => {
      const prevEnd = prev.endDate && prev.endDate >= prev.date ? prev.endDate : prev.date;
      const diff = Math.max(
        0,
        Math.round(
          (new Date(prevEnd + 'T12:00:00').getTime() - new Date(prev.date + 'T12:00:00').getTime()) /
            86400000
        )
      );
      const nextEnd = nextStartDate ? addDays(nextStartDate, diff) : nextStartDate;
      return { ...prev, date: nextStartDate, endDate: nextEnd };
    });
  };

  const handleStartTimeChange = (nextStart: string) => {
    setDraft((prev) => {
      const sMin = timeToMinutes(nextStart);
      const nextEnd = minutesToTime(sMin + (prev.dur || 60));
      setEndTime(nextEnd);
      return { ...prev, start: nextStart };
    });
  };

  const handleEndTimeChange = (nextEnd: string) => {
    setEndTime(nextEnd);
    setDraft((prev) => {
      const sMin = timeToMinutes(prev.start);
      const eMin = timeToMinutes(nextEnd);
      if (eMin > sMin) {
        return { ...prev, dur: eMin - sMin };
      }
      // If user picks an end time earlier than start on same day, keep minimum 15 min duration
      const fallbackDur = Math.max(15, prev.dur || 60);
      return { ...prev, dur: fallbackDur };
    });
  };

  const applyQuickDuration = (mins: number) => {
    setDraft((prev) => {
      setEndTime(minutesToTime(timeToMinutes(prev.start) + mins));
      return { ...prev, dur: mins, allDay: false };
    });
  };

  const remsList = draft.rems || [];
  const addReminder = () => {
    const used = new Set(remsList);
    const nextOpt = REMINDER_OPTS.find(([k]) => !used.has(k))?.[0] || '15';
    setDraft((prev) => ({ ...prev, rems: [...(prev.rems || []), nextOpt] }));
  };

  const updateReminder = (idx: number, val: string) => {
    setDraft((prev) => {
      const next = [...(prev.rems || [])];
      next[idx] = val;
      return { ...prev, rems: next };
    });
  };

  const removeReminder = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      rems: (prev.rems || []).filter((_, i) => i !== idx),
    }));
  };

  const buildCleanedEventDraft = (): EventDraft => {
    const cleanRems = (draft.rems || []).filter(Boolean);
    const startDate = draft.date;
    const endDate = draft.endDate && draft.endDate > startDate ? draft.endDate : undefined;
    const cleanedEndTime = draft.allDay ? draft.dur : (() => {
      const sMin = timeToMinutes(draft.start || '09:00');
      const eMin = timeToMinutes(endTime);
      return eMin > sMin ? eMin - sMin : Math.max(15, draft.dur || 60);
    })();
    return {
      ...draft,
      kind: 'evento',
      birthYear: null,
      title: draft.title.trim(),
      date: startDate,
      endDate,
      start: draft.start || '09:00',
      dur: cleanedEndTime,
      loc: draft.loc.trim(),
      notes: draft.notes.trim(),
      guests: (draft.guests || '').trim() || undefined,
      url: (draft.url || '').trim() || undefined,
      busy: draft.busy || 'busy',
      rem: cleanRems[0] || '',
      rems: cleanRems.length ? cleanRems : undefined,
      repRule: draft.rep === 'custom' ? draft.repRule : undefined,
    };
  };

  const repRule = draft.repRule || {
    freq: 'weekly' as const,
    interval: 1,
    byDays: [dow(draft.date || today())],
    until: null,
    count: null,
  };

  const repEndMode: 'never' | 'until' | 'count' = repRule.until
    ? 'until'
    : repRule.count && repRule.count > 0
      ? 'count'
      : 'never';

  return (
    <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form
        className="sheet gcal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={isBirthday ? 'Cumpleaños' : isTaskTab ? 'Tarea' : 'Evento'}
        onSubmit={(e) => {
          e.preventDefault();
          const t = draft.title.trim();
          if (!t || !draft.date) return;

          if (isTaskTab) {
            onSaveAsTask({
              t,
              date: draft.date || null,
              time: draft.allDay ? null : draft.start || null,
              pri: taskPri,
              notes: draft.notes.trim(),
              subs: [],
              done: false,
            });
            return;
          }

          if (isBirthday) {
            const yr = parsedBirthYear || curYear;
            const safeYear = parsedMonth === 2 && clampedDay === 29 && !parsedBirthYear ? 2024 : yr;
            const dateStr = `${safeYear}-${String(parsedMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
            onSave(id, {
              ...draft,
              kind: 'cumple',
              title: t,
              date: dateStr,
              endDate: undefined,
              allDay: true,
              start: '09:00',
              dur: 60,
              loc: '',
              notes: draft.notes.trim(),
              rep: 'yearly',
              repRule: undefined,
              birthYear: parsedBirthYear,
              rem: draft.rem,
              rems: draft.rem ? [draft.rem] : undefined,
            });
            return;
          }

          onSave(id, buildCleanedEventDraft());
        }}
      >
        {!id && (
          <div className="seg" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={sheetTab === 'evento' ? 'on' : undefined}
              onClick={() => {
                setSheetTab('evento');
                setDraft((prev) => ({ ...prev, kind: 'evento' }));
              }}
            >
              Evento
            </button>
            <button
              type="button"
              className={sheetTab === 'tarea' ? 'on' : undefined}
              onClick={() => setSheetTab('tarea')}
            >
              Tarea
            </button>
            <button
              type="button"
              className={sheetTab === 'cumple' ? 'on' : undefined}
              onClick={() => {
                setSheetTab('cumple');
                setDraft((prev) => ({
                  ...prev,
                  kind: 'cumple',
                  allDay: true,
                  rep: 'yearly',
                  c: prev.c === 'acc' ? 'rose' : prev.c,
                  rem: prev.rem || '1440',
                }));
              }}
            >
              Cumpleaños
            </button>
          </div>
        )}

        <h2>
          {isBirthday
            ? id
              ? 'Editar cumpleaños'
              : 'Nuevo cumpleaños'
            : isTaskTab
              ? 'Nueva tarea en calendario'
              : id
                ? 'Editar evento'
                : 'Nuevo evento'}
        </h2>

        {isBirthday ? (
          <>
            <label>
              ¿De quién es el cumpleaños?
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Ej. Mamá, Laura, Carlos…"
                autoComplete="off"
                autoFocus={!id}
                required
              />
            </label>
            <div className="two">
              <label>
                Día
                <select
                  value={clampedDay}
                  onChange={(e) => setBirthdayMonthDay(parsedMonth, Number(e.target.value))}
                >
                  {Array.from({ length: maxDayInMonth }, (_, i) => i + 1).map((dayNum) => (
                    <option key={dayNum} value={dayNum}>
                      {dayNum}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Mes
                <select
                  value={parsedMonth}
                  onChange={(e) => setBirthdayMonthDay(Number(e.target.value), clampedDay)}
                >
                  {MESES.map((mName, idx) => (
                    <option key={mName} value={idx + 1}>
                      {mName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Año de nacimiento (opcional)
              <input
                type="number"
                min={1900}
                max={curYear + 1}
                value={birthYearText}
                onChange={(e) => setBirthYearText(e.target.value)}
                placeholder="Ej. 1994 (para calcular la edad)"
              />
            </label>
            {nextBirthdayAge !== null && (
              <p className="streak" style={{ whiteSpace: 'normal', margin: '4px 0 0' }}>
                Próximo cumpleaños: {nextBirthdayAge}{' '}
                {nextBirthdayAge === 1 ? 'año' : 'años'} · se repite cada año automáticamente.
              </p>
            )}
            <label>Color</label>
            <div className="sw">
              {(Object.keys(EVC) as EventColor[]).map((k) => (
                <label key={k} title={EVC_LABEL[k]}>
                  <input
                    type="radio"
                    name="c"
                    value={k}
                    aria-label={`Color ${EVC_LABEL[k]}`}
                    checked={draft.c === k}
                    onChange={() => setDraft({ ...draft, c: k })}
                  />
                  <span style={{ background: EVC[k] }} />
                </label>
              ))}
            </div>
            <label>
              Recordatorio
              <select
                value={draft.rem}
                onChange={(e) => setDraft({ ...draft, rem: e.target.value })}
              >
                {[
                  ['', 'Sin recordatorio'],
                  ['0', 'El mismo día'],
                  ['1440', '1 día antes'],
                  ['10080', '1 semana antes'],
                ].map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Ideas de regalo o notas
              <textarea
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Algo que le haga ilusión, talla, restaurante…"
                style={{ minHeight: 70 }}
              />
            </label>
          </>
        ) : isTaskTab ? (
          <>
            <label>
              Título de la tarea
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Añadir título de la tarea…"
                autoComplete="off"
                autoFocus
                required
              />
            </label>
            <div className="two">
              <label>
                Fecha
                <input
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  required
                />
              </label>
              <label>
                Hora (opcional)
                <input
                  type="time"
                  value={draft.allDay ? '' : draft.start}
                  onChange={(e) =>
                    setDraft({ ...draft, allDay: !e.target.value, start: e.target.value || '09:00' })
                  }
                />
              </label>
            </div>
            <label>
              Prioridad
              <select value={taskPri} onChange={(e) => setTaskPri(Number(e.target.value))}>
                {PRI.map((p, i) => (
                  <option key={p} value={i}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Notas
              <textarea
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Detalles opcionales…"
                style={{ minHeight: 70 }}
              />
            </label>
          </>
        ) : (
          <>
            <div className="voz-field-row" style={{ alignItems: 'center', margin: '4px 0 12px' }}>
              <input
                className="gcal-title-in"
                style={{ margin: 0, flex: 1 }}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Añadir título"
                aria-label="Título del evento"
                autoComplete="off"
                autoFocus={!id}
                required
              />
              <VoiceMicButton
                onTranscript={(txt) =>
                  setDraft((prev) => ({
                    ...prev,
                    title: prev.title ? `${prev.title} ${txt}` : txt,
                  }))
                }
                onError={onToast}
                ariaLabel="Dictar título del evento"
              />
            </div>

            <div className="gcal-box">
              <label className="ck gcal-allday">
                <span>Todo el día</span>
                <input
                  type="checkbox"
                  checked={draft.allDay}
                  onChange={(e) => setDraft({ ...draft, allDay: e.target.checked })}
                />
              </label>

              <div className="gcal-dt-grid">
                <label>
                  Empieza
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    required
                  />
                </label>
                {!draft.allDay && (
                  <label>
                    Hora inicio
                    <input
                      type="time"
                      value={draft.start}
                      onChange={(e) => handleStartTimeChange(e.target.value)}
                    />
                  </label>
                )}
              </div>

              <div className="gcal-dt-grid">
                <label>
                  Termina
                  <input
                    type="date"
                    min={draft.date}
                    value={draft.endDate || draft.date}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        endDate: e.target.value >= draft.date ? e.target.value : draft.date,
                      })
                    }
                  />
                </label>
                {!draft.allDay && (
                  <label>
                    Hora fin
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => handleEndTimeChange(e.target.value)}
                    />
                  </label>
                )}
              </div>

              {!draft.allDay && (
                <div className="gcal-durs" role="group" aria-label="Duración rápida">
                  {(
                    [
                      [15, '15m'],
                      [30, '30m'],
                      [45, '45m'],
                      [60, '1h'],
                      [90, '1h30'],
                      [120, '2h'],
                      [180, '3h'],
                    ] as [number, string][]
                  ).map(([mins, label]) => (
                    <button
                      type="button"
                      key={mins}
                      className={`pill${draft.dur === mins ? ' on' : ''}`}
                      onClick={() => applyQuickDuration(mins)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <label>Color</label>
            <div className="sw">
              {(Object.keys(EVC) as EventColor[]).map((k) => (
                <label key={k} title={EVC_LABEL[k]}>
                  <input
                    type="radio"
                    name="c"
                    value={k}
                    aria-label={`Color ${EVC_LABEL[k]}`}
                    checked={draft.c === k}
                    onChange={() => setDraft({ ...draft, c: k })}
                  />
                  <span style={{ background: EVC[k] }} />
                </label>
              ))}
            </div>

            <label>
              Repetir
              <select
                value={draft.rep}
                onChange={(e) => {
                  const val = e.target.value as EventRepeat;
                  setDraft((prev) => ({
                    ...prev,
                    rep: val,
                    repRule:
                      val === 'custom'
                        ? prev.repRule || {
                            freq: 'weekly',
                            interval: 1,
                            byDays: [dow(prev.date || today())],
                            until: null,
                            count: null,
                          }
                        : prev.repRule,
                  }));
                }}
              >
                {[
                  ['none', 'No se repite'],
                  ['daily', 'Cada día'],
                  ['weekdays', 'De lunes a viernes'],
                  ['weekly', 'Cada semana'],
                  ['monthly', 'Cada mes'],
                  ['yearly', 'Cada año'],
                  ['custom', 'Personalizar…'],
                ].map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>

            {draft.rep === 'custom' && (
              <div className="gcal-rep-box">
                <div className="gcal-rep-row">
                  <span>Cada</span>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={repRule.interval}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        repRule: {
                          ...repRule,
                          interval: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                        },
                      }))
                    }
                    aria-label="Intervalo de repetición"
                  />
                  <select
                    value={repRule.freq}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        repRule: {
                          ...repRule,
                          freq: e.target.value as RecurrenceRule['freq'],
                        },
                      }))
                    }
                    aria-label="Unidad de repetición"
                  >
                    <option value="daily">días</option>
                    <option value="weekly">semanas</option>
                    <option value="monthly">meses</option>
                    <option value="yearly">años</option>
                  </select>
                </div>

                {repRule.freq === 'weekly' && (
                  <div className="sy" role="group" aria-label="Días de la semana">
                    {DL.map((dLabel, dIdx) => {
                      const days = repRule.byDays || [];
                      const active = days.includes(dIdx);
                      return (
                        <button
                          type="button"
                          key={dLabel}
                          className={`gcal-day-chip${active ? ' on' : ''}`}
                          aria-pressed={active}
                          onClick={() => {
                            const nextDays = active
                              ? days.filter((x) => x !== dIdx)
                              : [...days, dIdx].sort((a, b) => a - b);
                            setDraft((prev) => ({
                              ...prev,
                              repRule: {
                                ...repRule,
                                byDays: nextDays.length ? nextDays : [dIdx],
                              },
                            }));
                          }}
                        >
                          {dLabel}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="gcal-rep-row">
                  <span>Termina</span>
                  <select
                    value={repEndMode}
                    onChange={(e) => {
                      const mode = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        repRule: {
                          ...repRule,
                          until: mode === 'until' ? repRule.until || addDays(draft.date, 30) : null,
                          count: mode === 'count' ? repRule.count || 10 : null,
                        },
                      }));
                    }}
                  >
                    <option value="never">Nunca</option>
                    <option value="until">En una fecha</option>
                    <option value="count">Tras N veces</option>
                  </select>
                  {repEndMode === 'until' && (
                    <input
                      type="date"
                      min={draft.date}
                      value={repRule.until || ''}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          repRule: { ...repRule, until: e.target.value || null },
                        }))
                      }
                    />
                  )}
                  {repEndMode === 'count' && (
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={repRule.count || 10}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          repRule: {
                            ...repRule,
                            count: Math.max(1, Math.min(365, Number(e.target.value) || 1)),
                          },
                        }))
                      }
                    />
                  )}
                </div>
              </div>
            )}

            <div className="gcal-rems">
              <div className="gcal-rems-head">
                <label style={{ margin: 0 }}>Notificaciones</label>
                {remsList.length < 4 && (
                  <button type="button" className="lnk" onClick={addReminder}>
                    + Añadir aviso
                  </button>
                )}
              </div>
              {remsList.length === 0 ? (
                <p className="streak" style={{ margin: '4px 0', whiteSpace: 'normal' }}>
                  Sin avisos programados.
                </p>
              ) : (
                remsList.map((rVal, idx) => (
                  <div key={`${rVal}-${idx}`} className="gcal-rem-row">
                    <select
                      value={rVal}
                      onChange={(e) => updateReminder(idx, e.target.value)}
                      aria-label={`Aviso ${idx + 1}`}
                    >
                      {REMINDER_OPTS.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="x"
                      onClick={() => removeReminder(idx)}
                      aria-label="Quitar aviso"
                    >
                      ×
                    </button>
                  </div>
                ))
              )}
            </div>

            <label>
              Lugar
              <input
                value={draft.loc}
                onChange={(e) => setDraft({ ...draft, loc: e.target.value })}
                placeholder="Añadir ubicación"
              />
            </label>

            {!showMoreFields ? (
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="lnk"
                  onClick={() => setShowMoreFields(true)}
                >
                  + Añadir personas, enlace, disponibilidad o notas
                </button>
              </div>
            ) : (
              <>
                <label>
                  Personas / Con quién
                  <input
                    value={draft.guests || ''}
                    onChange={(e) => setDraft({ ...draft, guests: e.target.value })}
                    placeholder="Ej. Laura, Carlos…"
                  />
                </label>
                <label>
                  Enlace o videollamada
                  <input
                    value={draft.url || ''}
                    onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                    placeholder="https://meet.google.com/…"
                  />
                </label>
                <label>
                  Disponibilidad
                  <select
                    value={draft.busy || 'busy'}
                    onChange={(e) =>
                      setDraft({ ...draft, busy: e.target.value as 'busy' | 'free' })
                    }
                  >
                    <option value="busy">Ocupado</option>
                    <option value="free">Disponible</option>
                  </select>
                </label>
                <label>
                  Notas / Descripción
                  <div className="voz-textarea-wrap">
                    <textarea
                      value={draft.notes}
                      onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                      placeholder="Añadir descripción o detalles…"
                      style={{ minHeight: 70 }}
                    />
                    <VoiceMicButton
                      compact={false}
                      label="Dictar nota"
                      onTranscript={(txt) =>
                        setDraft((prev) => ({
                          ...prev,
                          notes: prev.notes ? `${prev.notes} ${txt}` : txt,
                        }))
                      }
                      onError={onToast}
                      ariaLabel="Dictar descripción del evento"
                    />
                  </div>
                </label>
              </>
            )}
          </>
        )}

        <div className="gcal-sheet-foot">
          <button className="btn">Guardar</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
          {id && !isTaskTab && (
            <>
              <button
                type="button"
                className="btn ghost"
                onClick={() => onDuplicate(buildCleanedEventDraft())}
              >
                Duplicar
              </button>
              {draft.rep !== 'none' && occDate && onExcludeOccurrence ? (
                <button
                  type="button"
                  className="btn ghost danger-txt"
                  style={{ marginLeft: 'auto' }}
                  onClick={() =>
                    onAsk('¿Borrar toda la serie o solo este día?', () => {
                      onExcludeOccurrence(id, occDate);
                      onClose();
                    }, 'Solo este día')
                  }
                >
                  Quitar día
                </button>
              ) : (
                <button
                  type="button"
                  className="btn ghost danger-txt"
                  style={{ marginLeft: 'auto' }}
                  onClick={() =>
                    onAsk(
                      isBirthday ? '¿Borrar este cumpleaños?' : '¿Borrar este evento?',
                      () => onDelete(id)
                    )
                  }
                >
                  Borrar
                </button>
              )}
            </>
          )}
        </div>
      </form>
    </div>
  );
};

const HabitModal: React.FC<{
  id: string | null;
  initial: HabitDraft;
  onSave: (id: string | null, draft: HabitDraft) => void;
  onClose: () => void;
}> = ({ id, initial, onSave, onClose }) => {
  const [name, setName] = useState(initial.n);
  const [n, setN] = useState(initial.freq.n);
  const [per, setPer] = useState<HabitPeriod>(initial.freq.per);
  const [days, setDays] = useState<number[]>(initial.days || []);

  const toggleDay = (idx: number) => {
    setDays((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  const safeN = Math.max(1, Math.min(99, Number(n) || 1));

  return (
    <div className="ov">
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Hábito"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = name.trim();
          if (!trimmed) return;
          const finalDays = per !== 'day' || days.length === 7 || days.length === 0 ? null : days;
          onSave(id, { n: trimmed, freq: { n: safeN, per }, days: finalDays });
        }}
      >
        <h2>{id ? 'Editar hábito' : 'Nuevo hábito'}</h2>
        <label>
          Nombre
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="off"
            placeholder="Beber agua, leer, caminar…"
          />
        </label>
        <div className="two">
          <label>
            Veces
            <div className="hstep">
              <button
                type="button"
                className="hfd-step"
                onClick={() => setN(Math.max(1, safeN - 1))}
                aria-label="Reducir veces"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={99}
                value={n}
                onChange={(e) => setN(Number(e.target.value))}
              />
              <button
                type="button"
                className="hfd-step"
                onClick={() => setN(Math.min(99, safeN + 1))}
                aria-label="Aumentar veces"
              >
                +
              </button>
            </div>
          </label>
          <label>
            Cada
            <select value={per} onChange={(e) => setPer(e.target.value as HabitPeriod)}>
              {[
                ['day', 'día'],
                ['week', 'semana'],
                ['month', 'mes'],
                ['year', 'año'],
              ].map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="label" style={{ marginTop: 12 }}>
          Frecuencia rápida ({safeN} {safeN === 1 ? 'vez' : 'veces'})
        </div>
        <div className="hfdots modal-dots" role="group" aria-label="Elegir frecuencia en puntos">
          {Array.from({ length: 7 }, (_, i) => {
            const step = i + 1;
            const active = safeN >= step;
            return (
              <button
                type="button"
                key={step}
                className={`hfd${active ? ' on' : ''}`}
                aria-pressed={active}
                aria-label={`${step} ${step === 1 ? 'vez' : 'veces'}`}
                onClick={() => setN(step)}
              >
                <span>{step}</span>
              </button>
            );
          })}
        </div>

        <div className="label" style={{ marginTop: 14 }}>
          Días concretos {per !== 'day' ? '(solo si es cada día)' : ''}
        </div>
        <div className="sy" style={per !== 'day' ? { opacity: 0.45, pointerEvents: 'none' } : undefined}>
          {DL.map((l, i) => (
            <label key={l} className="dchk">
              <input
                type="checkbox"
                checked={days.includes(i)}
                onChange={() => toggleDay(i)}
                disabled={per !== 'day'}
              />
              <span>{l}</span>
            </label>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button className="btn">Guardar</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
};

const PeriodModal: React.FC<{
  id: string | null;
  initial: PeriodDraft;
  onSave: (id: string | null, draft: PeriodDraft) => void;
  onDelete: (id: string) => void;
  onAsk: (msg: string, fn: () => void) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}> = ({ id, initial, onSave, onDelete, onAsk, onToast, onClose }) => {
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end || '');
  const [intensity, setIntensity] = useState<PeriodIntensity>(initial.intensity || 'media');

  return (
    <div className="ov">
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Periodo"
        onSubmit={(e) => {
          e.preventDefault();
          if (!start) return;
          const finalEnd = end || null;
          if (finalEnd && finalEnd < start) {
            onToast('El último día no puede ser anterior al primero');
            return;
          }
          onSave(id, { start, end: finalEnd, intensity });
        }}
      >
        <h2>{id ? 'Editar periodo' : 'Registrar periodo'}</h2>
        <label>
          Primer día
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            required
          />
        </label>
        <label>
          Último día (si ya ha terminado)
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <label>
          Intensidad
          <select
            value={intensity}
            onChange={(e) => setIntensity(e.target.value as PeriodIntensity)}
          >
            {INT.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button className="btn">Guardar</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
          {id && (
            <button
              type="button"
              className="btn ghost"
              style={{ marginLeft: 'auto' }}
              onClick={() => onAsk('¿Borrar este periodo?', () => onDelete(id))}
            >
              Borrar
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

const BalanceModal: React.FC<{
  ws: string;
  state: AppState;
  onSave: (ws: string, a: string, b: string) => void;
  onClose: () => void;
}> = ({ ws, state, onSave, onClose }) => {
  const st = weekStats(state, ws);
  const existing = state.balances[ws];
  const [a, setA] = useState(existing?.a || '');
  const [b, setB] = useState(existing?.b || '');

  return (
    <div className="ov">
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Balance de la semana"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(ws, a.trim(), b.trim());
        }}
      >
        <h2>Balance de la semana</h2>
        <p className="streak" style={{ whiteSpace: 'normal', margin: 0 }}>
          Del {fmtS(ws)} al {fmtS(addDays(ws, 6))}
        </p>
        <div className="stats">
          <div>
            <b>{st.tasks}</b>
            <span>tareas hechas</span>
          </div>
          <div>
            <b>{st.habDays}</b>
            <span>hábitos marcados</span>
          </div>
          <div>
            <b>{formatDecimal(st.mood)}</b>
            <span>ánimo medio</span>
          </div>
        </div>
        <label className="lbl">
          ¿Qué te llevas de esta semana?
          <textarea value={a} onChange={(e) => setA(e.target.value)} />
        </label>
        <label className="lbl">
          ¿Qué quieres para la próxima?
          <textarea value={b} onChange={(e) => setB(e.target.value)} />
        </label>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <button className="btn">Guardar balance</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </form>
    </div>
  );
};

const MonthlyReflectionModal: React.FC<{
  ym: string;
  state: AppState;
  onSave: (ym: string, vals: Record<'q0' | 'q1' | 'q2' | 'q3' | 'q4' | 'sp', string>) => void;
  onClose: () => void;
}> = ({ ym, state, onSave, onClose }) => {
  const mo = Number(ym.slice(5, 7));
  const r = state.reflexM[ym] || {};
  const [vals, setVals] = useState({
    q0: r.q0 || '',
    q1: r.q1 || '',
    q2: r.q2 || '',
    q3: r.q3 || '',
    q4: r.q4 || '',
    sp: r.sp || '',
  });

  return (
    <div className="ov">
      <form
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`Reflexión de ${MESES[mo - 1]}`}
        onSubmit={(e) => {
          e.preventDefault();
          onSave(ym, {
            q0: vals.q0.trim(),
            q1: vals.q1.trim(),
            q2: vals.q2.trim(),
            q3: vals.q3.trim(),
            q4: vals.q4.trim(),
            sp: vals.sp.trim(),
          });
        }}
      >
        <h2>
          {MESES[mo - 1]} {ym.slice(0, 4)}
        </h2>
        {RQ.map((q, i) => {
          const key = `q${i}` as 'q0' | 'q1' | 'q2' | 'q3' | 'q4';
          return (
            <label key={key} className="lbl">
              {q}
              <textarea
                value={vals[key]}
                onChange={(e) => setVals((prev) => ({ ...prev, [key]: e.target.value }))}
              />
            </label>
          );
        })}
        <label className="lbl sp">
          {RSP[mo - 1]}
          <textarea
            value={vals.sp}
            onChange={(e) => setVals((prev) => ({ ...prev, sp: e.target.value }))}
          />
        </label>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <button className="btn">Guardar reflexión</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </form>
    </div>
  );
};

const SettingsModal: React.FC<{
  state: AppState;
  onSaveName: (name: string) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onToggleCartasInv: () => void;
  onSaveCycle: (cfg: Pick<CycleConfig, 'on' | 'len' | 'plen' | 'remind' | 'remindOv'>) => void;
  onExportBackup: () => void;
  onImportBackupFile: (file: File) => void;
  onVerifyBackup: () => void;
  onClose: () => void;
}> = ({
  state,
  onSaveName,
  onSetTheme,
  onToggleCartasInv,
  onSaveCycle,
  onExportBackup,
  onImportBackupFile,
  onVerifyBackup,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(state.name);
  const [cycOn, setCycOn] = useState(state.cycle.on);
  const [cycLen, setCycLen] = useState(state.cycle.len);
  const [cycPlen, setCycPlen] = useState(state.cycle.plen);
  const [cycRemind, setCycRemind] = useState(state.cycle.remind);
  const [cycRemindOv, setCycRemindOv] = useState(state.cycle.remindOv);

  return (
    <div className="ov">
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Ajustes">
        <h2>Ajustes</h2>
        <form
          className="add"
          style={{ margin: '6px 0 4px' }}
          onSubmit={(e) => {
            e.preventDefault();
            const v = nameInput.trim();
            if (!v) return;
            onSaveName(v);
          }}
        >
          <input
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            required
            aria-label="Tu nombre"
            autoComplete="off"
          />
          <button className="btn">Guardar nombre</button>
        </form>

        <div className="label" style={{ marginTop: 14 }}>
          Tema
        </div>
        <div className="sy">
          {(
            [
              ['auto', 'Sistema'],
              ['light', 'Claro'],
              ['dark', 'Noche'],
            ] as [ThemeMode, string][]
          ).map(([val, label]) => (
            <button
              type="button"
              key={val}
              className={`pill${state.theme === val ? ' on' : ''}`}
              aria-pressed={state.theme === val}
              onClick={() => onSetTheme(val)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="label" style={{ marginTop: 14 }}>
          Carta del día
        </div>
        <div className="sy">
          <button
            type="button"
            className={`pill${state.cartasInv ? ' on' : ''}`}
            aria-pressed={state.cartasInv}
            onClick={onToggleCartasInv}
          >
            Incluir cartas invertidas
          </button>
        </div>

        <div className="label" style={{ marginTop: 14 }}>
          Ciclo
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveCycle({
              on: cycOn,
              len: Math.max(21, Math.min(45, Number(cycLen) || 28)),
              plen: Math.max(2, Math.min(10, Number(cycPlen) || 5)),
              remind: cycRemind,
              remindOv: cycRemindOv,
            });
          }}
        >
          <label className="ck2">
            <input type="checkbox" checked={cycOn} onChange={(e) => setCycOn(e.target.checked)} />{' '}
            Activar el seguimiento del ciclo
          </label>
          <div className="two">
            <label className="fl2">
              Duración del ciclo
              <input
                type="number"
                min={21}
                max={45}
                value={cycLen}
                onChange={(e) => setCycLen(Number(e.target.value))}
              />
            </label>
            <label className="fl2">
              Duración del periodo
              <input
                type="number"
                min={2}
                max={10}
                value={cycPlen}
                onChange={(e) => setCycPlen(Number(e.target.value))}
              />
            </label>
          </div>
          <label className="ck2">
            <input
              type="checkbox"
              checked={cycRemind}
              onChange={(e) => setCycRemind(e.target.checked)}
            />{' '}
            Avisarme 2 días antes del próximo periodo
          </label>
          <label className="ck2">
            <input
              type="checkbox"
              checked={cycRemindOv}
              onChange={(e) => setCycRemindOv(e.target.checked)}
            />{' '}
            Avisarme el día de la ovulación estimada
          </label>
          <p className="streak" style={{ whiteSpace: 'normal', margin: '4px 0 8px' }}>
            Los avisos aparecen al abrir la app; las notificaciones con la app cerrada llegarán con
            la versión de Android. Hasta tener 3 ciclos medidos se usan estos valores.
          </p>
          <button className="btn">Guardar ciclo</button>
        </form>

        <div className="label" style={{ marginTop: 14 }}>
          Copia de seguridad
        </div>
        <div className="sy">
          <button type="button" className="btn ghost" onClick={onExportBackup}>
            Exportar copia
          </button>
          <label className="btn ghost fl">
            Importar copia
            <input
              type="file"
              accept=".json,application/json"
              className="sr"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportBackupFile(file);
                e.target.value = '';
              }}
            />
          </label>
          <button type="button" className="btn ghost" onClick={onVerifyBackup}>
            Comprobar copia
          </button>
        </div>
        <p className="streak" style={{ whiteSpace: 'normal', margin: '6px 0 0' }}>
          La copia es un archivo .json con todos tus datos. Importar reemplaza lo que tienes ahora.
        </p>

        <div style={{ marginTop: 16 }}>
          <button type="button" className="btn" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};

const PagoModal: React.FC<{
  id: string | null;
  existing?: PaymentItem;
  initial: PaymentDraft;
  onSave: (id: string | null, draft: PaymentDraft) => void;
  onDelete: (id: string) => void;
  onMarkPaid: (id: string) => void;
  onUndoPaid: (id: string) => void;
  onAsk: (msg: string, fn: () => void, ok?: string) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}> = ({ id, existing, initial, onSave, onDelete, onMarkPaid, onUndoPaid, onAsk, onToast, onClose }) => {
  const [draft, setDraft] = useState<PaymentDraft>(() => ({ ...initial }));
  const isRecurring = draft.freq !== 'once';
  const hist = existing?.history || [];
  const canUndo = Boolean(
    existing && ((existing.freq === 'once' && existing.done) || hist.length > 0)
  );

  return (
    <div className="ov" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form
        className="sheet gcal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={id ? 'Editar pago' : 'Nuevo pago'}
        onSubmit={(e) => {
          e.preventDefault();
          const title = draft.title.trim();
          if (!title || !draft.dueDate) return;
          onSave(id, {
            ...draft,
            title,
            dayOfMonth: Math.max(1, Math.min(31, Number(draft.dayOfMonth) || Number(draft.dueDate.slice(8, 10)) || 1)),
            notes: draft.notes.trim(),
          });
        }}
      >
        <div className="gcal-det-head">
          <h2>{id ? 'Editar pago' : 'Apuntar pago'}</h2>
          <button type="button" className="x" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </div>

        <label>
          ¿Qué hay que pagar?
          <div className="voz-field-row">
            <input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="Ej. Comedor del niño, IBI, Regalo de cumpleaños…"
              autoComplete="off"
              autoFocus={!id}
              required
            />
            <VoiceMicButton
              onTranscript={(txt) =>
                setDraft((prev) => ({
                  ...prev,
                  title: prev.title ? `${prev.title} ${txt}` : txt,
                }))
              }
              onError={onToast}
              ariaLabel="Dictar concepto del pago"
            />
          </div>
        </label>

        <div className="two">
          <label>
            Importe (€ opcional)
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={draft.amountText}
              onChange={(e) => setDraft({ ...draft, amountText: e.target.value })}
              placeholder="Ej. 96,50"
            />
          </label>
          <label>
            {isRecurring ? 'Próximo pago' : 'Fecha límite'}
            <input
              type="date"
              value={draft.dueDate}
              onChange={(e) => {
                const nextD = e.target.value;
                const dNum = nextD ? Number(nextD.slice(8, 10)) : draft.dayOfMonth;
                setDraft((prev) => ({
                  ...prev,
                  dueDate: nextD,
                  dayOfMonth: dNum || prev.dayOfMonth,
                }));
              }}
              required
            />
          </label>
        </div>

        <div className="two">
          <label>
            Frecuencia
            <select
              value={draft.freq}
              onChange={(e) => {
                const freq = e.target.value as PaymentFreq;
                const dNum = draft.dueDate ? Number(draft.dueDate.slice(8, 10)) : draft.dayOfMonth;
                setDraft((prev) => ({
                  ...prev,
                  freq,
                  dayOfMonth: prev.dayOfMonth || dNum || 1,
                }));
              }}
            >
              {PAYMENT_FREQ_LIST.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>

          <label>
            Categoría
            <select
              value={draft.cat}
              onChange={(e) => setDraft({ ...draft, cat: e.target.value as PaymentCat })}
            >
              {PAYMENT_CAT_LIST.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>

        {isRecurring && (
          <label>
            Día fijo del mes (1–31)
            <input
              type="number"
              min={1}
              max={31}
              value={draft.dayOfMonth}
              onChange={(e) => {
                const nextDay = Math.max(1, Math.min(31, Number(e.target.value) || 1));
                setDraft((prev) => {
                  if (!prev.dueDate) return { ...prev, dayOfMonth: nextDay };
                  const y = Number(prev.dueDate.slice(0, 4));
                  const m = Number(prev.dueDate.slice(5, 7));
                  const maxD = new Date(y, m, 0).getDate();
                  const clamped = Math.min(nextDay, maxD);
                  return {
                    ...prev,
                    dayOfMonth: nextDay,
                    dueDate: `${y}-${String(m).padStart(2, '0')}-${String(clamped).padStart(2, '0')}`,
                  };
                });
              }}
            />
          </label>
        )}

        <p className="streak" style={{ whiteSpace: 'normal', margin: '6px 0 8px' }}>
          {draft.dueDate
            ? paymentFreqDetail({
                freq: draft.freq,
                dueDate: draft.dueDate,
                dayOfMonth: draft.dayOfMonth,
              })
            : 'Elige una fecha para programar el recordatorio'}
        </p>

        <label className="ck2">
          <input
            type="checkbox"
            checked={draft.autopay}
            onChange={(e) => setDraft({ ...draft, autopay: e.target.checked })}
          />{' '}
          Recibo domiciliado (se cobra solo)
        </label>

        <label className="ck2">
          <input
            type="checkbox"
            checked={draft.showInCal}
            onChange={(e) => setDraft({ ...draft, showInCal: e.target.checked })}
          />{' '}
          Recordar en Hoy y en Calendario
        </label>

        <label>
          Notas (opcional)
          <div className="voz-textarea-wrap">
            <textarea
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder="Cuenta, referencia, ideas de regalo…"
              style={{ minHeight: 64 }}
            />
            <VoiceMicButton
              compact={false}
              label="Dictar nota"
              onTranscript={(txt) =>
                setDraft((prev) => ({
                  ...prev,
                  notes: prev.notes ? `${prev.notes} ${txt}` : txt,
                }))
              }
              onError={onToast}
              ariaLabel="Dictar notas del pago"
            />
          </div>
        </label>

        {existing && (hist.length > 0 || (existing.freq === 'once' && existing.done)) && (
          <div className="pg-hist-box">
            <div className="label" style={{ margin: '0 0 6px' }}>
              Últimos pagos registrados
            </div>
            {existing.freq === 'once' && existing.done && existing.paidAt && (
              <div className="pg-hist-line">
                <span>Pagado el {fmtS(existing.paidAt)}</span>
                <b>{formatEuro(existing.amount) || 'Sin importe'}</b>
              </div>
            )}
            {hist.slice(0, 4).map((entry) => (
              <div key={entry.id} className="pg-hist-line">
                <span>
                  Ciclo {fmtS(entry.dueDate)} · pagado {fmtS(entry.paidAt)}
                </span>
                <b>{formatEuro(entry.amount) || 'Sin importe'}</b>
              </div>
            ))}
          </div>
        )}

        {id && existing && (
          <div className="pg-modal-paybar">
            {!existing.done && (
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  onMarkPaid(id);
                  onClose();
                }}
              >
                {existing.freq === 'once' ? '✓ Marcar pagado' : '✓ Pagado este ciclo'}
              </button>
            )}
            {canUndo && (
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  onUndoPaid(id);
                  onClose();
                }}
              >
                {existing.freq === 'once' ? 'Volver a pendiente' : 'Deshacer último pago'}
              </button>
            )}
          </div>
        )}

        <div className="gcal-sheet-foot">
          <button className="btn">Guardar</button>
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
          {id && (
            <button
              type="button"
              className="btn ghost danger-txt"
              style={{ marginLeft: 'auto' }}
              onClick={() => onAsk('¿Borrar este pago?', () => onDelete(id))}
            >
              Borrar
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

const VOICE_KIND_LABEL: [VoiceNoteKind, string][] = [
  ['tarea', 'Tarea'],
  ['evento', 'Evento'],
  ['pago', 'Pago'],
  ['cumple', 'Cumple'],
  ['gratitud', 'Gratitud'],
];

const VoiceNoteModal: React.FC<{
  defaultKind?: VoiceNoteKind;
  defaultDate?: string;
  onSave: (note: ParsedVoiceNote) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}> = ({ defaultKind, defaultDate, onSave, onToast, onClose }) => {
  const refDate = defaultDate || today();
  const [rawText, setRawText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [parsed, setParsed] = useState<ParsedVoiceNote>(() => ({
    kind: defaultKind || 'tarea',
    title: '',
    date: refDate,
    allDay: true,
    start: '09:00',
    dur: 60,
    amountText: '',
    freq: 'once',
    dayOfMonth: Number(refDate.slice(8, 10)) || 1,
    cat: 'casa',
    birthYear: null,
    notes: '',
  }));

  const applySpokenText = (nextRaw: string, forceReparse: boolean) => {
    setRawText(nextRaw);
    if (!nextRaw.trim()) return;
    if (forceReparse) {
      const auto = parseSpokenNote(nextRaw, refDate);
      if (defaultKind && auto.kind === 'tarea' && !/\btarea\b/i.test(nextRaw)) {
        auto.kind = defaultKind;
      }
      setParsed(auto);
    }
  };

  const { isListening, isProcessing, supported, toggle, cancel } = useVoiceDictation({
    onResult: (txt) => {
      setInterimText('');
      const combined = rawText.trim() ? `${rawText.trim()} ${txt}` : txt;
      applySpokenText(combined, true);
    },
    onInterim: (live) => {
      setInterimText(live);
    },
    onError: (msg) => {
      setInterimText('');
      onToast(msg);
    },
  });

  const handleManualRawChange = (val: string) => {
    setRawText(val);
    if (val.trim()) {
      setParsed(parseSpokenNote(val, refDate));
    }
  };

  const displayedText = interimText
    ? rawText.trim()
      ? `${rawText.trim()} ${interimText}`
      : interimText
    : rawText;

  return (
    <div
      className="ov"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          cancel();
          onClose();
        }
      }}
    >
      <form
        className="sheet gcal-sheet voz-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Anotar con la voz"
        onSubmit={(e) => {
          e.preventDefault();
          const finalTitle = (parsed.title || rawText).trim();
          if (!finalTitle) return;
          cancel();
          onSave({
            ...parsed,
            title: finalTitle,
            dayOfMonth:
              parsed.freq === 'once'
                ? Number(parsed.date.slice(8, 10)) || 1
                : Math.max(1, Math.min(31, Number(parsed.dayOfMonth) || Number(parsed.date.slice(8, 10)) || 1)),
          });
        }}
      >
        <div className="gcal-det-head">
          <div>
            <h2>Anotar con la voz</h2>
            <p className="gcal-det-when">
              Habla con naturalidad y lo coloco en tareas, calendario, pagos o gratitud.
            </p>
          </div>
          <button
            type="button"
            className="x"
            onClick={() => {
              cancel();
              onClose();
            }}
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <div className="voz-hero">
          <div className={`micwrap${isListening ? ' on' : ''}`}>
            <button
              type="button"
              className={`mic${isListening ? ' on' : ''}${isProcessing ? ' busy' : ''}`}
              onClick={toggle}
              disabled={!supported || isProcessing}
              aria-label={
                isProcessing
                  ? 'Transcribiendo nota de voz'
                  : isListening
                    ? 'Detener grabación'
                    : 'Empezar a hablar'
              }
              aria-pressed={isListening}
            >
              {isListening ? (
                <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                  <rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="26"
                  height="26"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 10a7 7 0 0 0 14 0M12 17v4M9 21h6" />
                </svg>
              )}
            </button>
          </div>
          <div className="voz-status" aria-live="polite">
            {!supported
              ? 'Tu navegador no tiene micrófono disponible. Puedes escribir abajo.'
              : isProcessing
                ? 'Transcribiendo lo que has dicho…'
                : isListening
                  ? 'Escuchando… pulsa el botón para terminar'
                  : rawText
                    ? 'Pulsa el micrófono para añadir algo más'
                    : 'Pulsa el micrófono y di lo que quieres apuntar'}
          </div>
        </div>

        <label>
          Lo que has dicho (puedes editarlo)
          <textarea
            value={displayedText}
            onChange={(e) => handleManualRawChange(e.target.value)}
            placeholder="Ej. «Comedor del niño el día 7 de cada mes 95 euros» o «Dentista mañana a las 5 y media»"
            style={{ minHeight: 68 }}
          />
        </label>

        {!rawText && !interimText && (
          <div className="voz-hints">
            <span>Ideas para probar:</span>
            <em>«Dentista mañana a las 17:30» · «Comedor día 7 de cada mes 95 euros» · «Cumpleaños de Ana el 14 de mayo»</em>
          </div>
        )}

        <div className="label" style={{ marginTop: 12 }}>
          Guardar como
        </div>
        <div className="voz-kinds" role="tablist" aria-label="Dónde guardar la nota">
          {VOICE_KIND_LABEL.map(([k, lbl]) => (
            <button
              type="button"
              key={k}
              role="tab"
              aria-selected={parsed.kind === k}
              className={`pill${parsed.kind === k ? ' on' : ''}`}
              onClick={() =>
                setParsed((prev) => ({
                  ...prev,
                  kind: k,
                  allDay: k === 'cumple' ? true : prev.allDay,
                }))
              }
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="voz-preview">
          <label style={{ marginTop: 0 }}>
            {parsed.kind === 'cumple'
              ? 'Nombre'
              : parsed.kind === 'gratitud'
                ? 'Nota de gratitud'
                : 'Título'}
            <input
              value={parsed.title}
              onChange={(e) => setParsed((prev) => ({ ...prev, title: e.target.value }))}
              placeholder={
                parsed.kind === 'gratitud'
                  ? 'Lo que agradeces hoy…'
                  : 'Título que se guardará…'
              }
              required
            />
          </label>

          {parsed.kind !== 'gratitud' && (
            <div className="two">
              <label>
                Fecha
                <input
                  type="date"
                  value={parsed.date}
                  onChange={(e) => {
                    const nextD = e.target.value;
                    setParsed((prev) => ({
                      ...prev,
                      date: nextD,
                      dayOfMonth: nextD ? Number(nextD.slice(8, 10)) || prev.dayOfMonth : prev.dayOfMonth,
                    }));
                  }}
                  required
                />
              </label>

              {parsed.kind === 'pago' ? (
                <label>
                  Importe (€ opc.)
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={parsed.amountText}
                    onChange={(e) =>
                      setParsed((prev) => ({ ...prev, amountText: e.target.value }))
                    }
                    placeholder="Ej. 95"
                  />
                </label>
              ) : parsed.kind === 'cumple' ? (
                <label>
                  Año nac. (opc.)
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={parsed.birthYear ?? ''}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setParsed((prev) => ({
                        ...prev,
                        birthYear: Number.isInteger(v) && v >= 1900 ? v : null,
                      }));
                    }}
                    placeholder="Ej. 1992"
                  />
                </label>
              ) : (
                <label>
                  Hora (opcional)
                  <input
                    type="time"
                    value={parsed.allDay ? '' : parsed.start}
                    onChange={(e) =>
                      setParsed((prev) => ({
                        ...prev,
                        allDay: !e.target.value,
                        start: e.target.value || '09:00',
                      }))
                    }
                  />
                </label>
              )}
            </div>
          )}

          {parsed.kind === 'pago' && (
            <div className="two">
              <label>
                Frecuencia
                <select
                  value={parsed.freq}
                  onChange={(e) =>
                    setParsed((prev) => ({ ...prev, freq: e.target.value as PaymentFreq }))
                  }
                >
                  {PAYMENT_FREQ_LIST.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Categoría
                <select
                  value={parsed.cat}
                  onChange={(e) =>
                    setParsed((prev) => ({ ...prev, cat: e.target.value as PaymentCat }))
                  }
                >
                  {PAYMENT_CAT_LIST.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>

        <div className="gcal-sheet-foot">
          <button type="submit" className="btn" disabled={isListening || isProcessing}>
            Guardar
          </button>
          {rawText && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setRawText('');
                setInterimText('');
                setParsed((prev) => ({ ...prev, title: '', amountText: '' }));
              }}
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            className="btn ghost"
            style={{ marginLeft: 'auto' }}
            onClick={() => {
              cancel();
              onClose();
            }}
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
};

export const Modals: React.FC<ModalsProps> = ({
  modal,
  state,
  onClose,
  onAsk,
  onToast,
  onSaveQuickTask,
  onSaveVoiceNote,
  onSaveName,
  onSaveTask,
  onDeleteTask,
  onSaveEvent,
  onDeleteEvent,
  onExcludeEventOccurrence,
  onMoveEventDate,
  onDuplicateEvent,
  onEditEventFromDetail,
  onSaveHabit,
  onOpenEditHabit,
  onToggleHabitPause,
  onArchiveHabit,
  onDeleteHabit,
  onChangeHabitMonth,
  onSavePeriod,
  onDeletePeriod,
  onSavePago,
  onDeletePago,
  onMarkPagoPaid,
  onUndoPagoPaid,
  onSaveBalance,
  onSaveMonthlyReflection,
  onSetTheme,
  onToggleCartasInv,
  onSaveCycle,
  onExportBackup,
  onImportBackupFile,
  onVerifyBackup,
}) => {
  if (!modal) return null;

  if (modal.k === 'ask') {
    return (
      <div className="ov">
        <div className="sheet" role="alertdialog" aria-modal="true" aria-label="Confirmar">
          <p style={{ margin: '0 0 16px', fontSize: 16 }}>{modal.msg}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const fn = modal.fn;
                onClose();
                fn();
              }}
            >
              {modal.ok || 'Borrar'}
            </button>
            <button type="button" className="btn ghost" onClick={onClose}>
              Cancelar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (modal.k === 'cap') {
    return <CapModal onSave={onSaveQuickTask} onToast={onToast} onClose={onClose} />;
  }

  if (modal.k === 'voz') {
    return (
      <VoiceNoteModal
        defaultKind={modal.defaultKind}
        defaultDate={modal.defaultDate}
        onSave={onSaveVoiceNote}
        onToast={onToast}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'name') {
    return <NameModal initialName={state.name} onSave={onSaveName} onClose={onClose} />;
  }

  if (modal.k === 'task') {
    return (
      <TaskModal
        key={modal.id || 'new'}
        id={modal.id}
        initial={modal.e}
        onSave={onSaveTask}
        onDelete={onDeleteTask}
        onAsk={onAsk}
        onToast={onToast}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'evd') {
    return (
      <EventDetailModal
        key={`${modal.ev.id}-${modal.occDate}`}
        ev={modal.ev}
        occDate={modal.occDate}
        onEdit={() => onEditEventFromDetail(modal.ev, modal.occDate)}
        onDuplicate={() => onDuplicateEvent(modal.ev, modal.occDate)}
        onMoveDate={(nextDate) => onMoveEventDate(modal.ev.id, nextDate)}
        onDeleteSeries={() => onDeleteEvent(modal.ev.id)}
        onDeleteOccurrence={() => onExcludeEventOccurrence(modal.ev.id, modal.occDate)}
        onAsk={onAsk}
        onToast={onToast}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'event') {
    return (
      <EventModal
        key={`${modal.id || 'new'}-${modal.e.date}-${modal.e.start}`}
        id={modal.id}
        occDate={modal.occDate}
        initial={modal.e}
        onSave={onSaveEvent}
        onSaveAsTask={(taskDraft) => onSaveTask(null, taskDraft)}
        onDuplicate={(draftCopy) =>
          onSaveEvent(null, { ...draftCopy, title: `${draftCopy.title} (copia)` })
        }
        onDelete={onDeleteEvent}
        onExcludeOccurrence={onExcludeEventOccurrence}
        onAsk={onAsk}
        onToast={onToast}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'habm') {
    return (
      <HabitModal
        key={modal.id || 'new'}
        id={modal.id}
        initial={modal.e}
        onSave={onSaveHabit}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'habd') {
    const x = state.habits.find((o) => o.id === modal.id);
    if (!x) return null;
    const t = today();
    const ym = modal.m || t.slice(0, 7);
    const y = Number(ym.slice(0, 4));
    const mo = Number(ym.slice(5, 7));
    const first = `${ym}-01`;
    const off = dow(first);
    const nd = new Date(y, mo, 0).getDate();
    const f = hFreq(x);
    const n = streak(x);
    const shiftMonth = (delta: number) => {
      const next = iso(new Date(y, mo - 1 + delta, 1, 12)).slice(0, 7);
      onChangeHabitMonth(next);
    };

    return (
      <div className="ov">
        <div className="sheet" role="dialog" aria-modal="true" aria-label={x.n}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className="hc on" style={{ pointerEvents: 'none' }}>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: HABIT_ICONS[hIcon(x)] }}
              />
            </div>
            <div>
              <h2 style={{ margin: 0 }}>{x.n}</h2>
              <p className="streak" style={{ margin: '2px 0 0' }}>
                {freqTxt(x)}
                {x.paused ? ' · en pausa' : ''}
              </p>
            </div>
          </div>

          <div className="stats">
            <div>
              <b>{n}</b>
              <span>racha ({unitTxt(x, n)})</span>
            </div>
            <div>
              <b>{habBest(x)}</b>
              <span>mejor racha</span>
            </div>
            <div>
              <b>{Math.round(pctMonth(x) * 100)}%</b>
              <span>de este mes</span>
            </div>
          </div>

          <p className="streak" style={{ whiteSpace: 'normal', margin: '0 0 8px' }}>
            {habProg(x)}
          </p>

          <div className="calnav" style={{ margin: '6px 0' }}>
            <button
              type="button"
              className="x"
              onClick={() => shiftMonth(-1)}
              aria-label="Mes anterior"
            >
              ‹
            </button>
            <h2 style={{ fontSize: 17, textTransform: 'capitalize' }}>
              {new Date(y, mo - 1, 1, 12).toLocaleDateString('es-ES', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <button
              type="button"
              className="x"
              onClick={() => shiftMonth(1)}
              aria-label="Mes siguiente"
            >
              ›
            </button>
          </div>

          <div className="mg2">
            {DL.map((l) => (
              <span key={l}>{l}</span>
            ))}
            {Array.from({ length: off }, (_, i) => (
              <i key={`e${i}`} />
            ))}
            {Array.from({ length: nd }, (_, i) => {
              const dayNum = i + 1;
              const ds = `${ym}-${String(dayNum).padStart(2, '0')}`;
              const c = logN(x, ds);
              const cls = `${c > 0 ? (f.per === 'day' && c < f.n ? 'pa' : 'on') : ''}${ds === t ? ' td' : ''}`;
              return (
                <b key={ds} className={cls || undefined}>
                  {dayNum}
                </b>
              );
            })}
          </div>

          <div className="sy" style={{ marginTop: 14 }}>
            <button type="button" className="btn ghost" onClick={() => onOpenEditHabit(x.id)}>
              Editar
            </button>
            <button type="button" className="btn ghost" onClick={() => onToggleHabitPause(x.id)}>
              {x.paused ? 'Reanudar' : 'Pausar'}
            </button>
            <button type="button" className="btn ghost" onClick={() => onArchiveHabit(x.id)}>
              Archivar
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() =>
                onAsk('¿Borrar este hábito y todo su historial?', () => onDeleteHabit(x.id))
              }
            >
              Borrar
            </button>
          </div>
          <div style={{ marginTop: 14 }}>
            <button type="button" className="btn" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (modal.k === 'per') {
    return (
      <PeriodModal
        key={modal.id || 'new'}
        id={modal.id}
        initial={modal.e}
        onSave={onSavePeriod}
        onDelete={onDeletePeriod}
        onAsk={onAsk}
        onToast={onToast}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'pago') {
    const existingPago = modal.id
      ? (state.payments || []).find((p) => p.id === modal.id)
      : undefined;
    return (
      <PagoModal
        key={modal.id || 'new-pago'}
        id={modal.id}
        existing={existingPago}
        initial={modal.e}
        onSave={onSavePago}
        onDelete={onDeletePago}
        onMarkPaid={onMarkPagoPaid}
        onUndoPaid={onUndoPagoPaid}
        onAsk={onAsk}
        onToast={onToast}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'bal') {
    return (
      <BalanceModal
        key={modal.ws}
        ws={modal.ws}
        state={state}
        onSave={onSaveBalance}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'refm') {
    return (
      <MonthlyReflectionModal
        key={modal.ym}
        ym={modal.ym}
        state={state}
        onSave={onSaveMonthlyReflection}
        onClose={onClose}
      />
    );
  }

  if (modal.k === 'set') {
    return (
      <SettingsModal
        state={state}
        onSaveName={onSaveName}
        onSetTheme={onSetTheme}
        onToggleCartasInv={onToggleCartasInv}
        onSaveCycle={onSaveCycle}
        onExportBackup={onExportBackup}
        onImportBackupFile={onImportBackupFile}
        onVerifyBackup={onVerifyBackup}
        onClose={onClose}
      />
    );
  }

  return null;
};
