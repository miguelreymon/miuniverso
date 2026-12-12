import React, { useMemo, useState } from 'react';
import type {
  AppState,
  CalendarEvent,
  PaymentItem,
  WidgetConfig,
} from '../types/universe';
import {
  ADN,
  CAKE_SVG,
  CHECK_SVG,
  DL,
  DROP_OUTLINE_SVG,
  DROP_SVG,
  EVC,
  HABIT_ICONS,
  OV_SVG,
  RECEIPT_SVG,
  SUG,
} from '../data/constants';
import { TAROT_CARDS } from '../data/tarotDeck';
import { addDays, fmt, fmtS, getMoonPhase, monday, today } from '../utils/dates';
import { hApplies, hDoneToday, hIcon } from '../utils/habits';
import { formatEuro, paymentUrgency } from '../utils/payments';
import {
  birthdayAgeOn,
  formatBirthdayTitle,
  isBirthdayEvent,
} from '../utils/tasks';
import {
  formatMonthYearTitle,
  getAgendaRangeForWidget,
  getCountdownForWidget,
  getDaySummaryForWidget,
  getWidgetMeta,
  getWidgetPalette,
} from '../utils/widgets';

interface WidgetCardProps {
  widget: WidgetConfig;
  state: AppState;
  isPreview?: boolean;
  onOpenCalendarDate?: (dateStr: string) => void;
  onOpenEvent?: (ev: CalendarEvent, dateStr: string) => void;
  onOpenPago?: (p: PaymentItem) => void;
  onToggleTask?: (id: string) => void;
  onTapHabit?: (id: string) => void;
  onEditWidget?: (w: WidgetConfig) => void;
  headerActions?: React.ReactNode;
}

export const WidgetCard: React.FC<WidgetCardProps> = ({
  widget,
  state,
  isPreview = false,
  onOpenCalendarDate,
  onOpenEvent,
  onOpenPago,
  onToggleTask,
  onTapHabit,
  onEditWidget,
  headerActions,
}) => {
  const tNow = today();
  const [cursorDate, setCursorDate] = useState<string>(tNow);
  const [selectedDay, setSelectedDay] = useState<string>(tNow);

  const pal = useMemo(() => getWidgetPalette(widget.theme), [widget.theme]);
  const meta = useMemo(() => getWidgetMeta(widget.kind), [widget.kind]);

  const cardStyle = {
    '--wg-bg': pal.bg,
    '--wg-surface': pal.surface,
    '--wg-ink': pal.ink,
    '--wg-soft': pal.soft,
    '--wg-acc': pal.acc,
    '--wg-line': pal.line,
  } as React.CSSProperties;

  const ornamentHtml =
    widget.ornament === 'washi'
      ? ADN.washi(widget.theme === 'salvia' ? 'sage' : widget.theme === 'rosa' ? 'rose' : 'nude')
      : widget.ornament === 'pin'
        ? ADN.pin(widget.theme === 'salvia' ? 'sage' : widget.theme === 'rosa' ? 'rose' : 'acc')
        : widget.ornament === 'pinza'
          ? ADN.pinza()
          : '';

  const shiftMonth = (dir: -1 | 1) => {
    const o = new Date(cursorDate + 'T12:00:00');
    const next = new Date(o.getFullYear(), o.getMonth() + dir, 1, 12);
    const y = next.getFullYear();
    const m = String(next.getMonth() + 1).padStart(2, '0');
    const candidate = `${y}-${m}-01`;
    setCursorDate(candidate);
    setSelectedDay(candidate.slice(0, 7) === tNow.slice(0, 7) ? tNow : candidate);
  };

  const shiftWeek = (dir: -1 | 1) => {
    const next = addDays(cursorDate, dir * 7);
    setCursorDate(next);
    setSelectedDay(next);
  };

  const renderSelectedDayItems = (dateStr: string) => {
    const sum = getDaySummaryForWidget(state, dateStr, widget);
    const hasAny =
      sum.birthdays.length > 0 ||
      sum.normalEvents.length > 0 ||
      sum.payments.length > 0 ||
      sum.allTasks.length > 0;

    return (
      <div className="wg-day-box">
        <div className="wg-day-head">
          <span>
            {dateStr === tNow ? 'Hoy · ' : ''}
            {fmtS(dateStr)}
          </span>
          {!isPreview && onOpenCalendarDate && (
            <button
              type="button"
              className="wg-link"
              onClick={() => onOpenCalendarDate(dateStr)}
            >
              Abrir día ›
            </button>
          )}
        </div>
        {!hasAny ? (
          <p className="wg-empty">Sin anotaciones este día.</p>
        ) : (
          <div className="wg-items">
            {sum.birthdays.map((b) => {
              const age = birthdayAgeOn(b, dateStr);
              return (
                <button
                  type="button"
                  key={`${b.id}-${dateStr}`}
                  className="wg-row"
                  onClick={() => !isPreview && onOpenEvent?.(b, dateStr)}
                >
                  <i className="wg-ic rose" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
                  <span className="wg-row-txt">
                    <b>{formatBirthdayTitle(b)}</b>
                    {age !== null ? <small>{age} años</small> : null}
                  </span>
                </button>
              );
            })}
            {sum.normalEvents.map((ev) => (
              <button
                type="button"
                key={`${ev.id}-${dateStr}`}
                className="wg-row"
                onClick={() => !isPreview && onOpenEvent?.(ev, dateStr)}
              >
                <span className="wg-bar" style={{ background: EVC[ev.c] || pal.acc }} />
                <span className="wg-row-txt">
                  <b>{ev.title}</b>
                  <small>{ev.allDay ? 'Todo el día' : ev.start}</small>
                </span>
              </button>
            ))}
            {sum.payments.map((p) => {
              const amt = formatEuro(p.amount);
              return (
                <button
                  type="button"
                  key={`p-${p.id}-${dateStr}`}
                  className="wg-row"
                  onClick={() => !isPreview && onOpenPago?.(p)}
                >
                  <i className="wg-ic acc" dangerouslySetInnerHTML={{ __html: RECEIPT_SVG }} />
                  <span className="wg-row-txt">
                    <b>{p.title}</b>
                    {amt ? <small>{amt}</small> : null}
                  </span>
                </button>
              );
            })}
            {sum.allTasks.map((tk) => (
              <div key={tk.id} className={`wg-row wg-task${tk.done ? ' done' : ''}`}>
                <button
                  type="button"
                  className={`wg-chk${tk.done ? ' on' : ''}`}
                  aria-label={tk.done ? `Desmarcar ${tk.t}` : `Completar ${tk.t}`}
                  onClick={() => !isPreview && onToggleTask?.(tk.id)}
                  dangerouslySetInnerHTML={{ __html: CHECK_SVG }}
                />
                <span className="wg-row-txt">
                  <b>{tk.t}</b>
                  {tk.time ? <small>{tk.time}</small> : null}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderBody = () => {
    if (widget.kind === 'cal-mes') {
      const monthStart = cursorDate.slice(0, 8) + '01';
      const gridStart = monday(monthStart);
      const isLarge = widget.size === 'lg';
      return (
        <div className="wg-mes">
          <div className="wg-calnav">
            <button
              type="button"
              className="wg-navbtn"
              onClick={() => shiftMonth(-1)}
              aria-label="Mes anterior"
            >
              ‹
            </button>
            <button
              type="button"
              className="wg-month-btn"
              onClick={() => {
                setCursorDate(tNow);
                setSelectedDay(tNow);
              }}
              title="Ir a hoy"
            >
              {formatMonthYearTitle(cursorDate)}
            </button>
            <button
              type="button"
              className="wg-navbtn"
              onClick={() => shiftMonth(1)}
              aria-label="Mes siguiente"
            >
              ›
            </button>
          </div>
          <div className={`wg-mgrid${isLarge ? ' lg' : ''}`}>
            {DL.map((w) => (
              <div key={w} className="wg-wd">
                {w}
              </div>
            ))}
            {Array.from({ length: 42 }, (_, idx) => {
              const dStr = addDays(gridStart, idx);
              const inMonth = dStr.slice(0, 7) === cursorDate.slice(0, 7);
              const isTd = dStr === tNow;
              const isSel = dStr === selectedDay;
              const sum = getDaySummaryForWidget(state, dStr, widget);
              const firstEv = sum.normalEvents[0];
              return (
                <button
                  type="button"
                  key={dStr}
                  className={`wg-dc${inMonth ? '' : ' out'}${isTd ? ' td' : ''}${isSel ? ' sel' : ''}`}
                  onClick={() => setSelectedDay(dStr)}
                  aria-label={fmt(dStr)}
                >
                  <span className="wg-dc-num">{Number(dStr.slice(8, 10))}</span>
                  {isLarge && (firstEv || sum.birthdays[0] || sum.payments[0]) && (
                    <span className="wg-dc-chip">
                      {sum.birthdays[0]
                        ? sum.birthdays[0].title
                        : firstEv
                          ? firstEv.title
                          : sum.payments[0]?.title}
                    </span>
                  )}
                  <span className="wg-dots" aria-hidden="true">
                    {sum.birthdays.length > 0 && <i className="bday" />}
                    {sum.normalEvents.length > 0 && (
                      <i style={{ background: EVC[sum.normalEvents[0].c] || pal.acc }} />
                    )}
                    {sum.payments.length > 0 && <i className="pay" />}
                    {sum.pendingTasks.length > 0 && <i className="tk" />}
                    {sum.cycle?.period ? (
                      <i className="cyc-p" dangerouslySetInnerHTML={{ __html: DROP_SVG }} />
                    ) : sum.cycle?.est ? (
                      <i className="cyc-pe" dangerouslySetInnerHTML={{ __html: DROP_OUTLINE_SVG }} />
                    ) : sum.cycle?.ov ? (
                      <i className="cyc-o" dangerouslySetInnerHTML={{ __html: OV_SVG }} />
                    ) : sum.cycle?.fertile ? (
                      <i className="cyc-f" />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
          {widget.size !== 'sm' && renderSelectedDayItems(selectedDay)}
        </div>
      );
    }

    if (widget.kind === 'cal-semana') {
      const mStart = monday(cursorDate);
      return (
        <div className="wg-semana">
          <div className="wg-calnav">
            <button
              type="button"
              className="wg-navbtn"
              onClick={() => shiftWeek(-1)}
              aria-label="Semana anterior"
            >
              ‹
            </button>
            <button
              type="button"
              className="wg-month-btn"
              onClick={() => {
                setCursorDate(tNow);
                setSelectedDay(tNow);
              }}
            >
              {fmtS(mStart)} – {fmtS(addDays(mStart, 6))}
            </button>
            <button
              type="button"
              className="wg-navbtn"
              onClick={() => shiftWeek(1)}
              aria-label="Semana siguiente"
            >
              ›
            </button>
          </div>
          <div className="wg-wgrid">
            {Array.from({ length: 7 }, (_, i) => {
              const dStr = addDays(mStart, i);
              const isTd = dStr === tNow;
              const isSel = dStr === selectedDay;
              const sum = getDaySummaryForWidget(state, dStr, widget);
              return (
                <button
                  type="button"
                  key={dStr}
                  className={`wg-wdcell${isTd ? ' td' : ''}${isSel ? ' sel' : ''}`}
                  onClick={() => setSelectedDay(dStr)}
                >
                  <small>{DL[i]}</small>
                  <b>{Number(dStr.slice(8, 10))}</b>
                  <span className="wg-dots" aria-hidden="true">
                    {sum.birthdays.length > 0 && <i className="bday" />}
                    {sum.normalEvents.length > 0 && (
                      <i style={{ background: EVC[sum.normalEvents[0].c] || pal.acc }} />
                    )}
                    {sum.payments.length > 0 && <i className="pay" />}
                    {sum.pendingTasks.length > 0 && <i className="tk" />}
                  </span>
                </button>
              );
            })}
          </div>
          {renderSelectedDayItems(selectedDay)}
        </div>
      );
    }

    if (widget.kind === 'cal-agenda') {
      const days = getAgendaRangeForWidget(state, tNow, widget);
      const maxDays = widget.size === 'sm' ? 2 : widget.size === 'md' ? 4 : 8;
      const visibleDays = days.slice(0, maxDays);
      return (
        <div className="wg-agenda">
          {visibleDays.length === 0 ? (
            <div className="wg-empty-wrap">
              <p className="wg-empty">
                Nada anotado para los próximos {widget.horizonDays} días.
              </p>
              {!isPreview && onOpenCalendarDate && (
                <button
                  type="button"
                  className="wg-link"
                  onClick={() => onOpenCalendarDate(tNow)}
                >
                  Ir al calendario ›
                </button>
              )}
            </div>
          ) : (
            visibleDays.map((day) => (
              <div key={day.date} className="wg-ag-grp">
                <div className="wg-ag-lbl">{day.label}</div>
                {day.birthdays.map((b) => {
                  const age = birthdayAgeOn(b, day.date);
                  return (
                    <button
                      type="button"
                      key={`${b.id}-${day.date}`}
                      className="wg-row"
                      onClick={() => !isPreview && onOpenEvent?.(b, day.date)}
                    >
                      <i className="wg-ic rose" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
                      <span className="wg-row-txt">
                        <b>{formatBirthdayTitle(b)}</b>
                        {age !== null ? <small>{age} años</small> : null}
                      </span>
                    </button>
                  );
                })}
                {day.normalEvents.map((ev) => (
                  <button
                    type="button"
                    key={`${ev.id}-${day.date}`}
                    className="wg-row"
                    onClick={() => !isPreview && onOpenEvent?.(ev, day.date)}
                  >
                    <span className="wg-bar" style={{ background: EVC[ev.c] || pal.acc }} />
                    <span className="wg-row-txt">
                      <b>{ev.title}</b>
                      <small>{ev.allDay ? 'Todo el día' : ev.start}</small>
                    </span>
                  </button>
                ))}
                {day.payments.map((p) => {
                  const amt = formatEuro(p.amount);
                  return (
                    <button
                      type="button"
                      key={`pay-${p.id}-${day.date}`}
                      className="wg-row"
                      onClick={() => !isPreview && onOpenPago?.(p)}
                    >
                      <i className="wg-ic acc" dangerouslySetInnerHTML={{ __html: RECEIPT_SVG }} />
                      <span className="wg-row-txt">
                        <b>{p.title}</b>
                        {amt ? <small>{amt}</small> : null}
                      </span>
                    </button>
                  );
                })}
                {day.tasks.map((tk) => (
                  <div key={tk.id} className={`wg-row wg-task${tk.done ? ' done' : ''}`}>
                    <button
                      type="button"
                      className={`wg-chk${tk.done ? ' on' : ''}`}
                      onClick={() => !isPreview && onToggleTask?.(tk.id)}
                      aria-label={tk.done ? `Desmarcar ${tk.t}` : `Completar ${tk.t}`}
                      dangerouslySetInnerHTML={{ __html: CHECK_SVG }}
                    />
                    <span className="wg-row-txt">
                      <b>{tk.t}</b>
                      {tk.time ? <small>{tk.time}</small> : null}
                    </span>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      );
    }

    if (widget.kind === 'cal-cuenta') {
      const cd = getCountdownForWidget(state, widget, tNow);
      const countText =
        cd.kind === 'empty'
          ? '—'
          : cd.daysLeft === 0
            ? '¡Hoy!'
            : cd.daysLeft === 1
              ? '1 día'
              : cd.daysLeft > 1
                ? `${cd.daysLeft} días`
                : `Hace ${Math.abs(cd.daysLeft)} días`;
      return (
        <div className="wg-cuenta">
          <div className="wg-cuenta-num">{countText}</div>
          <div className="wg-cuenta-label">
            {cd.kind === 'cumple' && (
              <i className="wg-ic rose" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
            )}
            <b>{cd.label}</b>
          </div>
          <p className="wg-cuenta-sub">{cd.subtitle}</p>
        </div>
      );
    }

    if (widget.kind === 'habitos') {
      const active = state.habits.filter(hApplies);
      return active.length === 0 ? (
        <p className="wg-empty">No tienes hábitos activos para hoy.</p>
      ) : (
        <div className="wg-hab-grid">
          {active.map((h) => {
            const done = hDoneToday(h);
            return (
              <button
                type="button"
                key={h.id}
                className={`wg-hab-btn${done ? ' on' : ''}`}
                aria-pressed={done}
                onClick={() => !isPreview && onTapHabit?.(h.id)}
              >
                <span className="wg-hab-ic">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: HABIT_ICONS[hIcon(h)] }}
                  />
                </span>
                <span>{h.n}</span>
              </button>
            );
          })}
        </div>
      );
    }

    if (widget.kind === 'pagos') {
      const horizon = Math.max(7, widget.horizonDays || 30);
      const list = (state.payments || [])
        .filter((p) => !p.done && p.dueDate <= addDays(tNow, horizon))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      const visible = list.slice(0, widget.size === 'lg' ? 6 : 4);
      return visible.length === 0 ? (
        <p className="wg-empty">Sin pagos pendientes en los próximos {horizon} días.</p>
      ) : (
        <div className="wg-items">
          {visible.map((p) => {
            const amt = formatEuro(p.amount);
            const urg = paymentUrgency(p.dueDate, tNow);
            return (
              <button
                type="button"
                key={p.id}
                className="wg-row"
                onClick={() => !isPreview && onOpenPago?.(p)}
              >
                <i className="wg-ic acc" dangerouslySetInnerHTML={{ __html: RECEIPT_SVG }} />
                <span className="wg-row-txt">
                  <b>{p.title}</b>
                  <small>
                    {urg.text}
                    {amt ? ` · ${amt}` : ''}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      );
    }

    // frase
    const dn = Math.floor(new Date(tNow + 'T12:00:00').getTime() / 86400000);
    const phrase =
      (state.affirmHoyId && state.affirm.find((a) => a.id === state.affirmHoyId)?.text) ||
      (state.affirm.length > 0 ? state.affirm[dn % state.affirm.length].text : SUG[dn % SUG.length]);
    const moon = getMoonPhase(new Date(tNow + 'T12:00:00'));
    const drawn =
      state.carta && state.carta.fecha === tNow
        ? TAROT_CARDS.find((c) => c.id === state.carta?.id)
        : null;

    return (
      <div className="wg-frase">
        <div className="wg-frase-top">
          <span>
            {fmtS(tNow)} · {moon.nombre}
          </span>
          {drawn && <span>Carta: {drawn.nombre}</span>}
        </div>
        <blockquote>“{phrase}”</blockquote>
      </div>
    );
  };

  return (
    <section
      className={`wg-card sz-${widget.size}${widget.ornament !== 'none' ? ' has-orn' : ''}`}
      style={cardStyle}
      aria-label={widget.title || meta.label}
    >
      {ornamentHtml && (
        <span
          className="wg-orn"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: ornamentHtml }}
        />
      )}
      <header className="wg-head">
        <div className="wg-head-titles">
          <span className="wg-kicker">{meta.shortLabel}</span>
          <h3>{widget.title.trim() || meta.defaultTitle}</h3>
        </div>
        <div className="wg-head-actions">
          {headerActions}
          {!isPreview && !headerActions && onEditWidget && (
            <button
              type="button"
              className="wg-link"
              onClick={() => onEditWidget(widget)}
            >
              Editar
            </button>
          )}
        </div>
      </header>
      <div className="wg-body">{renderBody()}</div>
    </section>
  );
};
