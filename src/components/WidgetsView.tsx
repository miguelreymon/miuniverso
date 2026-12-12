import React, { useEffect, useState } from 'react';
import type {
  AppState,
  CalendarEvent,
  PaymentItem,
  WidgetConfig,
  WidgetKind,
} from '../types/universe';
import { CAKE_SVG, WIDGET_SVG } from '../data/constants';
import { fmtS, today } from '../utils/dates';
import { isBirthdayEvent } from '../utils/tasks';
import {
  createWidgetConfig,
  exportWidgetAsPng,
  getWidgetMeta,
  getWidgetStandaloneUrl,
  WIDGET_KINDS,
  WIDGET_ORNAMENTS,
  WIDGET_PRESETS,
  WIDGET_SIZES,
  WIDGET_THEMES,
} from '../utils/widgets';
import { WidgetCard } from './WidgetCard';

interface WidgetsViewProps {
  state: AppState;
  onSaveWidget: (w: WidgetConfig) => void;
  onDeleteWidget: (id: string) => void;
  onMoveWidget: (id: string, dir: -1 | 1) => void;
  onTogglePinHoy: (id: string) => void;
  onOpenCalendarDate: (dateStr: string) => void;
  onOpenEvent: (ev: CalendarEvent, dateStr: string) => void;
  onOpenPago: (p: PaymentItem) => void;
  onToggleTask: (id: string) => void;
  onTapHabit: (id: string) => void;
  onOpenStandalone: (id: string) => void;
  onToast: (msg: string) => void;
  onAsk: (msg: string, fn: () => void, ok?: string) => void;
  initialEditingId?: string | null;
}

export const WidgetsView: React.FC<WidgetsViewProps> = ({
  state,
  onSaveWidget,
  onDeleteWidget,
  onMoveWidget,
  onTogglePinHoy,
  onOpenCalendarDate,
  onOpenEvent,
  onOpenPago,
  onToggleTask,
  onTapHabit,
  onOpenStandalone,
  onToast,
  onAsk,
  initialEditingId = null,
}) => {
  const widgets = state.widgets || [];
  const [editing, setEditing] = useState<WidgetConfig | null>(() => {
    if (initialEditingId) {
      return widgets.find((w) => w.id === initialEditingId) || null;
    }
    return null;
  });
  const [isNewDraft, setIsNewDraft] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialEditingId) return;
    const found = widgets.find((w) => w.id === initialEditingId);
    if (found) {
      setEditing({ ...found });
      setIsNewDraft(false);
    }
  }, [initialEditingId, widgets]);

  const openCreator = (kind: WidgetKind = 'cal-mes') => {
    setEditing(createWidgetConfig({ kind }));
    setIsNewDraft(true);
  };

  const openFromPreset = (presetIdx: number) => {
    const preset = WIDGET_PRESETS[presetIdx];
    if (!preset) return;
    setEditing(createWidgetConfig(preset.config));
    setIsNewDraft(true);
  };

  const openEditor = (w: WidgetConfig) => {
    setEditing({ ...w });
    setIsNewDraft(false);
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const meta = getWidgetMeta(editing.kind);
    onSaveWidget({
      ...editing,
      title: editing.title.trim() || meta.defaultTitle,
    });
    setEditing(null);
    setIsNewDraft(false);
    onToast(isNewDraft ? 'Widget creado' : 'Widget actualizado');
  };

  const handleCopyLink = async (w: WidgetConfig) => {
    const url = getWidgetStandaloneUrl(w.id);
    try {
      await navigator.clipboard.writeText(url);
      onToast('Enlace del widget copiado');
    } catch {
      onOpenStandalone(w.id);
    }
  };

  const handleDownloadPng = async (w: WidgetConfig) => {
    setExportingId(w.id);
    const ok = await exportWidgetAsPng(w, state, today());
    setExportingId(null);
    onToast(ok ? 'Imagen del widget descargada' : 'No se pudo generar la imagen');
  };

  const sortedEventsForCountdown = [...state.events].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const countdownMode: 'auto' | 'event' | 'date' = editing
    ? editing.targetEventId
      ? 'event'
      : editing.targetDate
        ? 'date'
        : 'auto'
    : 'auto';

  return (
    <div className="wg-studio">
      <div className="head">
        <h1>Widgets</h1>
        <p className="sub">Crea widgets del calendario para Hoy, para abrir aparte o guardar en imagen</p>
      </div>

      <div className="wg-top-bar">
        <button type="button" className="btn" onClick={() => openCreator('cal-mes')}>
          + Crear widget
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() => openCreator('cal-agenda')}
        >
          + Agenda próximos días
        </button>
      </div>

      <section className="wg-presets-sec" aria-label="Plantillas rápidas">
        <div className="label">Plantillas rápidas</div>
        <div className="wg-presets-grid">
          {WIDGET_PRESETS.map((p, idx) => (
            <button
              type="button"
              key={p.id}
              className="wg-preset-card"
              onClick={() => openFromPreset(idx)}
            >
              <span className="wg-preset-top">
                <i
                  className="wg-preset-ic"
                  dangerouslySetInnerHTML={{
                    __html: p.config.kind === 'cal-cuenta' ? CAKE_SVG : WIDGET_SVG,
                  }}
                />
                <b>{p.name}</b>
              </span>
              <small>{p.desc}</small>
            </button>
          ))}
        </div>
      </section>

      {widgets.length === 0 ? (
        <div className="card wg-empty-studio">
          <div className="wg-empty-ic" dangerouslySetInnerHTML={{ __html: WIDGET_SVG }} />
          <h3>Aún no has creado ningún widget</h3>
          <p className="empty">
            Toca cualquier plantilla de arriba o pulsa «+ Crear widget» para diseñar tu calendario del mes, tu semana o una cuenta atrás personalizada.
          </p>
          <button
            type="button"
            className="btn"
            style={{ marginTop: 10 }}
            onClick={() => {
              const first = createWidgetConfig(WIDGET_PRESETS[0].config);
              onSaveWidget(first);
              onToast('Widget de calendario añadido a Hoy');
            }}
          >
            Crear calendario mensual en Hoy
          </button>
        </div>
      ) : (
        <section className="wg-gallery" aria-label="Tus widgets">
          <div className="label">Tus widgets · {widgets.length}</div>
          <div className="wg-list">
            {widgets.map((w, idx) => (
              <div key={w.id} className="wg-item-wrap">
                <WidgetCard
                  widget={w}
                  state={state}
                  onOpenCalendarDate={onOpenCalendarDate}
                  onOpenEvent={onOpenEvent}
                  onOpenPago={onOpenPago}
                  onToggleTask={onToggleTask}
                  onTapHabit={onTapHabit}
                  onEditWidget={openEditor}
                />
                <div className="wg-toolbar">
                  <button
                    type="button"
                    className={`wg-tbtn${w.pinToHoy ? ' on' : ''}`}
                    aria-pressed={w.pinToHoy}
                    onClick={() => {
                      onTogglePinHoy(w.id);
                      onToast(w.pinToHoy ? 'Quitado de Hoy' : 'Fijado en Hoy');
                    }}
                  >
                    {w.pinToHoy ? 'En Hoy ✓' : 'Fijar en Hoy'}
                  </button>
                  <button type="button" className="wg-tbtn" onClick={() => openEditor(w)}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="wg-tbtn"
                    onClick={() => onOpenStandalone(w.id)}
                  >
                    Abrir solo
                  </button>
                  <button
                    type="button"
                    className="wg-tbtn"
                    onClick={() => handleDownloadPng(w)}
                    disabled={exportingId === w.id}
                  >
                    {exportingId === w.id ? 'Generando…' : 'Imagen PNG'}
                  </button>
                  <button
                    type="button"
                    className="wg-tbtn"
                    onClick={() => handleCopyLink(w)}
                  >
                    Copiar enlace
                  </button>
                  {widgets.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="wg-tbtn icon"
                        aria-label="Subir widget"
                        disabled={idx === 0}
                        onClick={() => onMoveWidget(w.id, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="wg-tbtn icon"
                        aria-label="Bajar widget"
                        disabled={idx === widgets.length - 1}
                        onClick={() => onMoveWidget(w.id, 1)}
                      >
                        ↓
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="wg-tbtn danger"
                    onClick={() =>
                      onAsk('¿Borrar este widget?', () => {
                        onDeleteWidget(w.id);
                        onToast('Widget borrado');
                      })
                    }
                  >
                    Borrar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {editing && (
        <div
          className="ov wg-builder-ov"
          role="dialog"
          aria-modal="true"
          aria-label={isNewDraft ? 'Crear widget' : 'Editar widget'}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <form className="sheet wg-builder-sheet" onSubmit={handleSaveDraft}>
            <div className="wg-builder-head">
              <h2>{isNewDraft ? 'Crear widget' : 'Editar widget'}</h2>
              <button
                type="button"
                className="x"
                aria-label="Cerrar"
                onClick={() => setEditing(null)}
              >
                ×
              </button>
            </div>

            <div className="wg-preview-box">
              <WidgetCard widget={editing} state={state} isPreview />
            </div>

            <label>Tipo de widget</label>
            <div className="wg-kind-grid">
              {WIDGET_KINDS.map((k) => {
                const active = editing.kind === k.kind;
                return (
                  <button
                    type="button"
                    key={k.kind}
                    className={`wg-opt-btn${active ? ' on' : ''}`}
                    aria-pressed={active}
                    onClick={() => {
                      const prevMeta = getWidgetMeta(editing.kind);
                      const useNewDefault =
                        !editing.title.trim() || editing.title === prevMeta.defaultTitle;
                      setEditing({
                        ...editing,
                        kind: k.kind,
                        title: useNewDefault ? k.defaultTitle : editing.title,
                      });
                    }}
                  >
                    {k.shortLabel}
                  </button>
                );
              })}
            </div>

            <label>
              Título del widget
              <input
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder={getWidgetMeta(editing.kind).defaultTitle}
              />
            </label>

            <div className="two">
              <div>
                <label>Tamaño</label>
                <div className="wg-seg-row">
                  {WIDGET_SIZES.map(([val, lbl]) => (
                    <button
                      type="button"
                      key={val}
                      className={`wg-opt-btn${editing.size === val ? ' on' : ''}`}
                      onClick={() => setEditing({ ...editing, size: val })}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label>Adorno</label>
                <select
                  value={editing.ornament}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      ornament: e.target.value as WidgetConfig['ornament'],
                    })
                  }
                >
                  {WIDGET_ORNAMENTS.map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label>Estilo y color</label>
            <div className="wg-theme-row">
              {WIDGET_THEMES.map((t) => (
                <button
                  type="button"
                  key={t.id}
                  className={`wg-theme-btn${editing.theme === t.id ? ' on' : ''}`}
                  aria-pressed={editing.theme === t.id}
                  onClick={() => setEditing({ ...editing, theme: t.id })}
                >
                  <span
                    className="wg-theme-sw"
                    style={{ background: t.bg, borderColor: t.acc }}
                  >
                    <i style={{ background: t.acc }} />
                  </span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {(editing.kind === 'cal-mes' ||
              editing.kind === 'cal-semana' ||
              editing.kind === 'cal-agenda') && (
              <div className="wg-checks-box">
                <div className="label">Qué mostrar del calendario</div>
                <div className="wg-checks-grid">
                  <label className="ck">
                    <input
                      type="checkbox"
                      checked={editing.showEvents}
                      onChange={(e) =>
                        setEditing({ ...editing, showEvents: e.target.checked })
                      }
                    />
                    Eventos y citas
                  </label>
                  <label className="ck">
                    <input
                      type="checkbox"
                      checked={editing.showBirthdays}
                      onChange={(e) =>
                        setEditing({ ...editing, showBirthdays: e.target.checked })
                      }
                    />
                    Cumpleaños
                  </label>
                  <label className="ck">
                    <input
                      type="checkbox"
                      checked={editing.showPayments}
                      onChange={(e) =>
                        setEditing({ ...editing, showPayments: e.target.checked })
                      }
                    />
                    Pagos
                  </label>
                  <label className="ck">
                    <input
                      type="checkbox"
                      checked={editing.showTasks}
                      onChange={(e) =>
                        setEditing({ ...editing, showTasks: e.target.checked })
                      }
                    />
                    Tareas con fecha
                  </label>
                  {state.cycle.on && (
                    <label className="ck">
                      <input
                        type="checkbox"
                        checked={editing.showCycle}
                        onChange={(e) =>
                          setEditing({ ...editing, showCycle: e.target.checked })
                        }
                      />
                      Ciclo menstrual
                    </label>
                  )}
                </div>
              </div>
            )}

            {(editing.kind === 'cal-agenda' || editing.kind === 'pagos') && (
              <div>
                <label>Mostrar próximos</label>
                <div className="wg-seg-row">
                  {[3, 7, 14, 30].map((dVal) => (
                    <button
                      type="button"
                      key={dVal}
                      className={`wg-opt-btn${editing.horizonDays === dVal ? ' on' : ''}`}
                      onClick={() => setEditing({ ...editing, horizonDays: dVal })}
                    >
                      {dVal} días
                    </button>
                  ))}
                </div>
              </div>
            )}

            {editing.kind === 'cal-cuenta' && (
              <div className="wg-checks-box">
                <div className="label">Objetivo de la cuenta atrás</div>
                <div className="wg-seg-row">
                  <button
                    type="button"
                    className={`wg-opt-btn${countdownMode === 'auto' ? ' on' : ''}`}
                    onClick={() =>
                      setEditing({
                        ...editing,
                        targetEventId: null,
                        targetDate: null,
                        targetLabel: '',
                      })
                    }
                  >
                    Automático
                  </button>
                  <button
                    type="button"
                    className={`wg-opt-btn${countdownMode === 'event' ? ' on' : ''}`}
                    onClick={() =>
                      setEditing({
                        ...editing,
                        targetEventId: sortedEventsForCountdown[0]?.id || null,
                        targetDate: null,
                      })
                    }
                    disabled={sortedEventsForCountdown.length === 0}
                  >
                    Del calendario
                  </button>
                  <button
                    type="button"
                    className={`wg-opt-btn${countdownMode === 'date' ? ' on' : ''}`}
                    onClick={() =>
                      setEditing({
                        ...editing,
                        targetEventId: null,
                        targetDate: editing.targetDate || today(),
                      })
                    }
                  >
                    Fecha manual
                  </button>
                </div>

                {countdownMode === 'event' && (
                  <label>
                    Evento o cumpleaños
                    <select
                      value={editing.targetEventId || ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          targetEventId: e.target.value || null,
                        })
                      }
                    >
                      {sortedEventsForCountdown.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {isBirthdayEvent(ev) ? `Cumple · ${ev.title}` : ev.title} ({fmtS(ev.date)})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {countdownMode === 'date' && (
                  <div className="two">
                    <label>
                      Nombre
                      <input
                        value={editing.targetLabel || ''}
                        onChange={(e) =>
                          setEditing({ ...editing, targetLabel: e.target.value })
                        }
                        placeholder="Ej. Vacaciones"
                      />
                    </label>
                    <label>
                      Fecha
                      <input
                        type="date"
                        value={editing.targetDate || today()}
                        onChange={(e) =>
                          setEditing({ ...editing, targetDate: e.target.value })
                        }
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            <label className="ck" style={{ marginTop: 12 }}>
              <input
                type="checkbox"
                checked={editing.pinToHoy}
                onChange={(e) =>
                  setEditing({ ...editing, pinToHoy: e.target.checked })
                }
              />
              Mostrar este widget en mi pantalla «Hoy»
            </label>

            <div className="wg-sheet-foot">
              <button type="submit" className="btn">
                {isNewDraft ? 'Guardar widget' : 'Guardar cambios'}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={() => setEditing(null)}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
