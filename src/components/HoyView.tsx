import React, { useMemo, useState } from 'react';
import type { AppState, CalendarEvent, PaymentItem } from '../types/universe';
import {
  CAKE_SVG,
  DIA,
  GEAR_SVG,
  HABIT_ICONS,
  MESES_LOWER as MESN,
  QD,
  RECEIPT_SVG,
  SUG,
  WIDGET_SVG,
} from '../data/constants';
import { TAROT_CARDS } from '../data/tarotDeck';
import { tarotCardArtSvg } from '../data/tarotArt';
import { capFirst, capName, getMoonPhase, today } from '../utils/dates';
import { hApplies, hDoneToday, hFreq, hIcon, logN, perCount } from '../utils/habits';
import { formatEuro, paymentsOn } from '../utils/payments';
import { birthdayAgeOn, evOn, formatBirthdayTitle, isBirthdayEvent, taskCmp } from '../utils/tasks';
import type { VoiceNoteKind } from '../utils/voice';
import { VoiceMicButton } from './VoiceMicButton';
import { WidgetCard } from './WidgetCard';

interface HoyViewProps {
  state: AppState;
  onOpenCarta: () => void;
  onOpenSettings: () => void;
  onTapHabit: (id: string) => void;
  onGoHabits: () => void;
  onToggleTask: (id: string) => void;
  onQuickAddTask: (title: string, date: string) => void;
  onOpenEditEvent: (ev: CalendarEvent, occDate?: string) => void;
  onOpenPago?: (p: PaymentItem) => void;
  onSetMood: (date: string, m: number) => void;
  onSetEnergy: (date: string, e: number) => void;
  onAnswerQuestion: (date: string, qIdx: number, optIdx: number) => void;
  onResetQuestion: (date: string) => void;
  onAddGratitude: (text: string) => void;
  onOpenVoice?: (kind?: VoiceNoteKind) => void;
  onVoiceError?: (msg: string) => void;
  onOpenWidgets?: (editWidgetId?: string) => void;
  onOpenCalendarDate?: (dateStr: string) => void;
}

const CARAS_SVG = [
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9 9.5v.01M15 9.5v.01M8.5 16c1-1.6 2.2-2.2 3.5-2.2s2.5.6 3.5 2.2"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9 9.5v.01M15 9.5v.01M9 15.5c1-.7 2-1 3-1s2 .3 3 1"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9 9.5v.01M15 9.5v.01M9 15h6"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9 9.5v.01M15 9.5v.01M9 14c1 1 2 1.4 3 1.4s2-.4 3-1.4"/></svg>',
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 9.5q1-1 2 0M13.5 9.5q1-1 2 0M8 13.5c1.2 3 6.8 3 8 0Z"/></svg>',
];

function bateriaSvg(level: number): string {
  let bars = '';
  for (let i = 0; i <= level; i++) {
    bars += `<path d="M${5 + i * 2.7} 10.5v4" stroke-width="1.8"/>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21 11v3"/>${bars}</svg>`;
}

export const HoyView: React.FC<HoyViewProps> = ({
  state,
  onOpenCarta,
  onOpenSettings,
  onTapHabit,
  onGoHabits,
  onToggleTask,
  onQuickAddTask,
  onOpenEditEvent,
  onOpenPago,
  onSetMood,
  onSetEnergy,
  onAnswerQuestion,
  onResetQuestion,
  onAddGratitude,
  onOpenVoice,
  onVoiceError,
  onOpenWidgets,
  onOpenCalendarDate,
}) => {
  const [taskInput, setTaskInput] = useState('');
  const [gratInput, setGratInput] = useState('');

  const d = today();
  const now = new Date();
  const hr = now.getHours();
  const moon = useMemo(() => getMoonPhase(new Date(d + 'T12:00:00')), [d]);

  const drawnToday = useMemo(() => {
    if (!state.carta || state.carta.fecha !== d) return null;
    const c = TAROT_CARDS.find((x) => x.id === state.carta?.id);
    return c ? { c, inv: !!state.carta.inv } : null;
  }, [state.carta, d]);

  const tasksToday = useMemo(
    () =>
      state.tasks
        .filter((t) => t.date === d || (!t.done && !!t.date && t.date < d))
        .slice()
        .sort((a, b) => Number(a.done) - Number(b.done) || taskCmp(a, b, d)),
    [state.tasks, d]
  );
  const tasksDone = tasksToday.filter((t) => t.done).length;

  const activeHabits = useMemo(() => state.habits.filter(hApplies), [state.habits]);
  const habitsDone = activeHabits.filter(hDoneToday).length;

  const eventsToday = useMemo(() => evOn(state.events, d), [state.events, d]);
  const paymentsToday = useMemo(
    () => paymentsOn(state.payments || [], d),
    [state.payments, d]
  );
  const gratToday = useMemo(() => state.grat.filter((x) => x.date === d), [state.grat, d]);
  const gratDone = gratToday.length > 0;

  const moodToday = state.mood[d] || {};

  const dn = Math.floor(new Date(d + 'T12:00:00').getTime() / 86400000);
  const qi = dn % QD.length;
  const q = QD[qi];
  const ansToday = state.qa[d];

  const dailyPhrase = useMemo(() => {
    if (state.affirmHoyId) {
      const pinned = state.affirm.find((a) => a.id === state.affirmHoyId);
      if (pinned) return pinned.text;
    }
    if (state.affirm.length > 0) {
      return state.affirm[dn % state.affirm.length].text;
    }
    return SUG[dn % SUG.length];
  }, [state.affirm, state.affirmHoyId, dn]);

  const greetingText =
    hr < 6
      ? 'Buenas noches'
      : hr < 13
        ? 'Buenos días'
        : hr < 21
          ? 'Buenas tardes'
          : 'Buenas noches';

  const isFlipped = !!drawnToday;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = taskInput.trim();
    if (!title) return;
    onQuickAddTask(title, d);
    setTaskInput('');
  };

  const handleAddGrat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = gratInput.trim();
    if (!text) return;
    onAddGratitude(text);
    setGratInput('');
  };

  return (
    <div className="hoy2">
      <div className="top">
        <div>
          <h1>
            {greetingText}, {capName(state.name)}
          </h1>
          <div className="fecha">
            {DIA[now.getDay()].toLowerCase()}, {now.getDate()} de {MESN[now.getMonth()]}
          </div>
        </div>
        <div className="top-right">
          <div className="luna">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="16" fill="#E8DED0" stroke="#5d4a3f" strokeWidth="1.2" />
              <path
                d={moon.litPath}
                fill="#E2B94F"
                stroke="#5d4a3f"
                strokeWidth="1"
                transform={moon.crescent ? undefined : 'translate(40 0) scale(-1 1)'}
              />
            </svg>
            <span>{moon.nombre}</span>
          </div>
          <button
            type="button"
            className="gear-btn"
            onClick={onOpenSettings}
            aria-label="Ajustes"
            dangerouslySetInnerHTML={{ __html: GEAR_SVG }}
          />
        </div>
      </div>

      <button
        type="button"
        className={`carta${isFlipped ? ' vol' : ''}`}
        id="hcarta"
        onClick={onOpenCarta}
        aria-label={drawnToday ? `Tu carta de hoy: ${drawnToday.c.nombre}` : 'Sacar la carta del día'}
      >
        <div className="c3d">
          <div className="c3i">
            <div className="cf cbk">
              <svg viewBox="0 0 220 360" aria-hidden="true">
                <g fill="none" stroke="#FFFCF7" strokeOpacity=".75" strokeWidth="1.6">
                  <circle cx="110" cy="180" r="70" />
                  <circle cx="110" cy="180" r="52" />
                  <circle cx="110" cy="180" r="30" />
                  <path d="M110 110 L120 170 L180 180 L120 190 L110 250 L100 190 L40 180 L100 170 Z" />
                  <circle cx="110" cy="180" r="5" fill="#FFFCF7" />
                </g>
              </svg>
            </div>
            <div className="cf cfr" id="hcfr">
              {drawnToday && (
                <>
                  <svg
                    viewBox="0 0 200 260"
                    className={drawnToday.inv ? 'inv' : undefined}
                    dangerouslySetInnerHTML={{ __html: tarotCardArtSvg(drawnToday.c) }}
                  />
                  <span>{drawnToday.c.nombre}</span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="ctx" id="hctx">
          {drawnToday ? (
            <>
              <small>Tu carta de hoy{drawnToday.inv ? ' · invertida' : ''}</small>
              <b>{drawnToday.c.nombre}</b>
              <span className="h">
                {capFirst(drawnToday.inv ? drawnToday.c.invertida : drawnToday.c.derecha)}.
              </span>
            </>
          ) : (
            <>
              <small>Carta del día</small>
              <b>¿Qué quiere decirte hoy?</b>
              <span className="h">Toca la carta para sacarla</span>
              <i>una vez al día</i>
            </>
          )}
        </div>
      </button>

      <div className="res">
        <div
          className={`bt a${tasksToday.length > 0 && tasksDone === tasksToday.length ? ' ok' : ''}`}
        >
          <b>
            {tasksDone}
            <span>/{tasksToday.length}</span>
          </b>
          tareas
        </div>
        <div
          className={`bt b${activeHabits.length > 0 && habitsDone === activeHabits.length ? ' ok' : ''}`}
        >
          <b>
            {habitsDone}
            <span>/{activeHabits.length}</span>
          </b>
          hábitos
        </div>
        <div className={`bt c${gratDone ? ' ok' : ''}`}>
          <b>
            {gratDone ? '✓' : '0'}
            {!gratDone ? <span>/1</span> : null}
          </b>
          gratitud
        </div>
      </div>

      <div className="sec">mis hábitos</div>
      {activeHabits.length > 0 ? (
        <div className="hab">
          {activeHabits.map((h) => {
            const done = hDoneToday(h);
            const f = hFreq(h);
            const count = logN(h, d);
            const periodCnt = f.per === 'day' ? count : perCount(h, d);
            const dotMax = Math.min(f.n, 6);
            const filled =
              f.n <= 6
                ? Math.min(periodCnt, f.n)
                : Math.min(dotMax, Math.round((Math.min(periodCnt, f.n) / f.n) * dotMax));
            const iconSvg = HABIT_ICONS[hIcon(h)];
            return (
              <button
                type="button"
                key={h.id}
                className={`h1${done ? ' on' : ''}`}
                onClick={() => onTapHabit(h.id)}
                aria-pressed={done}
              >
                <span className="c">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: iconSvg }}
                  />
                  {f.n > 1 && periodCnt > 0 && !done && (
                    <em className="h1-cnt">
                      {periodCnt}/{f.n}
                    </em>
                  )}
                </span>
                {f.n > 1 && (
                  <span className="h1-fdots" aria-hidden="true">
                    {Array.from({ length: dotMax }, (_, idx) => (
                      <i key={idx} className={idx < filled ? 'on' : undefined} />
                    ))}
                  </span>
                )}
                <span>{h.n}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="hoy2-empty">
          <span>Aún no tienes hábitos activos para hoy.</span>
          <button type="button" className="hoy2-link" onClick={onGoHabits}>
            Crear en Mi mundo ›
          </button>
        </div>
      )}

      <div className="sec hoy2-sec-row">
        <span>para hoy</span>
        {onOpenVoice && (
          <button
            type="button"
            className="hoy2-voz-link"
            onClick={() => onOpenVoice('tarea')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 10a7 7 0 0 0 14 0M12 17v4M9 21h6" />
            </svg>
            <span>Dictar</span>
          </button>
        )}
      </div>
      <div className="nota">
        <div>
          {tasksToday.map((t) => (
            <button
              type="button"
              key={t.id}
              className={`t${t.done ? ' on' : ''}`}
              onClick={() => onToggleTask(t.id)}
              aria-pressed={t.done}
            >
              <span className="k">{t.done ? '✓' : ''}</span>
              <span>{t.t}</span>
            </button>
          ))}
        </div>
        <form className="add" onSubmit={handleAddTask}>
          <input
            type="text"
            value={taskInput}
            onChange={(e) => setTaskInput(e.target.value)}
            placeholder="Añadir una tarea"
            autoComplete="off"
          />
          <VoiceMicButton
            onTranscript={(txt) => setTaskInput((prev) => (prev ? `${prev} ${txt}` : txt))}
            onError={onVoiceError}
            ariaLabel="Dictar tarea para hoy"
          />
          <button type="submit">Añadir</button>
        </form>
      </div>
      {eventsToday.map((ev) => {
        const isBday = isBirthdayEvent(ev);
        const age = isBday ? birthdayAgeOn(ev, d) : null;
        return (
          <button
            type="button"
            key={ev.id}
            className="ev"
            onClick={() => onOpenEditEvent(ev, d)}
          >
            <b>
              {isBday ? (
                <span className="hoy2-bday-ic" dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
              ) : ev.allDay ? (
                'Todo el día'
              ) : (
                ev.start
              )}
            </b>
            <span>
              {isBday ? formatBirthdayTitle(ev) : ev.title}
              {age !== null ? ` · ${age} ${age === 1 ? 'año' : 'años'}` : ''}
            </span>
          </button>
        );
      })}
      {paymentsToday.map((p) => {
        const amt = formatEuro(p.amount);
        return (
          <button
            type="button"
            key={`pay-${p.id}`}
            className="ev hoy2-pay"
            onClick={() => onOpenPago && onOpenPago(p)}
          >
            <b>
              <span className="hoy2-bday-ic" dangerouslySetInnerHTML={{ __html: RECEIPT_SVG }} />
            </b>
            <span>
              Pago: {p.title}
              {amt ? ` · ${amt}` : ''}
              {p.autopay ? ' · Domiciliado' : ''}
            </span>
          </button>
        );
      })}

      {(() => {
        const pinnedWidgets = (state.widgets || []).filter((w) => w.pinToHoy);
        if (!onOpenWidgets && pinnedWidgets.length === 0) return null;
        return (
          <>
            <div className="sec hoy2-sec-row">
              <span>mis widgets</span>
              {onOpenWidgets && (
                <button
                  type="button"
                  className="hoy2-voz-link"
                  onClick={() => onOpenWidgets()}
                >
                  <span className="hoy2-wg-ic" dangerouslySetInnerHTML={{ __html: WIDGET_SVG }} />
                  <span>{pinnedWidgets.length > 0 ? 'Gestionar' : 'Crear widget'}</span>
                </button>
              )}
            </div>
            {pinnedWidgets.length > 0 ? (
              <div className="hoy2-wg-stack">
                {pinnedWidgets.map((w) => (
                  <WidgetCard
                    key={w.id}
                    widget={w}
                    state={state}
                    onOpenCalendarDate={onOpenCalendarDate}
                    onOpenEvent={(ev, dateStr) => onOpenEditEvent(ev, dateStr)}
                    onOpenPago={onOpenPago}
                    onToggleTask={onToggleTask}
                    onTapHabit={onTapHabit}
                    onEditWidget={onOpenWidgets ? () => onOpenWidgets(w.id) : undefined}
                  />
                ))}
              </div>
            ) : (
              <div className="hoy2-empty">
                <span>Añade un widget de calendario, agenda o cuenta atrás aquí.</span>
                {onOpenWidgets && (
                  <button
                    type="button"
                    className="hoy2-link"
                    onClick={() => onOpenWidgets()}
                  >
                    Crear ›
                  </button>
                )}
              </div>
            )}
          </>
        );
      })()}

      <div className="sec">¿cómo estás?</div>
      <div className="animo">
        <div className="fila">
          <label>ánimo</label>
          <div className="opts">
            {CARAS_SVG.map((svg, idx) => {
              const val = idx + 1;
              const isOn = moodToday.m === val;
              return (
                <button
                  type="button"
                  key={val}
                  className={`cara${isOn ? ' on' : ''}`}
                  aria-label={`Ánimo ${val} de 5`}
                  aria-pressed={isOn}
                  onClick={() => onSetMood(d, val)}
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
              );
            })}
          </div>
        </div>
        <div className="fila">
          <label>energía</label>
          <div className="opts">
            {[0, 1, 2, 3, 4].map((idx) => {
              const val = idx + 1;
              const isOn = moodToday.e === val;
              return (
                <button
                  type="button"
                  key={val}
                  className={`ene${isOn ? ' on' : ''}`}
                  aria-label={`Energía ${val} de 5`}
                  aria-pressed={isOn}
                  onClick={() => onSetEnergy(d, val)}
                  dangerouslySetInnerHTML={{ __html: bateriaSvg(idx) }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="sec">para conocerme</div>
      <div className="preg">
        <small>Pregunta del día</small>
        <b>{q[0]}</b>
        <div className="opc">
          {q[1].map((opt, idx) => {
            const isOn = Boolean(ansToday && !ansToday.skipped && ansToday.a === idx);
            return (
              <button
                type="button"
                key={opt}
                className={isOn ? 'on' : undefined}
                aria-pressed={isOn}
                onClick={() => {
                  if (isOn) onResetQuestion(d);
                  else onAnswerQuestion(d, qi, idx);
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      <div className="sec">gratitud</div>
      <form className="grat" onSubmit={handleAddGrat}>
        <input
          type="text"
          value={gratInput}
          onChange={(e) => setGratInput(e.target.value)}
          placeholder="Hoy agradezco…"
          autoComplete="off"
        />
        <VoiceMicButton
          onTranscript={(txt) => setGratInput((prev) => (prev ? `${prev} ${txt}` : txt))}
          onError={onVoiceError}
          ariaLabel="Dictar gratitud de hoy"
        />
        <button type="submit">Guardar</button>
      </form>
      {gratToday.length > 0 && (
        <ul className="hoy2-grat-list">
          {gratToday.map((g) => (
            <li key={g.id}>✓ {g.text}</li>
          ))}
        </ul>
      )}

      <div className="frase">
        <p>“{dailyPhrase}”</p>
        <svg
          viewBox="0 0 54 54"
          fill="none"
          stroke="#5d4a3f"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10 50 C16 36 28 22 44 6" />
          <path d="M16 40 C8 38 6 30 8 26 C15 27 18 33 16 40Z" fill="currentColor" />
          <path d="M22 32 C30 32 36 28 38 22 C30 20 24 24 22 32Z" fill="currentColor" />
          <path d="M28 24 C22 18 22 10 26 6 C32 10 32 18 28 24Z" fill="currentColor" />
          <path d="M36 14 C44 14 48 10 50 4 C42 4 38 8 36 14Z" fill="currentColor" />
        </svg>
      </div>
    </div>
  );
};
