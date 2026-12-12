import React from 'react';
import type { AppState, CineMusicaData, LaboresData, LibrosData, MomentosData } from '../types/universe';
import { BOTANICAL_ILL, MESES, QS, type BotanicalKey } from '../data/constants';
import { avg, fmtS, formatDecimal, today, yearOfPartialDate } from '../utils/dates';
import { habBest } from '../utils/habits';

interface MiAnoViewProps {
  state: AppState;
  year: number;
  labores: LaboresData | null;
  libros: LibrosData | null;
  cineMusica?: CineMusicaData | null;
  momentos?: MomentosData | null;
  onPrevYear: () => void;
  onNextYear: () => void;
  onOpenMonthlyReflection: (ym: string) => void;
  onOpenBalance: (ws: string) => void;
}

const IL: BotanicalKey[] = [
  'peonia',
  'rosa',
  'helecho',
  'mariposa',
  'rama-eucalipto',
  'margarita',
];

export const MiAnoView: React.FC<MiAnoViewProps> = ({
  state,
  year,
  labores,
  libros,
  cineMusica,
  momentos,
  onPrevYear,
  onNextYear,
  onOpenMonthlyReflection,
  onOpenBalance,
}) => {
  const y = String(year);
  const cur = today().slice(0, 7);
  const R = state.reflex[y] || {};
  const A = (a: number[]) => (a.length ? avg(a) : 0);

  const ks = Object.keys(state.mood).filter((k) => k.startsWith(y));
  const mk = ks.filter((k) => state.mood[k].m);
  const ek = ks.filter((k) => state.mood[k].e);
  const mm: number[] = [];
  for (let m = 1; m <= 12; m++) {
    const q = `${y}-${String(m).padStart(2, '0')}`;
    mm.push(A(mk.filter((k) => k.startsWith(q)).map((k) => state.mood[k].m as number)));
  }
  const mx = Math.max(...mm);

  const hb = state.habits
    .map((x) => ({
      n: x.n,
      d: Object.keys(x.log).filter((k) => k.startsWith(y)).length,
      b: habBest(x),
    }))
    .filter((x) => x.d)
    .sort((a, b) => b.d - a.d);
  const topHb = hb.length ? hb[0].d : 1;

  const labN = ((labores && labores.proyectos) || []).filter(
    (p) => p.estado === 'terminado' && String(p.fechaFin || '').slice(0, 4) === y
  ).length;
  const td = state.tasks.filter((t) => t.done && t.doneAt && t.doneAt.startsWith(y)).length;
  const br = state.breaths.filter((d) => d.startsWith(y)).length;

  const books = (libros && libros.books) || [];
  const bookGoal = libros && libros.meta && libros.meta.objetivo;
  const readBooks = books.filter(
    (x) => x.estado === 'leido' && String(x.fechaFin || '').slice(0, 4) === y
  );
  const bestBook = readBooks.filter((x) => x.estrellas).sort((p, q) => q.estrellas - p.estrellas)[0];

  const cineList = (cineMusica && cineMusica.cine) || [];
  const musicaList = (cineMusica && cineMusica.musica) || [];
  const cymVistas = cineList.filter(
    (x) => x.estado === 'vista' && String(x.fechaVista || '').slice(0, 4) === y
  );
  const cymPeliculas = cymVistas.filter((x) => x.tipo !== 'serie').length;
  const cymSeries = cymVistas.filter((x) => x.tipo === 'serie').length;
  const cymFavMusica = musicaList.filter((x) => x.favorita).length;
  const cymMejor = cymVistas
    .filter((x) => x.estrellas)
    .sort((p, q) => q.estrellas - p.estrellas)[0];

  const momentosList = (momentos && momentos.momentos) || [];
  const momentosDelAno = momentosList.filter((m) => yearOfPartialDate(m.fecha) === year);
  const momentosLugaresSet = new Set(
    momentosDelAno.map((m) => (m.lugar || '').trim().toLowerCase()).filter(Boolean)
  );
  const momentosParaSiempre = momentosDelAno.filter((m) => m.paraSiempre).length;
  const momentosSentCounts: Record<string, number> = {};
  momentosDelAno.forEach((m) => {
    if (m.sentimiento) {
      momentosSentCounts[m.sentimiento] = (momentosSentCounts[m.sentimiento] || 0) + 1;
    }
  });
  const momentosTopSentimiento =
    Object.keys(momentosSentCounts).sort(
      (a, b) => momentosSentCounts[b] - momentosSentCounts[a]
    )[0] || null;

  const gr = state.grat.filter((g) => g.date.startsWith(y));
  const pick = [0, 1, 2]
    .map((i) => gr[Math.floor((i * gr.length) / 3)])
    .filter((x, i, a) => x && a.indexOf(x) === i);

  const bl = Object.keys(state.balances)
    .filter((k) => k.startsWith(y))
    .sort()
    .reverse();

  return (
    <>
      <div className="mast">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            type="button"
            className="x noprint"
            onClick={onPrevYear}
            aria-label="Año anterior"
          >
            ‹
          </button>
          <div className="big">{y}</div>
          <button
            type="button"
            className="x noprint"
            onClick={onNextYear}
            aria-label="Año siguiente"
          >
            ›
          </button>
        </div>
        <div className="label" style={{ marginTop: 6 }}>
          Retrospectiva
        </div>
        <p className="sub">Un año de ti, contado con calma</p>
      </div>

      <div className="card">
        <div className="sec">
          <span className="num">01</span>
          <h2>Reflexión mensual</h2>
        </div>
        <div className="mtg">
          {MESES.map((nm, i) => {
            const ym = `${y}-${String(i + 1).padStart(2, '0')}`;
            const r = state.reflexM[ym];
            const done =
              r && (['q0', 'q1', 'q2', 'q3', 'q4', 'sp'] as const).some((k) => Boolean(r[k]));
            const illHtml = BOTANICAL_ILL[IL[i % 6]]();
            if (ym > cur) {
              return (
                <div key={ym} className="mt fut" aria-disabled="true">
                  <span
                    className="mti"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: illHtml }}
                  />
                  {nm}
                  <small>Todavía no</small>
                </div>
              );
            }
            return (
              <button
                type="button"
                key={ym}
                className={`mt${done ? ' on' : ''}${ym === cur ? ' now' : ''}`}
                onClick={() => onOpenMonthlyReflection(ym)}
              >
                <span
                  className="mti"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: illHtml }}
                />
                {nm}
                <small>{done ? 'Hecha · editar' : 'Escribir'}</small>
              </button>
            );
          })}
        </div>
        <p className="streak" style={{ whiteSpace: 'normal', margin: '8px 0 0' }}>
          Cada mes trae su pregunta especial. Los meses que aún no han llegado se abren cuando
          llegan.
        </p>
      </div>

      <div className="card">
        <div className="sec">
          <span className="num">02</span>
          <h2>Ánimo y energía</h2>
        </div>
        {!mk.length && !ek.length ? (
          <p className="empty">
            Aún no hay días registrados este año. Cada vez que marques tu ánimo, aquí aparecerá tu
            pequeño mapa emocional.
          </p>
        ) : (
          <>
            <div className="stats">
              <div>
                <b>{formatDecimal(A(mk.map((k) => state.mood[k].m as number)))}</b>
                <span>ánimo medio</span>
              </div>
              <div>
                <b>{formatDecimal(A(ek.map((k) => state.mood[k].e as number)))}</b>
                <span>energía media</span>
              </div>
              <div>
                <b>{mk.length}</b>
                <span>días registrados</span>
              </div>
            </div>
            <svg viewBox="0 0 300 94" width="100%" role="img" aria-label="Ánimo medio por mes">
              {mm.map((v, i) => {
                const hh = Math.round((v / 5) * 70);
                return (
                  <g key={i}>
                    <rect
                      x={i * 25 + 4}
                      y={76 - hh}
                      width={17}
                      height={hh || 2}
                      rx={6}
                      fill={v && v === mx ? 'var(--acc)' : 'var(--sage)'}
                      opacity={v ? 1 : 0.3}
                    />
                    <text
                      x={i * 25 + 12.5}
                      y={90}
                      textAnchor="middle"
                      fontSize="9"
                      fill="var(--soft)"
                    >
                      {'EFMAMJJASOND'[i]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </>
        )}
      </div>

      <div className="card">
        <div className="sec">
          <span className="num">03</span>
          <h2>Hábitos</h2>
        </div>
        {hb.length ? (
          hb.map((x) => {
            const p = Math.round((x.d / topHb) * 100);
            return (
              <div key={x.n} className="hb">
                <div className="top">
                  <span>{x.n}</span>
                  <span className="streak">
                    {x.d} días · mejor racha {x.b}
                  </span>
                </div>
                <div
                  className="bar"
                  role="progressbar"
                  aria-valuenow={p}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <i style={{ width: `${p}%`, background: 'var(--sage)' }} />
                </div>
              </div>
            );
          })
        ) : (
          <p className="empty">
            Aquí florecerán tus rituales cuando empieces a regarlos cada día.
          </p>
        )}
      </div>

      <div className="card">
        <div className="sec">
          <span className="num">04</span>
          <h2>Lo conseguido</h2>
        </div>
        <div className="stats">
          <div>
            <b>{td}</b>
            <span>tareas hechas</span>
          </div>
          <div>
            <b>{br}</b>
            <span>respiraciones</span>
          </div>
          <div>
            <b>{labN}</b>
            <span>labores terminadas</span>
          </div>
        </div>
        {(readBooks.length > 0 || bookGoal) && (
          <div className="hb">
            <div className="top">
              <span>Libros leídos</span>
              <span className="streak">
                {readBooks.length}
                {bookGoal ? ` de ${bookGoal}` : ''}
              </span>
            </div>
            {bookGoal ? (
              <div
                className="bar"
                role="progressbar"
                aria-valuenow={Math.round(Math.min(1, readBooks.length / bookGoal) * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i
                  style={{
                    width: `${Math.round(Math.min(1, readBooks.length / bookGoal) * 100)}%`,
                    background: 'var(--sage)',
                  }}
                />
              </div>
            ) : null}
            {bestBook && (
              <p className="streak" style={{ whiteSpace: 'normal', margin: '4px 0 0' }}>
                Tu mejor lectura: {bestBook.titulo} · {bestBook.estrellas} de 5
              </p>
            )}
          </div>
        )}
        {(cymPeliculas > 0 || cymSeries > 0 || cymFavMusica > 0) && (
          <div className="hb">
            <div className="top">
              <span>Cine y música</span>
              <span className="streak">
                {[
                  cymPeliculas ? `${cymPeliculas} pelis` : '',
                  cymSeries ? `${cymSeries} series` : '',
                  cymFavMusica ? `${cymFavMusica} músicas fav.` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
            {cymMejor && (
              <p className="streak" style={{ whiteSpace: 'normal', margin: '4px 0 0' }}>
                Lo que más te gustó: {cymMejor.titulo} · {cymMejor.estrellas} de 5
              </p>
            )}
          </div>
        )}
        {momentosDelAno.length > 0 && (
          <div className="hb">
            <div className="top">
              <span>Momentos</span>
              <span className="streak">
                {[
                  `${momentosDelAno.length} ${momentosDelAno.length === 1 ? 'momento' : 'momentos'}`,
                  momentosLugaresSet.size
                    ? `${momentosLugaresSet.size} ${momentosLugaresSet.size === 1 ? 'lugar' : 'lugares'}`
                    : '',
                  momentosParaSiempre ? `${momentosParaSiempre} para siempre` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
            {momentosTopSentimiento && (
              <p className="streak" style={{ whiteSpace: 'normal', margin: '4px 0 0' }}>
                Sentimiento más frecuente: {momentosTopSentimiento}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <div className="sec">
          <span className="num">05</span>
          <h2>Gratitud</h2>
        </div>
        {gr.length ? (
          <>
            <div className="stats">
              <div>
                <b>{gr.length}</b>
                <span>cosas agradecidas</span>
              </div>
            </div>
            {pick.map((g) => (
              <p
                key={g.id}
                className="quote"
                style={{ cursor: 'default', fontSize: 19, margin: '8px 0' }}
              >
                “{g.text}”
              </p>
            ))}
          </>
        ) : (
          <p className="empty">Una cosa pequeña al día y este apartado se llenará de luz.</p>
        )}
      </div>

      <div className="card">
        <div className="sec">
          <span className="num">06</span>
          <h2>Balances semanales</h2>
        </div>
        {bl.length ? (
          bl.map((k) => (
            <div key={k} className="row">
              <span className="t">Semana del {fmtS(k)}</span>
              <button type="button" className="lnk" onClick={() => onOpenBalance(k)}>
                Ver
              </button>
            </div>
          ))
        ) : (
          <p className="empty">Cada domingo podrás hacer el balance de tu semana y quedará aquí.</p>
        )}
      </div>

      {Object.keys(R).some((k) => R[k]) && (
        <div className="card">
          <div className="sec">
            <span className="num">07</span>
            <h2>Reflexión anual anterior</h2>
          </div>
          {QS.map((q, i) =>
            R[`q${i}`] ? (
              <React.Fragment key={i}>
                <p style={{ margin: '8px 0 2px', color: 'var(--soft)' }}>{q}</p>
                <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{R[`q${i}`]}</p>
              </React.Fragment>
            ) : null
          )}
        </div>
      )}

      <div className="noprint" style={{ textAlign: 'center' }}>
        <p className="streak" style={{ whiteSpace: 'normal' }}>
          Para guardarlo como PDF, usa Exportar → PDF del visor.
        </p>
      </div>
    </>
  );
};
