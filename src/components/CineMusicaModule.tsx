import React, { useEffect, useRef, useState } from 'react';
import type {
  CineEstado,
  CineItem,
  CineMusicaData,
  CineTipo,
  MusicaItem,
  MusicaTipo,
} from '../types/universe';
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
import { VoiceMicButton } from './VoiceMicButton';
import { archivoACrop } from '../utils/images';

const TIPOS_CINE: { id: CineTipo; label: string }[] = [
  { id: 'pelicula', label: 'Película' },
  { id: 'serie', label: 'Serie' },
];

const ESTADOS_CINE: { id: CineEstado; label: string }[] = [
  { id: 'quiero', label: 'Quiero ver' },
  { id: 'viendo', label: 'Viendo' },
  { id: 'vista', label: 'Vista' },
];

const TIPOS_MUS: { id: MusicaTipo; label: string }[] = [
  { id: 'cancion', label: 'Canción' },
  { id: 'album', label: 'Álbum' },
  { id: 'artista', label: 'Artista' },
];

const TAGS = [
  'Bailar',
  'Relajarme',
  'Meditar',
  'Coser y tejer',
  'Cocinar',
  'Viajar',
  'Concentrarme',
];

const PAPEL = ['#E3C9CB', '#C5C8B0', '#E8D5C4', '#D9CCE6', '#EBDDA9', '#C9D6DD'];
const CINTAS = ['#D9BFC0', '#A7AA91', '#E3C9B8', '#CDB4DB', '#E2B94F'];

const STAR_PATH =
  '<path d="M12 2.8l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.6l-5.6 3.2 1.3-6.2L3 9.3l6.3-.7z" stroke-linejoin="round"/>';
const CORAZON_PATH =
  '<path d="M12 21 C5 15 2.5 11.5 2.5 8.2 C2.5 5.4 4.6 3.5 7 3.5 C9 3.5 10.9 4.7 12 6.6 C13.1 4.7 15 3.5 17 3.5 C19.4 3.5 21.5 5.4 21.5 8.2 C21.5 11.5 19 15 12 21Z" stroke-linejoin="round"/>';
const IC_CINE_SVG =
  '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="16" width="48" height="34" rx="4"/><path d="M8 24 H56 M18 16 L24 24 M32 16 L38 24 M46 16 L52 24"/><path d="M27 33 L40 40 L27 47 Z"/></svg>';
const IC_NOTA_SVG =
  '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 46 V16 L48 11 V41"/><circle cx="19" cy="46" r="6"/><circle cx="43" cy="41" r="6"/></svg>';
const IC_SERIE_SVG =
  '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="14" width="48" height="32" rx="4"/><path d="M22 54 H42 M32 46 V54"/><path d="M27 24 L38 30 L27 36 Z"/></svg>';
const PENTA_SVG =
  '<svg viewBox="0 0 230 30" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7 H228 M2 13 H228 M2 19 H228 M2 25 H228" stroke-width="1" stroke-opacity=".45"/><path d="M12 3 C3 9 18 13 12 20 C8 25 3 21 7 18" stroke-width="1.5"/><g fill="currentColor" stroke-width="1.4"><ellipse cx="52" cy="22" rx="4.2" ry="3" transform="rotate(-18 52 22)"/><path d="M56 21 V6"/><ellipse cx="98" cy="16" rx="4.2" ry="3" transform="rotate(-18 98 16)"/><path d="M102 15 V1"/><ellipse cx="146" cy="25" rx="4.2" ry="3" transform="rotate(-18 146 25)"/><path d="M150 24 V9"/><ellipse cx="192" cy="13" rx="4.2" ry="3" transform="rotate(-18 192 13)"/><path d="M196 12 V-1"/></g></svg>';
const RAMA_SVG =
  '<svg viewBox="0 0 54 54" fill="none" stroke="#5d4a3f" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 50 C16 36 28 22 44 6"/><path d="M16 40 C8 38 6 30 8 26 C15 27 18 33 16 40Z" fill="currentColor"/><path d="M22 32 C30 32 36 28 38 22 C30 20 24 24 22 32Z" fill="currentColor"/><path d="M28 24 C22 18 22 10 26 6 C32 10 32 18 28 24Z" fill="currentColor"/><path d="M36 14 C44 14 48 10 50 4 C42 4 38 8 36 14Z" fill="currentColor"/></svg>';

function esURL(s: string): boolean {
  return /^https?:\/\/\S+$/i.test(String(s || '').trim());
}

function etq<T extends string>(lista: { id: T; label: string }[], id: T): string {
  return lista.find((e) => e.id === id)?.label || '';
}

export interface CineDraft {
  id: string | null;
  titulo: string;
  tipo: CineTipo;
  estado: CineEstado;
  estrellas: number;
  poster: string | null;
  fechaVista: string | null;
  donde: string;
  conQuien: string;
  progreso: string;
  nota: string;
  creado?: string;
}

export interface MusicaDraft {
  id: string | null;
  titulo: string;
  artista: string;
  tipo: MusicaTipo;
  favorita: boolean;
  portada: string | null;
  tags: string[];
  enlace: string;
  nota: string;
  fecha: string;
  creado?: string;
}

const nuevoCineDraft = (): CineDraft => ({
  id: null,
  titulo: '',
  tipo: 'pelicula',
  estado: 'vista',
  estrellas: 0,
  poster: null,
  fechaVista: today(),
  donde: '',
  conQuien: '',
  progreso: '',
  nota: '',
});

const nuevoMusicaDraft = (): MusicaDraft => ({
  id: null,
  titulo: '',
  artista: '',
  tipo: 'cancion',
  favorita: true,
  portada: null,
  tags: [],
  enlace: '',
  nota: '',
  fecha: today(),
});

const PartialCineDateSelects: React.FC<{
  value: string | null;
  onChange: (next: string | null) => void;
}> = ({ value, onChange }) => {
  const f = parsePartialDate(value) || { y: 0, m: 0, d: 0 };
  const nowYear = new Date().getFullYear();
  const years: number[] = [];
  for (let a = nowYear + 1; a >= nowYear - 60; a--) years.push(a);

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
    <div className="cym-row fill">
      <select
        data-d="v-d"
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
        data-d="v-m"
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
        data-d="v-y"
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

const Stars: React.FC<{
  value: number;
  interactive?: boolean;
  onRate?: (next: number) => void;
}> = ({ value, interactive, onRate }) => {
  const renderStar = (i: number) => {
    const pct = value >= i ? 100 : value >= i - 0.5 ? 50 : 0;
    return (
      <span
        key={i}
        className="cym-star"
        onClick={
          interactive && onRate
            ? (ev) => {
                const r = ev.currentTarget.getBoundingClientRect();
                const v = ev.clientX - r.left < r.width / 2 ? i - 0.5 : i;
                onRate(value === v ? 0 : v);
              }
            : undefined
        }
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STAR_PATH }} />
        <span className="cym-sf" style={{ width: `${pct}%` }}>
          <svg viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STAR_PATH }} />
        </span>
      </span>
    );
  };

  if (interactive) {
    return (
      <div className="cym-rate" aria-label="Puntuación">
        {[1, 2, 3, 4, 5].map(renderStar)}
      </div>
    );
  }
  return (
    <span className="cym-stars" role="img" aria-label={`${value || 0} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map(renderStar)}
    </span>
  );
};

interface CineMusicaModuleProps {
  data: CineMusicaData;
  loaded: boolean;
  onSave: (next: CineMusicaData) => void;
  showTitle?: boolean;
}

export const CineMusicaModule: React.FC<CineMusicaModuleProps> = ({
  data,
  loaded,
  onSave,
  showTitle = true,
}) => {
  const [vista, setVista] = useState<'cine' | 'musica'>('cine');
  const [fc, setFc] = useState<'todos' | CineEstado>('todos');
  const [tc, setTc] = useState<'todos' | CineTipo>('todos');
  const [fm, setFm] = useState<'todos' | 'fav'>('todos');
  const [tm, setTm] = useState<'todos' | MusicaTipo>('todos');
  const [tag, setTag] = useState<string>('todos');

  const [hoja, setHoja] = useState<'detalle' | 'form' | null>(null);
  const [kind, setKind] = useState<'cine' | 'musica'>('cine');
  const [selId, setSelId] = useState<string | null>(null);
  const [cineDraft, setCineDraft] = useState<CineDraft | null>(null);
  const [musicaDraft, setMusicaDraft] = useState<MusicaDraft | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && hoja) {
        setHoja(null);
        setCineDraft(null);
        setMusicaDraft(null);
        setSelId(null);
        setConfirmDelete(false);
        setError('');
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hoja]);

  const closeSheet = () => {
    setHoja(null);
    setCineDraft(null);
    setMusicaDraft(null);
    setSelId(null);
    setConfirmDelete(false);
    setError('');
  };

  const openNewForm = (k: 'cine' | 'musica') => {
    setKind(k);
    if (k === 'cine') {
      setCineDraft(nuevoCineDraft());
      setMusicaDraft(null);
    } else {
      setMusicaDraft(nuevoMusicaDraft());
      setCineDraft(null);
    }
    setHoja('form');
    setError('');
  };

  const openEditCine = (c: CineItem) => {
    setKind('cine');
    setCineDraft({ ...c });
    setMusicaDraft(null);
    setHoja('form');
    setError('');
  };

  const openEditMusica = (m: MusicaItem) => {
    setKind('musica');
    setMusicaDraft({ ...m, tags: [...(m.tags || [])] });
    setCineDraft(null);
    setHoja('form');
    setError('');
  };

  const nowYear = new Date().getFullYear();
  const vistasThisYear = (data.cine || []).filter(
    (c) => c.estado === 'vista' && yearOfPartialDate(c.fechaVista) === nowYear
  );
  const peliculasCount = vistasThisYear.filter((c) => c.tipo === 'pelicula').length;
  const seriesCount = vistasThisYear.filter((c) => c.tipo === 'serie').length;
  const musicaFavCount = (data.musica || []).filter((m) => m.favorita).length;

  const filteredCine = (data.cine || [])
    .filter((c) => (fc === 'todos' || c.estado === fc) && (tc === 'todos' || c.tipo === tc))
    .sort(
      (a, b) =>
        (fechaOrden(b.fechaVista) || 0) - (fechaOrden(a.fechaVista) || 0) ||
        (b.creado || '').localeCompare(a.creado || '')
    );

  const usedTags = TAGS.filter((t) =>
    (data.musica || []).some((m) => (m.tags || []).indexOf(t) >= 0)
  );
  const filteredMusica = (data.musica || [])
    .filter(
      (m) =>
        (fm === 'todos' || m.favorita) &&
        (tm === 'todos' || m.tipo === tm) &&
        (tag === 'todos' || (m.tags || []).indexOf(tag) >= 0)
    )
    .sort((a, b) => (b.creado || '').localeCompare(a.creado || ''));

  const selectedCine =
    kind === 'cine' && selId ? (data.cine || []).find((c) => c.id === selId) || null : null;
  const selectedMusica =
    kind === 'musica' && selId ? (data.musica || []).find((m) => m.id === selId) || null : null;

  const handleSave = () => {
    if (kind === 'cine' && cineDraft) {
      if (!cineDraft.titulo.trim()) {
        setError('Escribe al menos el título.');
        return;
      }
      const nextItem: CineItem = {
        id: cineDraft.id || moduleUid('c'),
        titulo: cineDraft.titulo.trim(),
        tipo: cineDraft.tipo,
        estado: cineDraft.estado,
        estrellas: cineDraft.estrellas || 0,
        poster: cineDraft.poster || null,
        fechaVista: cineDraft.estado === 'vista' ? cineDraft.fechaVista || today() : null,
        donde: (cineDraft.donde || '').trim(),
        conQuien: (cineDraft.conQuien || '').trim(),
        progreso:
          cineDraft.tipo === 'serie' && cineDraft.estado === 'viendo'
            ? (cineDraft.progreso || '').trim()
            : '',
        nota: (cineDraft.nota || '').trim(),
        creado: cineDraft.creado || new Date().toISOString(),
      };
      const idx = data.cine.findIndex((y) => y.id === nextItem.id);
      const nextList =
        idx >= 0
          ? data.cine.map((y, i) => (i === idx ? nextItem : y))
          : [...data.cine, nextItem];
      onSave({ ...data, cine: nextList });
      closeSheet();
    } else if (kind === 'musica' && musicaDraft) {
      if (!musicaDraft.titulo.trim()) {
        setError('Escribe al menos el título.');
        return;
      }
      const nextItem: MusicaItem = {
        id: musicaDraft.id || moduleUid('m'),
        titulo: musicaDraft.titulo.trim(),
        artista: (musicaDraft.artista || '').trim(),
        tipo: musicaDraft.tipo,
        favorita: !!musicaDraft.favorita,
        portada: musicaDraft.portada || null,
        tags: musicaDraft.tags || [],
        enlace: (musicaDraft.enlace || '').trim(),
        nota: (musicaDraft.nota || '').trim(),
        fecha: musicaDraft.fecha || today(),
        creado: musicaDraft.creado || new Date().toISOString(),
      };
      const idx = data.musica.findIndex((y) => y.id === nextItem.id);
      const nextList =
        idx >= 0
          ? data.musica.map((y, i) => (i === idx ? nextItem : y))
          : [...data.musica, nextItem];
      onSave({ ...data, musica: nextList });
      closeSheet();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const esC = kind === 'cine';
    archivoACrop(file, esC ? 400 : 500, esC ? 600 : 500)
      .then((url) => {
        if (esC) {
          setCineDraft((prev) => (prev ? { ...prev, poster: url } : prev));
        } else {
          setMusicaDraft((prev) => (prev ? { ...prev, portada: url } : prev));
        }
        setError('');
      })
      .catch(() => {
        setError('No he podido leer esa imagen. Prueba con otra.');
      });
  };

  const posterPlaceholderSvg = (tipo: CineTipo) =>
    tipo === 'serie' ? IC_SERIE_SVG : IC_CINE_SVG;

  return (
    <div className="cym">
      {showTitle && (
        <>
          <div className="cym-hd">
            <div>
              <h2 className="cym-title">Cine y música</h2>
              <p className="cym-sub">Lo que has visto y lo que ha sonado en tu vida.</p>
            </div>
            <span
              aria-hidden="true"
              style={{ display: 'contents' }}
              dangerouslySetInnerHTML={{ __html: RAMA_SVG }}
            />
          </div>
          <div
            className="cym-orn"
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: PENTA_SVG }}
          />
        </>
      )}

      <div className="cym-sum">
        <div className="cym-bt a">
          <b>{peliculasCount}</b>películas en {nowYear}
        </div>
        <div className="cym-bt b">
          <b>{seriesCount}</b>series en {nowYear}
        </div>
        <div className="cym-bt c">
          <b>{musicaFavCount}</b>músicas favoritas
        </div>
      </div>

      <div className="cym-main" role="group">
        <button
          type="button"
          aria-pressed={vista === 'cine'}
          onClick={() => setVista('cine')}
        >
          <span
            aria-hidden="true"
            style={{ display: 'contents' }}
            dangerouslySetInnerHTML={{ __html: IC_CINE_SVG }}
          />
          Cine
        </button>
        <button
          type="button"
          aria-pressed={vista === 'musica'}
          onClick={() => setVista('musica')}
        >
          <span
            aria-hidden="true"
            style={{ display: 'contents' }}
            dangerouslySetInnerHTML={{ __html: IC_NOTA_SVG }}
          />
          Música
        </button>
      </div>

      {vista === 'cine' ? (
        <>
          <div className="cym-seg" role="group">
            {(
              [
                ['todos', 'Todo'],
                ['quiero', 'Quiero ver'],
                ['viendo', 'Viendo'],
                ['vista', 'Vistas'],
              ] as const
            ).map(([val, label]) => (
              <button
                type="button"
                key={val}
                aria-pressed={fc === val}
                onClick={() => setFc(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="cym-tipos" role="group">
            {(
              [
                ['todos', 'Todo'],
                ['pelicula', 'Películas'],
                ['serie', 'Series'],
              ] as const
            ).map(([val, label]) => (
              <button
                type="button"
                key={val}
                aria-pressed={tc === val}
                onClick={() => setTc(val)}
              >
                {label}
              </button>
            ))}
          </div>

          {!loaded ? (
            <div className="cym-empty">
              <span
                className="rama"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: RAMA_SVG }}
              />
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC_CINE_SVG }} />
              <div>Preparando tu cine…</div>
            </div>
          ) : !filteredCine.length ? (
            <div className="cym-empty">
              <span
                className="rama"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: RAMA_SVG }}
              />
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC_CINE_SVG }} />
              <div>
                {data.cine.length
                  ? 'Aquí aún no hay nada.'
                  : 'Todavía no has apuntado nada. Empieza por la última película o serie que viste.'}
              </div>
            </div>
          ) : (
            <div className="cym-list">
              {filteredCine.map((c) => {
                const f = parsePartialDate(c.fechaVista);
                const bg = c.poster ? '#000' : PAPEL[simpleHash(c.titulo) % PAPEL.length];
                const meta =
                  etq(TIPOS_CINE, c.tipo) +
                  (c.donde ? ` · ${c.donde}` : '') +
                  (c.estado === 'viendo' && c.progreso ? ` · ${c.progreso}` : '');

                return (
                  <div key={c.id} className="cym-tkw">
                    <button
                      type="button"
                      className="cym-tk"
                      aria-label={c.titulo}
                      onClick={() => {
                        setKind('cine');
                        setSelId(c.id);
                        setHoja('detalle');
                        setConfirmDelete(false);
                      }}
                    >
                      <span className="cym-tk-img" style={{ background: bg }}>
                        {c.poster ? (
                          <img src={c.poster} alt={`Póster de ${c.titulo}`} />
                        ) : (
                          <span
                            aria-hidden="true"
                            style={{ display: 'contents' }}
                            dangerouslySetInnerHTML={{ __html: posterPlaceholderSvg(c.tipo) }}
                          />
                        )}
                        <i
                          className="cym-tp"
                          style={{ background: CINTAS[simpleHash(c.id) % CINTAS.length] }}
                        />
                        {c.estado === 'vista' && c.estrellas >= 5 && (
                          <span className="cym-ros">★</span>
                        )}
                      </span>
                      <span className="cym-tk-body">
                        <span className="cym-nm">{c.titulo}</span>
                        <span className="cym-mt">{meta}</span>
                        {c.estado === 'vista' && c.estrellas ? (
                          <Stars value={c.estrellas} />
                        ) : (
                          <span className={`cym-est ${c.estado}`}>
                            {etq(ESTADOS_CINE, c.estado)}
                          </span>
                        )}
                        {c.nota ? <span className="cym-nt">“{c.nota}”</span> : null}
                      </span>
                      <span className="cym-stub">
                        {c.estado === 'vista' && f ? (
                          <>
                            <b>{f.d || '·'}</b>
                            <i>{f.m ? MESES_LOWER[f.m - 1].slice(0, 3) : ''}</i>
                            <span>{f.y}</span>
                          </>
                        ) : c.estado === 'viendo' ? (
                          <>
                            <span
                              aria-hidden="true"
                              style={{ display: 'contents' }}
                              dangerouslySetInnerHTML={{ __html: IC_SERIE_SVG }}
                            />
                            <span>viendo</span>
                          </>
                        ) : (
                          <>
                            <span
                              aria-hidden="true"
                              style={{ display: 'contents' }}
                              dangerouslySetInnerHTML={{ __html: IC_CINE_SVG }}
                            />
                            <span>pendiente</span>
                          </>
                        )}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="cym-seg" role="group">
            {(
              [
                ['todos', 'Todas'],
                ['fav', 'Favoritas'],
              ] as const
            ).map(([val, label]) => (
              <button
                type="button"
                key={val}
                aria-pressed={fm === val}
                onClick={() => setFm(val)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="cym-tipos" role="group">
            {(
              [
                ['todos', 'Todo'],
                ['cancion', 'Canciones'],
                ['album', 'Álbumes'],
                ['artista', 'Artistas'],
              ] as const
            ).map(([val, label]) => (
              <button
                type="button"
                key={val}
                aria-pressed={tm === val}
                onClick={() => setTm(val)}
              >
                {label}
              </button>
            ))}
          </div>

          {usedTags.length > 0 && (
            <div className="cym-tipos" role="group" aria-label="Ideal para">
              <button
                type="button"
                aria-pressed={tag === 'todos'}
                onClick={() => setTag('todos')}
              >
                Para cualquier momento
              </button>
              {usedTags.map((t) => (
                <button
                  type="button"
                  key={t}
                  aria-pressed={tag === t}
                  onClick={() => setTag(t)}
                >
                  {t}
                </button>
              ))}
            </div>
          )}

          {!loaded ? (
            <div className="cym-empty">
              <span
                className="rama"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: RAMA_SVG }}
              />
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC_NOTA_SVG }} />
              <div>Preparando tu música…</div>
            </div>
          ) : !filteredMusica.length ? (
            <div className="cym-empty">
              <span
                className="rama"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: RAMA_SVG }}
              />
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC_NOTA_SVG }} />
              <div>
                {data.musica.length
                  ? 'Aquí aún no hay nada.'
                  : 'Tu colección está vacía. Apunta esa canción que no te sale de la cabeza.'}
              </div>
            </div>
          ) : (
            <div className="cym-grid">
              {filteredMusica.map((m) => {
                const bg = m.portada
                  ? '#000'
                  : PAPEL[simpleHash(m.titulo + m.artista) % PAPEL.length];
                return (
                  <button
                    type="button"
                    key={m.id}
                    className="cym-lp"
                    aria-label={m.titulo}
                    onClick={() => {
                      setKind('musica');
                      setSelId(m.id);
                      setHoja('detalle');
                      setConfirmDelete(false);
                    }}
                  >
                    <span className="cym-sleeve">
                      <i className="cym-disc" />
                      <span className="cym-cov" style={{ background: bg }}>
                        {m.portada ? (
                          <img src={m.portada} alt={`Portada de ${m.titulo}`} />
                        ) : (
                          <span
                            aria-hidden="true"
                            style={{ display: 'contents' }}
                            dangerouslySetInnerHTML={{ __html: IC_NOTA_SVG }}
                          />
                        )}
                        <i
                          className="cym-tp"
                          style={{ background: CINTAS[simpleHash(m.id) % CINTAS.length] }}
                        />
                      </span>
                      {m.favorita && (
                        <span className="cym-heart">
                          <svg
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                            dangerouslySetInnerHTML={{ __html: CORAZON_PATH }}
                          />
                        </span>
                      )}
                    </span>
                    <span className="cym-nm">{m.titulo}</span>
                    {m.artista ? <span className="cym-ar">{m.artista}</span> : null}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      <button type="button" className="cym-add" onClick={() => openNewForm(vista)}>
        + {vista === 'cine' ? 'Añadir película o serie' : 'Añadir música'}
      </button>

      {hoja && (
        <div
          className="cym-ov"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeSheet();
          }}
        >
          <div className="cym-sheet" role="dialog" aria-modal="true">
            {hoja === 'detalle' && selectedCine && (
              <>
                <div className="cym-det">
                  <div className="cym-polw">
                    <i
                      className="cym-tpt"
                      style={{
                        background: CINTAS[simpleHash(selectedCine.id) % CINTAS.length],
                      }}
                    />
                    <div
                      className="big"
                      style={{
                        background: selectedCine.poster
                          ? '#000'
                          : PAPEL[simpleHash(selectedCine.titulo) % PAPEL.length],
                      }}
                    >
                      {selectedCine.poster ? (
                        <img
                          src={selectedCine.poster}
                          alt={`Póster de ${selectedCine.titulo}`}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          style={{ display: 'contents' }}
                          dangerouslySetInnerHTML={{
                            __html: posterPlaceholderSvg(selectedCine.tipo),
                          }}
                        />
                      )}
                    </div>
                  </div>
                  <h4>{selectedCine.titulo}</h4>
                  <div className="cym-meta">
                    {etq(TIPOS_CINE, selectedCine.tipo)}
                    {selectedCine.donde ? ` · ${selectedCine.donde}` : ''}
                  </div>
                  <Stars
                    value={selectedCine.estrellas || 0}
                    interactive
                    onRate={(next) => {
                      const nextList = data.cine.map((c) =>
                        c.id === selectedCine.id ? { ...c, estrellas: next } : c
                      );
                      onSave({ ...data, cine: nextList });
                    }}
                  />
                  <div className="cym-row" style={{ justifyContent: 'center' }}>
                    {ESTADOS_CINE.map((e) => (
                      <button
                        type="button"
                        key={e.id}
                        className="cym-chip"
                        aria-pressed={selectedCine.estado === e.id}
                        onClick={() => {
                          const nextList = data.cine.map((c) =>
                            c.id === selectedCine.id
                              ? {
                                  ...c,
                                  estado: e.id,
                                  fechaVista:
                                    e.id === 'vista' && !c.fechaVista ? today() : c.fechaVista,
                                }
                              : c
                          );
                          onSave({ ...data, cine: nextList });
                        }}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                  {selectedCine.estado === 'vista' && selectedCine.fechaVista ? (
                    <div className="cym-meta">
                      La vi el {fmtPartialFecha(selectedCine.fechaVista)}
                      {selectedCine.conQuien ? ` con ${selectedCine.conQuien}` : ''}
                    </div>
                  ) : selectedCine.conQuien ? (
                    <div className="cym-meta">Con {selectedCine.conQuien}</div>
                  ) : null}
                  {selectedCine.progreso ? (
                    <div className="cym-meta">Voy por: {selectedCine.progreso}</div>
                  ) : null}
                  {selectedCine.nota ? (
                    <div className="cym-nota">{selectedCine.nota}</div>
                  ) : null}
                </div>

                {confirmDelete ? (
                  <>
                    <p className="cym-err" style={{ textAlign: 'center', marginTop: 14 }}>
                      ¿Seguro que quieres borrarlo?
                    </p>
                    <div className="cym-actions">
                      <button
                        type="button"
                        className="cym-btn ghost"
                        onClick={() => setConfirmDelete(false)}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        className="cym-btn danger"
                        onClick={() => {
                          onSave({
                            ...data,
                            cine: data.cine.filter((c) => c.id !== selectedCine.id),
                          });
                          closeSheet();
                        }}
                      >
                        Sí, borrar
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="cym-actions" style={{ marginTop: 16 }}>
                      <button
                        type="button"
                        className="cym-btn ghost"
                        onClick={() => setConfirmDelete(true)}
                      >
                        Borrar
                      </button>
                      <button
                        type="button"
                        className="cym-btn"
                        onClick={() => openEditCine(selectedCine)}
                      >
                        Editar
                      </button>
                    </div>
                    <div className="cym-actions">
                      <button type="button" className="cym-btn ghost" onClick={closeSheet}>
                        Cerrar
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {hoja === 'detalle' && selectedMusica && (
              <>
                <div className="cym-det">
                  <div className="vwrap">
                    <i className="cym-disc gran" />
                    <div
                      className="big sq"
                      style={{
                        background: selectedMusica.portada
                          ? '#000'
                          : PAPEL[
                              simpleHash(selectedMusica.titulo + selectedMusica.artista) %
                                PAPEL.length
                            ],
                      }}
                    >
                      {selectedMusica.portada ? (
                        <img
                          src={selectedMusica.portada}
                          alt={`Portada de ${selectedMusica.titulo}`}
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          style={{ display: 'contents' }}
                          dangerouslySetInnerHTML={{ __html: IC_NOTA_SVG }}
                        />
                      )}
                    </div>
                  </div>
                  <h4>{selectedMusica.titulo}</h4>
                  <div className="cym-meta">
                    {selectedMusica.artista ? `${selectedMusica.artista} · ` : ''}
                    {etq(TIPOS_MUS, selectedMusica.tipo)}
                  </div>
                  {selectedMusica.fecha ? (
                    <div className="cym-meta">
                      La guardé el {fmtPartialFecha(selectedMusica.fecha)}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    className="cym-heartbtn"
                    aria-pressed={!!selectedMusica.favorita}
                    aria-label="Favorita"
                    onClick={() => {
                      const nextList = data.musica.map((m) =>
                        m.id === selectedMusica.id ? { ...m, favorita: !m.favorita } : m
                      );
                      onSave({ ...data, musica: nextList });
                    }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      dangerouslySetInnerHTML={{ __html: CORAZON_PATH }}
                    />
                  </button>
                  {(selectedMusica.tags || []).length > 0 && (
                    <div>
                      {selectedMusica.tags.map((t) => (
                        <span key={t} className="cym-tag">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  {selectedMusica.enlace ? (
                    esURL(selectedMusica.enlace) ? (
                      <a
                        className="cym-btn small"
                        style={{ textDecoration: 'none', display: 'inline-block' }}
                        href={selectedMusica.enlace}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Escuchar
                      </a>
                    ) : (
                      <div className="cym-meta">{selectedMusica.enlace}</div>
                    )
                  ) : null}
                  {selectedMusica.nota ? (
                    <div className="cym-nota">{selectedMusica.nota}</div>
                  ) : null}
                </div>

                {confirmDelete ? (
                  <>
                    <p className="cym-err" style={{ textAlign: 'center', marginTop: 14 }}>
                      ¿Seguro que quieres borrarlo?
                    </p>
                    <div className="cym-actions">
                      <button
                        type="button"
                        className="cym-btn ghost"
                        onClick={() => setConfirmDelete(false)}
                      >
                        No
                      </button>
                      <button
                        type="button"
                        className="cym-btn danger"
                        onClick={() => {
                          onSave({
                            ...data,
                            musica: data.musica.filter((m) => m.id !== selectedMusica.id),
                          });
                          closeSheet();
                        }}
                      >
                        Sí, borrar
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="cym-actions" style={{ marginTop: 16 }}>
                      <button
                        type="button"
                        className="cym-btn ghost"
                        onClick={() => setConfirmDelete(true)}
                      >
                        Borrar
                      </button>
                      <button
                        type="button"
                        className="cym-btn"
                        onClick={() => openEditMusica(selectedMusica)}
                      >
                        Editar
                      </button>
                    </div>
                    <div className="cym-actions">
                      <button type="button" className="cym-btn ghost" onClick={closeSheet}>
                        Cerrar
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {hoja === 'form' && kind === 'cine' && cineDraft && (
              <>
                <h3>{cineDraft.id ? 'Editar' : 'Nueva película o serie'}</h3>
                <div className="cym-f">
                  <label htmlFor="cym-t">Título</label>
                  <input
                    id="cym-t"
                    type="text"
                    value={cineDraft.titulo}
                    onChange={(e) => setCineDraft({ ...cineDraft, titulo: e.target.value })}
                    autoComplete="off"
                    placeholder="Título"
                  />
                </div>
                <div className="cym-f">
                  <span className="cym-l">Es una</span>
                  <div className="cym-row">
                    {TIPOS_CINE.map((e) => (
                      <button
                        type="button"
                        key={e.id}
                        className="cym-chip"
                        aria-pressed={cineDraft.tipo === e.id}
                        onClick={() => setCineDraft({ ...cineDraft, tipo: e.id })}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="cym-f">
                  <span className="cym-l">Estado</span>
                  <div className="cym-row">
                    {ESTADOS_CINE.map((e) => (
                      <button
                        type="button"
                        key={e.id}
                        className="cym-chip"
                        aria-pressed={cineDraft.estado === e.id}
                        onClick={() =>
                          setCineDraft({
                            ...cineDraft,
                            estado: e.id,
                            fechaVista:
                              e.id === 'vista' && !cineDraft.fechaVista
                                ? today()
                                : cineDraft.fechaVista,
                          })
                        }
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="cym-f">
                  <span className="cym-l">Mi puntuación</span>
                  <Stars
                    value={cineDraft.estrellas || 0}
                    interactive
                    onRate={(next) => setCineDraft({ ...cineDraft, estrellas: next })}
                  />
                </div>
                {cineDraft.estado === 'vista' && (
                  <div className="cym-f">
                    <span className="cym-l">¿Cuándo la viste?</span>
                    <PartialCineDateSelects
                      value={cineDraft.fechaVista}
                      onChange={(next) => setCineDraft({ ...cineDraft, fechaVista: next })}
                    />
                    <span className="cym-meta" style={{ fontSize: '.8rem' }}>
                      Puedes dejar el día vacío.
                    </span>
                  </div>
                )}
                {cineDraft.tipo === 'serie' && cineDraft.estado === 'viendo' && (
                  <div className="cym-f">
                    <label htmlFor="cym-pr">Por dónde voy</label>
                    <input
                      id="cym-pr"
                      type="text"
                      value={cineDraft.progreso}
                      onChange={(e) => setCineDraft({ ...cineDraft, progreso: e.target.value })}
                      placeholder="Por ejemplo: temporada 2, episodio 5"
                      autoComplete="off"
                    />
                  </div>
                )}
                <div className="cym-f">
                  <label htmlFor="cym-d">¿Dónde?</label>
                  <input
                    id="cym-d"
                    type="text"
                    value={cineDraft.donde}
                    onChange={(e) => setCineDraft({ ...cineDraft, donde: e.target.value })}
                    placeholder="Cine, casa, plataforma… (opcional)"
                    autoComplete="off"
                  />
                </div>
                <div className="cym-f">
                  <label htmlFor="cym-q">¿Con quién?</label>
                  <input
                    id="cym-q"
                    type="text"
                    value={cineDraft.conQuien}
                    onChange={(e) => setCineDraft({ ...cineDraft, conQuien: e.target.value })}
                    placeholder="Opcional"
                    autoComplete="off"
                  />
                </div>
                <div className="cym-f">
                  <span className="cym-l">Póster</span>
                  <div className="cym-pv">
                    <div
                      className="box"
                      style={{
                        background: cineDraft.poster
                          ? '#000'
                          : PAPEL[simpleHash(cineDraft.titulo || 'x') % PAPEL.length],
                      }}
                    >
                      {cineDraft.poster ? (
                        <img src={cineDraft.poster} alt="" />
                      ) : (
                        <span
                          aria-hidden="true"
                          style={{ display: 'contents' }}
                          dangerouslySetInnerHTML={{ __html: IC_CINE_SVG }}
                        />
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                      <button
                        type="button"
                        className="cym-btn ghost small"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Poner póster
                      </button>
                      {cineDraft.poster && (
                        <button
                          type="button"
                          className="cym-link"
                          onClick={() => setCineDraft({ ...cineDraft, poster: null })}
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleFileChange}
                  />
                </div>
                <div className="cym-f">
                  <label htmlFor="cym-n">Nota</label>
                  <textarea
                    id="cym-n"
                    value={cineDraft.nota}
                    onChange={(e) => setCineDraft({ ...cineDraft, nota: e.target.value })}
                    placeholder="Opcional"
                  />
                  <VoiceMicButton
                    compact={false}
                    label="Dictar con la voz"
                    onTranscript={(tr) =>
                      setCineDraft((prev) =>
                        prev ? { ...prev, nota: (prev.nota ? prev.nota + ' ' : '') + tr } : prev
                      )
                    }
                    onError={(msg) => setError(msg)}
                    ariaLabel="Dictar nota"
                  />
                </div>
                {error && <p className="cym-err">{error}</p>}
                <div className="cym-actions">
                  <button type="button" className="cym-btn ghost" onClick={closeSheet}>
                    Cancelar
                  </button>
                  <button type="button" className="cym-btn" onClick={handleSave}>
                    Guardar
                  </button>
                </div>
              </>
            )}

            {hoja === 'form' && kind === 'musica' && musicaDraft && (
              <>
                <h3>{musicaDraft.id ? 'Editar' : 'Nueva música'}</h3>
                <div className="cym-f">
                  <label htmlFor="cym-t">Título</label>
                  <input
                    id="cym-t"
                    type="text"
                    value={musicaDraft.titulo}
                    onChange={(e) => setMusicaDraft({ ...musicaDraft, titulo: e.target.value })}
                    autoComplete="off"
                    placeholder="Canción, álbum o artista"
                  />
                </div>
                <div className="cym-f">
                  <label htmlFor="cym-a">Artista</label>
                  <input
                    id="cym-a"
                    type="text"
                    value={musicaDraft.artista}
                    onChange={(e) => setMusicaDraft({ ...musicaDraft, artista: e.target.value })}
                    autoComplete="off"
                    placeholder="Opcional"
                  />
                </div>
                <div className="cym-f">
                  <span className="cym-l">Es un…</span>
                  <div className="cym-row">
                    {TIPOS_MUS.map((e) => (
                      <button
                        type="button"
                        key={e.id}
                        className="cym-chip"
                        aria-pressed={musicaDraft.tipo === e.id}
                        onClick={() => setMusicaDraft({ ...musicaDraft, tipo: e.id })}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="cym-f">
                  <span className="cym-l">Me encanta</span>
                  <button
                    type="button"
                    className="cym-heartbtn"
                    aria-pressed={!!musicaDraft.favorita}
                    aria-label="Favorita"
                    onClick={() =>
                      setMusicaDraft({ ...musicaDraft, favorita: !musicaDraft.favorita })
                    }
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      dangerouslySetInnerHTML={{ __html: CORAZON_PATH }}
                    />
                  </button>
                </div>
                <div className="cym-f">
                  <span className="cym-l">Ideal para…</span>
                  <div className="cym-row">
                    {TAGS.map((t) => {
                      const on = (musicaDraft.tags || []).indexOf(t) >= 0;
                      return (
                        <button
                          type="button"
                          key={t}
                          className="cym-chip"
                          aria-pressed={on}
                          onClick={() => {
                            const nextTags = on
                              ? musicaDraft.tags.filter((x) => x !== t)
                              : [...musicaDraft.tags, t];
                            setMusicaDraft({ ...musicaDraft, tags: nextTags });
                          }}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="cym-f">
                  <label htmlFor="cym-e">Enlace (opcional)</label>
                  <input
                    id="cym-e"
                    type="text"
                    value={musicaDraft.enlace}
                    onChange={(e) => setMusicaDraft({ ...musicaDraft, enlace: e.target.value })}
                    placeholder="Pega aquí el enlace de Spotify, YouTube…"
                    autoComplete="off"
                  />
                </div>
                <div className="cym-f">
                  <span className="cym-l">Portada</span>
                  <div className="cym-pv">
                    <div
                      className="box sq"
                      style={{
                        background: musicaDraft.portada
                          ? '#000'
                          : PAPEL[
                              simpleHash(
                                (musicaDraft.titulo || 'x') + (musicaDraft.artista || '')
                              ) % PAPEL.length
                            ],
                      }}
                    >
                      {musicaDraft.portada ? (
                        <img src={musicaDraft.portada} alt="" />
                      ) : (
                        <span
                          aria-hidden="true"
                          style={{ display: 'contents' }}
                          dangerouslySetInnerHTML={{ __html: IC_NOTA_SVG }}
                        />
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                      <button
                        type="button"
                        className="cym-btn ghost small"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Poner portada
                      </button>
                      {musicaDraft.portada && (
                        <button
                          type="button"
                          className="cym-link"
                          onClick={() => setMusicaDraft({ ...musicaDraft, portada: null })}
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleFileChange}
                  />
                </div>
                <div className="cym-f">
                  <label htmlFor="cym-n">Me recuerda a…</label>
                  <textarea
                    id="cym-n"
                    value={musicaDraft.nota}
                    onChange={(e) => setMusicaDraft({ ...musicaDraft, nota: e.target.value })}
                    placeholder="Opcional"
                  />
                  <VoiceMicButton
                    compact={false}
                    label="Dictar con la voz"
                    onTranscript={(tr) =>
                      setMusicaDraft((prev) =>
                        prev ? { ...prev, nota: (prev.nota ? prev.nota + ' ' : '') + tr } : prev
                      )
                    }
                    onError={(msg) => setError(msg)}
                    ariaLabel="Dictar nota"
                  />
                </div>
                {error && <p className="cym-err">{error}</p>}
                <div className="cym-actions">
                  <button type="button" className="cym-btn ghost" onClick={closeSheet}>
                    Cancelar
                  </button>
                  <button type="button" className="cym-btn" onClick={handleSave}>
                    Guardar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
