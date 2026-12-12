import React from 'react';
import type {
  AppState,
  CalendarEvent,
  CineMusicaData,
  LaboresData,
  LibrosData,
  MomentosData,
  MundoSubApp,
  PaymentItem,
  WidgetConfig,
} from '../types/universe';
import { ADN, BOTANICAL_ILL, MUNDO_CARDS } from '../data/constants';
import { LaboresModule } from './LaboresModule';
import { LibrosModule } from './LibrosModule';
import { CineMusicaModule } from './CineMusicaModule';
import { MomentosModule } from './MomentosModule';
import { HabitosView } from './HabitosView';
import { MiAnoView } from './MiAnoView';
import { PagosView } from './PagosView';
import { WidgetsView } from './WidgetsView';
import type { PaymentDraft } from './Modals';
import type { VoiceNoteKind } from '../utils/voice';

interface MiMundoViewProps {
  state: AppState;
  openSubApp: MundoSubApp;
  year: number;
  labores: LaboresData;
  laboresLoaded: boolean;
  libros: LibrosData;
  librosLoaded: boolean;
  cineMusica: CineMusicaData;
  cineMusicaLoaded: boolean;
  momentos: MomentosData;
  momentosLoaded: boolean;
  onOpenSubApp: (sub: MundoSubApp) => void;
  onSaveLabores: (next: LaboresData) => void;
  onSaveLibros: (next: LibrosData) => void;
  onSaveCineMusica: (next: CineMusicaData) => void;
  onSaveMomentos: (next: MomentosData) => void;
  onChangeYear: (year: number) => void;
  onOpenMonthlyReflection: (ym: string) => void;
  onOpenBalance: (ws: string) => void;
  onNewHabit: () => void;
  onTapHabit: (id: string) => void;
  onToggleHabitDate: (id: string, dateStr: string) => void;
  onSetHabitFreqStep: (id: string, step: number) => void;
  onOpenHabitDetail: (id: string) => void;
  onRestoreHabit: (id: string) => void;
  onOpenNewPago: (prefill?: Partial<PaymentDraft>) => void;
  onQuickAddPago: (draft: PaymentDraft) => void;
  onEditPago: (p: PaymentItem) => void;
  onMarkPagoPaid: (id: string) => void;
  onUndoPagoPaid: (id: string) => void;
  onOpenVoice?: (kind?: VoiceNoteKind) => void;
  onVoiceError?: (msg: string) => void;
  widgetEditId?: string | null;
  onSaveWidget: (w: WidgetConfig) => void;
  onDeleteWidget: (id: string) => void;
  onMoveWidget: (id: string, dir: -1 | 1) => void;
  onTogglePinHoy: (id: string) => void;
  onOpenCalendarDate: (dateStr: string) => void;
  onOpenEvent: (ev: CalendarEvent, dateStr: string) => void;
  onToggleTask: (id: string) => void;
  onOpenStandaloneWidget: (id: string) => void;
  onToast: (msg: string) => void;
  onAsk: (msg: string, fn: () => void, ok?: string) => void;
}

export const MiMundoView: React.FC<MiMundoViewProps> = ({
  state,
  openSubApp,
  year,
  labores,
  laboresLoaded,
  libros,
  librosLoaded,
  cineMusica,
  cineMusicaLoaded,
  momentos,
  momentosLoaded,
  onOpenSubApp,
  onSaveLabores,
  onSaveLibros,
  onSaveCineMusica,
  onSaveMomentos,
  onChangeYear,
  onOpenMonthlyReflection,
  onOpenBalance,
  onNewHabit,
  onTapHabit,
  onToggleHabitDate,
  onSetHabitFreqStep,
  onOpenHabitDetail,
  onRestoreHabit,
  onOpenNewPago,
  onQuickAddPago,
  onEditPago,
  onMarkPagoPaid,
  onUndoPagoPaid,
  onOpenVoice,
  onVoiceError,
  widgetEditId,
  onSaveWidget,
  onDeleteWidget,
  onMoveWidget,
  onTogglePinHoy,
  onOpenCalendarDate,
  onOpenEvent,
  onToggleTask,
  onOpenStandaloneWidget,
  onToast,
  onAsk,
}) => {
  if (openSubApp === 'habitos') {
    return (
      <div className="s-crecer">
        <button type="button" className="lnk" onClick={() => onOpenSubApp(null)}>
          ‹ Mi mundo
        </button>
        <HabitosView
          state={state}
          onNewHabit={onNewHabit}
          onTapHabit={onTapHabit}
          onToggleHabitDate={onToggleHabitDate}
          onSetHabitFreqStep={onSetHabitFreqStep}
          onOpenHabitDetail={onOpenHabitDetail}
          onRestoreHabit={onRestoreHabit}
        />
      </div>
    );
  }

  if (openSubApp === 'pagos') {
    return (
      <>
        <button type="button" className="lnk" onClick={() => onOpenSubApp(null)}>
          ‹ Mi mundo
        </button>
        <PagosView
          state={state}
          onOpenNewPago={onOpenNewPago}
          onQuickAddPago={onQuickAddPago}
          onEditPago={onEditPago}
          onMarkPaid={onMarkPagoPaid}
          onUndoPaid={onUndoPagoPaid}
          onOpenVoice={onOpenVoice}
          onVoiceError={onVoiceError}
        />
      </>
    );
  }

  if (openSubApp === 'widgets') {
    return (
      <>
        <button type="button" className="lnk" onClick={() => onOpenSubApp(null)}>
          ‹ Mi mundo
        </button>
        <WidgetsView
          state={state}
          onSaveWidget={onSaveWidget}
          onDeleteWidget={onDeleteWidget}
          onMoveWidget={onMoveWidget}
          onTogglePinHoy={onTogglePinHoy}
          onOpenCalendarDate={onOpenCalendarDate}
          onOpenEvent={onOpenEvent}
          onOpenPago={onEditPago}
          onToggleTask={onToggleTask}
          onTapHabit={onTapHabit}
          onOpenStandalone={onOpenStandaloneWidget}
          onToast={onToast}
          onAsk={onAsk}
          initialEditingId={widgetEditId}
        />
      </>
    );
  }

  if (openSubApp === 'libros') {
    return (
      <>
        <button type="button" className="lnk" onClick={() => onOpenSubApp(null)}>
          ‹ Mi mundo
        </button>
        <LibrosModule data={libros} loaded={librosLoaded} onSave={onSaveLibros} showTitle />
      </>
    );
  }

  if (openSubApp === 'proyectos') {
    return (
      <>
        <button type="button" className="lnk" onClick={() => onOpenSubApp(null)}>
          ‹ Mi mundo
        </button>
        <LaboresModule data={labores} loaded={laboresLoaded} onSave={onSaveLabores} showTitle />
      </>
    );
  }

  if (openSubApp === 'cine') {
    return (
      <>
        <button type="button" className="lnk" onClick={() => onOpenSubApp(null)}>
          ‹ Mi mundo
        </button>
        <CineMusicaModule
          data={cineMusica}
          loaded={cineMusicaLoaded}
          onSave={onSaveCineMusica}
          showTitle
        />
      </>
    );
  }

  if (openSubApp === 'momentos') {
    return (
      <>
        <button type="button" className="lnk" onClick={() => onOpenSubApp(null)}>
          ‹ Mi mundo
        </button>
        <MomentosModule
          data={momentos}
          loaded={momentosLoaded}
          onSave={onSaveMomentos}
          showTitle
        />
      </>
    );
  }

  if (openSubApp === 'anio') {
    return (
      <>
        <button type="button" className="lnk" onClick={() => onOpenSubApp(null)}>
          ‹ Mi mundo
        </button>
        <MiAnoView
          state={state}
          year={year}
          labores={labores}
          libros={libros}
          cineMusica={cineMusica}
          momentos={momentos}
          onPrevYear={() => onChangeYear(year - 1)}
          onNextYear={() => onChangeYear(year + 1)}
          onOpenMonthlyReflection={onOpenMonthlyReflection}
          onOpenBalance={onOpenBalance}
        />
      </>
    );
  }

  return (
    <>
      <div className="head">
        <h1>Mi mundo</h1>
        <p className="sub">Todo lo que te hace feliz, en un solo lugar</p>
      </div>
      <div className="mw">
        {MUNDO_CARDS.map((m) => {
          const inner = (
            <>
              <div
                className="mwi"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: BOTANICAL_ILL[m.ill]() }}
              />
              <span
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: ADN[m.ornament](m.color) }}
              />
              <h2>{m.title}</h2>
              <p>{m.desc}</p>
              <span className={`rb${m.live ? ' on' : ''}`}>
                {m.live ? 'Abrir' : 'Próximamente'}
              </span>
            </>
          );

          if (m.live) {
            return (
              <button
                type="button"
                key={m.id}
                className="card mc"
                onClick={() => onOpenSubApp(m.id as MundoSubApp)}
              >
                {inner}
              </button>
            );
          }

          return (
            <div
              key={m.id}
              className="card mc soon"
              role="group"
              aria-label={`${m.title}, próximamente`}
            >
              {inner}
            </div>
          );
        })}
      </div>
    </>
  );
};
