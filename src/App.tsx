/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
  AppState,
  CalViewMode,
  CalendarEvent,
  CineMusicaData,
  CycleConfig,
  LaboresData,
  LibrosData,
  MainTab,
  MomentosData,
  MundoSubApp,
  PaymentItem,
  PeriodIntensity,
  TarotCard,
  ThemeMode,
  WidgetConfig,
  YoSubTab,
} from './types/universe';
import {
  CAKE_SVG,
  CALENDAR_DIAL_SVG,
  NAV_ICONS,
  NAV_NAMES,
  NAV_ORDER,
  RECEIPT_SVG,
  SEC_COLORS,
} from './data/constants';
import {
  createEmptyCineMusica,
  createEmptyLabores,
  createEmptyLibros,
  createEmptyMomentos,
  universeRepository,
} from './services/storage';
import { addDays, avg, capName, dayDiff, fmtS, iso, today, uid } from './utils/dates';
import { cycleSummary } from './utils/cycle';
import { hFreq, logN, setHabitFrequencyDot, tapHabitLog, toggleHabitDateLog } from './utils/habits';
import { markPaymentPaid, undoLastPayment } from './utils/payments';
import { createTaskItem } from './utils/tasks';
import { saveJsonFile } from './utils/images';
import type { ParsedVoiceNote, VoiceNoteKind } from './utils/voice';
import { exportWidgetAsPng } from './utils/widgets';
import { HoyView } from './components/HoyView';
import { CartaDelDiaView } from './components/CartaDelDiaView';
import { CalendarioView } from './components/CalendarioView';
import { MiYoView } from './components/MiYoView';
import { MiMundoView } from './components/MiMundoView';
import { Modals, type EventDraft, type ModalState, type PaymentDraft } from './components/Modals';
import { WidgetCard } from './components/WidgetCard';

function cleanEventEntry(id: string, draft: EventDraft): CalendarEvent {
  const entry: CalendarEvent = {
    id,
    title: draft.title.trim(),
    date: draft.date,
    allDay: Boolean(draft.allDay),
    start: draft.start || '09:00',
    dur: Math.max(15, draft.dur || 60),
    c: draft.c || 'acc',
    loc: (draft.loc || '').trim(),
    notes: (draft.notes || '').trim(),
    rep: draft.rep || 'none',
    rem: draft.rem || '',
    kind: draft.kind === 'cumple' ? 'cumple' : 'evento',
    birthYear: draft.kind === 'cumple' ? (draft.birthYear ?? null) : null,
  };
  if (draft.endDate && draft.endDate > draft.date) entry.endDate = draft.endDate;
  if (draft.rep === 'custom' && draft.repRule) entry.repRule = draft.repRule;
  if (draft.exDates && draft.exDates.length > 0) entry.exDates = draft.exDates;
  if (draft.rems && draft.rems.length > 0) entry.rems = draft.rems;
  if (draft.guests && draft.guests.trim()) entry.guests = draft.guests.trim();
  if (draft.url && draft.url.trim()) entry.url = draft.url.trim();
  if (draft.busy === 'free') entry.busy = 'free';
  return entry;
}

const TAREA_ICON_SVG =
  '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>';

const MIC_ICON_SVG =
  '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v4M9 21h6"/>';

export default function App() {
  const [toastMsg, setToastMsg] = useState('');
  const [toastOn, setToastOn] = useState(false);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setToastOn(true);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToastOn(false);
    }, 2400);
  }, []);

  const [state, setState] = useState<AppState>(() => universeRepository.loadState());
  const [labores, setLabores] = useState<LaboresData>(() => createEmptyLabores());
  const [laboresLoaded, setLaboresLoaded] = useState(false);
  const [libros, setLibros] = useState<LibrosData>(() => createEmptyLibros());
  const [librosLoaded, setLibrosLoaded] = useState(false);
  const [cineMusica, setCineMusica] = useState<CineMusicaData>(() => createEmptyCineMusica());
  const [cineMusicaLoaded, setCineMusicaLoaded] = useState(false);
  const [momentos, setMomentos] = useState<MomentosData>(() => createEmptyMomentos());
  const [momentosLoaded, setMomentosLoaded] = useState(false);

  const [tab, setTab] = useState<MainTab>('hoy');
  const [hoyCartaOpen, setHoyCartaOpen] = useState(false);
  const [calView, setCalView] = useState<CalViewMode>('mes');
  const [calDate, setCalDate] = useState<string>(() => today());
  const [yoSub, setYoSub] = useState<YoSubTab>('bien');
  const [mundoSub, setMundoSub] = useState<MundoSubApp>(null);
  const [widgetEditId, setWidgetEditId] = useState<string | null>(null);
  const [standaloneWidgetId, setStandaloneWidgetId] = useState<string | null>(() => {
    try {
      return new URLSearchParams(window.location.search).get('widget');
    } catch {
      return null;
    }
  });
  const [yearView, setYearView] = useState<number>(() => new Date().getFullYear());
  const [fabOpen, setFabOpen] = useState(false);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [navCompact, setNavCompact] = useState(false);

  const appRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  // Sync theme to <html data-theme="...">
  useEffect(() => {
    const r = document.documentElement;
    if (state.theme === 'light' || state.theme === 'dark') {
      r.dataset.theme = state.theme;
    } else {
      delete r.dataset.theme;
    }
  }, [state.theme]);

  // Persist main state locally (or to configured repository)
  useEffect(() => {
    universeRepository.saveState(state, () => {
      showToast(
        'No he podido guardar: el navegador se ha quedado sin espacio. Prueba con menos imágenes.'
      );
    });
  }, [state, showToast]);

  // Sync cross-tab updates (keeps standalone ?widget=<id> windows live)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key !== 'mi-universo-v1') return;
      setState(universeRepository.loadState());
    };
    const onPopState = () => {
      try {
        setStandaloneWidgetId(new URLSearchParams(window.location.search).get('widget'));
      } catch {
        setStandaloneWidgetId(null);
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const storeDirtyRef = useRef({
    labores: false,
    libros: false,
    cineMusica: false,
    momentos: false,
  });

  // Load Labores, Libros, Cine/Música & Momentos stores on startup
  useEffect(() => {
    let active = true;
    universeRepository.laboresStore
      .load()
      .then((d) => {
        if (!active || storeDirtyRef.current.labores) return;
        setLabores(d);
        setLaboresLoaded(true);
      })
      .catch(() => {
        if (active) setLaboresLoaded(true);
      });
    universeRepository.librosStore
      .load()
      .then((d) => {
        if (!active || storeDirtyRef.current.libros) return;
        setLibros(d);
        setLibrosLoaded(true);
      })
      .catch(() => {
        if (active) setLibrosLoaded(true);
      });
    universeRepository.cineMusicaStore
      .load()
      .then((d) => {
        if (!active || storeDirtyRef.current.cineMusica) return;
        setCineMusica(d);
        setCineMusicaLoaded(true);
      })
      .catch(() => {
        if (active) setCineMusicaLoaded(true);
      });
    universeRepository.momentosStore
      .load()
      .then((d) => {
        if (!active || storeDirtyRef.current.momentos) return;
        setMomentos(d);
        setMomentosLoaded(true);
      })
      .catch(() => {
        if (active) setMomentosLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveLabores = useCallback(
    (next: LaboresData) => {
      storeDirtyRef.current.labores = true;
      setLabores(next);
      setLaboresLoaded(true);
      universeRepository.laboresStore.save(next).catch(() => {
        showToast('No he podido guardar en el navegador. Prueba con imágenes más ligeras.');
      });
    },
    [showToast]
  );

  const handleSaveLibros = useCallback(
    (next: LibrosData) => {
      storeDirtyRef.current.libros = true;
      setLibros(next);
      setLibrosLoaded(true);
      universeRepository.librosStore.save(next).catch(() => {
        showToast('No he podido guardar los libros en este navegador.');
      });
    },
    [showToast]
  );

  const handleSaveCineMusica = useCallback(
    (next: CineMusicaData) => {
      storeDirtyRef.current.cineMusica = true;
      setCineMusica(next);
      setCineMusicaLoaded(true);
      universeRepository.cineMusicaStore.save(next).catch(() => {
        showToast('No he podido guardar en este navegador.');
      });
    },
    [showToast]
  );

  const handleSaveMomentos = useCallback(
    (next: MomentosData) => {
      storeDirtyRef.current.momentos = true;
      setMomentos(next);
      setMomentosLoaded(true);
      universeRepository.momentosStore.save(next).catch(() => {
        showToast('No he podido guardar en este navegador.');
      });
    },
    [showToast]
  );

  // Cycle reminder check
  const checkCycleNotify = useCallback(
    (curState: AppState) => {
      const c = curState.cycle;
      if (!c.on || (!c.remind && !c.remindOv)) return;
      const t = today();
      const sm = cycleSummary(t, curState);
      if (!sm || !sm.nxt) return;
      let msg = '';
      let key = '';
      if (c.remind && sm.toNext === 2) {
        msg = 'Tu periodo estimado llega en 2 días';
        key = `${t}p`;
      } else if (c.remindOv && sm.toOv === 0) {
        msg = 'Hoy es tu día estimado de ovulación';
        key = `${t}o`;
      }
      if (msg && c.notified !== key) {
        setState((prev) => ({
          ...prev,
          cycle: { ...prev.cycle, notified: key },
        }));
        showToast(msg);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const id = window.setTimeout(() => checkCycleNotify(state), 400);
    return () => window.clearTimeout(id);
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (!document.hidden) {
        window.setTimeout(() => checkCycleNotify(state), 200);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [checkCycleNotify, state]);

  // Responsive nav & Hoy vertical fit (matches fitNav & fillHoy)
  const updateLayoutMetrics = useCallback(() => {
    const nav = navRef.current;
    if (nav) {
      nav.classList.remove('cmp');
      let over = false;
      nav.querySelectorAll('button span').forEach((x) => {
        if (x.scrollWidth > x.clientWidth + 1) over = true;
      });
      setNavCompact(over);
      if (over) nav.classList.add('cmp');
      if (nav.offsetHeight) {
        document.documentElement.style.setProperty('--navh', `${nav.offsetHeight}px`);
      }
    }
  }, []);

  useLayoutEffect(() => {
    updateLayoutMetrics();
  }, [updateLayoutMetrics, state, modal, mundoSub, hoyCartaOpen]);

  useEffect(() => {
    const onResize = () => updateLayoutMetrics();
    window.addEventListener('resize', onResize);
    window.addEventListener('load', onResize);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(onResize).catch(() => {});
    }
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onResize);
    };
  }, [updateLayoutMetrics]);

  // Escape closes modal or quick-capture dial
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (modal || fabOpen)) {
        setModal(null);
        setFabOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [modal, fabOpen]);

  const askConfirm = useCallback((msg: string, fn: () => void, ok?: string) => {
    setModal({ k: 'ask', msg, fn, ok });
  }, []);

  const handleSelectTab = (nextTab: MainTab) => {
    if (nextTab === tab && tab === 'mundo') {
      setMundoSub(null);
    }
    setHoyCartaOpen(false);
    setTab(nextTab);
    setFabOpen(false);
    window.scrollTo(0, 0);
  };

  // Tarot draw
  const handleDrawCard = (card: TarotCard, inv: boolean, date: string) => {
    setState((prev) => {
      const entry = { fecha: date, id: card.id, inv };
      const nextCartas = [...prev.cartas, entry];
      return {
        ...prev,
        carta: entry,
        cartas: nextCartas.length > 365 ? nextCartas.slice(-365) : nextCartas,
      };
    });
  };

  // Calendar helpers
  const handleShiftPeriod = (dir: -1 | 1) => {
    const d = calDate;
    if (calView === 'dia') {
      setCalDate(addDays(d, dir));
    } else if (calView === 'semana') {
      setCalDate(addDays(d, 7 * dir));
    } else {
      const o = new Date(d + 'T12:00:00');
      const t = new Date(o.getFullYear(), o.getMonth() + dir, 1, 12);
      const n = new Date();
      setCalDate(
        t.getFullYear() === n.getFullYear() && t.getMonth() === n.getMonth() ? today() : iso(t)
      );
    }
  };

  // Backup handlers
  const handleExportBackup = () => {
    Promise.all([
      universeRepository.laboresStore.load(),
      universeRepository.librosStore.load(),
      universeRepository.cineMusicaStore.load(),
      universeRepository.momentosStore.load(),
    ])
      .then(([lab, lib, cym, mom]) => {
        const txt = universeRepository.exportBackup(state, lab, lib, cym, mom);
        return saveJsonFile(`mi-universo-copia-${today()}.json`, txt);
      })
      .then((res) => {
        showToast(
          res === 'ok'
            ? 'Copia guardada'
            : res === 'declined'
              ? 'Copia cancelada'
              : 'No se pudo guardar la copia'
        );
      })
      .catch(() => showToast('No se pudo guardar la copia'));
  };

  const handleVerifyBackup = () => {
    Promise.all([
      universeRepository.laboresStore.load(),
      universeRepository.librosStore.load(),
      universeRepository.cineMusicaStore.load(),
      universeRepository.momentosStore.load(),
    ])
      .then(([lab, lib, cym, mom]) => {
        const ok = universeRepository.verifyBackup(state, lab, lib, cym, mom);
        showToast(
          ok
            ? 'Comprobado: exportar e importar devuelve exactamente lo mismo'
            : 'La comprobación ha fallado'
        );
      })
      .catch(() => showToast('La comprobación ha fallado'));
  };

  const handleImportBackupFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = universeRepository.parseBackup(String(reader.result));
        askConfirm(
          'Se reemplazarán todos tus datos actuales por los de la copia. ¿Continuar?',
          () => {
            setState(parsed.data);
            if (parsed.labores) handleSaveLabores(parsed.labores);
            if (parsed.libros) handleSaveLibros(parsed.libros);
            if (parsed.cineMusica) handleSaveCineMusica(parsed.cineMusica);
            if (parsed.momentos) handleSaveMomentos(parsed.momentos);
            showToast('Copia importada');
          },
          'Importar'
        );
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'El archivo no es válido');
      }
    };
    reader.readAsText(file);
  };

  const hideFab = Boolean(
    standaloneWidgetId ||
      modal ||
      (tab === 'hoy' && hoyCartaOpen) ||
      (tab === 'mundo' &&
        (mundoSub === 'proyectos' ||
          mundoSub === 'libros' ||
          mundoSub === 'cine' ||
          mundoSub === 'momentos' ||
          mundoSub === 'pagos' ||
          mundoSub === 'widgets'))
  );

  const parseAmountText = (raw: string): number | null => {
    const clean = raw.trim().replace(',', '.');
    if (!clean) return null;
    const val = Number(clean);
    return Number.isFinite(val) && val >= 0 ? Math.round(val * 100) / 100 : null;
  };

  const buildPaymentItem = (
    id: string,
    draft: PaymentDraft,
    prevItem?: PaymentItem
  ): PaymentItem => {
    const dueDate = draft.dueDate || today();
    const dayOfMonth = Math.max(
      1,
      Math.min(31, Number(draft.dayOfMonth) || Number(dueDate.slice(8, 10)) || 1)
    );
    return {
      id,
      title: draft.title.trim(),
      amount: parseAmountText(draft.amountText),
      dueDate,
      freq: draft.freq,
      dayOfMonth: draft.freq === 'once' ? undefined : dayOfMonth,
      cat: draft.cat,
      autopay: draft.autopay,
      done: prevItem?.freq === draft.freq ? prevItem.done : false,
      paidAt: prevItem?.freq === draft.freq ? prevItem.paidAt : null,
      history: prevItem?.history,
      showInCal: draft.showInCal,
      notes: draft.notes.trim(),
      createdAt: prevItem?.createdAt || new Date().toISOString(),
    };
  };

  const openNewPagoModal = (prefill?: Partial<PaymentDraft>) => {
    const d = prefill?.dueDate || today();
    setModal({
      k: 'pago',
      id: null,
      e: {
        title: prefill?.title || '',
        amountText: prefill?.amountText || '',
        dueDate: d,
        freq: prefill?.freq || 'monthly',
        dayOfMonth: prefill?.dayOfMonth || Number(d.slice(8, 10)) || 1,
        cat: prefill?.cat || 'casa',
        autopay: prefill?.autopay ?? false,
        showInCal: prefill?.showInCal ?? true,
        notes: prefill?.notes || '',
      },
    });
  };

  const openEditPagoModal = (p: PaymentItem) => {
    setModal({
      k: 'pago',
      id: p.id,
      e: {
        title: p.title,
        amountText: p.amount != null ? String(p.amount) : '',
        dueDate: p.dueDate,
        freq: p.freq,
        dayOfMonth: p.dayOfMonth || Number(p.dueDate.slice(8, 10)) || 1,
        cat: p.cat,
        autopay: Boolean(p.autopay),
        showInCal: p.showInCal !== false,
        notes: p.notes || '',
      },
    });
  };

  const handleSavePago = (id: string | null, draft: PaymentDraft) => {
    setState((prev) => {
      const list = prev.payments || [];
      if (id) {
        return {
          ...prev,
          payments: list.map((x) => (x.id === id ? buildPaymentItem(id, draft, x) : x)),
        };
      }
      const created = buildPaymentItem(uid(), draft);
      return { ...prev, payments: [...list, created] };
    });
    setModal(null);
    showToast('Pago guardado');
  };

  const handleMarkPagoPaid = (id: string) => {
    const cur = (state.payments || []).find((x) => x.id === id);
    if (!cur) return;
    const updated = markPaymentPaid(cur, today());
    setState((prev) => ({
      ...prev,
      payments: (prev.payments || []).map((x) => (x.id === id ? updated : x)),
    }));
    showToast(
      cur.freq === 'once'
        ? 'Pago marcado'
        : `Pagado · próximo el ${fmtS(updated.dueDate)}`
    );
  };

  const handleUndoPagoPaid = (id: string) => {
    setState((prev) => ({
      ...prev,
      payments: (prev.payments || []).map((x) => (x.id === id ? undoLastPayment(x) : x)),
    }));
    showToast('Pago devuelto a pendiente');
  };

  const handleDeletePago = (id: string) => {
    setState((prev) => ({
      ...prev,
      payments: (prev.payments || []).filter((x) => x.id !== id),
    }));
    showToast('Pago borrado');
  };

  const openVoiceSheet = (defaultKind?: VoiceNoteKind, defaultDate?: string) => {
    setFabOpen(false);
    setModal({
      k: 'voz',
      defaultKind,
      defaultDate: defaultDate || (tab === 'calendario' ? calDate : today()),
    });
  };

  const handleSaveWidget = (w: WidgetConfig) => {
    setState((prev) => {
      const list = prev.widgets || [];
      const exists = list.some((x) => x.id === w.id);
      return {
        ...prev,
        widgets: exists ? list.map((x) => (x.id === w.id ? w : x)) : [...list, w],
      };
    });
  };

  const handleDeleteWidget = (id: string) => {
    setState((prev) => ({
      ...prev,
      widgets: (prev.widgets || []).filter((x) => x.id !== id),
    }));
  };

  const handleMoveWidget = (id: string, dir: -1 | 1) => {
    setState((prev) => {
      const list = [...(prev.widgets || [])];
      const idx = list.findIndex((x) => x.id === id);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return prev;
      const [item] = list.splice(idx, 1);
      list.splice(nextIdx, 0, item);
      return { ...prev, widgets: list };
    });
  };

  const handleTogglePinHoy = (id: string) => {
    setState((prev) => ({
      ...prev,
      widgets: (prev.widgets || []).map((x) =>
        x.id === id ? { ...x, pinToHoy: !x.pinToHoy } : x
      ),
    }));
  };

  const handleOpenStandaloneWidget = (id: string) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('widget', id);
      window.history.pushState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
    setStandaloneWidgetId(id);
    window.scrollTo(0, 0);
  };

  const handleExitStandaloneWidget = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('widget');
      window.history.pushState({}, '', url.toString());
    } catch {
      // ignore history errors
    }
    setStandaloneWidgetId(null);
    window.scrollTo(0, 0);
  };

  const handleOpenWidgetsStudio = (editId?: string) => {
    handleExitStandaloneWidget();
    setWidgetEditId(editId || null);
    setTab('mundo');
    setMundoSub('widgets');
    setFabOpen(false);
    window.scrollTo(0, 0);
  };

  const handleOpenCalendarDate = (dateStr: string) => {
    handleExitStandaloneWidget();
    setCalDate(dateStr);
    setTab('calendario');
    setFabOpen(false);
    window.scrollTo(0, 0);
  };

  const handleSaveVoiceNote = (note: ParsedVoiceNote) => {
    const cleanTitle = note.title.trim();
    if (!cleanTitle) return;

    if (note.kind === 'gratitud') {
      setState((prev) => ({
        ...prev,
        grat: [{ id: uid(), date: today(), text: cleanTitle }, ...prev.grat],
      }));
      setModal(null);
      showToast('Gratitud guardada');
      return;
    }

    if (note.kind === 'pago') {
      const draft: PaymentDraft = {
        title: cleanTitle,
        amountText: note.amountText,
        dueDate: note.date || today(),
        freq: note.freq,
        dayOfMonth: note.dayOfMonth || Number((note.date || today()).slice(8, 10)) || 1,
        cat: note.cat,
        autopay: false,
        showInCal: true,
        notes: note.notes || '',
      };
      const created = buildPaymentItem(uid(), draft);
      setState((prev) => ({ ...prev, payments: [...(prev.payments || []), created] }));
      setModal(null);
      showToast('Pago guardado');
      return;
    }

    if (note.kind === 'cumple') {
      const entry = cleanEventEntry(uid(), {
        title: cleanTitle,
        date: note.date || today(),
        allDay: true,
        start: '09:00',
        dur: 60,
        c: 'rose',
        loc: '',
        notes: note.notes || '',
        rep: 'yearly',
        rem: '1440',
        rems: ['1440'],
        kind: 'cumple',
        birthYear: note.birthYear,
      });
      setState((prev) => ({ ...prev, events: [...prev.events, entry] }));
      setModal(null);
      showToast('Cumpleaños guardado');
      return;
    }

    if (note.kind === 'evento') {
      const targetDate = note.date || today();
      const entry = cleanEventEntry(uid(), {
        title: cleanTitle,
        date: targetDate,
        allDay: note.allDay,
        start: note.start || '09:00',
        dur: note.dur || 60,
        c: 'acc',
        loc: '',
        notes: note.notes || '',
        rep: 'none',
        rem: '30',
        rems: ['30'],
        kind: 'evento',
        birthYear: null,
      });
      setState((prev) => ({ ...prev, events: [...prev.events, entry] }));
      setCalDate(targetDate);
      setModal(null);
      showToast('Evento guardado');
      return;
    }

    setState((prev) => ({
      ...prev,
      tasks: [
        ...prev.tasks,
        createTaskItem(cleanTitle, note.date || null, {
          time: note.allDay ? null : note.start || null,
          notes: note.notes || '',
        }),
      ],
    }));
    setModal(null);
    showToast('Tarea guardada');
  };

  const standaloneWidget = standaloneWidgetId
    ? (state.widgets || []).find((w) => w.id === standaloneWidgetId) || null
    : null;

  return (
    <>
      {standaloneWidgetId ? (
        <main className="wg-solo-page">
          <div className="wg-solo-bar">
            <button type="button" className="lnk" onClick={handleExitStandaloneWidget}>
              ‹ Abrir Mi Universo
            </button>
            {standaloneWidget && (
              <div className="wg-solo-acts">
                <button
                  type="button"
                  className="lnk"
                  onClick={() => handleOpenWidgetsStudio(standaloneWidget.id)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="lnk"
                  onClick={() => {
                    exportWidgetAsPng(standaloneWidget, state, today()).then((ok) =>
                      showToast(ok ? 'Imagen del widget descargada' : 'No se pudo generar la imagen')
                    );
                  }}
                >
                  Guardar PNG
                </button>
              </div>
            )}
          </div>
          <div className="wg-solo-stage">
            {standaloneWidget ? (
              <WidgetCard
                widget={standaloneWidget}
                state={state}
                onOpenCalendarDate={handleOpenCalendarDate}
                onOpenEvent={(ev, occDate) => setModal({ k: 'evd', ev, occDate })}
                onOpenPago={openEditPagoModal}
                onToggleTask={(id) =>
                  setState((prev) => ({
                    ...prev,
                    tasks: prev.tasks.map((t) =>
                      t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? today() : null } : t
                    ),
                  }))
                }
                onTapHabit={(id) =>
                  setState((prev) => ({
                    ...prev,
                    habits: prev.habits.map((h) => (h.id === id ? tapHabitLog(h) : h)),
                  }))
                }
              />
            ) : (
              <div className="card" style={{ textAlign: 'center', padding: 26 }}>
                <p className="empty">Este widget ya no existe o fue borrado en este navegador.</p>
                <button
                  type="button"
                  className="btn"
                  style={{ marginTop: 12 }}
                  onClick={() => handleOpenWidgetsStudio()}
                >
                  Crear un widget
                </button>
              </div>
            )}
          </div>
        </main>
      ) : (
        <main id="app" ref={appRef} className={`wrap s-${tab}`}>
        {tab === 'hoy' &&
          (hoyCartaOpen ? (
            <CartaDelDiaView
              state={state}
              onDrawCard={handleDrawCard}
              onToggleCartasInv={() =>
                setState((prev) => ({ ...prev, cartasInv: !prev.cartasInv }))
              }
              onBack={() => {
                setHoyCartaOpen(false);
                window.scrollTo(0, 0);
              }}
            />
          ) : (
            <HoyView
              state={state}
              onOpenCarta={() => {
                setHoyCartaOpen(true);
                window.scrollTo(0, 0);
              }}
              onOpenSettings={() => setModal({ k: 'set' })}
              onTapHabit={(id) =>
                setState((prev) => ({
                  ...prev,
                  habits: prev.habits.map((h) => (h.id === id ? tapHabitLog(h) : h)),
                }))
              }
              onGoHabits={() => {
                setTab('mundo');
                setMundoSub('habitos');
                setFabOpen(false);
                window.scrollTo(0, 0);
              }}
              onToggleTask={(id) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) =>
                    t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? today() : null } : t
                  ),
                }))
              }
              onQuickAddTask={(title, date) =>
                setState((prev) => ({
                  ...prev,
                  tasks: [...prev.tasks, createTaskItem(title, date)],
                }))
              }
              onOpenEditEvent={(ev, occDate) =>
                setModal({ k: 'evd', ev, occDate: occDate || today() })
              }
              onOpenPago={openEditPagoModal}
              onSetMood={(date, m) =>
                setState((prev) => ({
                  ...prev,
                  mood: { ...prev.mood, [date]: { ...(prev.mood[date] || {}), m } },
                }))
              }
              onSetEnergy={(date, e) =>
                setState((prev) => ({
                  ...prev,
                  mood: { ...prev.mood, [date]: { ...(prev.mood[date] || {}), e } },
                }))
              }
              onAnswerQuestion={(date, qIdx, optIdx) =>
                setState((prev) => ({
                  ...prev,
                  qa: { ...prev.qa, [date]: { q: qIdx, a: optIdx, skipped: false } },
                }))
              }
              onResetQuestion={(date) =>
                setState((prev) => {
                  const nextQa = { ...prev.qa };
                  delete nextQa[date];
                  return { ...prev, qa: nextQa };
                })
              }
              onAddGratitude={(text) => {
                setState((prev) => ({
                  ...prev,
                  grat: [{ id: uid(), date: today(), text }, ...prev.grat],
                }));
                showToast('Gratitud guardada');
              }}
              onOpenVoice={(kind) => openVoiceSheet(kind, today())}
              onVoiceError={showToast}
              onOpenWidgets={handleOpenWidgetsStudio}
              onOpenCalendarDate={handleOpenCalendarDate}
            />
          ))}

        {tab === 'calendario' && (
          <CalendarioView
            state={state}
            viewMode={calView}
            selectedDate={calDate}
            onChangeView={(v) => setCalView(v)}
            onSelectDate={(d) => setCalDate(d)}
            onShiftPeriod={handleShiftPeriod}
            onOpenNewEvent={() =>
              setModal({
                k: 'event',
                id: null,
                e: {
                  title: '',
                  date: calDate,
                  allDay: false,
                  start: '09:00',
                  dur: 60,
                  c: 'acc',
                  loc: '',
                  notes: '',
                  rep: 'none',
                  rem: '30',
                  rems: ['30'],
                  kind: 'evento',
                  birthYear: null,
                },
              })
            }
            onOpenNewEventAt={(date, start = '09:00', allDay = false, title = '') =>
              setModal({
                k: 'event',
                id: null,
                e: {
                  title,
                  date,
                  allDay,
                  start,
                  dur: 60,
                  c: 'acc',
                  loc: '',
                  notes: '',
                  rep: 'none',
                  rem: '30',
                  rems: ['30'],
                  kind: 'evento',
                  birthYear: null,
                },
              })
            }
            onOpenNewBirthday={() =>
              setModal({
                k: 'event',
                id: null,
                e: {
                  title: '',
                  date: calDate,
                  allDay: true,
                  start: '09:00',
                  dur: 60,
                  c: 'rose',
                  loc: '',
                  notes: '',
                  rep: 'yearly',
                  rem: '1440',
                  rems: ['1440'],
                  kind: 'cumple',
                  birthYear: null,
                },
              })
            }
            onOpenEditEvent={(ev) => setModal({ k: 'event', id: ev.id, e: { ...ev } })}
            onOpenEventDetail={(ev, occDate) => setModal({ k: 'evd', ev, occDate })}
            onQuickAddEvent={(draft) => {
              const entry = cleanEventEntry(uid(), draft);
              setState((prev) => ({ ...prev, events: [...prev.events, entry] }));
              showToast('Evento guardado');
            }}
            onToggleTask={(id) =>
              setState((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? today() : null } : t
                ),
              }))
            }
            onOpenNewTaskModal={() =>
              setModal({
                k: 'task',
                id: null,
                e: {
                  t: '',
                  date: today(),
                  time: null,
                  pri: 0,
                  notes: '',
                  subs: [],
                  done: false,
                },
              })
            }
            onOpenTaskModal={(task) =>
              setModal({
                k: 'task',
                id: task.id,
                e: {
                  t: task.t,
                  date: task.date,
                  time: task.time,
                  pri: task.pri,
                  notes: task.notes,
                  subs: task.subs.map((s) => ({ ...s })),
                  done: task.done,
                },
              })
            }
            onQuickAddTask={(title, date) =>
              setState((prev) => ({
                ...prev,
                tasks: [...prev.tasks, createTaskItem(title, date)],
              }))
            }
            onPostponeTask={(id) => {
              const d = today();
              setState((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === id
                    ? { ...t, date: addDays(t.date && t.date > d ? t.date : d, 1) }
                    : t
                ),
              }));
            }}
            onClearCompletedTasks={() =>
              askConfirm('¿Borrar todas las tareas completadas?', () =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.filter((x) => !x.done),
                }))
              )
            }
            onToggleSymptom={(dateStr, kind) =>
              setState((prev) => {
                const exists = prev.cycleSymptoms.some(
                  (x) => x.date === dateStr && x.kind === kind
                );
                return {
                  ...prev,
                  cycleSymptoms: exists
                    ? prev.cycleSymptoms.filter((x) => !(x.date === dateStr && x.kind === kind))
                    : [...prev.cycleSymptoms, { id: uid(), date: dateStr, kind }],
                };
              })
            }
            onStartPeriodToday={(dateStr) =>
              setState((prev) => {
                if (prev.cyclePeriods.some((p) => p.start === dateStr)) return prev;
                return {
                  ...prev,
                  cyclePeriods: [
                    ...prev.cyclePeriods,
                    {
                      id: uid(),
                      start: dateStr,
                      end: null,
                      intensity: 'media',
                      createdAt: new Date().toISOString(),
                    },
                  ],
                };
              })
            }
            onEndPeriodToday={(periodId, dateStr) =>
              setState((prev) => ({
                ...prev,
                cyclePeriods: prev.cyclePeriods.map((p) =>
                  p.id === periodId && dateStr >= p.start ? { ...p, end: dateStr } : p
                ),
              }))
            }
            onSetPeriodIntensity={(periodId, intensity: PeriodIntensity) =>
              setState((prev) => ({
                ...prev,
                cyclePeriods: prev.cyclePeriods.map((p) =>
                  p.id === periodId ? { ...p, intensity } : p
                ),
              }))
            }
            onOpenEditPeriod={(p) =>
              setModal({
                k: 'per',
                id: p.id,
                e: { start: p.start, end: p.end, intensity: p.intensity || 'media' },
              })
            }
            onOpenPago={openEditPagoModal}
            onOpenVoice={(kind, date) => openVoiceSheet(kind, date || calDate)}
            onVoiceError={showToast}
            onOpenWidgets={() => handleOpenWidgetsStudio()}
          />
        )}

        {tab === 'yo' && (
          <MiYoView
            state={state}
            subTab={yoSub}
            onChangeSubTab={setYoSub}
            onAnswerQuestion={(date, qIdx, optIdx) =>
              setState((prev) => ({
                ...prev,
                qa: { ...prev.qa, [date]: { q: qIdx, a: optIdx, skipped: false } },
              }))
            }
            onResetQuestion={(date) =>
              setState((prev) => {
                const nextQa = { ...prev.qa };
                delete nextQa[date];
                return { ...prev, qa: nextQa };
              })
            }
            onSetCierre={(date, patch) =>
              setState((prev) => {
                const cur = { ...(prev.cierre?.[date] || {}), ...patch };
                if (cur.sueno === undefined) delete cur.sueno;
                if (cur.cumplido === undefined) delete cur.cumplido;
                if (cur.bueno === undefined) delete cur.bueno;
                const nextCierre = { ...(prev.cierre || {}) };
                if (Object.keys(cur).length > 0) nextCierre[date] = cur;
                else delete nextCierre[date];
                return { ...prev, cierre: nextCierre };
              })
            }
            onOpenBalance={(ws) => setModal({ k: 'bal', ws })}
            onBreathComplete={(date) =>
              setState((prev) => ({
                ...prev,
                breaths: [...prev.breaths, date],
              }))
            }
            onOpenSettings={() => setModal({ k: 'set' })}
            onOpenNewPeriod={() =>
              setModal({
                k: 'per',
                id: null,
                e: { start: today(), end: null, intensity: 'media' },
              })
            }
            onOpenEditPeriod={(p) =>
              setModal({
                k: 'per',
                id: p.id,
                e: { start: p.start, end: p.end, intensity: p.intensity || 'media' },
              })
            }
            onStartPeriodToday={(dateStr) => {
              if (state.cyclePeriods.some((p) => p.start === dateStr)) {
                showToast('El periodo de hoy ya está marcado');
                return;
              }
              setState((prev) => ({
                ...prev,
                cyclePeriods: [
                  ...prev.cyclePeriods,
                  {
                    id: uid(),
                    start: dateStr,
                    end: null,
                    intensity: 'media',
                    createdAt: new Date().toISOString(),
                  },
                ],
              }));
              showToast('Inicio de periodo registrado');
            }}
            onEndPeriodToday={(periodId, dateStr) => {
              setState((prev) => ({
                ...prev,
                cyclePeriods: prev.cyclePeriods.map((p) =>
                  p.id === periodId && dateStr >= p.start ? { ...p, end: dateStr } : p
                ),
              }));
              showToast('Fin de periodo registrado');
            }}
            onGoCalendar={() => {
              setTab('calendario');
              setFabOpen(false);
              window.scrollTo(0, 0);
            }}
            onSaveIntent={(date, text) => {
              setState((prev) => {
                const nextIntent = { ...prev.intent };
                if (text) nextIntent[date] = text;
                else delete nextIntent[date];
                return { ...prev, intent: nextIntent };
              });
              showToast('Intención guardada');
            }}
            onAddAffirmation={(text) => {
              setState((prev) => ({
                ...prev,
                affirm: [...prev.affirm, { id: uid(), text }],
              }));
              showToast('Frase añadida');
            }}
            onSetAffirmHoy={(id) => {
              setState((prev) => ({ ...prev, affirmHoyId: id }));
              showToast('Fijada como frase de hoy');
            }}
            onDeleteAffirmation={(id) =>
              setState((prev) => ({
                ...prev,
                affirm: prev.affirm.filter((a) => a.id !== id),
                affirmHoyId: prev.affirmHoyId === id ? null : prev.affirmHoyId,
              }))
            }
            onAddGratitude={(text) => {
              setState((prev) => ({
                ...prev,
                grat: [{ id: uid(), date: today(), text }, ...prev.grat],
              }));
              showToast('Gratitud guardada');
            }}
            onDeleteGratitude={(id) =>
              setState((prev) => ({
                ...prev,
                grat: prev.grat.filter((g) => g.id !== id),
              }))
            }
            onVoiceError={showToast}
          />
        )}

        {tab === 'mundo' && (
          <MiMundoView
            state={state}
            openSubApp={mundoSub}
            year={yearView}
            labores={labores}
            laboresLoaded={laboresLoaded}
            libros={libros}
            librosLoaded={librosLoaded}
            cineMusica={cineMusica}
            cineMusicaLoaded={cineMusicaLoaded}
            momentos={momentos}
            momentosLoaded={momentosLoaded}
            onOpenSubApp={(sub) => {
              if (sub !== 'widgets') setWidgetEditId(null);
              setMundoSub(sub);
            }}
            onSaveLabores={handleSaveLabores}
            onSaveLibros={handleSaveLibros}
            onSaveCineMusica={handleSaveCineMusica}
            onSaveMomentos={handleSaveMomentos}
            onChangeYear={setYearView}
            onOpenMonthlyReflection={(ym) => setModal({ k: 'refm', ym })}
            onOpenBalance={(ws) => setModal({ k: 'bal', ws })}
            onNewHabit={() =>
              setModal({
                k: 'habm',
                id: null,
                e: { n: '', freq: { n: 1, per: 'day' }, days: null },
              })
            }
            onTapHabit={(id) =>
              setState((prev) => ({
                ...prev,
                habits: prev.habits.map((h) => (h.id === id ? tapHabitLog(h) : h)),
              }))
            }
            onToggleHabitDate={(id, dateStr) =>
              setState((prev) => ({
                ...prev,
                habits: prev.habits.map((h) => (h.id === id ? toggleHabitDateLog(h, dateStr) : h)),
              }))
            }
            onSetHabitFreqStep={(id, step) =>
              setState((prev) => ({
                ...prev,
                habits: prev.habits.map((h) => (h.id === id ? setHabitFrequencyDot(h, step) : h)),
              }))
            }
            onOpenHabitDetail={(id) =>
              setModal({ k: 'habd', id, m: today().slice(0, 7) })
            }
            onRestoreHabit={(id) =>
              setState((prev) => ({
                ...prev,
                habits: prev.habits.map((h) => (h.id === id ? { ...h, archived: false } : h)),
              }))
            }
            onOpenNewPago={openNewPagoModal}
            onQuickAddPago={(draft) => handleSavePago(null, draft)}
            onEditPago={openEditPagoModal}
            onMarkPagoPaid={handleMarkPagoPaid}
            onUndoPagoPaid={handleUndoPagoPaid}
            onOpenVoice={(kind) => openVoiceSheet(kind, today())}
            onVoiceError={showToast}
            widgetEditId={widgetEditId}
            onSaveWidget={handleSaveWidget}
            onDeleteWidget={handleDeleteWidget}
            onMoveWidget={handleMoveWidget}
            onTogglePinHoy={handleTogglePinHoy}
            onOpenCalendarDate={handleOpenCalendarDate}
            onOpenEvent={(ev, occDate) => setModal({ k: 'evd', ev, occDate })}
            onToggleTask={(id) =>
              setState((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? today() : null } : t
                ),
              }))
            }
            onOpenStandaloneWidget={handleOpenStandaloneWidget}
            onToast={showToast}
            onAsk={askConfirm}
          />
        )}

        <p className="foot">Prototipo · tus datos se guardan solo en este navegador</p>
      </main>
      )}

      {!standaloneWidgetId && (
      <nav id="nav" ref={navRef} className={navCompact ? 'cmp' : undefined} aria-label="Navegación principal">
        <div className="in">
          {NAV_ORDER.map((k) => {
            const isOn = tab === k;
            return (
              <button
                type="button"
                key={k}
                className={isOn ? 'on' : undefined}
                style={
                  {
                    '--cbg': `color-mix(in srgb, ${SEC_COLORS[k]} 34%, transparent)`,
                  } as React.CSSProperties
                }
                aria-label={NAV_NAMES[k]}
                aria-current={isOn ? 'page' : undefined}
                onClick={() => handleSelectTab(k)}
              >
                <i className="ic">
                  <svg
                    viewBox="0 0 40 40"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: NAV_ICONS[k] }}
                  />
                </i>
                <span>{NAV_NAMES[k]}</span>
              </button>
            );
          })}
        </div>
      </nav>
      )}

      <div id="fab">
        {!hideFab && (
          <>
            {fabOpen && (
              <>
                <div className="scrim" onClick={() => setFabOpen(false)} />
                <div className="dial">
                  <button
                    type="button"
                    className="di"
                    onClick={() => openVoiceSheet(undefined, tab === 'calendario' ? calDate : today())}
                  >
                    <span>Anotar con voz</span>
                    <i>
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        dangerouslySetInnerHTML={{ __html: MIC_ICON_SVG }}
                      />
                    </i>
                  </button>
                  <button
                    type="button"
                    className="di"
                    onClick={() => {
                      setFabOpen(false);
                      setModal({
                        k: 'event',
                        id: null,
                        e: {
                          title: '',
                          date: calDate,
                          allDay: false,
                          start: '09:00',
                          dur: 60,
                          c: 'acc',
                          loc: '',
                          notes: '',
                          rep: 'none',
                          rem: '30',
                          rems: ['30'],
                          kind: 'evento',
                          birthYear: null,
                        },
                      });
                    }}
                  >
                    <span>Nuevo evento</span>
                    <i>
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        dangerouslySetInnerHTML={{ __html: CALENDAR_DIAL_SVG }}
                      />
                    </i>
                  </button>
                  <button
                    type="button"
                    className="di"
                    onClick={() => {
                      setFabOpen(false);
                      setModal({
                        k: 'event',
                        id: null,
                        e: {
                          title: '',
                          date: calDate,
                          allDay: true,
                          start: '09:00',
                          dur: 60,
                          c: 'rose',
                          loc: '',
                          notes: '',
                          rep: 'yearly',
                          rem: '1440',
                          rems: ['1440'],
                          kind: 'cumple',
                          birthYear: null,
                        },
                      });
                    }}
                  >
                    <span>Cumpleaños</span>
                    <i dangerouslySetInnerHTML={{ __html: CAKE_SVG }} />
                  </button>
                  <button
                    type="button"
                    className="di"
                    onClick={() => {
                      setFabOpen(false);
                      setModal({ k: 'cap', t: 'tarea' });
                    }}
                  >
                    <span>Nueva tarea</span>
                    <i>
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        dangerouslySetInnerHTML={{ __html: TAREA_ICON_SVG }}
                      />
                    </i>
                  </button>
                  <button
                    type="button"
                    className="di"
                    onClick={() => {
                      setFabOpen(false);
                      openNewPagoModal();
                    }}
                  >
                    <span>Apuntar pago</span>
                    <i dangerouslySetInnerHTML={{ __html: RECEIPT_SVG }} />
                  </button>
                </div>
              </>
            )}
            <button
              type="button"
              className={`fab${fabOpen ? ' open' : ''}`}
              aria-label={fabOpen ? 'Cerrar captura rápida' : 'Captura rápida'}
              aria-expanded={fabOpen}
              onClick={() => setFabOpen((prev) => !prev)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </>
        )}
      </div>

      <div id="modal">
        <Modals
          modal={modal}
          state={state}
          onClose={() => setModal(null)}
          onAsk={askConfirm}
          onToast={showToast}
          onSaveQuickTask={(title, date) => {
            setState((prev) => ({
              ...prev,
              tasks: [...prev.tasks, createTaskItem(title, date)],
            }));
            setModal(null);
            showToast('Tarea guardada');
          }}
          onSaveVoiceNote={handleSaveVoiceNote}
          onSaveName={(name) => {
            setState((prev) => ({ ...prev, name: capName(name) }));
            setModal(null);
            showToast('Nombre guardado');
          }}
          onSaveTask={(id, draft) => {
            const d = today();
            setState((prev) => {
              if (id) {
                return {
                  ...prev,
                  tasks: prev.tasks.map((x) => {
                    if (x.id !== id) return x;
                    return {
                      ...x,
                      t: draft.t,
                      date: draft.date,
                      time: draft.time,
                      pri: draft.pri,
                      notes: draft.notes,
                      subs: draft.subs,
                      done: draft.done,
                      doneAt: draft.done ? (x.done && x.doneAt ? x.doneAt : d) : null,
                    };
                  }),
                };
              }
              const created = createTaskItem(draft.t, draft.date, {
                time: draft.time,
                pri: draft.pri,
                notes: draft.notes,
                subs: draft.subs,
                done: draft.done,
                doneAt: draft.done ? d : null,
              });
              return { ...prev, tasks: [...prev.tasks, created] };
            });
            setModal(null);
          }}
          onDeleteTask={(id) => {
            setState((prev) => ({
              ...prev,
              tasks: prev.tasks.filter((x) => x.id !== id),
            }));
          }}
          onSaveEvent={(id, draft) => {
            const evId = id || uid();
            const entry = cleanEventEntry(evId, draft);
            setState((prev) => {
              const exists = prev.events.some((x) => x.id === evId);
              return {
                ...prev,
                events: exists
                  ? prev.events.map((x) => (x.id === evId ? entry : x))
                  : [...prev.events, entry],
              };
            });
            if (draft.kind === 'cumple') {
              const curCalYear = Number(calDate.slice(0, 4));
              const mm = Number(draft.date.slice(5, 7));
              const dd = Number(draft.date.slice(8, 10));
              const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
              const daySafe = mm === 2 && dd === 29 && !isLeap(curCalYear) ? 28 : dd;
              setCalDate(
                `${curCalYear}-${String(mm).padStart(2, '0')}-${String(daySafe).padStart(2, '0')}`
              );
              showToast('Cumpleaños guardado');
            } else {
              setCalDate(draft.date);
              showToast('Evento guardado');
            }
            setModal(null);
          }}
          onDeleteEvent={(id) => {
            setState((prev) => ({
              ...prev,
              events: prev.events.filter((x) => x.id !== id),
            }));
          }}
          onExcludeEventOccurrence={(id, occDate) => {
            setState((prev) => ({
              ...prev,
              events: prev.events.map((x) => {
                if (x.id !== id) return x;
                const exDates = Array.from(new Set([...(x.exDates || []), occDate]));
                return { ...x, exDates };
              }),
            }));
            showToast('Repetición de ese día quitada');
          }}
          onMoveEventDate={(id, nextDate) => {
            setState((prev) => ({
              ...prev,
              events: prev.events.map((x) => {
                if (x.id !== id) return x;
                if (x.endDate && x.endDate > x.date) {
                  const span = Math.max(0, dayDiff(x.date, x.endDate));
                  return { ...x, date: nextDate, endDate: addDays(nextDate, span) };
                }
                return { ...x, date: nextDate };
              }),
            }));
            setCalDate(nextDate);
            showToast('Evento movido');
          }}
          onDuplicateEvent={(ev, occDate) => {
            const span =
              ev.endDate && ev.endDate > ev.date ? Math.max(0, dayDiff(ev.date, ev.endDate)) : 0;
            setModal({
              k: 'event',
              id: null,
              e: {
                ...ev,
                title: `${ev.title} (copia)`,
                date: occDate,
                endDate: span > 0 ? addDays(occDate, span) : undefined,
                exDates: undefined,
              },
            });
          }}
          onEditEventFromDetail={(ev, occDate) => {
            setModal({
              k: 'event',
              id: ev.id,
              occDate,
              e: { ...ev },
            });
          }}
          onSaveHabit={(id, draft) => {
            setState((prev) => {
              if (id) {
                return {
                  ...prev,
                  habits: prev.habits.map((x) =>
                    x.id === id ? { ...x, n: draft.n, freq: draft.freq, days: draft.days } : x
                  ),
                };
              }
              return {
                ...prev,
                habits: [
                  ...prev.habits,
                  {
                    id: uid(),
                    n: draft.n,
                    freq: draft.freq,
                    days: draft.days,
                    paused: false,
                    archived: false,
                    log: {},
                    createdAt: new Date().toISOString(),
                  },
                ],
              };
            });
            setModal(null);
          }}
          onOpenEditHabit={(id) => {
            const h = state.habits.find((o) => o.id === id);
            if (!h) return;
            setModal({
              k: 'habm',
              id: h.id,
              e: { n: h.n, freq: { ...hFreq(h) }, days: h.days ? [...h.days] : null },
            });
          }}
          onToggleHabitPause={(id) => {
            setState((prev) => ({
              ...prev,
              habits: prev.habits.map((h) => (h.id === id ? { ...h, paused: !h.paused } : h)),
            }));
          }}
          onArchiveHabit={(id) => {
            setState((prev) => ({
              ...prev,
              habits: prev.habits.map((h) => (h.id === id ? { ...h, archived: true } : h)),
            }));
            setModal(null);
          }}
          onDeleteHabit={(id) => {
            setState((prev) => ({
              ...prev,
              habits: prev.habits.filter((h) => h.id !== id),
            }));
          }}
          onChangeHabitMonth={(nextMonth) => {
            setModal((prev) => (prev && prev.k === 'habd' ? { ...prev, m: nextMonth } : prev));
          }}
          onSavePeriod={(id, draft) => {
            setState((prev) => {
              if (id) {
                return {
                  ...prev,
                  cyclePeriods: prev.cyclePeriods.map((p) =>
                    p.id === id ? { ...p, ...draft } : p
                  ),
                };
              }
              return {
                ...prev,
                cyclePeriods: [
                  ...prev.cyclePeriods,
                  {
                    id: uid(),
                    ...draft,
                    createdAt: new Date().toISOString(),
                  },
                ],
              };
            });
            setModal(null);
          }}
          onDeletePeriod={(id) => {
            setState((prev) => ({
              ...prev,
              cyclePeriods: prev.cyclePeriods.filter((p) => p.id !== id),
            }));
          }}
          onSavePago={handleSavePago}
          onDeletePago={handleDeletePago}
          onMarkPagoPaid={handleMarkPagoPaid}
          onUndoPagoPaid={handleUndoPagoPaid}
          onSaveBalance={(ws, a, b) => {
            const we = addDays(ws, 6);
            let td = 0;
            let hdn = 0;
            state.tasks.forEach((t) => {
              if (t.done && t.doneAt && t.doneAt >= ws && t.doneAt <= we) td++;
            });
            const ms: number[] = [];
            const es: number[] = [];
            for (let i = 0; i < 7; i++) {
              const x = state.mood[addDays(ws, i)];
              if (x && x.m) ms.push(x.m);
              if (x && x.e) es.push(x.e);
            }
            state.habits.forEach((h) => {
              for (let i = 0; i < 7; i++) {
                if (logN(h, addDays(ws, i)) > 0) hdn++;
              }
            });
            setState((prev) => ({
              ...prev,
              balances: {
                ...prev.balances,
                [ws]: {
                  a,
                  b,
                  savedAt: new Date().toISOString(),
                  stats: {
                    tasks: td,
                    habDays: hdn,
                    mood: ms.length ? avg(ms) : 0,
                    energy: es.length ? avg(es) : 0,
                    grat: prev.grat.filter((g) => g.date >= ws && g.date <= we).length,
                  },
                },
              },
            }));
            setModal(null);
            showToast('Balance guardado');
          }}
          onSaveMonthlyReflection={(ym, vals) => {
            setState((prev) => ({
              ...prev,
              reflexM: {
                ...prev.reflexM,
                [ym]: {
                  ...vals,
                  savedAt: new Date().toISOString(),
                },
              },
            }));
            setModal(null);
            showToast('Reflexión guardada');
          }}
          onSetTheme={(theme: ThemeMode) => {
            setState((prev) => ({ ...prev, theme }));
          }}
          onToggleCartasInv={() => {
            setState((prev) => ({ ...prev, cartasInv: !prev.cartasInv }));
          }}
          onSaveCycle={(cfg: Pick<CycleConfig, 'on' | 'len' | 'plen' | 'remind' | 'remindOv'>) => {
            const nextState: AppState = {
              ...state,
              cycle: { ...state.cycle, ...cfg },
            };
            setState(nextState);
            setModal(null);
            showToast('Ciclo guardado');
            window.setTimeout(() => checkCycleNotify(nextState), 100);
          }}
          onExportBackup={handleExportBackup}
          onImportBackupFile={handleImportBackupFile}
          onVerifyBackup={handleVerifyBackup}
        />
      </div>

      <div id="toast" className={`toast${toastOn ? ' on' : ''}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </>
  );
}
