import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { MomentoFoto, MomentoItem, MomentosData } from '../types/universe';
import {
  fechaOrden,
  fmtPartialFecha,
  moduleUid,
  parsePartialDate,
  simpleHash,
  today,
} from '../utils/dates';
import { archivoAFoto } from '../utils/images';
import { VoiceMicButton } from './VoiceMicButton';

interface MomentosModuleProps {
  data: MomentosData;
  loaded: boolean;
  onSave: (next: MomentosData) => void;
  showTitle?: boolean;
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const TIPOS = [
  'Viaje',
  'Plan',
  'Celebración',
  'Naturaleza',
  'Familia',
  'Primera vez',
  'Pequeño momento',
];

const SENTIM = ['Alegría', 'Gratitud', 'Paz', 'Emoción', 'Libertad', 'Amor', 'Risa'];
const PAPEL = ['#E3C9CB', '#C5C8B0', '#E8D5C4', '#D9CCE6', '#EBDDA9', '#C9D6DD'];
const CINTAS = ['#D9BFC0', '#A7AA91', '#E3C9B8', '#CDB4DB', '#E2B94F'];

type Filtro = 'todos' | 'siempre';

interface MomentoDraft {
  id: string | null;
  titulo: string;
  dia: string;
  mes: string;
  anio: string;
  lugar: string;
  conQuien: string;
  tipo: string;
  sentimiento: string;
  fotos: MomentoFoto[];
  frase: string;
  paraSiempre: boolean;
  creado?: string;
}

function splitFecha(valor: string | null | undefined): { dia: string; mes: string; anio: string } {
  const f = parsePartialDate(valor);
  if (!f) return { dia: '', mes: '', anio: '' };
  return {
    dia: f.d ? String(f.d) : '',
    mes: f.m ? String(f.m) : '',
    anio: f.y ? String(f.y) : '',
  };
}

function joinFecha(dia: string, mes: string, anio: string): string | null {
  if (!anio) return null;
  let s = anio;
  if (mes) {
    s += '-' + String(mes).padStart(2, '0');
    if (dia) {
      s += '-' + String(dia).padStart(2, '0');
    }
  }
  return s;
}

function mesTitulo(k: string): string {
  const p = k.split('-');
  return `${MESES[Number(p[1]) - 1]} de ${p[0]}`;
}

const CorazonPath: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 21 C5 15 2.5 11.5 2.5 8.2 C2.5 5.4 4.6 3.5 7 3.5 C9 3.5 10.9 4.7 12 6.6 C13.1 4.7 15 3.5 17 3.5 C19.4 3.5 21.5 5.4 21.5 8.2 C21.5 11.5 19 15 12 21Z"
      strokeLinejoin="round"
    />
  </svg>
);

const SolIcon: React.FC = () => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="32" cy="32" r="11" />
    <path d="M32 8 V15 M32 49 V56 M8 32 H15 M49 32 H56 M15 15 L20 20 M44 44 L49 49 M49 15 L44 20 M20 44 L15 49" />
  </svg>
);

const Postmark: React.FC<{ fecha: string | null | undefined; big?: boolean }> = ({ fecha, big }) => {
  const f = parsePartialDate(fecha);
  return (
    <span className={`mo-pm${big ? ' big' : ''}`} aria-hidden="true">
      <b>{f?.d || '·'}</b>
      <i>{f?.m ? MESES[f.m - 1].slice(0, 3) : ''}</i>
    </span>
  );
};

export const MomentosModule: React.FC<MomentosModuleProps> = ({
  data,
  loaded,
  onSave,
  showTitle = true,
}) => {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [tipo, setTipo] = useState<string>('todos');
  const [hoja, setHoja] = useState<'detalle' | 'form' | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [borrarConfirm, setBorrarConfirm] = useState(false);
  const [draft, setDraft] = useState<MomentoDraft | null>(null);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const hoyIso = today();
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    if (!hoja) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setHoja(null);
        setDraft(null);
        setSelId(null);
        setBorrarConfirm(false);
        setError('');
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [hoja]);

  const momentos = data.momentos || [];

  const yearStats = useMemo(() => {
    const del = momentos.filter((m) => {
      const f = parsePartialDate(m.fecha);
      return f && f.y === currentYear;
    });
    const lugares = new Set<string>();
    del.forEach((m) => {
      if (m.lugar && m.lugar.trim()) lugares.add(m.lugar.trim().toLowerCase());
    });
    const paraSiempre = del.filter((m) => m.paraSiempre).length;
    return {
      year: currentYear,
      momentos: del.length,
      lugares: lugares.size,
      paraSiempre,
    };
  }, [momentos, currentYear]);

  const unDiaComoHoy = useMemo(() => {
    const h = parsePartialDate(hoyIso);
    if (!h) return null;
    return (
      momentos
        .filter((m) => {
          const f = parsePartialDate(m.fecha);
          return f && f.d && f.m === h.m && f.d === h.d && f.y < h.y;
        })
        .sort((a, b) => fechaOrden(b.fecha) - fechaOrden(a.fecha))[0] || null
    );
  }, [momentos, hoyIso]);

  const usadosTipos = useMemo(
    () => TIPOS.filter((t) => momentos.some((m) => m.tipo === t)),
    [momentos]
  );

  const gruposMes = useMemo(() => {
    const filtered = momentos.filter(
      (m) => (filtro === 'todos' || m.paraSiempre) && (tipo === 'todos' || m.tipo === tipo)
    );
    filtered.sort(
      (a, b) =>
        fechaOrden(b.fecha) - fechaOrden(a.fecha) || (b.creado || '').localeCompare(a.creado || '')
    );
    const grupos: Record<string, MomentoItem[]> = {};
    const orden: string[] = [];
    filtered.forEach((m) => {
      const f = parsePartialDate(m.fecha);
      const k = f ? `${f.y}-${String(f.m || 1).padStart(2, '0')}` : '0000-01';
      if (!grupos[k]) {
        grupos[k] = [];
        orden.push(k);
      }
      grupos[k].push(m);
    });
    return orden.map((k) => ({ key: k, items: grupos[k] }));
  }, [momentos, filtro, tipo]);

  const selectedMomento = useMemo(
    () => (selId ? momentos.find((m) => m.id === selId) || null : null),
    [momentos, selId]
  );

  const cerrar = () => {
    setHoja(null);
    setDraft(null);
    setSelId(null);
    setBorrarConfirm(false);
    setError('');
  };

  const abrirNuevo = () => {
    const f = splitFecha(today());
    setDraft({
      id: null,
      titulo: '',
      dia: f.dia,
      mes: f.mes,
      anio: f.anio,
      lugar: '',
      conQuien: '',
      tipo: '',
      sentimiento: '',
      fotos: [],
      frase: '',
      paraSiempre: false,
    });
    setHoja('form');
    setError('');
  };

  const abrirEditar = (m: MomentoItem) => {
    const f = splitFecha(m.fecha);
    setDraft({
      id: m.id,
      titulo: m.titulo,
      dia: f.dia,
      mes: f.mes,
      anio: f.anio,
      lugar: m.lugar || '',
      conQuien: m.conQuien || '',
      tipo: m.tipo || '',
      sentimiento: m.sentimiento || '',
      fotos: (m.fotos || []).map((ft) => ({ ...ft })),
      frase: m.frase || '',
      paraSiempre: Boolean(m.paraSiempre),
      creado: m.creado,
    });
    setHoja('form');
    setError('');
  };

  const abrirDetalle = (id: string) => {
    setSelId(id);
    setHoja('detalle');
    setBorrarConfirm(false);
    setError('');
  };

  const toggleParaSiempreDetalle = () => {
    if (!selectedMomento) return;
    const nextMomentos = momentos.map((m) =>
      m.id === selectedMomento.id ? { ...m, paraSiempre: !m.paraSiempre } : m
    );
    onSave({ ...data, momentos: nextMomentos });
  };

  const confirmarBorrar = () => {
    if (!selectedMomento) return;
    const nextMomentos = momentos.filter((m) => m.id !== selectedMomento.id);
    onSave({ ...data, momentos: nextMomentos });
    cerrar();
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesList = e.target.files;
    if (!filesList || !filesList.length || !draft) return;
    const remaining = Math.max(0, 8 - draft.fotos.length);
    const files = Array.from(filesList).slice(0, remaining);
    e.target.value = '';
    if (!files.length) return;

    Promise.all(files.map((f) => archivoAFoto(f)))
      .then((srcs) => {
        setDraft((prev) =>
          prev
            ? {
                ...prev,
                fotos: [...prev.fotos, ...srcs.map((src) => ({ src }))].slice(0, 8),
              }
            : prev
        );
        setError('');
      })
      .catch(() => {
        setError('No he podido leer alguna imagen. Prueba con otra.');
      });
  };

  const handleGuardar = () => {
    if (!draft) return;
    if (!draft.titulo.trim()) {
      setError('Cuenta en pocas palabras qué pasó.');
      return;
    }
    if ((draft.dia || draft.mes) && !draft.anio) {
      setError('Elige al menos el año si marcas día o mes.');
      return;
    }
    const fechaFinal = joinFecha(draft.dia, draft.mes, draft.anio) || today();
    const saved: MomentoItem = {
      id: draft.id || moduleUid('m'),
      titulo: draft.titulo.trim(),
      fecha: fechaFinal,
      lugar: draft.lugar.trim(),
      conQuien: draft.conQuien.trim(),
      tipo: draft.tipo || '',
      sentimiento: draft.sentimiento || '',
      fotos: draft.fotos,
      frase: draft.frase.trim(),
      paraSiempre: Boolean(draft.paraSiempre),
      creado: draft.creado || new Date().toISOString(),
    };
    const idx = momentos.findIndex((x) => x.id === saved.id);
    const nextMomentos =
      idx >= 0
        ? momentos.map((x, i) => (i === idx ? saved : x))
        : [...momentos, saved];
    onSave({ ...data, momentos: nextMomentos });
    cerrar();
  };

  const hoyParsed = parsePartialDate(hoyIso);
  const dhAnios =
    unDiaComoHoy && hoyParsed && parsePartialDate(unDiaComoHoy.fecha)
      ? hoyParsed.y - (parsePartialDate(unDiaComoHoy.fecha)?.y || hoyParsed.y)
      : 0;

  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let a = currentYear + 1; a >= currentYear - 60; a--) {
      arr.push(a);
    }
    return arr;
  }, [currentYear]);

  return (
    <div className="mo">
      {showTitle && (
        <>
          <div className="mo-hd">
            <div>
              <h2 className="mo-title">Momentos</h2>
              <p className="mo-sub">Los buenos ratos que quieres guardar.</p>
            </div>
            <Postmark fecha={hoyIso} big />
          </div>
          <div className="mo-air" />
        </>
      )}

      <div className="mo-sum">
        <div className="mo-stw">
          <div className="mo-stamp c0">
            <div className="in">
              <b>{yearStats.momentos}</b>
              <span className="l">momentos en {yearStats.year}</span>
            </div>
          </div>
        </div>
        <div className="mo-stw">
          <div className="mo-stamp c1">
            <div className="in">
              <b>{yearStats.lugares}</b>
              <span className="l">lugares</span>
            </div>
          </div>
        </div>
        <div className="mo-stw">
          <div className="mo-stamp c2">
            <div className="in">
              <b>{yearStats.paraSiempre}</b>
              <span className="l">para siempre</span>
            </div>
          </div>
        </div>
      </div>

      {unDiaComoHoy && (
        <button
          type="button"
          className="mo-postit"
          onClick={() => abrirDetalle(unDiaComoHoy.id)}
        >
          <i className="mo-tape2" />
          <small>
            Un día como hoy · hace {dhAnios} {dhAnios === 1 ? 'año' : 'años'}
          </small>
          <b>{unDiaComoHoy.titulo}</b>
          {unDiaComoHoy.frase && (
            <span className="f">
              “
              {unDiaComoHoy.frase.length > 70
                ? `${unDiaComoHoy.frase.slice(0, 68)}…`
                : unDiaComoHoy.frase}
              ”
            </span>
          )}
        </button>
      )}

      <div className="mo-seg" role="group">
        <button
          type="button"
          aria-pressed={filtro === 'todos'}
          onClick={() => setFiltro('todos')}
        >
          Todos
        </button>
        <button
          type="button"
          aria-pressed={filtro === 'siempre'}
          onClick={() => setFiltro('siempre')}
        >
          Para siempre
        </button>
      </div>

      {usadosTipos.length > 0 && (
        <div className="mo-tipos" role="group">
          <button
            type="button"
            aria-pressed={tipo === 'todos'}
            onClick={() => setTipo('todos')}
          >
            Todo
          </button>
          {usadosTipos.map((t) => (
            <button
              type="button"
              key={t}
              aria-pressed={tipo === t}
              onClick={() => setTipo(t)}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {!loaded ? (
        <div className="mo-empty">
          <SolIcon />
          <div>Preparando tus momentos…</div>
        </div>
      ) : gruposMes.length === 0 ? (
        <div className="mo-empty">
          <SolIcon />
          <div>
            {momentos.length > 0
              ? 'Aquí aún no hay nada.'
              : 'Todavía no has guardado ningún momento. Empieza por el último que te hizo sonreír.'}
          </div>
        </div>
      ) : (
        gruposMes.map((g) => (
          <React.Fragment key={g.key}>
            <div className="mo-mes">{g.key === '0000-01' ? 'Sin fecha' : mesTitulo(g.key)}</div>
            <div className="mo-list">
              {g.items.map((m) => {
                const linea = [m.lugar, m.conQuien ? `con ${m.conQuien}` : '']
                  .filter(Boolean)
                  .join(' · ');
                const tags = [m.tipo, m.sentimiento].filter(Boolean);
                const cintaColor = CINTAS[simpleHash(m.id) % CINTAS.length];
                const papelColor = PAPEL[simpleHash(m.titulo) % PAPEL.length];
                return (
                  <button
                    type="button"
                    key={m.id}
                    className="mo-pc"
                    aria-label={m.titulo}
                    onClick={() => abrirDetalle(m.id)}
                  >
                    <span className="mo-pc-im">
                      {m.fotos && m.fotos.length > 0 ? (
                        <img src={m.fotos[0].src} alt={`Foto de ${m.titulo}`} />
                      ) : (
                        <span className="mo-np" style={{ background: papelColor }}>
                          <SolIcon />
                        </span>
                      )}
                    </span>
                    <span
                      className="mo-sello"
                      style={{ '--c': cintaColor } as React.CSSProperties}
                    >
                      <span className="in">
                        {m.paraSiempre ? <CorazonPath className="hrt" /> : <SolIcon />}
                      </span>
                    </span>
                    <Postmark fecha={m.fecha} />
                    <span className="mo-pc-tx">
                      <span className="mo-nm">{m.titulo}</span>
                      {linea && <span className="mo-lg">{linea}</span>}
                      {m.frase && <span className="mo-fr">{m.frase}</span>}
                      {tags.length > 0 && (
                        <span className="mo-tgs">
                          {tags.map((tg) => (
                            <span key={tg} className="mo-tg">
                              {tg.toLowerCase()}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </React.Fragment>
        ))
      )}

      <button type="button" className="mo-add" onClick={abrirNuevo}>
        + Guardar un momento
      </button>

      {hoja === 'detalle' && selectedMomento && (
        <div
          className="mo-ov"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) cerrar();
          }}
        >
          <div className="mo-sheet" role="dialog" aria-modal="true">
            <div className="mo-det">
              <div className="mo-gal">
                {selectedMomento.fotos && selectedMomento.fotos.length > 0 ? (
                  selectedMomento.fotos.map((ft, idx) => (
                    <div key={idx} className="mo-ph">
                      <img className="mo-fz" src={ft.src} alt="" />
                    </div>
                  ))
                ) : (
                  <div className="mo-ph">
                    <div
                      className="mo-nph"
                      style={{
                        background:
                          PAPEL[simpleHash(selectedMomento.titulo) % PAPEL.length],
                      }}
                    >
                      <SolIcon />
                    </div>
                  </div>
                )}
              </div>
              <div className="mo-hd2">
                <h4>{selectedMomento.titulo}</h4>
                <Postmark fecha={selectedMomento.fecha} />
              </div>
              <div className="mo-meta">
                {fmtPartialFecha(selectedMomento.fecha)}
                {selectedMomento.lugar ? ` · ${selectedMomento.lugar}` : ''}
                {selectedMomento.conQuien ? ` · con ${selectedMomento.conQuien}` : ''}
              </div>
              {(selectedMomento.tipo || selectedMomento.sentimiento) && (
                <div style={{ margin: '10px 0' }}>
                  {selectedMomento.tipo && (
                    <span className="mo-tag">{selectedMomento.tipo}</span>
                  )}
                  {selectedMomento.sentimiento && (
                    <span className="mo-tag">{selectedMomento.sentimiento}</span>
                  )}
                </div>
              )}
              {selectedMomento.frase && (
                <div className="mo-frase">{selectedMomento.frase}</div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="mo-hb"
                  aria-pressed={Boolean(selectedMomento.paraSiempre)}
                  aria-label="Guardar para siempre"
                  onClick={toggleParaSiempreDetalle}
                >
                  <CorazonPath />
                </button>
                <span className="mo-meta">
                  {selectedMomento.paraSiempre
                    ? 'Lo guardo para siempre'
                    : 'Marcar como momento para siempre'}
                </span>
              </div>
            </div>

            {borrarConfirm ? (
              <>
                <p className="mo-err" style={{ textAlign: 'center', marginTop: 14 }}>
                  ¿Seguro que quieres borrar este momento y sus fotos?
                </p>
                <div className="mo-actions">
                  <button
                    type="button"
                    className="mo-btn ghost"
                    onClick={() => setBorrarConfirm(false)}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    className="mo-btn danger"
                    onClick={confirmarBorrar}
                  >
                    Sí, borrar
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mo-actions" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="mo-btn ghost"
                    onClick={() => setBorrarConfirm(true)}
                  >
                    Borrar
                  </button>
                  <button
                    type="button"
                    className="mo-btn"
                    onClick={() => abrirEditar(selectedMomento)}
                  >
                    Editar
                  </button>
                </div>
                <div className="mo-actions">
                  <button type="button" className="mo-btn ghost" onClick={cerrar}>
                    Cerrar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {hoja === 'form' && draft && (
        <div
          className="mo-ov"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) cerrar();
          }}
        >
          <div className="mo-sheet" role="dialog" aria-modal="true">
            <h3>{draft.id ? 'Editar momento' : 'Nuevo momento'}</h3>

            <div className="mo-f">
              <label htmlFor="mo-t">¿Qué pasó?</label>
              <input
                id="mo-t"
                type="text"
                value={draft.titulo}
                onChange={(e) => setDraft({ ...draft, titulo: e.target.value })}
                placeholder="Por ejemplo: tarde de playa con mi hermana"
                autoComplete="off"
              />
            </div>

            <div className="mo-f">
              <span className="mo-l">¿Cuándo?</span>
              <div className="mo-row fill">
                <select
                  data-d="f-d"
                  aria-label="Día"
                  value={draft.dia}
                  onChange={(e) => setDraft({ ...draft, dia: e.target.value })}
                >
                  <option value="">Día</option>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={String(d)}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  data-d="f-m"
                  aria-label="Mes"
                  value={draft.mes}
                  onChange={(e) => setDraft({ ...draft, mes: e.target.value })}
                >
                  <option value="">Mes</option>
                  {MESES.map((n, i) => (
                    <option key={n} value={String(i + 1)}>
                      {n}
                    </option>
                  ))}
                </select>
                <select
                  data-d="f-y"
                  aria-label="Año"
                  value={draft.anio}
                  onChange={(e) => setDraft({ ...draft, anio: e.target.value })}
                >
                  <option value="">Año</option>
                  {yearOptions.map((a) => (
                    <option key={a} value={String(a)}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mo-f">
              <label htmlFor="mo-l">¿Dónde?</label>
              <input
                id="mo-l"
                type="text"
                value={draft.lugar}
                onChange={(e) => setDraft({ ...draft, lugar: e.target.value })}
                placeholder="Opcional"
                autoComplete="off"
              />
            </div>

            <div className="mo-f">
              <label htmlFor="mo-q">¿Con quién?</label>
              <input
                id="mo-q"
                type="text"
                value={draft.conQuien}
                onChange={(e) => setDraft({ ...draft, conQuien: e.target.value })}
                placeholder="Opcional"
                autoComplete="off"
              />
            </div>

            <div className="mo-f">
              <span className="mo-l">Tipo</span>
              <div className="mo-row">
                {TIPOS.map((t) => (
                  <button
                    type="button"
                    key={t}
                    className="mo-chip"
                    aria-pressed={draft.tipo === t}
                    onClick={() =>
                      setDraft({ ...draft, tipo: draft.tipo === t ? '' : t })
                    }
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="mo-f">
              <span className="mo-l">Me sentí con…</span>
              <div className="mo-row">
                {SENTIM.map((s) => (
                  <button
                    type="button"
                    key={s}
                    className="mo-chip"
                    aria-pressed={draft.sentimiento === s}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        sentimiento: draft.sentimiento === s ? '' : s,
                      })
                    }
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="mo-f">
              <span className="mo-l">Fotos</span>
              <div className="mo-thumbs">
                {draft.fotos.map((ft, idx) => (
                  <div key={idx} className="mo-th">
                    <img src={ft.src} alt="" />
                    <button
                      type="button"
                      aria-label="Quitar foto"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          fotos: draft.fotos.filter((_, i) => i !== idx),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              {draft.fotos.length < 8 && (
                <div className="mo-row">
                  <button
                    type="button"
                    className="mo-btn ghost small"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    + Añadir fotos
                  </button>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleFilesChange}
              />
            </div>

            <div className="mo-f">
              <label htmlFor="mo-f">Una frase para recordarlo</label>
              <textarea
                id="mo-f"
                value={draft.frase}
                onChange={(e) => setDraft({ ...draft, frase: e.target.value })}
                placeholder="Opcional"
              />
              <VoiceMicButton
                compact={false}
                label="Dictar con la voz"
                onTranscript={(transcript) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          frase: prev.frase ? `${prev.frase} ${transcript}` : transcript,
                        }
                      : prev
                  )
                }
                onError={(msg) => setError(msg)}
                ariaLabel="Dictar frase del momento"
              />
            </div>

            <div className="mo-f">
              <span className="mo-l">¿Lo guardas para siempre?</span>
              <button
                type="button"
                className="mo-hb"
                aria-pressed={draft.paraSiempre}
                aria-label="Para siempre"
                onClick={() =>
                  setDraft({ ...draft, paraSiempre: !draft.paraSiempre })
                }
              >
                <CorazonPath />
              </button>
            </div>

            {error && <p className="mo-err">{error}</p>}

            <div className="mo-actions">
              <button type="button" className="mo-btn ghost" onClick={cerrar}>
                Cancelar
              </button>
              <button type="button" className="mo-btn" onClick={handleGuardar}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
