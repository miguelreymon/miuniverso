import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppState,
  CalViewMode,
  CalendarEvent,
  CyclePeriod,
  PaymentItem,
  PeriodIntensity,
  TaskItem,
} from '../types/universe';
import type { EventDraft } from './Modals';
import {
  CAKE_SVG,
  CHECK_SVG,
  DL,
  DROP_OUTLINE_SVG,
  DROP_SVG,
  EVC,
  INT,
  MON,
  OV_SVG,
  PRI,
  RECEIPT_SVG,
  SYM,
  WIDGET_SVG,
} from '../data/constants';
import { addDays, dayDiff, fmt, fmtS, monday, today } from '../utils/dates';
import { cycModelNow, cycleInfo, cycleMarks, periodEnd } from '../utils/cycle';
import { formatEuro, paymentFreqDetail, paymentsOn } from '../utils/payments';
import {
  birthdayAgeOn,
  endT,
  evOn,
  eventDaySpanInfo,
  eventReminders,
  formatBirthdayTitle,
  getBirthdaysSorted,
  isBirthdayEvent,
  layoutTimedBlocks,
  parseQuickEventText,
  taskCmp,
  taskMeta,
  tasksOn,
  timeToMinutes,
} from '../utils/tasks';
import { CardOrnaments } from './SvgMarkup';
import type { VoiceNoteKind } from '../utils/voice';
import { VoiceMicButton } from './VoiceMicButton';

const SEARCH_SVG =
  '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>';

const MIC_SVG =
  '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M9 21h6"/>';

const DAY_HOUR_H = 48;
const WEEK_HOUR_H = 40;

interface CalendarioViewProps {
  state: AppState;
  viewMode: CalViewMode;
  selectedDate: string;
  onChangeView: (v: CalViewMode) => void;
  onSelectDate: (d: string) => void;
  onShiftPeriod: (dir: -1 | 1) => void;
  onOpenNewEvent: () => void;
  onOpenNewEventAt: (date: string, start?: string, allDay?: boolean, title?: string) => void;
  onOpenNewBirthday: () => void;
  onOpenEditEvent: (ev: CalendarEvent) => void;
  onOpenEventDetail: (ev: CalendarEvent, occDate: string) => void;
  onQuickAddEvent: (draft: EventDraft) => void;
  onToggleTask: (id: string) => void;
  onOpenNewTaskModal: () => void;
  onOpenTaskModal: (task: TaskItem) => void;
  onQuickAddTask: (title: string, date: string | null) => void;
  onPostponeTask: (id: string) => void;
  onClearCompletedTasks: () => void;
  onToggleSymptom: (date: string, kind: string) => void;
  onStartPeriodToday: (date: string) => void;
  onEndPeriodToday: (periodId: string, date: string) => void;
  onSetPeriodIntensity: (periodId: string, intensity: PeriodIntensity) => void;
  onOpenEditPeriod: (p: CyclePeriod) => void;
  onOpenPago?: (p: PaymentItem) => void;
  onOpenVoice?: (kind?: VoiceNoteKind, date?: string) => void;
  onVoiceError?: (msg: string) => void;
  onOpenWidgets?: () => void;
}

export const CalendarioView: React.FC<CalendarioViewProps> = ({
  state,
  viewMode,
  selectedDate,
  onChangeView,
  onSelectDate,
  onShiftPeriod,
  onOpenNewEventAt,
  onOpenNewBirthday,
  onOpenEventDetail,
  onQuickAddEvent,
  onToggleTask,
  onOpenNewTaskModal,
  onOpenTaskModal,
  onQuickAddTask,
  onPostponeTask,
  onClearCompletedTasks,
  onToggleSymptom,
  onStartPeriodToday,
  onEndPeriodToday,
  onSetPeriodIntensity,
  onOpenEditPeriod,
  onOpenPago,
  onOpenVoice,
  onVoiceError,
  onOpenWidgets,
}) => {
  const [quickText, setQuickText] = useState('');
  const [quickMode, setQuickMode] = useState<'evento' | 'tarea'>('evento');
  const [listTitle, setListTitle] = useState('');
  const [listDate, setListDate] = useState('');
  const [showAllBirthdays, setShowAllBirthdays] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [weekFullDay, setWeekFullDay] = useState(false);

  const dayScrollRef = useRef<HTMLDivElement | null>(null);
  const weekScrollRef = useRef<HTMLDivElement | null>(null);

  const d = selectedDate;
  const tNow = today();
  const cm = state.cycle.on ? cycModelNow(state) : null;

  // Auto-scroll Day / Week timeline to 07:30 or first timed event
  useEffect(() => {
    if (viewMode === 'dia' && dayScrollRef.current) {
      const evs = evOn(state.events, d).filter(
        (ev) => !ev.allDay && !isBirthdayEvent(ev) && !eventDaySpanInfo(ev, d)?.isMulti
      );
      const firstMin = evs.length
        ? Math.max(0, Math.min(...evs.map((e) => timeToMinutes(e.start))) - 60)
        : 7 * 60 + 30;
      dayScrollRef.current.scrollTop = (firstMin / 60) * DAY_HOUR_H;
    } else if (viewMode === 'semana' && weekScrollRef.current) {
      const targetHour = weekFullDay ? 7.5 : 0;
      weekScrollRef.current.scrollTop = targetHour * WEEK_HOUR_H;
    }
  }, [viewMode, d, weekFullDay, state.events]);

  let lab = '';
  if (viewMode === 'dia') lab = fmtS(d);
  else if (viewMode === 'semana') {
    const m = monday(d);
    lab = `${fmtS(m)} – ${fmtS(addDays(m, 6))}`;
  } else {
    lab = new Date(d + 'T12:00:00').toLocaleDateString('es-ES', {
      month: 'long',
      year: 'numeric',
    });
  }
  lab = lab.charAt(0).toUpperCase() + lab.slice(1);

  const nowMinutes = useMemo(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }, [viewMode, d]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { events: [] as CalendarEvent[], tasks: [] as TaskItem[] };
    const matchedEvents = state.events
      .filter((e) => {
        const hay = `${e.title} ${e.loc} ${e.notes} ${e.guests || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => a.date.localeCompare(b.date));
    const matchedTasks = state.tasks
      .filter((t) => `${t.t} ${t.notes}`.toLowerCase().includes(q))
      .sort((a, b) => (a.done === b.done ? (a.date || '9999').localeCompare(b.date || '9999') : a.done ? 1 : -1));
    return { events: matchedEvents.slice(0, 16), tasks: matchedTasks.slice(0, 12) };
  }, [searchQuery, state.events, state.tasks]);

  const renderEventRow = (e: CalendarEvent, dateStr: string, showDatePrefix?: boolean) => {
    if (isBirthdayEvent(e)) {
      const age = birthdayAgeOn(e, dateStr);
      return (
        <button
          type="button"
          key={`${e.id}-${dateStr}`}
          className="ev ev-bday"
          onClick={() => onOpenEventDetail(e, dateStr)}
          style={{ borderLeftColor: EVC[e.c] }}
        >
          <b className="ev-bday-title" style={{ fontWeight: 500 }}>
            <span className="bday-ic" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
            <span>{formatBirthdayTitle(e)}</span>
          </b>
          <small>
            {showDatePrefix ? `${fmtS(dateStr)} · ` : ''}
            {age !== null ? `Cumple ${age} ${age === 1 ? 'año' : 'años'}` : 'Todo el día'}
            {eventReminders(e).length > 0 ? ' · con aviso' : ''}
            {e.notes ? ` · ${e.notes}` : ''}
          </small>
        </button>
      );
    }

    const span = eventDaySpanInfo(e, dateStr);
    const rems = eventReminders(e);
    const timeTxt = span?.isMulti
      ? `Día ${span.dayNum}/${span.totalDays}${e.allDay ? ' · Todo el día' : ` · ${e.start}–${endT(e)}`}`
      : e.allDay
        ? 'Todo el día'
        : `${e.start}–${endT(e)}`;

    return (
      <button
        type="button"
        key={`${e.id}-${dateStr}`}
        className="ev"
        onClick={() => onOpenEventDetail(e, dateStr)}
        style={{ borderLeftColor: EVC[e.c] }}
      >
        <b style={{ fontWeight: 500 }}>
          {e.title}
          {e.rep !== 'none' ? ' ↻' : ''}
        </b>
        <small>
          {showDatePrefix ? `${fmtS(dateStr)} · ` : ''}
          {timeTxt}
          {e.loc ? ` · ${e.loc}` : ''}
          {e.guests ? ` · ${e.guests}` : ''}
          {rems.length > 0 ? ` · ${rems.length > 1 ? `${rems.length} avisos` : 'con aviso'}` : ''}
        </small>
      </button>
    );
  };

  const renderPaymentRow = (p: PaymentItem, dateStr: string, showDatePrefix?: boolean) => {
    const amt = formatEuro(p.amount);
    return (
      <button
        type="button"
        key={`pay-${p.id}-${dateStr}`}
        className="ev ev-pay"
        onClick={() => onOpenPago && onOpenPago(p)}
      >
        <b className="ev-bday-title" style={{ fontWeight: 500 }}>
          <span className="pay-ic" dangerouslySetInnerHTML={{ __html: RECEIPT_SVG }} />
          <span>Pago: {p.title}</span>
          {amt ? <span className="ev-pay-amt">{amt}</span> : null}
        </b>
        <small>
          {showDatePrefix ? `${fmtS(dateStr)} · ` : ''}
          {paymentFreqDetail(p)}
          {p.autopay ? ' · Domiciliado' : ''}
        </small>
      </button>
    );
  };

  const renderTaskRow = (t: TaskItem, opts?: { date?: boolean; pp?: boolean }) => {
    const mt = taskMeta(t, opts?.date);
    return (
      <div key={t.id} className={`row${t.done ? ' done' : ''}`}>
        <button
          type="button"
          className={`chk${t.done ? ' on' : ''}`}
          onClick={() => onToggleTask(t.id)}
          aria-label={`${t.done ? 'Desmarcar' : 'Completar'}: ${t.t}`}
          dangerouslySetInnerHTML={{ __html: CHECK_SVG }}
        />
        <button type="button" className="t tl2" onClick={() => onOpenTaskModal(t)}>
          {t.pri ? (
            <i
              className={`pri p${t.pri}`}
              title={`Prioridad ${PRI[t.pri].toLowerCase()}`}
            />
          ) : null}
          {t.t}
          {mt ? <small>{mt}</small> : null}
        </button>
        {opts?.pp && !t.done ? (
          <button type="button" className="lnk" onClick={() => onPostponeTask(t.id)}>
            Mañana
          </button>
        ) : null}
      </div>
    );
  };

  const renderCycleBadges = (dateStr: string) => {
    if (!cm) return null;
    const mk = cycleMarks(dateStr, cm.m, cm.preds, cm.t);
    if (!mk.period && !mk.est && !mk.ov && !mk.fertile) return null;
    return (
      <div className="bds">
        {mk.period ? (
          <span className="bd pr">
            <i className="cyi pr" dangerouslySetInnerHTML={{ __html: DROP_SVG }} />
            Periodo
          </span>
        ) : mk.est ? (
          <span className="bd pe">
            <i className="cyi pe" dangerouslySetInnerHTML={{ __html: DROP_OUTLINE_SVG }} />
            Periodo estimado
          </span>
        ) : null}
        {mk.ov ? (
          <span className="bd go">
            <i className="cyi go" dangerouslySetInnerHTML={{ __html: OV_SVG }} />
            Ovulación estimada
          </span>
        ) : mk.fertile ? (
          <span className="bd gf">
            <i className="cyi gf" />
            Día fértil
          </span>
        ) : null}
      </div>
    );
  };

  const renderCycleLegend = () => {
    if (!state.cycle.on) return null;
    return (
      <div className="lgd" aria-label="Leyenda del ciclo">
        <span>
          <i className="cyi pr" dangerouslySetInnerHTML={{ __html: DROP_SVG }} />
          Periodo
        </span>
        <span>
          <i className="cyi pe" dangerouslySetInnerHTML={{ __html: DROP_OUTLINE_SVG }} />
          Estimado
        </span>
        <span>
          <i className="cyi gf" />
          Fértil
        </span>
        <span>
          <i className="cyi go" dangerouslySetInnerHTML={{ __html: OV_SVG }} />
          Ovulación
        </span>
      </div>
    );
  };

  const renderCyclePanel = (dateStr: string) => {
    if (!state.cycle.on || !cm) return null;
    const { t, m, preds } = cm;
    const info = cycleInfo(m, preds, dateStr);
    const pc = m.ps.find((p) => dateStr >= p.start && dateStr <= periodEnd(p, m, t));
    const op = m.ps
      .filter((p) => !p.end && p.start <= dateStr && dayDiff(p.start, dateStr) <= 13)
      .pop();

    return (
      <div className="cyc">
        <div className="label">Ciclo</div>
        {info ? (
          <p className="cl">
            Día {info.day} · {info.phase}
          </p>
        ) : (
          <p className="empty" style={{ margin: '2px 0' }}>
            Marca cuándo te baja la regla y empezaré a calcular tu ciclo.
          </p>
        )}
        {renderCycleBadges(dateStr)}
        <div className="sy" role="group" aria-label="Síntomas">
          {SYM.map(([kind, label, path]) => {
            const on = state.cycleSymptoms.some((x) => x.date === dateStr && x.kind === kind);
            return (
              <button
                type="button"
                key={kind}
                className={`sb2${on ? ' on' : ''}`}
                onClick={() => onToggleSymptom(dateStr, kind)}
                aria-pressed={on}
                aria-label={label}
                title={label}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: path }} />
              </button>
            );
          })}
        </div>
        {pc && (
          <div className="sy" role="group" aria-label="Intensidad">
            {INT.map(([val, label]) => (
              <button
                type="button"
                key={val}
                className={`pill${(pc.intensity || 'media') === val ? ' on' : ''}`}
                onClick={() => onSetPeriodIntensity(pc.id, val)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="cb">
          {dateStr <= t && !m.ps.some((p) => p.start === dateStr) && !pc && (
            <button type="button" className="btn" onClick={() => onStartPeriodToday(dateStr)}>
              Me ha bajado la regla
            </button>
          )}
          {op && (
            <button
              type="button"
              className="btn ghost"
              onClick={() => onEndPeriodToday(op.id, dateStr)}
            >
              Ha terminado
            </button>
          )}
          {pc && (
            <button type="button" className="btn ghost" onClick={() => onOpenEditPeriod(pc)}>
              Editar periodo
            </button>
          )}
        </div>
        <p className="streak" style={{ whiteSpace: 'normal', margin: '8px 0 0' }}>
          Son estimaciones: no sirven como método anticonceptivo ni como consejo médico.
        </p>
      </div>
    );
  };

  const handleQuickSubmit = (dateStr: string) => {
    const val = quickText.trim();
    if (!val) return;
    if (quickMode === 'tarea') {
      onQuickAddTask(val, dateStr);
      setQuickText('');
      return;
    }
    const parsed = parseQuickEventText(val);
    onQuickAddEvent({
      title: parsed.title,
      date: dateStr,
      allDay: parsed.allDay,
      start: parsed.start,
      dur: parsed.dur,
      c: 'acc',
      loc: '',
      notes: '',
      rep: 'none',
      rem: '30',
      rems: ['30'],
      kind: 'evento',
      birthYear: null,
    });
    setQuickText('');
  };

  const renderQuickComposer = (dateStr: string) => (
    <div className="cal-quick">
      <div className="cal-quick-head">
        <div className="cal-quick-tabs" role="tablist" aria-label="Tipo de anotación rápida">
          <button
            type="button"
            role="tab"
            aria-selected={quickMode === 'evento'}
            className={quickMode === 'evento' ? 'on' : undefined}
            onClick={() => setQuickMode('evento')}
          >
            Evento rápido
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={quickMode === 'tarea'}
            className={quickMode === 'tarea' ? 'on' : undefined}
            onClick={() => setQuickMode('tarea')}
          >
            Tarea
          </button>
        </div>
        <button
          type="button"
          className="lnk"
          onClick={() => {
            const parsed = quickText.trim() ? parseQuickEventText(quickText) : null;
            onOpenNewEventAt(
              dateStr,
              parsed && !parsed.allDay ? parsed.start : '09:00',
              false,
              parsed?.title || ''
            );
          }}
        >
          + Completo…
        </button>
      </div>
      <form
        className="add"
        style={{ marginTop: 6 }}
        onSubmit={(e) => {
          e.preventDefault();
          handleQuickSubmit(dateStr);
        }}
      >
        <input
          value={quickText}
          onChange={(e) => setQuickText(e.target.value)}
          placeholder={
            quickMode === 'evento'
              ? 'Ej. Dentista 17:30 o Reunión 10:00-11:30'
              : 'Añadir una tarea para este día'
          }
          aria-label={quickMode === 'evento' ? 'Nuevo evento rápido' : 'Nueva tarea'}
        />
        <VoiceMicButton
          onTranscript={(txt) => setQuickText((prev) => (prev ? `${prev} ${txt}` : txt))}
          onError={onVoiceError}
          ariaLabel={quickMode === 'evento' ? 'Dictar evento rápido' : 'Dictar tarea'}
        />
        <button className="btn">Añadir</button>
      </form>
    </div>
  );

  const renderAgendaCard = (dateStr: string, withOrnament: boolean) => {
    const ev = evOn(state.events, dateStr);
    const pays = paymentsOn(state.payments || [], dateStr);
    const tk = tasksOn(state.tasks, dateStr).sort((a, b) => taskCmp(a, b, dateStr));
    return (
      <div className={`card${withOrnament ? ' hasbot' : ''}`}>
        {withOrnament && (
          <CardOrnaments botanical="rama-eucalipto" side="l" ornament="pin" color="acc" />
        )}
        <div className="cal-card-head">
          <div className="label" style={{ margin: 0 }}>
            {dateStr === tNow ? 'Hoy · ' : ''}
            {fmt(dateStr)}
          </div>
          <button
            type="button"
            className="lnk"
            onClick={() => onOpenNewEventAt(dateStr, '09:00', false)}
          >
            + Anotar aquí
          </button>
        </div>
        {ev.map((item) => renderEventRow(item, dateStr))}
        {pays.map((p) => renderPaymentRow(p, dateStr))}
        {tk.map((x) => renderTaskRow(x))}
        {!ev.length && !pays.length && !tk.length && (
          <p className="empty">Un día libre. Toca cualquier hora o escribe abajo para anotar.</p>
        )}
        {renderQuickComposer(dateStr)}
        {renderCyclePanel(dateStr)}
      </div>
    );
  };

  const renderBirthdaysCard = () => {
    const sorted = getBirthdaysSorted(state.events, tNow);
    const upcomingWindow = sorted.filter((x) => x.daysUntil <= 60);
    const initialList = upcomingWindow.length > 0 ? upcomingWindow : sorted.slice(0, 4);
    const visibleList = showAllBirthdays ? sorted : initialList;

    return (
      <div className="card">
        <div className="bday-card-head">
          <div className="label" style={{ margin: 0 }}>
            Próximos cumpleaños{sorted.length ? ` · ${sorted.length}` : ''}
          </div>
          <button type="button" className="lnk" onClick={onOpenNewBirthday}>
            + Apuntar
          </button>
        </div>
        {sorted.length === 0 ? (
          <p className="empty" style={{ margin: '6px 0 0' }}>
            Apunta cumpleaños con recordatorio e ideas de regalo para tenerlos siempre a mano.
          </p>
        ) : (
          <>
            <div className="bday-list">
              {visibleList.map((item) => {
                const dayNum = Number(item.nextDate.slice(8, 10));
                const monName = MON[Number(item.nextDate.slice(5, 7)) - 1];
                const whenTxt =
                  item.daysUntil === 0
                    ? 'Hoy'
                    : item.daysUntil === 1
                      ? 'Mañana'
                      : `En ${item.daysUntil} días`;
                return (
                  <div key={item.event.id} className="bday-row">
                    <button
                      type="button"
                      className="bday-main"
                      onClick={() => onOpenEventDetail(item.event, item.nextDate)}
                    >
                      <span
                        className="bday-badge"
                        style={{
                          background: `color-mix(in srgb, ${EVC[item.event.c]} 24%, transparent)`,
                          color: 'var(--ink)',
                        }}
                      >
                        <span className="bday-ic" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
                      </span>
                      <span className="bday-info">
                        <b>{item.event.title}</b>
                        <small>
                          {dayNum} {monName} · {whenTxt}
                          {item.age !== null ? ` · ${item.age} ${item.age === 1 ? 'año' : 'años'}` : ''}
                          {item.event.notes ? ` · ${item.event.notes}` : ''}
                        </small>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="lnk bday-jump"
                      onClick={() => onSelectDate(item.nextDate)}
                      aria-label={`Ver ${item.event.title} en el calendario`}
                    >
                      Ver día
                    </button>
                  </div>
                );
              })}
            </div>
            {sorted.length > initialList.length && (
              <div style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="lnk"
                  onClick={() => setShowAllBirthdays((prev) => !prev)}
                >
                  {showAllBirthdays
                    ? 'Ver solo los próximos'
                    : `Ver todos los cumpleaños (${sorted.length})`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  const renderDayTimeline = (dateStr: string) => {
    const dayEvents = evOn(state.events, dateStr);
    const dayPayments = paymentsOn(state.payments || [], dateStr);
    const allDayEvents = dayEvents.filter(
      (ev) => ev.allDay || isBirthdayEvent(ev) || eventDaySpanInfo(ev, dateStr)?.isMulti
    );
    const timedEvents = dayEvents.filter(
      (ev) => !ev.allDay && !isBirthdayEvent(ev) && !eventDaySpanInfo(ev, dateStr)?.isMulti
    );
    const timedTasks = tasksOn(state.tasks, dateStr).filter((t) => Boolean(t.time));

    type DayBlock = {
      id: string;
      startMin: number;
      endMin: number;
      kind: 'event' | 'task';
      ev?: CalendarEvent;
      task?: TaskItem;
    };

    const rawBlocks: DayBlock[] = [
      ...timedEvents.map((ev) => {
        const s = timeToMinutes(ev.start);
        const e = Math.min(1440, s + Math.max(20, ev.dur || 60));
        return { id: `e-${ev.id}`, startMin: s, endMin: e, kind: 'event' as const, ev };
      }),
      ...timedTasks.map((task) => {
        const s = timeToMinutes(task.time || '09:00');
        const e = Math.min(1440, s + 30);
        return { id: `t-${task.id}`, startMin: s, endMin: e, kind: 'task' as const, task };
      }),
    ];

    const laidOut = layoutTimedBlocks(rawBlocks);
    const isToday = dateStr === tNow;

    return (
      <div className="card hasbot cal-tl-card">
        <CardOrnaments botanical="rama-eucalipto" side="l" ornament="pin" color="acc" />

        <div className="cal-tl-top">
          <div className="cal-tl-head-row">
            <span className="label" style={{ margin: 0 }}>
              {isToday ? 'Hoy · ' : ''}
              {fmt(dateStr)}
            </span>
            <button
              type="button"
              className="lnk"
              onClick={() => onOpenNewEventAt(dateStr, '09:00', true)}
            >
              + Todo el día
            </button>
          </div>

          {renderCycleBadges(dateStr)}

          {(allDayEvents.length > 0 || dayPayments.length > 0) && (
            <div className="cal-allday-strip">
              {allDayEvents.map((ev) => {
                const isBday = isBirthdayEvent(ev);
                const span = eventDaySpanInfo(ev, dateStr);
                return (
                  <button
                    type="button"
                    key={ev.id}
                    className="cal-allday-chip"
                    style={{
                      borderLeftColor: EVC[ev.c],
                      background: `color-mix(in srgb, ${EVC[ev.c]} 18%, var(--bg))`,
                    }}
                    onClick={() => onOpenEventDetail(ev, dateStr)}
                  >
                    {isBday && (
                      <span className="bday-ic" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
                    )}
                    <span>
                      {isBday ? formatBirthdayTitle(ev) : ev.title}
                      {span?.isMulti ? ` (${span.dayNum}/${span.totalDays})` : ''}
                    </span>
                  </button>
                );
              })}
              {dayPayments.map((p) => {
                const amt = formatEuro(p.amount);
                return (
                  <button
                    type="button"
                    key={`pay-${p.id}`}
                    className="cal-allday-chip cal-pay-chip"
                    onClick={() => onOpenPago && onOpenPago(p)}
                  >
                    <span className="pay-ic" dangerouslySetInnerHTML={{ __html: RECEIPT_SVG }} />
                    <span>
                      {p.title}
                      {amt ? ` · ${amt}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <p className="cal-tl-hint">Toca una franja horaria para anotar a esa hora</p>

        <div className="cal-tl-scroll" ref={dayScrollRef}>
          <div className="cal-tl-canvas" style={{ height: 24 * DAY_HOUR_H }}>
            {Array.from({ length: 24 }, (_, hour) => {
              const hh = `${String(hour).padStart(2, '0')}:00`;
              return (
                <div
                  key={hour}
                  className="cal-tl-row"
                  style={{ top: hour * DAY_HOUR_H, height: DAY_HOUR_H }}
                >
                  <span className="cal-tl-hr">{hh}</span>
                  <button
                    type="button"
                    className="cal-tl-slot"
                    aria-label={`Crear evento a las ${hh}`}
                    onClick={() => onOpenNewEventAt(dateStr, hh, false)}
                  />
                </div>
              );
            })}

            {isToday && (
              <div
                className="cal-now-line"
                style={{ top: (nowMinutes / 60) * DAY_HOUR_H }}
                aria-hidden="true"
              >
                <i />
              </div>
            )}

            <div className="cal-tl-events">
              {laidOut.map((blk) => {
                const topPx = (blk.startMin / 60) * DAY_HOUR_H;
                const heightPx = Math.max(24, ((blk.endMin - blk.startMin) / 60) * DAY_HOUR_H - 2);
                const leftPct = (blk.col / blk.cols) * 100;
                const widthPct = (1 / blk.cols) * 100;

                if (blk.kind === 'task' && blk.task) {
                  const tk = blk.task;
                  return (
                    <button
                      type="button"
                      key={blk.id}
                      className={`cal-tl-blk task${tk.done ? ' done' : ''}`}
                      style={{
                        top: topPx,
                        height: heightPx,
                        left: `calc(${leftPct}% + 2px)`,
                        width: `calc(${widthPct}% - 4px)`,
                      }}
                      onClick={() => onOpenTaskModal(tk)}
                    >
                      <b>✓ {tk.t}</b>
                      <span>{tk.time}</span>
                    </button>
                  );
                }

                if (blk.ev) {
                  const ev = blk.ev;
                  const col = EVC[ev.c];
                  return (
                    <button
                      type="button"
                      key={blk.id}
                      className="cal-tl-blk"
                      style={{
                        top: topPx,
                        height: heightPx,
                        left: `calc(${leftPct}% + 2px)`,
                        width: `calc(${widthPct}% - 4px)`,
                        borderLeftColor: col,
                        background: `color-mix(in srgb, ${col} 22%, var(--card))`,
                      }}
                      onClick={() => onOpenEventDetail(ev, dateStr)}
                    >
                      <b>
                        {ev.title}
                        {ev.rep !== 'none' ? ' ↻' : ''}
                      </b>
                      <span>
                        {ev.start}–{endT(ev)}
                        {ev.loc ? ` · ${ev.loc}` : ''}
                      </span>
                    </button>
                  );
                }
                return null;
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderWeekGrid = () => {
    const startMon = monday(d);
    const days = Array.from({ length: 7 }, (_, i) => addDays(startMon, i));
    const startHour = weekFullDay ? 0 : 7;
    const endHour = weekFullDay ? 24 : 23;
    const hourCount = endHour - startHour;

    const hasAnyAllDay = days.some(
      (dayDate) =>
        evOn(state.events, dayDate).some(
          (ev) => ev.allDay || isBirthdayEvent(ev) || eventDaySpanInfo(ev, dayDate)?.isMulti
        ) || paymentsOn(state.payments || [], dayDate).length > 0
    );

    const weekTasks = days.flatMap((dayDate) =>
      tasksOn(state.tasks, dayDate).map((task) => ({ dayDate, task }))
    );

    return (
      <>
        <div className="card hasbot cal-wk-card">
          <CardOrnaments botanical="rama-eucalipto" side="l" ornament="pin" color="acc" />

          <div className="cal-wk-bar">
            <span className="cal-tl-hint" style={{ margin: 0 }}>
              Toca cualquier casilla para anotar
            </span>
            <button
              type="button"
              className="lnk"
              onClick={() => setWeekFullDay((prev) => !prev)}
            >
              {weekFullDay ? 'Horario 07–23h' : 'Ver 24h'}
            </button>
          </div>

          <div className="cal-wkgrid">
            <div className="cal-wkgrid-head">
              <div className="cal-wk-gutter" />
              {days.map((dayDate, idx) => {
                const mk = cm ? cycleMarks(dayDate, cm.m, cm.preds, cm.t) : null;
                const hasBday = evOn(state.events, dayDate).some(isBirthdayEvent);
                return (
                  <button
                    type="button"
                    key={dayDate}
                    className={`cal-wk-dh${dayDate === tNow ? ' td' : ''}${dayDate === d ? ' sel' : ''}`}
                    onClick={() => {
                      onSelectDate(dayDate);
                      onChangeView('dia');
                    }}
                    aria-label={`Ver día ${fmt(dayDate)}`}
                  >
                    <span className="cal-wk-dl">{DL[idx]}</span>
                    <b>{Number(dayDate.slice(8, 10))}</b>
                    {(hasBday || mk?.period || mk?.est || mk?.ov || mk?.fertile) && (
                      <span className="cal-wk-dots" aria-hidden="true">
                        {hasBday && <i className="bday" />}
                        {mk?.period && <i className="pr" />}
                        {!mk?.period && mk?.est && <i className="pe" />}
                        {mk?.ov && <i className="go" />}
                        {!mk?.ov && mk?.fertile && <i className="gf" />}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {hasAnyAllDay && (
              <div className="cal-wkgrid-allday">
                <div className="cal-wk-gutter cal-wk-all-lbl">Día</div>
                {days.map((dayDate) => {
                  const chips = evOn(state.events, dayDate).filter(
                    (ev) => ev.allDay || isBirthdayEvent(ev) || eventDaySpanInfo(ev, dayDate)?.isMulti
                  );
                  const pays = paymentsOn(state.payments || [], dayDate);
                  const totalCount = chips.length + pays.length;
                  return (
                    <div key={dayDate} className="cal-wk-all-col">
                      {chips.slice(0, 2).map((ev) => (
                        <button
                          type="button"
                          key={ev.id}
                          className="cal-wk-chip"
                          style={{
                            borderLeftColor: EVC[ev.c],
                            background: `color-mix(in srgb, ${EVC[ev.c]} 22%, var(--bg))`,
                          }}
                          onClick={() => onOpenEventDetail(ev, dayDate)}
                          title={isBirthdayEvent(ev) ? formatBirthdayTitle(ev) : ev.title}
                        >
                          {isBirthdayEvent(ev) ? `🎂 ${ev.title}` : ev.title}
                        </button>
                      ))}
                      {chips.length < 2 &&
                        pays.slice(0, 2 - chips.length).map((p) => (
                          <button
                            type="button"
                            key={`pay-${p.id}`}
                            className="cal-wk-chip cal-wk-pay"
                            onClick={() => onOpenPago && onOpenPago(p)}
                            title={`Pago: ${p.title}`}
                          >
                            {p.title}
                          </button>
                        ))}
                      {totalCount > 2 && (
                        <span className="cal-wk-more">+{totalCount - 2}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="cal-wkgrid-scroll" ref={weekScrollRef}>
              <div
                className="cal-wkgrid-canvas"
                style={{ height: hourCount * WEEK_HOUR_H }}
              >
                <div className="cal-wk-hours">
                  {Array.from({ length: hourCount }, (_, idx) => {
                    const hr = startHour + idx;
                    return (
                      <div
                        key={hr}
                        className="cal-wk-hr"
                        style={{ height: WEEK_HOUR_H }}
                      >
                        {String(hr).padStart(2, '0')}
                      </div>
                    );
                  })}
                </div>

                <div className="cal-wk-cols">
                  {days.map((dayDate) => {
                    const timedEvs = evOn(state.events, dayDate)
                      .filter(
                        (ev) =>
                          !ev.allDay &&
                          !isBirthdayEvent(ev) &&
                          !eventDaySpanInfo(ev, dayDate)?.isMulti
                      )
                      .map((ev) => {
                        const s = timeToMinutes(ev.start);
                        const e = Math.min(1440, s + Math.max(30, ev.dur || 60));
                        return { id: ev.id, startMin: s, endMin: e, ev };
                      });
                    const laidOut = layoutTimedBlocks(timedEvs);

                    return (
                      <div
                        key={dayDate}
                        className={`cal-wk-col${dayDate === tNow ? ' td' : ''}`}
                      >
                        {Array.from({ length: hourCount }, (_, idx) => {
                          const hr = startHour + idx;
                          const hh = `${String(hr).padStart(2, '0')}:00`;
                          return (
                            <button
                              type="button"
                              key={hr}
                              className="cal-wk-cell"
                              style={{ height: WEEK_HOUR_H }}
                              aria-label={`Crear evento el ${fmtS(dayDate)} a las ${hh}`}
                              onClick={() => onOpenNewEventAt(dayDate, hh, false)}
                            />
                          );
                        })}

                        {laidOut.map((blk) => {
                          const visibleStart = Math.max(startHour * 60, blk.startMin);
                          const visibleEnd = Math.min(endHour * 60, blk.endMin);
                          if (visibleEnd <= visibleStart) return null;
                          const topPx = ((visibleStart - startHour * 60) / 60) * WEEK_HOUR_H;
                          const heightPx = Math.max(
                            20,
                            ((visibleEnd - visibleStart) / 60) * WEEK_HOUR_H - 1
                          );
                          const col = EVC[blk.ev.c];
                          return (
                            <button
                              type="button"
                              key={blk.id}
                              className="cal-wk-ev"
                              style={{
                                top: topPx,
                                height: heightPx,
                                left: `${(blk.col / blk.cols) * 100}%`,
                                width: `${(1 / blk.cols) * 100}%`,
                                borderLeftColor: col,
                                background: `color-mix(in srgb, ${col} 26%, var(--card))`,
                              }}
                              onClick={() => onOpenEventDetail(blk.ev, dayDate)}
                              title={`${blk.ev.title} (${blk.ev.start}–${endT(blk.ev)})`}
                            >
                              <span>{blk.ev.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {renderCycleLegend()}

        <div className="card">
          <div className="cal-card-head">
            <div className="label" style={{ margin: 0 }}>
              Tareas de la semana{weekTasks.length ? ` · ${weekTasks.length}` : ''}
            </div>
            <button
              type="button"
              className="lnk"
              onClick={() => onOpenNewEventAt(d, '09:00', false)}
            >
              + Anotar
            </button>
          </div>
          {weekTasks.length > 0 ? (
            weekTasks.map(({ task }) => renderTaskRow(task, { date: true }))
          ) : (
            <p className="empty">Sin tareas programadas esta semana.</p>
          )}
          {renderQuickComposer(d)}
        </div>

        {renderBirthdaysCard()}
      </>
    );
  };

  const renderTaskList = () => {
    const t = tNow;
    const upcomingDays = Array.from({ length: 14 }, (_, i) => addDays(t, i))
      .map((dateStr) => ({
        dateStr,
        evs: evOn(state.events, dateStr),
        pays: paymentsOn(state.payments || [], dateStr),
      }))
      .filter((g) => g.evs.length > 0 || g.pays.length > 0);

    const pend = state.tasks.filter((x) => !x.done);
    const sf = (a: TaskItem, b: TaskItem) => {
      const ad = a.date || '9999';
      const bd = b.date || '9999';
      return ad < bd ? -1 : ad > bd ? 1 : taskCmp(a, b, t);
    };
    const bandeja = pend.filter((x) => !x.date).sort(sf);
    const hoyList = pend.filter((x) => x.date && x.date <= t).sort(sf);
    const prox = pend.filter((x) => x.date && x.date > t).sort(sf);
    const hechas = state.tasks
      .filter((x) => x.done)
      .sort((a, b) => ((a.doneAt || '') < (b.doneAt || '') ? 1 : -1));

    const renderGroup = (title: string, list: TaskItem[], emptyText: string) => (
      <div className="card">
        <div className="label">
          {title}
          {list.length ? ` · ${list.length}` : ''}
        </div>
        {list.length ? (
          list.map((x) => renderTaskRow(x, { date: true, pp: true }))
        ) : (
          <p className="empty">{emptyText}</p>
        )}
      </div>
    );

    return (
      <>
        <div className="card hasbot">
          <CardOrnaments botanical="rama-eucalipto" side="l" ornament="pin" color="acc" />
          <div className="cal-card-head">
            <div className="label" style={{ margin: 0 }}>
              Próximos 14 días
            </div>
            <button
              type="button"
              className="lnk"
              onClick={() => onOpenNewEventAt(t, '09:00', false)}
            >
              + Nuevo evento
            </button>
          </div>
          {upcomingDays.length > 0 ? (
            upcomingDays.map(({ dateStr, evs, pays }) => (
              <div key={dateStr} style={{ marginTop: 8 }}>
                {evs.map((ev) => renderEventRow(ev, dateStr, true))}
                {pays.map((p) => renderPaymentRow(p, dateStr, true))}
              </div>
            ))
          ) : (
            <p className="empty">No tienes eventos anotados en los próximos 14 días.</p>
          )}
        </div>

        <div className="card">
          <form
            className="add cal-agenda-add"
            style={{ margin: '0 0 6px' }}
            onSubmit={(e) => {
              e.preventDefault();
              const val = listTitle.trim();
              if (!val) return;
              onQuickAddTask(val, listDate || null);
              setListTitle('');
            }}
          >
            <input
              value={listTitle}
              onChange={(e) => setListTitle(e.target.value)}
              placeholder="Nueva tarea"
              aria-label="Nueva tarea"
            />
            <VoiceMicButton
              onTranscript={(txt) => setListTitle((prev) => (prev ? `${prev} ${txt}` : txt))}
              onError={onVoiceError}
              ariaLabel="Dictar nueva tarea"
            />
            <input
              type="date"
              className="cal-agenda-date"
              value={listDate}
              onChange={(e) => setListDate(e.target.value)}
              aria-label="Fecha (opcional)"
            />
            <button className="btn">Añadir</button>
          </form>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="lnk" onClick={onOpenNewTaskModal}>
              Con hora, prioridad y subtareas…
            </button>
          </div>
        </div>
        {renderGroup('Bandeja (sin fecha)', bandeja, 'Aquí caen las ideas sin fecha.')}
        {renderGroup('Hoy', hoyList, 'Nada pendiente para hoy.')}
        {renderGroup('Próximas', prox, 'Sin tareas en los próximos días.')}
        <div className="card">
          <div className="label">
            Completadas{hechas.length ? ` · ${hechas.length}` : ''}
          </div>
          {hechas.length ? (
            <>
              {hechas.slice(0, 20).map((x) => renderTaskRow(x, { date: true }))}
              <div style={{ marginTop: 10 }}>
                <button type="button" className="btn ghost" onClick={onClearCompletedTasks}>
                  Limpiar completadas
                </button>
              </div>
            </>
          ) : (
            <p className="empty">Cuando completes tareas aparecerán aquí.</p>
          )}
        </div>
      </>
    );
  };

  return (
    <>
      <div className="head">
        <h1>Calendario</h1>
        <p className="sub">Tu tiempo, con calma</p>
      </div>

      <div className="seg">
        {(
          [
            ['dia', 'Día'],
            ['semana', 'Semana'],
            ['mes', 'Mes'],
            ['lista', 'Agenda'],
          ] as [CalViewMode, string][]
        ).map(([val, label]) => (
          <button
            type="button"
            key={val}
            className={viewMode === val ? 'on' : undefined}
            onClick={() => onChangeView(val)}
          >
            {label}
          </button>
        ))}
      </div>

      {viewMode !== 'lista' && (
        <div className="calnav">
          <button
            type="button"
            className="x"
            onClick={() => onShiftPeriod(-1)}
            aria-label="Anterior"
          >
            ‹
          </button>
          <h2>{lab}</h2>
          <button
            type="button"
            className="x"
            onClick={() => onShiftPeriod(1)}
            aria-label="Siguiente"
          >
            ›
          </button>
          <button type="button" className="lnk" onClick={() => onSelectDate(tNow)}>
            Hoy
          </button>
        </div>
      )}

      <div className="cal-actions">
        <button
          type="button"
          className="btn"
          onClick={() => onOpenNewEventAt(d, '09:00', false)}
        >
          + Crear
        </button>
        <button type="button" className="btn ghost bday-add" onClick={onOpenNewBirthday}>
          <span className="bday-ic" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
          + Cumpleaños
        </button>
        {onOpenVoice && (
          <button
            type="button"
            className="btn ghost cal-voz-btn"
            onClick={() => onOpenVoice('evento', d)}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              style={{
                width: 17,
                height: 17,
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: 1.8,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
              }}
              dangerouslySetInnerHTML={{ __html: MIC_SVG }}
            />
            <span>+ Voz</span>
          </button>
        )}
        {onOpenWidgets && (
          <button
            type="button"
            className="btn ghost cal-wg-btn"
            onClick={onOpenWidgets}
          >
            <span className="cal-wg-ic" dangerouslySetInnerHTML={{ __html: WIDGET_SVG }} />
            <span>Widgets</span>
          </button>
        )}
        <button
          type="button"
          className={`btn ghost cal-search-btn${searchOpen ? ' on' : ''}`}
          aria-label="Buscar en el calendario"
          aria-expanded={searchOpen}
          onClick={() => {
            setSearchOpen((prev) => !prev);
            if (searchOpen) setSearchQuery('');
          }}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            style={{
              width: 18,
              height: 18,
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 1.8,
              strokeLinecap: 'round',
            }}
            dangerouslySetInnerHTML={{ __html: SEARCH_SVG }}
          />
          <span>Buscar</span>
        </button>
      </div>

      {searchOpen && (
        <div className="card cal-search-card">
          <div className="cal-search-in">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar eventos, lugares, personas o tareas…"
              aria-label="Buscar en el calendario"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                className="x"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
              >
                ×
              </button>
            )}
          </div>
          {searchQuery.trim() && (
            <div className="cal-search-res">
              {searchResults.events.length === 0 && searchResults.tasks.length === 0 ? (
                <p className="empty" style={{ margin: '8px 0 0' }}>
                  Sin resultados para “{searchQuery.trim()}”.
                </p>
              ) : (
                <>
                  {searchResults.events.map((ev) => {
                    const targetDate = isBirthdayEvent(ev)
                      ? getBirthdaysSorted([ev], tNow)[0]?.nextDate || ev.date
                      : ev.date;
                    return (
                      <div key={ev.id} style={{ marginTop: 6 }}>
                        {renderEventRow(ev, targetDate, true)}
                      </div>
                    );
                  })}
                  {searchResults.tasks.map((tk) => renderTaskRow(tk, { date: true }))}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {viewMode === 'lista' ? (
        renderTaskList()
      ) : (
        <>
          {viewMode === 'mes' && (
            <>
              <div className="mg mg-gcal">
                {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((wd) => (
                  <div key={wd} className="wd">
                    {wd}
                  </div>
                ))}
                {Array.from({ length: 42 }, (_, i) => {
                  const st = monday(d.slice(0, 8) + '01');
                  const c = addDays(st, i);
                  const ev = evOn(state.events, c);
                  const pays = paymentsOn(state.payments || [], c);
                  const bdays = ev.filter(isBirthdayEvent);
                  const normalEvs = ev.filter((e) => !isBirthdayEvent(e));
                  const tk = tasksOn(state.tasks, c).some((t) => !t.done);
                  const mk = cm ? cycleMarks(c, cm.m, cm.preds, cm.t) : null;
                  const bdayLabel = bdays.length
                    ? `, cumpleaños de ${bdays.map((b) => b.title).join(', ')}`
                    : '';
                  const payLabel = pays.length ? `, ${pays.length} pagos` : '';
                  const aria = `${fmt(c)}${mk?.period ? ', periodo' : mk?.est ? ', periodo estimado' : ''}${mk?.ov ? ', ovulación estimada' : mk?.fertile ? ', día fértil' : ''}${bdayLabel}${payLabel}${ev.length ? `, ${ev.length} eventos` : ''}`;
                  const visibleBars = normalEvs.slice(0, 2);
                  const visiblePay = normalEvs.length < 2 ? pays.slice(0, 2 - normalEvs.length) : [];
                  const extraCount =
                    normalEvs.length + pays.length - visibleBars.length - visiblePay.length;

                  return (
                    <button
                      type="button"
                      key={c}
                      className={`dc dc-gcal${c.slice(0, 7) === d.slice(0, 7) ? '' : ' out'}${c === tNow ? ' td' : ''}${c === d ? ' sel' : ''}`}
                      onClick={() => {
                        if (c === d) {
                          onOpenNewEventAt(c, '09:00', false);
                        } else {
                          onSelectDate(c);
                        }
                      }}
                      aria-label={aria}
                      title={c === d ? 'Toca otra vez para añadir evento' : undefined}
                    >
                      <span className="dc-top">
                        {bdays.length > 0 ? (
                          <i
                            className="bday-dot"
                            style={{ color: EVC[bdays[0].c] || 'var(--rose)' }}
                            dangerouslySetInnerHTML={{ __html: CAKE_SVG }}
                          />
                        ) : (
                          <span className="dc-sp" />
                        )}
                        <b>{+c.slice(8)}</b>
                        {mk && (mk.period || mk.est || mk.ov || mk.fertile) ? (
                          <span className="cyc-ind" aria-hidden="true">
                            {mk.period ? (
                              <i className="cyi pr" dangerouslySetInnerHTML={{ __html: DROP_SVG }} />
                            ) : mk.est ? (
                              <i
                                className="cyi pe"
                                dangerouslySetInnerHTML={{ __html: DROP_OUTLINE_SVG }}
                              />
                            ) : null}
                            {mk.ov ? (
                              <i className="cyi go" dangerouslySetInnerHTML={{ __html: OV_SVG }} />
                            ) : mk.fertile ? (
                              <i className="cyi gf" />
                            ) : null}
                          </span>
                        ) : (
                          <span className="dc-sp" />
                        )}
                      </span>

                      <span className="dc-bars" aria-hidden="true">
                        {visibleBars.map((e) => (
                          <span
                            key={e.id}
                            className="dc-bar"
                            style={{
                              borderLeftColor: EVC[e.c],
                              background: `color-mix(in srgb, ${EVC[e.c]} 22%, var(--bg))`,
                            }}
                          >
                            {e.title}
                          </span>
                        ))}
                        {visiblePay.map((p) => (
                          <span key={`pay-${p.id}`} className="dc-bar dc-bar-pay">
                            € {p.title}
                          </span>
                        ))}
                        {(extraCount > 0 || tk) && (
                          <span className="dc-more">
                            {extraCount > 0 ? `+${extraCount}` : ''}
                            {tk && <i className="tk" />}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
              {renderCycleLegend()}
              {renderAgendaCard(d, true)}
              {renderBirthdaysCard()}
            </>
          )}

          {viewMode === 'semana' && renderWeekGrid()}

          {viewMode === 'dia' && (
            <>
              {renderDayTimeline(d)}
              {renderAgendaCard(d, false)}
              {renderBirthdaysCard()}
            </>
          )}
        </>
      )}
    </>
  );
};
