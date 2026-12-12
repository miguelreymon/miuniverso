import React, { useEffect, useRef, useState } from 'react';
import type {
  LaborEstado,
  LaborProject,
  LaborTipo,
  LaboresData,
} from '../types/universe';
import { MESES_LOWER } from '../data/constants';
import {
  fmtCortaFecha,
  fmtPartialFecha,
  moduleUid,
  parsePartialDate,
  simpleHash,
  today,
} from '../utils/dates';
import { VoiceMicButton } from './VoiceMicButton';
import { archivoAFoto } from '../utils/images';

const TIPOS: { id: LaborTipo; label: string }[] = [
  { id: 'costura', label: 'Costura' },
  { id: 'crochet', label: 'Crochet' },
  { id: 'otro', label: 'Otras labores' },
];

const ESTADOS: { id: LaborEstado; label: string }[] = [
  { id: 'idea', label: 'Idea' },
  { id: 'curso', label: 'En curso' },
  { id: 'pausa', label: 'En pausa' },
  { id: 'terminado', label: 'Terminado' },
];

const ETIQUETAS = ['vueltas', 'filas', 'puntos', 'piezas', 'repeticiones'];
const CINTAS = ['#D9BFC0', '#A7AA91', '#E3C9B8', '#CDB4DB', '#E2B94F'];

const ICONO: Record<LaborTipo, string> = {
  costura:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 54 L47 12"/><ellipse cx="50" cy="9" rx="2.2" ry="6" transform="rotate(38 50 9)"/><path d="M52 14 C62 28 42 32 47 46 C50 54 30 58 22 46"/></svg>',
  crochet:
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="40" r="18"/><path d="M13 36 C24 46 40 46 48 32 M15 48 C28 54 42 52 47 42 M22 26 C28 34 38 36 45 31"/><path d="M52 8 L34 30"/><path d="M52 8 C57 4 61 10 55 13"/></svg>',
  otro: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M32 8 L37 27 L56 32 L37 37 L32 56 L27 37 L8 32 L27 27 Z"/></svg>',
};

const HILO_SVG =
  '<svg viewBox="0 0 200 26" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15 C20 3 36 27 54 15 S88 3 106 15 S140 27 158 15 S178 8 186 13" stroke-width="1.8" stroke-dasharray="7 5"/><path d="M186 13 L198 6" stroke-width="2"/><ellipse cx="197" cy="7" rx="1.4" ry="2.8" transform="rotate(35 197 7)" stroke-width="1.4"/></svg>';

const RAMA_SVG =
  '<svg viewBox="0 0 54 54" fill="none" stroke="#5d4a3f" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 50 C16 36 28 22 44 6"/><path d="M16 40 C8 38 6 30 8 26 C15 27 18 33 16 40Z" fill="currentColor"/><path d="M22 32 C30 32 36 28 38 22 C30 20 24 24 22 32Z" fill="currentColor"/><path d="M28 24 C22 18 22 10 26 6 C32 10 32 18 28 24Z" fill="currentColor"/><path d="M36 14 C44 14 48 10 50 4 C42 4 38 8 36 14Z" fill="currentColor"/></svg>';

const OVILLO_SVG =
  '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="34" r="20"/><path d="M14 30 C26 42 42 42 51 26 M15 42 C28 50 44 48 50 36 M22 18 C28 28 40 30 48 24"/><path d="M50 50 C56 54 58 58 54 60"/></svg>';

const esURL = (s: string) => /^https?:\/\/\S+$/i.test(String(s || '').trim());
const etiquetaEstado = (id: LaborEstado) => ESTADOS.find((e) => e.id === id)?.label || id;
const etiquetaTipo = (id: LaborTipo) => TIPOS.find((e) => e.id === id)?.label || id;

interface LaborDraft {
  id: string | null;
  nombre: string;
  tipo: LaborTipo;
  estado: LaborEstado;
  fotos: { src: string; fecha: string }[];
  paraQuien: string;
  patron: string;
  materiales: { id: string; texto: string; listo: boolean }[];
  medidas: string;
  nota: string;
  fechaInicio: string | null;
  fechaFin: string | null;
  contador: { valor: number; etiqueta: string };
  creado?: string;
}

const nuevoDraft = (): LaborDraft => ({
  id: null,
  nombre: '',
  tipo: 'crochet',
  estado: 'curso',
  fotos: [],
  paraQuien: '',
  patron: '',
  materiales: [],
  medidas: '',
  nota: '',
  fechaInicio: today(),
  fechaFin: null,
  contador: { valor: 0, etiqueta: 'vueltas' },
});

const PartialDateSelects: React.FC<{
  value: string | null;
  yearsBack?: number;
  onChange: (next: string | null) => void;
}> = ({ value, yearsBack = 30, onChange }) => {
  const f = parsePartialDate(value) || { y: 0, m: 0, d: 0 };
  const nowYear = new Date().getFullYear();
  const years: number[] = [];
  for (let a = nowYear + 1; a >= nowYear - yearsBack; a--) years.push(a);

  const emit = (d: number, m: number, y: number) => {
    if (!y) {
      onChange(null);
      return;
    }
    let s = String(y);
    if (m) {
      s += '-' + String(m).padStart(2, '0');
      if (d) s += '-' + String(d).padStart(2, '0');
    }
    onChange(s);
  };

  return (
    <div className="lab-row fill">
      <select
        aria-label="Día"
        value={f.d || ''}
        onChange={(e) => emit(+e.target.value || 0, f.m, f.y)}
      >
        <option value="">Día</option>
        {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
          <option key={day} value={day}>
            {day}
          </option>
        ))}
      </select>
      <select
        aria-label="Mes"
        value={f.m || ''}
        onChange={(e) => emit(f.d, +e.target.value || 0, f.y)}
      >
        <option value="">Mes</option>
        {MESES_LOWER.map((name, idx) => (
          <option key={name} value={idx + 1}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label="Año"
        value={f.y || ''}
        onChange={(e) => emit(f.d, f.m, +e.target.value || 0)}
      >
        <option value="">Año</option>
        {years.map((yr) => (
          <option key={yr} value={yr}>
            {yr}
          </option>
        ))}
      </select>
    </div>
  );
};

interface LaboresModuleProps {
  data: LaboresData;
  loaded: boolean;
  onSave: (next: LaboresData) => void;
  showTitle?: boolean;
}

export const LaboresModule: React.FC<LaboresModuleProps> = ({
  data,
  loaded,
  onSave,
  showTitle = true,
}) => {
  const [filtro, setFiltro] = useState<'todos' | 'curso' | 'terminado' | 'idea'>('todos');
  const [tipo, setTipo] = useState<'todos' | LaborTipo>('todos');
  const [hoja, setHoja] = useState<'detalle' | 'form' | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [draft, setDraft] = useState<LaborDraft | null>(null);
  const [matInput, setMatInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const detailFileRef = useRef<HTMLInputElement>(null);
  const formFileRef = useRef<HTMLInputElement>(null);
  const counterTimer = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && hoja) {
        cerrar();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    return () => {
      if (counterTimer.current) window.clearTimeout(counterTimer.current);
    };
  }, []);

  const year = new Date().getFullYear();
  const ps = data.proyectos;
  const termThisYear = ps.filter((p) => {
    if (p.estado !== 'terminado') return false;
    const f = parsePartialDate(p.fechaFin);
    return f?.y === year;
  });

  const stats = {
    year,
    enCurso: ps.filter((p) => p.estado === 'curso' || p.estado === 'pausa').length,
    terminados: termThisYear.length,
    total: ps.length,
  };

  let lista = ps.slice();
  if (filtro === 'curso') {
    lista = lista.filter((p) => p.estado === 'curso' || p.estado === 'pausa');
  } else if (filtro !== 'todos') {
    lista = lista.filter((p) => p.estado === filtro);
  }
  if (tipo !== 'todos') {
    lista = lista.filter((p) => p.tipo === tipo);
  }
  lista.sort((a, b) => (b.creado || '').localeCompare(a.creado || ''));

  const selectedProject = selId ? ps.find((p) => p.id === selId) || null : null;

  const cerrar = () => {
    if (counterTimer.current) {
      window.clearTimeout(counterTimer.current);
      counterTimer.current = null;
      onSave(data);
    }
    setHoja(null);
    setDraft(null);
    setSelId(null);
    setConfirmDelete(false);
    setError('');
    setMatInput('');
  };

  const abrirForm = (p: LaborProject | null) => {
    setDraft(p ? (JSON.parse(JSON.stringify(p)) as LaborDraft) : nuevoDraft());
    setHoja('form');
    setError('');
    setMatInput('');
  };

  const guardarDraft = () => {
    if (!draft) return;
    if (!draft.nombre.trim()) {
      setError('Ponle un nombre a esta labor.');
      return;
    }
    const mats = draft.materiales.slice();
    if (matInput.trim()) {
      mats.push({ id: moduleUid('m'), texto: matInput.trim(), listo: false });
    }
    const p: LaborProject = {
      id: draft.id || moduleUid('p'),
      nombre: draft.nombre.trim(),
      tipo: draft.tipo,
      estado: draft.estado,
      fotos: draft.fotos,
      paraQuien: (draft.paraQuien || '').trim(),
      patron: (draft.patron || '').trim(),
      materiales: mats,
      medidas: (draft.medidas || '').trim(),
      nota: (draft.nota || '').trim(),
      fechaInicio: draft.estado === 'idea' ? null : draft.fechaInicio || null,
      fechaFin: draft.estado === 'terminado' ? draft.fechaFin || today() : null,
      contador: draft.contador,
      creado: draft.creado || new Date().toISOString(),
    };
    const nextList = data.proyectos.slice();
    const idx = nextList.findIndex((x) => x.id === p.id);
    if (idx >= 0) nextList[idx] = p;
    else nextList.push(p);
    onSave({ ...data, proyectos: nextList });
    setHoja(null);
    setDraft(null);
    setSelId(null);
    setMatInput('');
    setError('');
  };

  const updateProject = (updated: LaborProject, immediate = true) => {
    const nextList = data.proyectos.map((x) => (x.id === updated.id ? updated : x));
    const nextData = { ...data, proyectos: nextList };
    if (immediate) {
      onSave(nextData);
    } else {
      if (counterTimer.current) window.clearTimeout(counterTimer.current);
      counterTimer.current = window.setTimeout(() => onSave(nextData), 450);
      // Update immediately via parent state while keeping same persistence behavior
      onSave(nextData);
    }
  };

  const handleFile = (file: File | undefined, donde: 'detalle' | 'form') => {
    if (!file) return;
    archivoAFoto(file)
      .then((src) => {
        const foto = { src, fecha: today() };
        if (donde === 'form') {
          setDraft((prev) => (prev ? { ...prev, fotos: [...prev.fotos, foto] } : prev));
          setError('');
        } else if (selectedProject) {
          updateProject({
            ...selectedProject,
            fotos: [...selectedProject.fotos, foto],
          });
        }
      })
      .catch(() => {
        setError('No he podido leer esa imagen. Prueba con otra.');
      });
  };

  const Polaroid: React.FC<{
    hashKey: string;
    rot: number;
    seal?: boolean;
    caption?: string;
    children: React.ReactNode;
  }> = ({ hashKey, rot, seal, caption, children }) => (
    <div className="lab-pol" style={{ '--rot': `${rot}deg` } as React.CSSProperties}>
      <i
        className="lab-tape"
        style={{ background: CINTAS[simpleHash(hashKey) % CINTAS.length] }}
      />
      {children}
      {seal && (
        <span className="lab-seal" title="Terminado">
          ✓
        </span>
      )}
      {caption && <span className="lab-cap">{caption}</span>}
    </div>
  );

  return (
    <div className="lab">
      {showTitle && (
        <>
          <h2 className="lab-title">Mis labores</h2>
          <p className="lab-sub">Costura, crochet y todo lo que haces con tus manos.</p>
          <div className="lab-orn" dangerouslySetInnerHTML={{ __html: HILO_SVG }} />
        </>
      )}

      <div className="lab-sum">
        <div className="lab-bt a">
          <b>{stats.enCurso}</b>en curso
        </div>
        <div className="lab-bt b">
          <b>{stats.terminados}</b>terminadas en {stats.year}
        </div>
        <div className="lab-bt c">
          <b>{stats.total}</b>en total
        </div>
      </div>

      <div className="lab-seg" role="group" aria-label="Filtrar por estado">
        {(
          [
            ['todos', 'Todos'],
            ['curso', 'En curso'],
            ['terminado', 'Terminados'],
            ['idea', 'Ideas'],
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

      <div className="lab-tipos" role="group" aria-label="Filtrar por tipo">
        {(
          [
            ['todos', 'Todo'],
            ['costura', 'Costura'],
            ['crochet', 'Crochet'],
            ['otro', 'Otras'],
          ] as const
        ).map(([val, label]) => (
          <button
            type="button"
            key={val}
            aria-pressed={tipo === val}
            onClick={() => setTipo(val)}
          >
            {label}
          </button>
        ))}
      </div>

      {!loaded ? (
        <div className="lab-empty">
          <span dangerouslySetInnerHTML={{ __html: OVILLO_SVG }} />
          <div>Preparando tu costurero…</div>
        </div>
      ) : !lista.length ? (
        <div className="lab-empty">
          <span dangerouslySetInnerHTML={{ __html: OVILLO_SVG }} />
          <div>
            {data.proyectos.length
              ? 'Aquí aún no hay nada.'
              : 'Tu costurero está vacío. Cuando quieras, añade tu primera labor.'}
          </div>
        </div>
      ) : (
        <div className="lab-grid">
          {lista.map((p) => {
            const rot = ((simpleHash(p.id || p.nombre) % 5) - 2) * 0.6;
            const hasFotos = p.fotos && p.fotos.length > 0;
            return (
              <button
                type="button"
                key={p.id}
                className="lab-card"
                aria-label={p.nombre}
                onClick={() => {
                  setSelId(p.id);
                  setHoja('detalle');
                  setConfirmDelete(false);
                }}
              >
                <Polaroid
                  hashKey={p.id || p.nombre}
                  rot={rot}
                  seal={p.estado === 'terminado'}
                >
                  {hasFotos ? (
                    <img
                      src={p.fotos[p.fotos.length - 1].src}
                      alt={`Foto de ${p.nombre}`}
                    />
                  ) : (
                    <div className={`lab-fab ${p.tipo}`}>
                      <span
                        className="lab-badge"
                        dangerouslySetInnerHTML={{ __html: ICONO[p.tipo] }}
                      />
                    </div>
                  )}
                </Polaroid>
                <span className="lab-nm">{p.nombre}</span>
                <span className="lab-mt">
                  <span className={`lab-est ${p.estado}`}>{etiquetaEstado(p.estado)}</span>
                  <span>{etiquetaTipo(p.tipo)}</span>
                </span>
                {p.contador && p.contador.valor > 0 && (
                  <span className="lab-cnt">
                    {p.contador.valor} {p.contador.etiqueta}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <button type="button" className="lab-add" onClick={() => abrirForm(null)}>
        + Nueva labor
      </button>

      {hoja === 'detalle' && selectedProject && (
        <div
          className="lab-ov"
          onClick={(e) => {
            if (e.target === e.currentTarget) cerrar();
          }}
        >
          <div className="lab-sheet" role="dialog" aria-modal="true">
            <div className="lab-det">
              <div className="lab-gal">
                {selectedProject.fotos.length ? (
                  selectedProject.fotos.map((f, i) => {
                    const dias = Math.round(
                      (new Date(f.fecha).getTime() -
                        new Date(selectedProject.fotos[0].fecha).getTime()) /
                        86400000
                    );
                    const cap =
                      i === 0
                        ? `el principio · ${fmtCortaFecha(f.fecha)}`
                        : `${fmtCortaFecha(f.fecha)} · día ${dias + 1}`;
                    return (
                      <div key={i} className="lab-ph">
                        <Polaroid
                          hashKey={selectedProject.id + i}
                          rot={i % 2 ? 1.2 : -1.2}
                          caption={cap}
                        >
                          <img src={f.src} alt="" />
                        </Polaroid>
                      </div>
                    );
                  })
                ) : (
                  <div className="lab-ph vacia">
                    <Polaroid
                      hashKey={selectedProject.id || selectedProject.nombre}
                      rot={-1}
                      caption="aquí irán tus fotos"
                    >
                      <div className={`lab-fab ${selectedProject.tipo}`}>
                        <span
                          className="lab-badge"
                          dangerouslySetInnerHTML={{ __html: ICONO[selectedProject.tipo] }}
                        />
                      </div>
                    </Polaroid>
                  </div>
                )}
              </div>

              <div className="lab-row" style={{ marginBottom: 8 }}>
                <button
                  type="button"
                  className="lab-btn small"
                  onClick={() => detailFileRef.current?.click()}
                >
                  + Foto del avance
                </button>
              </div>
              <input
                ref={detailFileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  handleFile(e.target.files?.[0], 'detalle');
                  e.target.value = '';
                }}
              />

              <div className="lab-hd">
                <div>
                  <h4>{selectedProject.nombre}</h4>
                  <div className="lab-meta">
                    {etiquetaTipo(selectedProject.tipo)}
                    {selectedProject.paraQuien ? ` · para ${selectedProject.paraQuien}` : ''}
                  </div>
                </div>
                <span dangerouslySetInnerHTML={{ __html: RAMA_SVG }} />
              </div>

              <div className="lab-row" style={{ marginTop: 10 }}>
                {ESTADOS.map((e) => (
                  <button
                    type="button"
                    key={e.id}
                    className={`lab-chip e-${e.id}`}
                    aria-pressed={selectedProject.estado === e.id}
                    onClick={() => {
                      const nextEstado = e.id;
                      updateProject({
                        ...selectedProject,
                        estado: nextEstado,
                        fechaFin:
                          nextEstado === 'terminado' && !selectedProject.fechaFin
                            ? today()
                            : selectedProject.fechaFin,
                        fechaInicio:
                          nextEstado === 'curso' && !selectedProject.fechaInicio
                            ? today()
                            : selectedProject.fechaInicio,
                      });
                    }}
                  >
                    {e.label}
                  </button>
                ))}
              </div>

              <div className="lab-box">
                <div className="lab-l" style={{ textAlign: 'center' }}>
                  Contador
                </div>
                <div className="lab-ct">
                  <button
                    type="button"
                    className="lab-rb menos"
                    aria-label="Restar uno"
                    onClick={() => {
                      const cur = selectedProject.contador || {
                        valor: 0,
                        etiqueta: 'vueltas',
                      };
                      updateProject({
                        ...selectedProject,
                        contador: {
                          ...cur,
                          valor: Math.max(0, cur.valor - 1),
                        },
                      });
                    }}
                  >
                    −
                  </button>
                  <div className="lab-ring">
                    <b aria-live="polite">
                      {(selectedProject.contador || { valor: 0 }).valor}
                    </b>
                    <small>
                      {(selectedProject.contador || { etiqueta: 'vueltas' }).etiqueta}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="lab-rb"
                    aria-label="Sumar uno"
                    onClick={() => {
                      const cur = selectedProject.contador || {
                        valor: 0,
                        etiqueta: 'vueltas',
                      };
                      updateProject({
                        ...selectedProject,
                        contador: {
                          ...cur,
                          valor: cur.valor + 1,
                        },
                      });
                    }}
                  >
                    +
                  </button>
                </div>
                <div style={{ textAlign: 'center', marginTop: 6 }}>
                  <button
                    type="button"
                    className="lab-link"
                    onClick={() => {
                      if (!selectedProject.contador) return;
                      updateProject({
                        ...selectedProject,
                        contador: { ...selectedProject.contador, valor: 0 },
                      });
                    }}
                  >
                    Reiniciar contador
                  </button>
                </div>
              </div>

              {selectedProject.materiales.length > 0 && (
                <div className="lab-box">
                  <div className="lab-l" style={{ marginBottom: 4 }}>
                    Materiales
                  </div>
                  {selectedProject.materiales.map((m) => (
                    <button
                      type="button"
                      key={m.id}
                      className={`lab-mat${m.listo ? ' listo' : ''}`}
                      onClick={() => {
                        updateProject({
                          ...selectedProject,
                          materiales: selectedProject.materiales.map((x) =>
                            x.id === m.id ? { ...x, listo: !x.listo } : x
                          ),
                        });
                      }}
                    >
                      <span className="lab-ck">{m.listo ? '✓' : ''}</span>
                      <span>{m.texto}</span>
                    </button>
                  ))}
                </div>
              )}

              {selectedProject.patron && (
                <div className="lab-box">
                  <div className="lab-l">Patrón</div>
                  {esURL(selectedProject.patron) ? (
                    <a
                      href={selectedProject.patron}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--l-accent)', wordBreak: 'break-all' }}
                    >
                      {selectedProject.patron}
                    </a>
                  ) : (
                    <div>{selectedProject.patron}</div>
                  )}
                </div>
              )}

              {selectedProject.medidas && (
                <div className="lab-box">
                  <div className="lab-l">Medidas</div>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{selectedProject.medidas}</div>
                </div>
              )}

              {(selectedProject.fechaInicio || selectedProject.fechaFin) && (
                <div className="lab-meta" style={{ margin: '8px 0' }}>
                  {selectedProject.fechaInicio
                    ? `Empecé: ${fmtPartialFecha(selectedProject.fechaInicio)}`
                    : ''}
                  {selectedProject.fechaInicio && selectedProject.fechaFin ? ' · ' : ''}
                  {selectedProject.fechaFin
                    ? `Terminé: ${fmtPartialFecha(selectedProject.fechaFin)}`
                    : ''}
                </div>
              )}

              {selectedProject.nota && <div className="lab-nota">{selectedProject.nota}</div>}
            </div>

            {confirmDelete ? (
              <>
                <p className="lab-err" style={{ textAlign: 'center', marginTop: 14 }}>
                  ¿Seguro que quieres borrar esta labor y todas sus fotos?
                </p>
                <div className="lab-actions">
                  <button
                    type="button"
                    className="lab-btn ghost"
                    onClick={() => setConfirmDelete(false)}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    className="lab-btn danger"
                    onClick={() => {
                      onSave({
                        ...data,
                        proyectos: data.proyectos.filter((x) => x.id !== selectedProject.id),
                      });
                      setHoja(null);
                      setSelId(null);
                      setConfirmDelete(false);
                    }}
                  >
                    Sí, borrar
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="lab-actions" style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="lab-btn ghost"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Borrar
                  </button>
                  <button
                    type="button"
                    className="lab-btn"
                    onClick={() => abrirForm(selectedProject)}
                  >
                    Editar
                  </button>
                </div>
                <div className="lab-actions">
                  <button type="button" className="lab-btn ghost" onClick={cerrar}>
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
          className="lab-ov"
          onClick={(e) => {
            if (e.target === e.currentTarget) cerrar();
          }}
        >
          <div className="lab-sheet" role="dialog" aria-modal="true">
            <h3>{draft.id ? 'Editar labor' : 'Nueva labor'}</h3>

            <div className="lab-f">
              <label htmlFor="lab-n">¿Qué estás haciendo?</label>
              <input
                id="lab-n"
                type="text"
                value={draft.nombre}
                onChange={(e) => setDraft({ ...draft, nombre: e.target.value })}
                placeholder="Por ejemplo: chal de lana, vestido de lino"
                autoComplete="off"
              />
            </div>

            <div className="lab-f">
              <span className="lab-l">Tipo</span>
              <div className="lab-row">
                {TIPOS.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    className="lab-chip"
                    aria-pressed={draft.tipo === t.id}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        tipo: t.id,
                        contador: !draft.id
                          ? {
                              ...draft.contador,
                              etiqueta: t.id === 'costura' ? 'piezas' : 'vueltas',
                            }
                          : draft.contador,
                      })
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lab-f">
              <span className="lab-l">Estado</span>
              <div className="lab-row">
                {ESTADOS.map((e) => (
                  <button
                    type="button"
                    key={e.id}
                    className={`lab-chip e-${e.id}`}
                    aria-pressed={draft.estado === e.id}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        estado: e.id,
                        fechaFin:
                          e.id === 'terminado' && !draft.fechaFin ? today() : draft.fechaFin,
                        fechaInicio:
                          e.id !== 'idea' && !draft.fechaInicio ? today() : draft.fechaInicio,
                      })
                    }
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lab-f">
              <label htmlFor="lab-q">Para quién</label>
              <input
                id="lab-q"
                type="text"
                value={draft.paraQuien}
                onChange={(e) => setDraft({ ...draft, paraQuien: e.target.value })}
                placeholder="Opcional"
                autoComplete="off"
              />
            </div>

            <div className="lab-f">
              <span className="lab-l">Fotos</span>
              <div className="lab-thumbs">
                {draft.fotos.map((f, i) => (
                  <div key={i} className="lab-th">
                    <img src={f.src} alt="" />
                    <button
                      type="button"
                      aria-label="Quitar foto"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          fotos: draft.fotos.filter((_, idx) => idx !== i),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <div className="lab-row">
                <button
                  type="button"
                  className="lab-btn ghost small"
                  onClick={() => formFileRef.current?.click()}
                >
                  + Añadir foto
                </button>
              </div>
              <input
                ref={formFileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  handleFile(e.target.files?.[0], 'form');
                  e.target.value = '';
                }}
              />
            </div>

            <div className="lab-f">
              <span className="lab-l">Materiales</span>
              {draft.materiales.map((m, i) => (
                <div key={m.id} className="lab-row" style={{ alignItems: 'center' }}>
                  <span style={{ flex: 1 }}>{m.texto}</span>
                  <button
                    type="button"
                    className="lab-link"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        materiales: draft.materiales.filter((_, idx) => idx !== i),
                      })
                    }
                  >
                    Quitar
                  </button>
                </div>
              ))}
              <div className="lab-row">
                <input
                  id="lab-m"
                  type="text"
                  value={matInput}
                  onChange={(e) => setMatInput(e.target.value)}
                  placeholder="Por ejemplo: 4 ovillos de algodón, gancho 4 mm"
                  style={{ flex: 1 }}
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="lab-btn ghost small"
                  onClick={() => {
                    if (!matInput.trim()) return;
                    setDraft({
                      ...draft,
                      materiales: [
                        ...draft.materiales,
                        { id: moduleUid('m'), texto: matInput.trim(), listo: false },
                      ],
                    });
                    setMatInput('');
                  }}
                >
                  Añadir
                </button>
              </div>
            </div>

            <div className="lab-f">
              <label htmlFor="lab-p">Patrón (texto o enlace)</label>
              <input
                id="lab-p"
                type="text"
                value={draft.patron}
                onChange={(e) => setDraft({ ...draft, patron: e.target.value })}
                placeholder="Opcional"
                autoComplete="off"
              />
            </div>

            <div className="lab-f">
              <label htmlFor="lab-md">Medidas</label>
              <textarea
                id="lab-md"
                value={draft.medidas}
                onChange={(e) => setDraft({ ...draft, medidas: e.target.value })}
                placeholder="Opcional: talla, largo, ancho…"
              />
            </div>

            <div className="lab-f">
              <span className="lab-l">El contador cuenta…</span>
              <select
                value={draft.contador.etiqueta}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    contador: { ...draft.contador, etiqueta: e.target.value },
                  })
                }
              >
                {ETIQUETAS.map((et) => (
                  <option key={et} value={et}>
                    {et}
                  </option>
                ))}
              </select>
            </div>

            {draft.estado !== 'idea' && (
              <div className="lab-f">
                <span className="lab-l">¿Cuándo la empezaste?</span>
                <PartialDateSelects
                  value={draft.fechaInicio}
                  onChange={(next) => setDraft({ ...draft, fechaInicio: next })}
                />
              </div>
            )}

            {draft.estado === 'terminado' && (
              <div className="lab-f">
                <span className="lab-l">¿Cuándo la terminaste?</span>
                <PartialDateSelects
                  value={draft.fechaFin}
                  onChange={(next) => setDraft({ ...draft, fechaFin: next })}
                />
              </div>
            )}

            <div className="lab-f">
              <label htmlFor="lab-no">Notas</label>
              <textarea
                id="lab-no"
                value={draft.nota}
                onChange={(e) => setDraft({ ...draft, nota: e.target.value })}
                placeholder="Opcional: cómo va, qué cambiarías, trucos que has aprendido"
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
                ariaLabel="Dictar nota de labor"
              />
            </div>

            {error && <p className="lab-err">{error}</p>}

            <div className="lab-actions">
              <button type="button" className="lab-btn ghost" onClick={cerrar}>
                Cancelar
              </button>
              <button type="button" className="lab-btn" onClick={guardarDraft}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
