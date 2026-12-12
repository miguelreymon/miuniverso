import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, CierreEntry, CyclePeriod, YoSubTab } from '../types/universe';
import { INT, QD, SUG } from '../data/constants';
import { addDays, fmtS, getMoonPhase, monday, today } from '../utils/dates';
import { cycleInfo, cycleMarks, cycleSummary, rangeTxt } from '../utils/cycle';
import { logN } from '../utils/habits';
import { VoiceMicButton } from './VoiceMicButton';

interface MiYoViewProps {
  state: AppState;
  subTab: YoSubTab;
  onChangeSubTab: (sec: YoSubTab) => void;
  onAnswerQuestion: (date: string, qIdx: number, optIdx: number) => void;
  onResetQuestion: (date: string) => void;
  onSetCierre: (date: string, patch: Partial<CierreEntry>) => void;
  onOpenBalance: (ws: string) => void;
  onBreathComplete: (date: string) => void;
  onOpenSettings: () => void;
  onOpenNewPeriod: () => void;
  onOpenEditPeriod: (p: CyclePeriod) => void;
  onStartPeriodToday: (dateStr: string) => void;
  onEndPeriodToday: (periodId: string, dateStr: string) => void;
  onGoCalendar: () => void;
  onSaveIntent: (date: string, text: string) => void;
  onAddAffirmation: (text: string) => void;
  onSetAffirmHoy: (id: string) => void;
  onDeleteAffirmation: (id: string) => void;
  onAddGratitude: (text: string) => void;
  onDeleteGratitude: (id: string) => void;
  onVoiceError?: (msg: string) => void;
}

const DS_SHORT = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

const SUENO_OPTS = ['Mal', 'Regular', 'Bien', 'Genial'];
const CUMPLIDO_OPTS: { label: string; val: number }[] = [
  { label: 'Sí, del todo', val: 3 },
  { label: 'En parte', val: 2 },
  { label: 'Hoy no', val: 1 },
];
const BUENO_OPTS = ['Algo que hice', 'Alguien', 'Un descanso', 'Un logro', 'Nada especial'];

const SVGI = {
  sem: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 14h2M12 14h2M16 14h.01M8 17h2M12 17h2"/></svg>',
  cic: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20c-5-3-7-6-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 3-2 6-7 9Z"/></svg>',
  air: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/></svg>',
  pat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18c3-8 5-8 8-2s5 4 8-8"/></svg>',
  chk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>',
  q: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1 1-1.1 1.8M12 17v.01"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 14.4 9l5.9.6-4.4 4 1.3 5.8L12 16.3 6.8 19.4l1.3-5.8-4.4-4L9.6 9Z"/></svg>',
  cm: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v10H10l-4 4v-4H5Z"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.3 6.8 19l1-5.8L3.5 9.2l5.9-.8Z"/></svg>',
};

export const MiYoView: React.FC<MiYoViewProps> = ({
  state,
  subTab,
  onChangeSubTab,
  onAnswerQuestion,
  onResetQuestion,
  onSetCierre,
  onOpenBalance,
  onBreathComplete,
  onOpenSettings,
  onOpenNewPeriod,
  onOpenEditPeriod,
  onStartPeriodToday,
  onEndPeriodToday,
  onGoCalendar,
  onSaveIntent,
  onAddAffirmation,
  onSetAffirmHoy,
  onDeleteAffirmation,
  onAddGratitude,
  onDeleteGratitude,
  onVoiceError,
}) => {
  const [intentInput, setIntentInput] = useState('');
  const [affInput, setAffInput] = useState('');
  const [gratInput, setGratInput] = useState('');
  const [showIdeas, setShowIdeas] = useState(false);
  const [respCat, setRespCat] = useState('Todas');

  // Breathing timer state (4s inhale / 4s exhale cycle for 1 minute)
  const [breathing, setBreathing] = useState(false);
  const [orbIn, setOrbIn] = useState(false);
  const [breathText, setBreathText] = useState('Cuando quieras');
  const timerRef = useRef<number | null>(null);
  const tickRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const stopBreath = (completed = false) => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setBreathing(false);
    setOrbIn(false);
    setBreathText(completed ? 'Listo · gracias' : 'Cuando quieras');
  };

  const toggleBreath = () => {
    if (breathing) {
      stopBreath(false);
      return;
    }
    tickRef.current = 0;
    setBreathing(true);
    setOrbIn(true);
    setBreathText('Inspira');
    timerRef.current = window.setInterval(() => {
      tickRef.current += 1;
      const n = tickRef.current;
      const dentro = n % 2 === 0;
      setOrbIn(dentro);
      setBreathText(dentro ? 'Inspira' : 'Espira');
      if (n >= 15) {
        onBreathComplete(today());
        stopBreath(true);
      }
    }, 4000);
  };

  const d = today();
  const dn = Math.floor(new Date(d + 'T12:00:00').getTime() / 86400000);
  const qi = dn % QD.length;
  const q = QD[qi];
  const ansToday = state.qa[d];
  const cierreToday = state.cierre?.[d] || {};
  const ws = monday(d);
  const isSunday = new Date(d + 'T12:00:00').getDay() === 0;

  const last7Dates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(d, -(6 - i))),
    [d]
  );

  // Real pattern insights computed from logged mood, sleep, cycle, and habits
  const patterns = useMemo(() => {
    const out: React.ReactNode[] = [];

    // 1. Moon phase vs energy
    const allMoodDates = Object.keys(state.mood);
    let creSum = 0;
    let creCnt = 0;
    let othSum = 0;
    let othCnt = 0;
    allMoodDates.forEach((ds) => {
      const e = state.mood[ds]?.e;
      if (!e) return;
      const ph = getMoonPhase(new Date(ds + 'T12:00:00')).nombre.toLowerCase();
      if (ph.includes('creciente') || ph.includes('llena')) {
        creSum += e;
        creCnt++;
      } else {
        othSum += e;
        othCnt++;
      }
    });
    if (creCnt >= 2 && othCnt >= 2) {
      const creAvg = creSum / creCnt;
      const othAvg = othSum / othCnt;
      if (creAvg - othAvg >= 0.35) {
        out.push(
          <p key="moon">
            Tu energía suele ser más alta en <b>luna creciente o llena</b> ({creAvg.toFixed(1).replace('.', ',')} frente a {othAvg.toFixed(1).replace('.', ',')}).
          </p>
        );
      } else if (othAvg - creAvg >= 0.35) {
        out.push(
          <p key="moon">
            Tu energía tiende a estar más tranquila en <b>luna menguante o nueva</b> ({othAvg.toFixed(1).replace('.', ',')} de media).
          </p>
        );
      }
    }

    // 2. Sleep quality vs mood
    let goodSleepMood = 0;
    let goodSleepCnt = 0;
    let lowSleepMood = 0;
    let lowSleepCnt = 0;
    Object.keys(state.cierre || {}).forEach((ds) => {
      const s = state.cierre[ds]?.sueno;
      const m = state.mood[ds]?.m;
      if (!s || !m) return;
      if (s >= 3) {
        goodSleepMood += m;
        goodSleepCnt++;
      } else {
        lowSleepMood += m;
        lowSleepCnt++;
      }
    });
    if (goodSleepCnt >= 2 && lowSleepCnt >= 2) {
      const gAvg = goodSleepMood / goodSleepCnt;
      const lAvg = lowSleepMood / lowSleepCnt;
      const diff = gAvg - lAvg;
      if (diff >= 0.3) {
        out.push(
          <p key="sleep">
            Los días que duermes bien, el ánimo te sube <b>+{diff.toFixed(1).replace('.', ',')} puntos</b> de media.
          </p>
        );
      }
    }

    // 3. Cycle phase vs completion / mood
    const smNow = cycleSummary(d, state);
    if (state.cycle.on && smNow && !smNow.none && smNow.preds) {
      const byPhase: Record<string, { sum: number; cnt: number }> = {};
      Object.keys(state.cierre || {}).forEach((ds) => {
        const c = state.cierre[ds]?.cumplido;
        if (!c) return;
        const ci = cycleInfo(smNow.m, smNow.preds, ds);
        if (!ci) return;
        if (!byPhase[ci.phase]) byPhase[ci.phase] = { sum: 0, cnt: 0 };
        byPhase[ci.phase].sum += c;
        byPhase[ci.phase].cnt += 1;
      });
      const validPhases = Object.entries(byPhase).filter(([, v]) => v.cnt >= 2);
      if (validPhases.length >= 2) {
        validPhases.sort((a, b) => b[1].sum / b[1].cnt - a[1].sum / a[1].cnt);
        const topPhase = validPhases[0][0];
        out.push(
          <p key="cycle">
            En tu <b>{topPhase}</b> sueles cumplir más a menudo lo que te propones.
          </p>
        );
      }
    }

    // 4. Habits logged vs mood
    if (out.length < 3 && state.habits.length > 0 && allMoodDates.length >= 4) {
      let withHab = 0;
      let withCnt = 0;
      let noHab = 0;
      let noCnt = 0;
      allMoodDates.forEach((ds) => {
        const m = state.mood[ds]?.m;
        if (!m) return;
        const hadHabit = state.habits.some((h) => logN(h, ds) > 0);
        if (hadHabit) {
          withHab += m;
          withCnt++;
        } else {
          noHab += m;
          noCnt++;
        }
      });
      if (withCnt >= 2 && noCnt >= 2 && withHab / withCnt - noHab / noCnt >= 0.3) {
        out.push(
          <p key="hab">
            Los días que marcas algún hábito, tu ánimo medio sube a{' '}
            <b>{(withHab / withCnt).toFixed(1).replace('.', ',')}</b>.
          </p>
        );
      }
    }

    return out;
  }, [state, d]);

  const renderComoVoy = () => {
    const moodVals = last7Dates
      .map((ds) => state.mood[ds]?.m)
      .filter((v): v is number => typeof v === 'number' && v > 0);
    const eneVals = last7Dates
      .map((ds) => state.mood[ds]?.e)
      .filter((v): v is number => typeof v === 'number' && v > 0);
    const cumpEntries = last7Dates
      .map((ds) => state.cierre?.[ds]?.cumplido)
      .filter((v): v is number => typeof v === 'number' && v > 0);

    const moodAvg = moodVals.length
      ? (moodVals.reduce((a, b) => a + b, 0) / moodVals.length).toFixed(1).replace('.', ',')
      : null;
    const eneAvg = eneVals.length
      ? (eneVals.reduce((a, b) => a + b, 0) / eneVals.length).toFixed(1).replace('.', ',')
      : null;
    const cumpGood = cumpEntries.filter((v) => v >= 2).length;

    const weekRows: { label: string; color: string; max: number; values: number[] }[] = [
      {
        label: 'Ánimo',
        color: '#D58E9B',
        max: 5,
        values: last7Dates.map((ds) => state.mood[ds]?.m || 0),
      },
      {
        label: 'Energía',
        color: '#C9A24D',
        max: 5,
        values: last7Dates.map((ds) => state.mood[ds]?.e || 0),
      },
      {
        label: 'Sueño',
        color: '#9C82B5',
        max: 4,
        values: last7Dates.map((ds) => state.cierre?.[ds]?.sueno || 0),
      },
      {
        label: 'Cumplí',
        color: '#6F7D5C',
        max: 3,
        values: last7Dates.map((ds) => state.cierre?.[ds]?.cumplido || 0),
      },
    ];

    const sm = cycleSummary(d, state);
    const openPeriod = state.cyclePeriods.find((p) => !p.end) || null;
    const lastPeriods = state.cyclePeriods
      .slice()
      .sort((a, b) => (a.start < b.start ? 1 : -1))
      .slice(0, 4);

    return (
      <>
        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.sem }} />
            <h2>Cómo ha ido la semana</h2>
          </div>
          <p className="ex">
            Cada punto es un día; cuanto más color, mejor. Se rellena con lo que registras en Hoy y
            en Preguntas.
          </p>
          <div className="sem">
            <span />
            {last7Dates.map((ds) => {
              const dt = new Date(ds + 'T12:00:00');
              return (
                <span key={ds} className="d">
                  {DS_SHORT[dt.getDay()]}
                </span>
              );
            })}
            {weekRows.map((row) => (
              <React.Fragment key={row.label}>
                <span className="l">{row.label}</span>
                {row.values.map((v, i) => {
                  const isToday = i === 6;
                  if (v > 0) {
                    const op = (0.28 + (0.72 * v) / row.max).toFixed(2);
                    return (
                      <span
                        key={`${row.label}-${last7Dates[i]}`}
                        className={`pt v${isToday ? ' hoy' : ''}`}
                        style={{ '--c': row.color, '--o': op } as React.CSSProperties}
                        title={`${row.label}: ${v}/${row.max}`}
                      />
                    );
                  }
                  return (
                    <span
                      key={`${row.label}-${last7Dates[i]}`}
                      className={`pt${isToday ? ' hoy' : ''}`}
                    />
                  );
                })}
              </React.Fragment>
            ))}
          </div>
          <div className="med">
            <span>Ánimo medio: {moodAvg ?? '—'}</span>
            <span>Energía media: {eneAvg ?? '—'}</span>
            <span>
              {cumpEntries.length
                ? `Cumpliste ${cumpGood} de ${cumpEntries.length} ${cumpEntries.length === 1 ? 'día' : 'días'}`
                : 'Sin cierre esta semana'}
            </span>
          </div>
        </div>

        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.cic }} />
            <h2>Mi ciclo</h2>
          </div>
          <p className="ex">
            Una estimación a partir de tus registros. Se actualiza solo cuando marcas el inicio de
            cada periodo.
          </p>

          {!state.cycle.on ? (
            <>
              <p className="ex" style={{ marginBottom: 10 }}>
                El seguimiento del ciclo está desactivado.
              </p>
              <div className="fila">
                <button type="button" className="btn g" onClick={onOpenSettings}>
                  Activar en Ajustes
                </button>
              </div>
            </>
          ) : sm && !sm.none && sm.info ? (
            <>
              <div className="big">
                Día {sm.info.day} · {sm.info.phase}
              </div>
              <div className="cic" aria-label="Ciclo actual">
                {Array.from({ length: sm.m.len }, (_, idx) => {
                  const ds = addDays(sm.info!.start, idx);
                  const marks = cycleMarks(ds, sm.m, sm.preds, d);
                  const cls = marks.period
                    ? 'p'
                    : marks.ov
                      ? 'o'
                      : marks.fertile
                        ? 'f'
                        : '';
                  return (
                    <i key={ds} className={`${cls}${ds === d ? ' h' : ''}`.trim() || undefined} />
                  );
                })}
              </div>
              <div className="cl">
                <span>
                  <b style={{ background: 'var(--wine)' }} />
                  periodo
                </span>
                <span>
                  <b style={{ background: '#E6CF8B' }} />
                  días fértiles
                </span>
                <span>
                  <b style={{ background: 'var(--gold)' }} />
                  ovulación
                </span>
              </div>
              {sm.nxt && (
                <div className="hand">
                  {sm.toNext !== null && sm.toNext !== undefined && sm.toNext > 0
                    ? `Tu próximo periodo: en ${sm.toNext} ${sm.toNext === 1 ? 'día' : 'días'} · ${fmtS(sm.nxt.start)}`
                    : sm.toNext === 0
                      ? 'Tu próximo periodo estimado es hoy'
                      : sm.m.varies && sm.nxt.rStart && sm.nxt.rEnd
                        ? `Próximo periodo: ${rangeTxt(sm.nxt.rStart, sm.nxt.rEnd)}`
                        : `Periodo esperado · ${fmtS(sm.nxt.start)}`}
                </div>
              )}
              <div className="ex" style={{ margin: '4px 0 12px' }}>
                Ovulación estimada: {sm.ovDate ? fmtS(sm.ovDate) : '–'}
              </div>
              <div className="fila">
                <button type="button" className="btn" onClick={() => onStartPeriodToday(d)}>
                  Me ha bajado
                </button>
                {openPeriod ? (
                  <button
                    type="button"
                    className="btn g"
                    onClick={() => onEndPeriodToday(openPeriod.id, d)}
                  >
                    Ha terminado
                  </button>
                ) : (
                  <button type="button" className="btn g" onClick={onOpenNewPeriod}>
                    Registrar periodo
                  </button>
                )}
                <button type="button" className="btn g" onClick={onGoCalendar}>
                  Verlo en el calendario
                </button>
              </div>
              {lastPeriods.length > 0 && (
                <div className="yo2-per-list">
                  {lastPeriods.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className="yo2-per-chip"
                      onClick={() => onOpenEditPeriod(p)}
                    >
                      {fmtS(p.start)}
                      {p.end ? ` – ${fmtS(p.end)}` : ' · en curso'} ·{' '}
                      {(INT.find((x) => x[0] === (p.intensity || 'media')) || INT[1])[1].toLowerCase()}
                    </button>
                  ))}
                </div>
              )}
              <p className="aviso">
                Son estimaciones, no un método anticonceptivo ni consejo médico.
              </p>
            </>
          ) : (
            <>
              <p className="ex" style={{ marginBottom: 12 }}>
                Registra tu último periodo para ver el día de tu ciclo y tus estimaciones.
              </p>
              <div className="fila">
                <button type="button" className="btn" onClick={() => onStartPeriodToday(d)}>
                  Me ha bajado hoy
                </button>
                <button type="button" className="btn g" onClick={onOpenNewPeriod}>
                  Elegir fechas
                </button>
                <button type="button" className="btn g" onClick={onGoCalendar}>
                  Verlo en el calendario
                </button>
              </div>
              <p className="aviso">
                Son estimaciones, no un método anticonceptivo ni consejo médico.
              </p>
            </>
          )}
        </div>

        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.air }} />
            <h2>Respirar un minuto</h2>
          </div>
          <p className="ex">
            Para parar un momento. Sigue el círculo: inspira cuando crece, espira cuando se encoge.
          </p>
          <div className="resp">
            <div className={`rc${orbIn ? ' in' : ''}`}>{breathText}</div>
            <button type="button" className="btn" onClick={toggleBreath}>
              {breathing ? 'Parar' : 'Empezar (1 min)'}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.pat }} />
            <h2>Lo que voy notando</h2>
          </div>
          <p className="ex">
            Observaciones sencillas con tus propios registros, nada de predicciones.
          </p>
          {patterns.length > 0 ? (
            patterns.map((node, i) => (
              <div key={i} className="pat">
                <span dangerouslySetInnerHTML={{ __html: SVGI.pin }} />
                {node}
              </div>
            ))
          ) : (
            <p className="ex" style={{ margin: 0 }}>
              Cuando lleves unos días registrando ánimo, sueño o ciclo, irán apareciendo aquí
              pequeñas observaciones con tus propios datos.
            </p>
          )}
        </div>
      </>
    );
  };

  const renderPreguntas = () => {
    const cumpEntries = last7Dates
      .map((ds) => state.cierre?.[ds]?.cumplido)
      .filter((v): v is number => typeof v === 'number' && v > 0);
    const metWeek = cumpEntries.filter((v) => v >= 2).length;

    const historyItems: { key: string; date: string; cat: string; q: string; a: string }[] = [];
    const allDates = Array.from(
      new Set([...Object.keys(state.cierre || {}), ...Object.keys(state.qa || {})])
    )
      .sort()
      .reverse();

    allDates.forEach((ds) => {
      const c = state.cierre?.[ds];
      if (c?.sueno) {
        historyItems.push({
          key: `${ds}-sueno`,
          date: ds,
          cat: 'Sueño',
          q: '¿Cómo has dormido?',
          a: SUENO_OPTS[c.sueno - 1] || '',
        });
      }
      if (c?.cumplido) {
        const found = CUMPLIDO_OPTS.find((o) => o.val === c.cumplido);
        if (found) {
          historyItems.push({
            key: `${ds}-cumplido`,
            date: ds,
            cat: 'Hábitos del día',
            q: '¿Has cumplido lo que querías hacer hoy?',
            a: found.label,
          });
        }
      }
      if (c?.bueno !== undefined && c?.bueno !== null && BUENO_OPTS[c.bueno]) {
        historyItems.push({
          key: `${ds}-bueno`,
          date: ds,
          cat: 'Lo mejor',
          q: '¿Qué ha sido lo mejor del día?',
          a: BUENO_OPTS[c.bueno],
        });
      }
      const qaEntry = state.qa?.[ds];
      if (qaEntry && !qaEntry.skipped && qaEntry.a !== null && qaEntry.a !== undefined) {
        const qDef = QD[qaEntry.q];
        if (qDef && qDef[1][qaEntry.a]) {
          historyItems.push({
            key: `${ds}-qa`,
            date: ds,
            cat: 'Preguntas del día',
            q: qDef[0],
            a: qDef[1][qaEntry.a],
          });
        }
      }
    });

    const cats = ['Todas', 'Sueño', 'Hábitos del día', 'Lo mejor', 'Preguntas del día'];
    const filtered = historyItems.filter((item) => respCat === 'Todas' || item.cat === respCat);

    return (
      <>
        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.chk }} />
            <h2>Cierre del día</h2>
          </div>
          <p className="ex">Tres preguntas rápidas, de un toque. Con esto se llena “Cómo voy”.</p>

          <div className="q">
            <b>¿Cómo has dormido?</b>
            <div className="opc">
              {SUENO_OPTS.map((opt, idx) => {
                const val = idx + 1;
                const on = cierreToday.sueno === val;
                return (
                  <button
                    type="button"
                    key={opt}
                    className={on ? 'on' : undefined}
                    onClick={() => onSetCierre(d, { sueno: on ? undefined : val })}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="q">
            <b>¿Has cumplido lo que querías hacer hoy?</b>
            <div className="opc">
              {CUMPLIDO_OPTS.map((opt) => {
                const on = cierreToday.cumplido === opt.val;
                return (
                  <button
                    type="button"
                    key={opt.label}
                    className={on ? 'on' : undefined}
                    onClick={() => onSetCierre(d, { cumplido: on ? undefined : opt.val })}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="q">
            <b>¿Qué ha sido lo mejor del día?</b>
            <div className="opc">
              {BUENO_OPTS.map((opt, idx) => {
                const on = cierreToday.bueno === idx;
                return (
                  <button
                    type="button"
                    key={opt}
                    className={on ? 'on' : undefined}
                    onClick={() => onSetCierre(d, { bueno: on ? undefined : idx })}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="post">
          <small>Para conocerte · pregunta de hoy</small>
          <b>{q[0]}</b>
          <div className="opc">
            {q[1].map((opt, idx) => {
              const on = !ansToday?.skipped && ansToday?.a === idx;
              return (
                <button
                  type="button"
                  key={opt}
                  className={on ? 'on' : undefined}
                  onClick={() => (on ? onResetQuestion(d) : onAnswerQuestion(d, qi, idx))}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {isSunday && (
            <button
              type="button"
              className="idea"
              style={{ color: '#5d4a3f', marginTop: 10 }}
              onClick={() => onOpenBalance(ws)}
            >
              {state.balances[ws] ? 'Ver balance de la semana' : 'Hacer el balance de la semana'}
            </button>
          )}
        </div>

        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.q }} />
            <h2>Mis respuestas</h2>
          </div>
          <p className="ex">
            Todo lo que vas contestando, para releerlo cuando quieras y para tu balance del año.
          </p>
          <div className="resu">
            <b>
              {metWeek} de {cumpEntries.length || 7}
            </b>
            <span>
              {cumpEntries.length
                ? 'días de esta semana cumpliste lo que querías.'
                : 'días de esta semana con cierre registrado.'}
            </span>
          </div>
          <div className="chips">
            {cats.map((c) => (
              <button
                type="button"
                key={c}
                aria-pressed={respCat === c}
                onClick={() => setRespCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
          {filtered.length > 0 ? (
            filtered.slice(0, 20).map((item) => (
              <div key={item.key} className="rs">
                <time>{fmtS(item.date)}</time>
                <p>
                  {item.q} <em>{item.a}</em>
                </p>
              </div>
            ))
          ) : (
            <p className="ex" style={{ margin: 0 }}>
              Cuando respondas en Cierre del día o en la pregunta de hoy, aparecerán aquí.
            </p>
          )}
        </div>
      </>
    );
  };

  const renderPalabras = () => {
    const it = state.intent[d];
    const remainingSug = SUG.filter((s) => !state.affirm.some((a) => a.text === s));
    const activeHoyId =
      state.affirmHoyId && state.affirm.some((a) => a.id === state.affirmHoyId)
        ? state.affirmHoyId
        : state.affirm.length > 0
          ? state.affirm[dn % state.affirm.length].id
          : null;

    const jarSvg = (
      <svg
        viewBox="0 0 64 76"
        fill="none"
        stroke="#5d4a3f"
        strokeWidth="1.3"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <rect x="16" y="4" width="32" height="9" rx="3" fill="#B9826B" />
        <path
          d="M18 13h28v6c8 4 10 10 10 18v26c0 5-4 9-9 9H17c-5 0-9-4-9-9V37c0-8 2-14 10-18Z"
          fill="#FFFCF7"
          fillOpacity=".7"
        />
        <rect
          x="18"
          y="44"
          width="14"
          height="10"
          rx="1"
          fill="#E3A6B1"
          transform="rotate(-8 25 49)"
        />
        <rect
          x="30"
          y="52"
          width="16"
          height="10"
          rx="1"
          fill="#E6CF8B"
          transform="rotate(6 38 57)"
        />
        <rect
          x="16"
          y="58"
          width="15"
          height="9"
          rx="1"
          fill="#C5C8B0"
          transform="rotate(-4 23 62)"
        />
        <rect
          x="34"
          y="38"
          width="13"
          height="9"
          rx="1"
          fill="#D9CCE6"
          transform="rotate(10 40 42)"
        />
      </svg>
    );

    return (
      <>
        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.chk }} />
            <h2>Mi gratitud</h2>
          </div>
          <p className="ex">Una cosa pequeña cada día. Cada una es una notita en tu tarro.</p>
          <div className="tarro">
            {jarSvg}
            <div>
              <div className="big">
                {state.grat.length} {state.grat.length === 1 ? 'notita' : 'notitas'}
              </div>
              <div className="ex" style={{ margin: '2px 0 0' }}>
                en tu tarro de gratitud
              </div>
            </div>
          </div>
          <form
            className="add"
            style={{ marginBottom: 10 }}
            onSubmit={(e) => {
              e.preventDefault();
              const val = gratInput.trim();
              if (!val) return;
              onAddGratitude(val);
              setGratInput('');
            }}
          >
            <input
              type="text"
              value={gratInput}
              onChange={(e) => setGratInput(e.target.value)}
              placeholder="Hoy agradezco…"
              autoComplete="off"
              aria-label="Nueva gratitud"
            />
            <VoiceMicButton
              onTranscript={(txt) => setGratInput((prev) => (prev ? `${prev} ${txt}` : txt))}
              onError={onVoiceError}
              ariaLabel="Dictar gratitud"
            />
            <button type="submit" className="btn">
              Guardar
            </button>
          </form>
          {state.grat.length > 0 ? (
            state.grat.slice(0, 12).map((g) => (
              <div key={g.id} className="gr">
                <div className="gr-top">
                  <time>{g.date === d ? 'Hoy' : fmtS(g.date)}</time>
                  <button
                    type="button"
                    className="gr-x"
                    onClick={() => onDeleteGratitude(g.id)}
                    aria-label="Quitar nota"
                    dangerouslySetInnerHTML={{ __html: SVGI.x }}
                  />
                </div>
                <p>{g.text}</p>
              </div>
            ))
          ) : (
            <p className="ex" style={{ margin: 0 }}>
              Tu tarro de gratitud empieza con una sola cosa pequeña.
            </p>
          )}
        </div>

        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.cm }} />
            <h2>Mis frases</h2>
          </div>
          <p className="ex">
            Frases que te hacen bien, con tu voz. Una de ellas te acompaña cada día en Hoy.
          </p>
          {state.affirm.length > 0 ? (
            <div className="frs">
              {state.affirm.map((f) => {
                const isHoy = f.id === activeHoyId;
                return (
                  <div key={f.id} className={`fr${isHoy ? ' hoy' : ''}`}>
                    <p>{f.text}</p>
                    {isHoy ? (
                      <span className="tg">de hoy</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSetAffirmHoy(f.id)}
                        aria-label="Poner como frase de hoy"
                        title="Poner como frase de hoy"
                        dangerouslySetInnerHTML={{ __html: SVGI.star }}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteAffirmation(f.id)}
                      aria-label="Quitar frase"
                      dangerouslySetInnerHTML={{ __html: SVGI.x }}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="ex">
              Todavía no tienes frases guardadas. Añade una propia o elige alguna idea.
            </p>
          )}
          <form
            className="add"
            onSubmit={(e) => {
              e.preventDefault();
              const val = affInput.trim();
              if (!val) return;
              onAddAffirmation(val);
              setAffInput('');
            }}
          >
            <input
              type="text"
              value={affInput}
              onChange={(e) => setAffInput(e.target.value)}
              placeholder="Escribe una frase para ti"
              autoComplete="off"
              aria-label="Nueva frase"
            />
            <VoiceMicButton
              onTranscript={(txt) => setAffInput((prev) => (prev ? `${prev} ${txt}` : txt))}
              onError={onVoiceError}
              ariaLabel="Dictar frase"
            />
            <button type="submit" className="btn">
              Añadir
            </button>
          </form>
          {remainingSug.length > 0 && (
            <>
              <button
                type="button"
                className="idea"
                onClick={() => setShowIdeas((prev) => !prev)}
              >
                {showIdeas ? 'Ocultar ideas' : 'Ver ideas para empezar'}
              </button>
              {showIdeas && (
                <div className="ideas">
                  {remainingSug.map((t) => (
                    <button type="button" key={t} onClick={() => onAddAffirmation(t)}>
                      + {t}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="card">
          <div className="ti">
            <span dangerouslySetInnerHTML={{ __html: SVGI.star }} />
            <h2>Mi intención</h2>
          </div>
          <p className="ex">La idea que quieres que te acompañe estos días.</p>
          <div className="int">
            {it ? `“${it}”` : '¿Qué te gustaría cultivar hoy?'}
          </div>
          <form
            className="add"
            onSubmit={(e) => {
              e.preventDefault();
              const val = intentInput.trim();
              if (!val) return;
              onSaveIntent(d, val);
              setIntentInput('');
            }}
          >
            <input
              type="text"
              value={intentInput}
              onChange={(e) => setIntentInput(e.target.value)}
              placeholder="Cambiar mi intención"
              autoComplete="off"
              aria-label="Cambiar mi intención"
            />
            <VoiceMicButton
              onTranscript={(txt) => setIntentInput((prev) => (prev ? `${prev} ${txt}` : txt))}
              onError={onVoiceError}
              ariaLabel="Dictar intención"
            />
            <button type="submit" className="btn">
              Guardar
            </button>
          </form>
        </div>
      </>
    );
  };

  return (
    <div className="yo2">
      <h1>Mi yo</h1>
      <p className="sub">Para escucharte y conocerte.</p>
      <div className="seg noprint" role="group" aria-label="Secciones de Mi yo">
        {(
          [
            ['bien', 'Cómo voy'],
            ['preg', 'Preguntas'],
            ['grat', 'Mis palabras'],
          ] as [YoSubTab, string][]
        ).map(([val, label]) => (
          <button
            type="button"
            key={val}
            aria-pressed={subTab === val}
            onClick={() => {
              onChangeSubTab(val);
              window.scrollTo(0, 0);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {subTab === 'bien' && renderComoVoy()}
      {subTab === 'preg' && renderPreguntas()}
      {subTab === 'grat' && renderPalabras()}
    </div>
  );
};
