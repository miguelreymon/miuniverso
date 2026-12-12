import React, { useRef } from 'react';
import type { AppState, HabitItem } from '../types/universe';
import { DL, HABIT_ICONS, PL } from '../data/constants';
import { addDays, dow, today } from '../utils/dates';
import {
  freqTxt,
  hDoneToday,
  hFreq,
  hIcon,
  habProg,
  logN,
  perCount,
  streak,
  unitTxt,
} from '../utils/habits';
import { CardOrnaments } from './SvgMarkup';

interface HabitosViewProps {
  state: AppState;
  onNewHabit: () => void;
  onTapHabit: (id: string) => void;
  onToggleHabitDate: (id: string, dateStr: string) => void;
  onSetHabitFreqStep: (id: string, step: number) => void;
  onOpenHabitDetail: (id: string) => void;
  onRestoreHabit: (id: string) => void;
}

export const HabitosView: React.FC<HabitosViewProps> = ({
  state,
  onNewHabit,
  onTapHabit,
  onToggleHabitDate,
  onSetHabitFreqStep,
  onOpenHabitDetail,
  onRestoreHabit,
}) => {
  const lpTimer = useRef<number | null>(null);
  const lpTriggered = useRef(false);

  const active = state.habits.filter((h) => !h.archived);
  const archived = state.habits.filter((h) => h.archived);
  const t = today();

  const handlePointerDown = (h: HabitItem) => {
    lpTriggered.current = false;
    if (lpTimer.current) window.clearTimeout(lpTimer.current);
    lpTimer.current = window.setTimeout(() => {
      lpTriggered.current = true;
      onOpenHabitDetail(h.id);
    }, 480);
  };

  const clearLongPress = () => {
    if (lpTimer.current) {
      window.clearTimeout(lpTimer.current);
      lpTimer.current = null;
    }
  };

  return (
    <>
      <div className="head">
        <h1>Hábitos</h1>
        <p className="sub">Pequeños gestos, constancia suave</p>
      </div>

      <div style={{ marginBottom: 14 }}>
        <button type="button" className="btn" onClick={onNewHabit}>
          + Nuevo hábito
        </button>
      </div>

      {!active.length && (
        <div className="card hasbot">
          <CardOrnaments botanical="helecho" side="l" ornament="washi" color="sage" />
          <p className="empty">
            Todavía no hay hábitos. Crea el primero y empieza a regarlo con calma.
          </p>
        </div>
      )}

      {active.map((x, idx) => {
        const n = streak(x);
        const done = hDoneToday(x);
        const iconKey = hIcon(x);
        const f = hFreq(x);
        const curCount = perCount(x, t);
        const dotTotal = Math.min(f.n, 12);
        const filledDots =
          f.n <= 12
            ? Math.min(curCount, f.n)
            : Math.min(12, Math.round((Math.min(curCount, f.n) / f.n) * 12));

        return (
          <div
            key={x.id}
            className={`card hcard${x.paused ? ' paused' : ''}${idx === 0 ? ' hasbot' : ''}`}
          >
            {idx === 0 && (
              <CardOrnaments botanical="helecho" side="l" ornament="washi" color="sage" />
            )}
            <div className="row" style={{ border: 0, padding: 0, gap: 12 }}>
              <button
                type="button"
                className={`hc${done ? ' on' : ''}`}
                disabled={x.paused}
                aria-pressed={done}
                aria-label={`${x.paused ? 'En pausa: ' : 'Marcar hoy: '}${x.n}`}
                onPointerDown={() => handlePointerDown(x)}
                onPointerUp={clearLongPress}
                onPointerCancel={clearLongPress}
                onContextMenu={(e) => e.preventDefault()}
                onClick={() => {
                  if (lpTriggered.current) {
                    lpTriggered.current = false;
                    return;
                  }
                  onTapHabit(x.id);
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: HABIT_ICONS[iconKey] }}
                />
                {f.n > 1 && (
                  <em className="bg">
                    {curCount}/{f.n}
                  </em>
                )}
              </button>
              <button
                type="button"
                className="t tl2"
                onClick={() => onOpenHabitDetail(x.id)}
              >
                <b style={{ fontWeight: 500 }}>{x.n}</b>
                <small>
                  {x.paused ? 'En pausa · ' : ''}
                  {freqTxt(x)} · {habProg(x)}
                </small>
                <small>{n ? `Racha: ${n} ${unitTxt(x, n)}` : 'Sin racha todavía'}</small>
              </button>
              <button
                type="button"
                className="lnk"
                style={{ flex: 'none', padding: '6px 8px' }}
                onClick={() => onOpenHabitDetail(x.id)}
                aria-label={`Detalles de ${x.n}`}
              >
                Detalle
              </button>
            </div>

            <div className="hfreq-row" aria-label={`Frecuencia de ${x.n}`}>
              <span className="hfreq-lbl">
                Meta {PL[f.per]} · <b>{curCount}</b>/{f.n}
              </span>
              {f.n <= 12 ? (
                <div className="hfdots">
                  {Array.from({ length: dotTotal }, (_, i) => {
                    const step = i + 1;
                    const isOn = curCount >= step;
                    return (
                      <button
                        type="button"
                        key={step}
                        className={`hfd${isOn ? ' on' : ''}`}
                        disabled={x.paused}
                        aria-pressed={isOn}
                        aria-label={`Marcar ${step} de ${f.n} para ${x.n}`}
                        onClick={() => onSetHabitFreqStep(x.id, step)}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="hfdots">
                  <button
                    type="button"
                    className="hfd-step"
                    disabled={x.paused || curCount <= 0}
                    aria-label={`Restar una vez a ${x.n}`}
                    onClick={() => onSetHabitFreqStep(x.id, Math.max(0, curCount - 1))}
                  >
                    −
                  </button>
                  <div className="hfd-mini" aria-hidden="true">
                    {Array.from({ length: 10 }, (_, i) => (
                      <i key={i} className={i < filledDots ? 'on' : undefined} />
                    ))}
                  </div>
                  <button
                    type="button"
                    className="hfd-step"
                    disabled={x.paused || curCount >= f.n}
                    aria-label={`Sumar una vez a ${x.n}`}
                    onClick={() => onSetHabitFreqStep(x.id, Math.min(f.n, curCount + 1))}
                  >
                    +
                  </button>
                </div>
              )}
            </div>

            <div className="week" aria-label="Últimos 7 días">
              {Array.from({ length: 7 }, (_, i) => {
                const dayStr = addDays(t, -(6 - i));
                const dayCount = logN(x, dayStr);
                const isToday = dayStr === t;
                const isMet = f.per === 'day' ? dayCount >= f.n : dayCount > 0;
                const isPartial = f.per === 'day' && f.n > 1 && dayCount > 0 && dayCount < f.n;
                const dayLabel = DL[dow(dayStr)];
                return (
                  <button
                    type="button"
                    key={dayStr}
                    disabled={x.paused}
                    className={`wkd${isMet ? ' on' : isPartial ? ' pa' : ''}${isToday ? ' td' : ''}`}
                    aria-pressed={dayCount > 0}
                    aria-label={`${dayLabel} ${dayStr}: ${dayCount > 0 ? `${dayCount} marcado` : 'sin marcar'}`}
                    onClick={() => onToggleHabitDate(x.id, dayStr)}
                  >
                    <span>{dayLabel}</span>
                    <i />
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {archived.length > 0 && (
        <div className="card">
          <div className="label">Archivados · {archived.length}</div>
          {archived.map((x) => (
            <div key={x.id} className="row">
              <span className="t">{x.n}</span>
              <button type="button" className="lnk" onClick={() => onRestoreHabit(x.id)}>
                Restaurar
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};
