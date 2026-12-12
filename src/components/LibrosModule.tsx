import React, { useEffect, useRef, useState } from 'react';
import type { BookItem, LibroEstado, LibrosData } from '../types/universe';
import { MESES_LOWER } from '../data/constants';
import {
  fechaOrden,
  fmtPartialFecha,
  moduleUid,
  parsePartialDate,
  simpleHash,
  today,
  yearOfPartialDate,
} from '../utils/dates';
import { archivoAPortada } from '../utils/images';
import { VoiceMicButton } from './VoiceMicButton';

const ESTADOS: { id: LibroEstado; label: string }[] = [
  { id: 'quiero', label: 'Quiero leer' },
  { id: 'leyendo', label: 'Leyendo' },
  { id: 'leido', label: 'Leído' },
];

const PAPEL = ['#D8BFB0', '#A7AA91', '#D9BFC0', '#E8DED0', '#CDB4DB', '#E3C9B8'];
const STAR_PATH =
  '<path d="M12 2.8l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.6l-5.6 3.2 1.3-6.2L3 9.3l6.3-.7z" stroke-linejoin="round"/>';

interface DateParts {
  dia: string;
  mes: string;
  anio: string;
}

interface BookDraft {
  id: string | null;
  titulo: string;
  autor: string;
  estado: LibroEstado;
  estrellas: number;
  portada: string | null;
  fin: DateParts;
  ini: DateParts;
  nota: string;
  mostrarInicio: boolean;
  creado?: string;
}

function splitDateParts(value: string | null | undefined): DateParts {
  const f = parsePartialDate(value);
  if (!f) return { dia: '', mes: '', anio: '' };
  return {
    dia: f.d ? String(f.d) : '',
    mes: f.m ? String(f.m) : '',
    anio: f.y ? String(f.y) : '',
  };
}

function joinDateParts(parts: DateParts): { value: string | null; incomplete?: boolean } {
  const { dia, mes, anio } = parts;
  if (!dia && !mes && !anio) return { value: null };
  if (!anio || (dia && !mes)) return { value: null, incomplete: true };
  let s = anio;
  if (mes) {
    s += '-' + String(mes).padStart(2, '0');
    if (dia) {
      s += '-' + String(dia).padStart(2, '0');
    }
  }
  return { value: s };
}

const nuevoDraft = (): BookDraft => ({
  id: null,
  titulo: '',
  autor: '',
  estado: 'leyendo',
  estrellas: 0,
  portada: null,
  fin: { dia: '', mes: '', anio: '' },
  ini: { dia: '', mes: '', anio: '' },
  nota: '',
  mostrarInicio: false,
});

const PartialBookDateSelects: React.FC<{
  pref: string;
  value: DateParts;
  onChange: (next: DateParts) => void;
}> = ({ pref, value, onChange }) => {
  const nowYear = new Date().getFullYear();
  const years: number[] = [];
  for (let a = nowYear + 1; a >= nowYear - 60; a--) years.push(a);

  return (
    <div className="lb-row">
      <select
        data-d={`${pref}-d`}
        aria-label="Día"
        value={value.dia}
        onChange={(e) => onChange({ ...value, dia: e.target.value })}
      >
        <option value="">Día</option>
        {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
          <option key={day} value={String(day)}>
            {day}
          </option>
        ))}
      </select>
      <select
        data-d={`${pref}-m`}
        aria-label="Mes"
        value={value.mes}
        onChange={(e) => onChange({ ...value, mes: e.target.value })}
      >
        <option value="">Mes</option>
        {MESES_LOWER.map((name, idx) => (
          <option key={name} value={String(idx + 1)}>
            {name}
          </option>
        ))}
      </select>
      <select
        data-d={`${pref}-y`}
        aria-label="Año"
        value={value.anio}
        onChange={(e) => onChange({ ...value, anio: e.target.value })}
      >
        <option value="">Año</option>
        {years.map((yr) => (
          <option key={yr} value={String(yr)}>
            {yr}
          </option>
        ))}
      </select>
    </div>
  );
};

const Stars: React.FC<{
  value: number;
  interactive?: boolean;
  onRate?: (v: number) => void;
}> = ({ value, interactive, onRate }) => {
  const handleStarClick = (ev: React.MouseEvent<HTMLSpanElement>, i: number) => {
    if (!interactive || !onRate) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const v = r.width > 0 && ev.clientX - r.left < r.width / 2 ? i - 0.5 : i;
    onRate(value === v ? 0 : v);
  };

  const inner = [1, 2, 3, 4, 5].map((i) => {
    const pct = value >= i ? 100 : value >= i - 0.5 ? 50 : 0;
    return (
      <span
        key={i}
        className="lb-star"
        onClick={(ev) => handleStarClick(ev, i)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STAR_PATH }} />
        <span className="lb-sf" style={{ width: `${pct}%` }}>
          <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STAR_PATH }} />
        </span>
      </span>
    );
  });

  if (interactive) {
    return (
      <div className="lb-rate" aria-label="Puntuación">
        {inner}
      </div>
    );
  }
  return (
    <span className="lb-stars" role="img" aria-label={`${value || 0} de 5 estrellas`}>
      {inner}
    </span>
  );
};

interface LibrosModuleProps {
  data: LibrosData;
  loaded: boolean;
  onSave: (next: LibrosData) => void;
  showTitle?: boolean;
}

export const LibrosModule: React.FC<LibrosModuleProps> = ({
  data,
  loaded,
  onSave,
  showTitle = true,
}) => {
  const [filtro, setFiltro] = useState<'todos' | LibroEstado>('todos');
  const [hoja, setHoja] = useState<'form' | 'detalle' | 'objetivo' | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BookDraft | null>(null);
  const [goalInput, setGoalInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [cargandoPortada, setCargandoPortada] = useState(false);

  const fotoRef = useRef<HTMLInputElement>(null);
  const galeriaRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const backdropDownRef = useRef(false);

  useEffect(() => {
    if (!hoja) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setHoja(null);
        setDraft(null);
        setSelId(null);
        setConfirmDelete(false);
        setError('');
        setCargandoPortada(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hoja]);

  useEffect(() => {
    if (error && errorRef.current) {
      errorRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [error]);

  const safeBooks: BookItem[] = Array.isArray(data?.books)
    ? data.books.filter((b): b is BookItem => Boolean(b && typeof b === 'object' && b.id))
    : [];
  const safeMeta =
    data?.meta && typeof data.meta === 'object'
      ? { objetivo: data.meta.objetivo ?? null }
      : { objetivo: null };

  const year = new Date().getFullYear();
  const readThisYear = safeBooks.filter(
    (b) => b.estado === 'leido' && yearOfPartialDate(b.fechaFin) === year
  );
  const goal = safeMeta.objetivo || null;
  const pct = goal ? Math.min(100, Math.round((readThisYear.length / goal) * 100)) : 0;

  let books = safeBooks.slice();
  if (filtro !== 'todos') {
    books = books.filter((b) => b.estado === filtro);
  }

  const selectedBook = selId ? safeBooks.find((b) => b.id === selId) || null : null;

  const cerrar = () => {
    setHoja(null);
    setDraft(null);
    setSelId(null);
    setConfirmDelete(false);
    setError('');
    setCargandoPortada(false);
  };

  const abrirForm = (b: BookItem | null) => {
    if (b) {
      setDraft({
        id: b.id,
        titulo: b.titulo || '',
        autor: b.autor || '',
        estado: b.estado || 'leyendo',
        estrellas: b.estrellas || 0,
        portada: b.portada || null,
        fin: splitDateParts(b.fechaFin),
        ini: splitDateParts(b.fechaInicio),
        nota: b.nota || '',
        mostrarInicio: Boolean(b.fechaInicio),
        creado: b.creado,
      });
    } else {
      setDraft(nuevoDraft());
    }
    setHoja('form');
    setError('');
    setCargandoPortada(false);
  };

  const guardarDraft = () => {
    if (!draft) return;
    if (!draft.titulo.trim()) {
      setError('Escribe al menos el título.');
      return;
    }

    const finRes = draft.estado === 'leido' ? joinDateParts(draft.fin) : { value: null };
    if (finRes.incomplete) {
      setError('Completa el año (y el mes si pusiste día) de la fecha de fin, o pulsa «Quitar fecha».');
      return;
    }

    const iniRes = draft.estado !== 'quiero' ? joinDateParts(draft.ini) : { value: null };
    if (iniRes.incomplete) {
      setError('Completa el año (y el mes si pusiste día) de la fecha de inicio, o pulsa «Quitar fecha».');
      return;
    }

    const book: BookItem = {
      id: draft.id || moduleUid('b'),
      titulo: draft.titulo.trim(),
      autor: (draft.autor || '').trim(),
      estado: draft.estado,
      estrellas: draft.estrellas || 0,
      portada: draft.portada || null,
      fechaInicio: draft.estado === 'quiero' ? null : iniRes.value,
      fechaFin: draft.estado === 'leido' ? finRes.value || today() : null,
      nota: (draft.nota || '').trim(),
      creado: draft.creado || new Date().toISOString(),
    };
    const nextBooks = safeBooks.slice();
    const idx = nextBooks.findIndex((x) => x.id === book.id);
    if (idx >= 0) nextBooks[idx] = book;
    else nextBooks.push(book);
    onSave({ books: nextBooks, meta: safeMeta });
    cerrar();
  };

  const handleCoverFile = (file: File | undefined) => {
    if (!file) return;
    setCargandoPortada(true);
    archivoAPortada(file)
      .then((url) => {
        setDraft((prev) => (prev ? { ...prev, portada: url } : prev));
        setError('');
      })
      .catch(() => {
        setError('No he podido leer esa imagen. Prueba con otra.');
      })
      .finally(() => {
        setCargandoPortada(false);
      });
  };

  const renderCover = (b: { titulo: string; autor?: string; portada?: string | null }) => {
    if (b.portada) {
      return (
        <div className="lb-cover">
          <img src={b.portada} alt={`Portada de ${b.titulo}`} />
        </div>
      );
    }
    const bg = PAPEL[simpleHash(b.titulo || '') % PAPEL.length];
    return (
      <div className="lb-cover">
        <div className="lb-ph" style={{ background: bg }}>
          <strong>{b.titulo}</strong>
          {b.autor ? <span>{b.autor}</span> : null}
        </div>
      </div>
    );
  };

  const renderBookCard = (b: BookItem) => (
    <button
      type="button"
      key={b.id}
      className="lb-book"
      aria-label={b.titulo}
      onClick={() => {
        setSelId(b.id);
        setHoja('detalle');
        setConfirmDelete(false);
      }}
    >
      {renderCover(b)}
      {b.portada ? <span className="lb-cap">{b.titulo}</span> : null}
      {b.estrellas ? <Stars value={b.estrellas} /> : null}
    </button>
  );

  let groupedByYear: { yearKey: string; items: BookItem[] }[] = [];
  if (filtro === 'leido') {
    books.sort(
      (a, b) =>
        fechaOrden(b.fechaFin) - fechaOrden(a.fechaFin) ||
        String(b.creado || '').localeCompare(String(a.creado || ''))
    );
    const map = new Map<string, BookItem[]>();
    books.forEach((b) => {
      const k = String(yearOfPartialDate(b.fechaFin) || 'Sin fecha');
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(b);
    });
    groupedByYear = Array.from(map.entries()).map(([yearKey, items]) => ({ yearKey, items }));
  } else {
    books.sort((a, b) => String(b.creado || '').localeCompare(String(a.creado || '')));
  }

  const saveObjetivo = () => {
    const n = parseInt(goalInput.replace(/\D/g, ''), 10);
    onSave({ books: safeBooks, meta: { objetivo: n > 0 ? n : null } });
    cerrar();
  };

  return (
    <div className="lb">
      {showTitle && (
        <>
          <h2 className="lb-title">Libros</h2>
          <p className="lb-sub">Tus lecturas, con calma y una buena taza de té.</p>
        </>
      )}

      <div className="lb-sum">
        <div>
          <div>
            Este año has leído <b>{readThisYear.length}</b>{' '}
            {readThisYear.length === 1 ? 'libro' : 'libros'}
            {goal ? ` de ${goal}` : ''}
          </div>
          {goal ? (
            <div className="lb-bar">
              <i style={{ width: `${pct}%` }} />
            </div>
          ) : null}
        </div>
        <button
          type="button"
          className="lb-link"
          onClick={() => {
            setGoalInput(goal ? String(goal) : '');
            setHoja('objetivo');
          }}
        >
          {goal ? 'Cambiar objetivo' : 'Poner objetivo'}
        </button>
      </div>

      <div className="lb-seg" role="group" aria-label="Filtrar libros">
        {(
          [
            ['todos', 'Todos'],
            ['quiero', 'Quiero leer'],
            ['leyendo', 'Leyendo'],
            ['leido', 'Leídos'],
          ] as const
        ).map(([val, label]) => (
          <button
            type="button"
            key={val}
            aria-pressed={filtro === val}
            onClick={() => setFiltro(val)}
          >
            {label}
          </button>
        ))}
      </div>

      {!loaded ? (
        <div className="lb-empty">Preparando tu estantería…</div>
      ) : !books.length ? (
        <div className="lb-empty">
          {safeBooks.length
            ? 'Aquí aún no hay nada. Tu estantería tiene sitio.'
            : 'Tu estantería está vacía. Añade el primer libro cuando quieras.'}
        </div>
      ) : filtro === 'leido' ? (
        groupedByYear.map((g) => (
          <React.Fragment key={g.yearKey}>
            <div className="lb-year">{g.yearKey}</div>
            <div className="lb-grid">{g.items.map(renderBookCard)}</div>
          </React.Fragment>
        ))
      ) : (
        <div className="lb-grid">{books.map(renderBookCard)}</div>
      )}

      <button type="button" className="lb-add" onClick={() => abrirForm(null)}>
        + Añadir libro
      </button>

      {hoja === 'objetivo' && (
        <div
          className="lb-ov"
          onMouseDown={(e) => {
            backdropDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (backdropDownRef.current && e.target === e.currentTarget) cerrar();
            backdropDownRef.current = false;
          }}
        >
          <form
            className="lb-sheet"
            role="dialog"
            aria-modal="true"
            onSubmit={(e) => {
              e.preventDefault();
              saveObjetivo();
            }}
          >
            <h3>Objetivo del año</h3>
            <div className="lb-f">
              <label htmlFor="lb-obj">¿Cuántos libros te gustaría leer este año?</label>
              <input
                id="lb-obj"
                type="text"
                inputMode="numeric"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="Por ejemplo, 12"
              />
            </div>
            <div className="lb-actions">
              <button type="button" className="lb-btn ghost" onClick={cerrar}>
                Cancelar
              </button>
              <button type="submit" className="lb-btn">
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {hoja === 'detalle' && selectedBook && (
        <div
          className="lb-ov"
          onMouseDown={(e) => {
            backdropDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (backdropDownRef.current && e.target === e.currentTarget) cerrar();
            backdropDownRef.current = false;
          }}
        >
          <div className="lb-sheet" role="dialog" aria-modal="true">
            <div className="lb-det">
              {renderCover(selectedBook)}
              <h4>{selectedBook.titulo}</h4>
              {selectedBook.autor ? <div className="lb-meta">{selectedBook.autor}</div> : null}
              <Stars
                value={selectedBook.estrellas || 0}
                interactive
                onRate={(v) => {
                  onSave({
                    meta: safeMeta,
                    books: safeBooks.map((x) =>
                      x.id === selectedBook.id ? { ...x, estrellas: v } : x
                    ),
                  });
                }}
              />
              <div className="lb-meta">
                {ESTADOS.find((e) => e.id === selectedBook.estado)?.label}
                {selectedBook.estado === 'leido' && selectedBook.fechaFin
                  ? ` · ${fmtPartialFecha(selectedBook.fechaFin)}`
                  : ''}
              </div>
              {selectedBook.fechaInicio && (
                <div className="lb-meta">
                  Empecé: {fmtPartialFecha(selectedBook.fechaInicio)}
                </div>
              )}
              {selectedBook.nota && <div className="lb-nota">{selectedBook.nota}</div>}
            </div>

            {confirmDelete ? (
              <>
                <p className="lb-err" style={{ textAlign: 'center', marginTop: 14 }}>
                  ¿Seguro que quieres borrar este libro?
                </p>
                <div className="lb-actions">
                  <button
                    type="button"
                    className="lb-btn ghost"
                    onClick={() => setConfirmDelete(false)}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    className="lb-btn danger"
                    onClick={() => {
                      onSave({
                        meta: safeMeta,
                        books: safeBooks.filter((b) => b.id !== selectedBook.id),
                      });
                      cerrar();
                    }}
                  >
                    Sí, borrar
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="lb-actions" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="lb-btn ghost"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Borrar
                  </button>
                  <button
                    type="button"
                    className="lb-btn"
                    onClick={() => abrirForm(selectedBook)}
                  >
                    Editar
                  </button>
                </div>
                <div className="lb-actions">
                  <button type="button" className="lb-btn ghost" onClick={cerrar}>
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
          className="lb-ov"
          onMouseDown={(e) => {
            backdropDownRef.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (backdropDownRef.current && e.target === e.currentTarget) cerrar();
            backdropDownRef.current = false;
          }}
        >
          <form
            className="lb-sheet"
            role="dialog"
            aria-modal="true"
            onSubmit={(e) => {
              e.preventDefault();
              guardarDraft();
            }}
          >
            <h3>{draft.id ? 'Editar libro' : 'Nuevo libro'}</h3>

            <div className="lb-f">
              <label htmlFor="lb-t">Título</label>
              <input
                id="lb-t"
                type="text"
                value={draft.titulo}
                onChange={(e) => setDraft({ ...draft, titulo: e.target.value })}
                placeholder="Título del libro"
                autoComplete="off"
              />
            </div>

            <div className="lb-f">
              <label htmlFor="lb-a">Autor o autora</label>
              <input
                id="lb-a"
                type="text"
                value={draft.autor}
                onChange={(e) => setDraft({ ...draft, autor: e.target.value })}
                placeholder="Opcional"
                autoComplete="off"
              />
            </div>

            <div className="lb-f">
              <span className="lb-l">Estado</span>
              <div className="lb-row" role="group">
                {ESTADOS.map((e) => (
                  <button
                    type="button"
                    key={e.id}
                    className="lb-chip"
                    aria-pressed={draft.estado === e.id}
                    onClick={() => {
                      const hasFin = draft.fin.anio || draft.fin.mes || draft.fin.dia;
                      setDraft({
                        ...draft,
                        estado: e.id,
                        fin:
                          e.id === 'leido' && !hasFin
                            ? splitDateParts(today())
                            : draft.fin,
                      });
                    }}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lb-f">
              <span className="lb-l">Mi puntuación</span>
              <Stars
                value={draft.estrellas || 0}
                interactive
                onRate={(v) => setDraft({ ...draft, estrellas: v })}
              />
            </div>

            <div className="lb-f">
              <span className="lb-l">Portada</span>
              <div className="lb-pv">
                <div className="lb-cover">
                  {draft.portada ? (
                    <img src={draft.portada} alt="" />
                  ) : (
                    <div
                      className="lb-ph"
                      style={{
                        background: PAPEL[simpleHash(draft.titulo || 'x') % PAPEL.length],
                      }}
                    >
                      <span>{cargandoPortada ? 'Cargando…' : 'Sin portada'}</span>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                  <button
                    type="button"
                    className="lb-btn ghost"
                    disabled={cargandoPortada}
                    onClick={() => fotoRef.current?.click()}
                  >
                    Hacer foto
                  </button>
                  <button
                    type="button"
                    className="lb-btn ghost"
                    disabled={cargandoPortada}
                    onClick={() => galeriaRef.current?.click()}
                  >
                    Elegir de la galería
                  </button>
                  {draft.portada && (
                    <button
                      type="button"
                      className="lb-link"
                      onClick={() => setDraft({ ...draft, portada: null })}
                    >
                      Quitar portada
                    </button>
                  )}
                </div>
              </div>
              <input
                ref={fotoRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  handleCoverFile(file);
                }}
              />
              <input
                ref={galeriaRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  handleCoverFile(file);
                }}
              />
            </div>

            {draft.estado === 'leido' && (
              <div className="lb-f">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="lb-l">¿Cuándo lo terminaste?</span>
                  {(draft.fin.dia || draft.fin.mes || draft.fin.anio) && (
                    <button
                      type="button"
                      className="lb-link"
                      onClick={() => {
                        setDraft({ ...draft, fin: { dia: '', mes: '', anio: '' } });
                        if (error) setError('');
                      }}
                    >
                      Quitar fecha
                    </button>
                  )}
                </div>
                <PartialBookDateSelects
                  pref="fin"
                  value={draft.fin}
                  onChange={(next) => {
                    setDraft({ ...draft, fin: next });
                    if (error) setError('');
                  }}
                />
                <span className="lb-meta" style={{ fontSize: '.8rem' }}>
                  Puedes dejar el día vacío y guardar solo mes y año.
                </span>
              </div>
            )}

            {draft.estado !== 'quiero' &&
              (draft.mostrarInicio || draft.ini.anio || draft.ini.mes || draft.ini.dia ? (
                <div className="lb-f">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="lb-l">¿Cuándo lo empezaste?</span>
                    <button
                      type="button"
                      className="lb-link"
                      onClick={() => {
                        setDraft({
                          ...draft,
                          ini: { dia: '', mes: '', anio: '' },
                          mostrarInicio: false,
                        });
                        if (error) setError('');
                      }}
                    >
                      Quitar fecha
                    </button>
                  </div>
                  <PartialBookDateSelects
                    pref="ini"
                    value={draft.ini}
                    onChange={(next) => {
                      setDraft({ ...draft, ini: next });
                      if (error) setError('');
                    }}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  className="lb-link"
                  style={{ marginBottom: 12 }}
                  onClick={() => setDraft({ ...draft, mostrarInicio: true })}
                >
                  + Añadir fecha de inicio
                </button>
              ))}

            <div className="lb-f">
              <label htmlFor="lb-n">Nota</label>
              <textarea
                id="lb-n"
                value={draft.nota}
                onChange={(e) => setDraft({ ...draft, nota: e.target.value })}
                placeholder="Opcional: una frase, una cita, lo que sentiste"
              />
              <VoiceMicButton
                compact={false}
                label="Dictar con la voz"
                onTranscript={(txt) =>
                  setDraft((prev) =>
                    prev ? { ...prev, nota: prev.nota ? `${prev.nota} ${txt}` : txt } : prev
                  )
                }
                onError={(msg) => setError(msg)}
                ariaLabel="Dictar nota del libro"
              />
            </div>

            {error && (
              <p ref={errorRef} className="lb-err">
                {error}
              </p>
            )}

            <div className="lb-actions">
              <button type="button" className="lb-btn ghost" onClick={cerrar}>
                Cancelar
              </button>
              <button type="submit" className="lb-btn">
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
