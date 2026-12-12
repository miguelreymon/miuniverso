import React, { useMemo, useState } from 'react';
import type {
  AppState,
  PaymentCat,
  PaymentFreq,
  PaymentItem,
  PaymentLogEntry,
} from '../types/universe';
import {
  CHECK_SVG,
  PAYMENT_CAT_LABEL,
  PAYMENT_CAT_LIST,
  PAYMENT_FREQ_LABEL,
  RECEIPT_SVG,
} from '../data/constants';
import { dayDiff, fmtS, today } from '../utils/dates';
import { formatEuro, paymentFreqDetail, paymentUrgency } from '../utils/payments';
import { parseSpokenNote, type VoiceNoteKind } from '../utils/voice';
import type { PaymentDraft } from './Modals';
import { CardOrnaments } from './SvgMarkup';
import { VoiceMicButton } from './VoiceMicButton';

interface PagosViewProps {
  state: AppState;
  onOpenNewPago: (prefill?: Partial<PaymentDraft>) => void;
  onQuickAddPago: (draft: PaymentDraft) => void;
  onEditPago: (p: PaymentItem) => void;
  onMarkPaid: (id: string) => void;
  onUndoPaid: (id: string) => void;
  onOpenVoice?: (kind?: VoiceNoteKind) => void;
  onVoiceError?: (msg: string) => void;
}

type PagosTab = 'pendientes' | 'fijos' | 'pagados';

const ALERT_SVG =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.8v3.6M8 11.2h.01"/></svg>';

const REPEAT_SVG =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 5.5H4.8a2.3 2.3 0 00-2.3 2.3v.4M3.5 10.5h7.7a2.3 2.3 0 002.3-2.3v-.4"/><path d="M10.5 3.5l2 2-2 2M5.5 8.5l-2 2 2 2"/></svg>';

export const PagosView: React.FC<PagosViewProps> = ({
  state,
  onOpenNewPago,
  onQuickAddPago,
  onEditPago,
  onMarkPaid,
  onUndoPaid,
  onOpenVoice,
  onVoiceError,
}) => {
  const [subTab, setSubTab] = useState<PagosTab>('pendientes');
  const [catFilter, setCatFilter] = useState<'all' | PaymentCat>('all');

  const d = today();
  const curYm = d.slice(0, 7);

  const [qTitle, setQTitle] = useState('');
  const [qAmount, setQAmount] = useState('');
  const [qDate, setQDate] = useState(d);
  const [qFreq, setQFreq] = useState<PaymentFreq>('monthly');

  const payments = state.payments || [];

  const summary = useMemo(() => {
    const active = payments.filter((p) => !p.done);
    let monthTotal = 0;
    let monthCount = 0;
    let monthOpenAmount = 0;
    let overdueCount = 0;
    let soon7Count = 0;

    active.forEach((p) => {
      const diff = dayDiff(d, p.dueDate);
      if (diff < 0) overdueCount++;
      if (diff >= 0 && diff <= 7) soon7Count++;
      if (p.dueDate.slice(0, 7) <= curYm) {
        monthCount++;
        if (p.amount != null && Number.isFinite(p.amount)) {
          monthTotal += p.amount;
        } else {
          monthOpenAmount++;
        }
      }
    });

    let paidThisMonthTotal = 0;
    let paidThisMonthCount = 0;
    payments.forEach((p) => {
      if (p.freq === 'once' && p.done && p.paidAt && p.paidAt.slice(0, 7) === curYm) {
        paidThisMonthCount++;
        if (p.amount != null && Number.isFinite(p.amount)) {
          paidThisMonthTotal += p.amount;
        }
      }
      (p.history || []).forEach((h) => {
        if (h.paidAt.slice(0, 7) === curYm) {
          paidThisMonthCount++;
          if (h.amount != null && Number.isFinite(h.amount)) {
            paidThisMonthTotal += h.amount;
          }
        }
      });
    });

    return {
      monthTotal,
      monthCount,
      monthOpenAmount,
      overdueCount,
      soon7Count,
      paidThisMonthTotal,
      paidThisMonthCount,
    };
  }, [payments, d, curYm]);

  const filteredActive = useMemo(() => {
    return payments
      .filter((p) => !p.done && (catFilter === 'all' || p.cat === catFilter))
      .slice()
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title));
  }, [payments, catFilter]);

  const groupedPending = useMemo(() => {
    const urgent: PaymentItem[] = [];
    const thisMonth: PaymentItem[] = [];
    const later: PaymentItem[] = [];

    filteredActive.forEach((p) => {
      if (p.dueDate <= d) urgent.push(p);
      else if (p.dueDate.slice(0, 7) === curYm) thisMonth.push(p);
      else later.push(p);
    });

    return { urgent, thisMonth, later };
  }, [filteredActive, d, curYm]);

  const recurringList = useMemo(() => {
    return payments
      .filter(
        (p) =>
          p.freq !== 'once' &&
          !p.done &&
          (catFilter === 'all' || p.cat === catFilter)
      )
      .slice()
      .sort((a, b) => {
        const da = a.dayOfMonth || Number(a.dueDate.slice(8, 10));
        const db = b.dayOfMonth || Number(b.dueDate.slice(8, 10));
        return a.dueDate.localeCompare(b.dueDate) || da - db || a.title.localeCompare(b.title);
      });
  }, [payments, catFilter]);

  type PaidHistoryRow = {
    key: string;
    payment: PaymentItem;
    paidAt: string;
    dueDate: string;
    amount: number | null;
    isLatestRecurring: boolean;
    entry?: PaymentLogEntry;
  };

  const paidRows = useMemo(() => {
    const rows: PaidHistoryRow[] = [];
    payments.forEach((p) => {
      if (catFilter !== 'all' && p.cat !== catFilter) return;
      if (p.freq === 'once' && p.done) {
        rows.push({
          key: `once-${p.id}`,
          payment: p,
          paidAt: p.paidAt || p.dueDate,
          dueDate: p.dueDate,
          amount: p.amount,
          isLatestRecurring: false,
        });
      }
      (p.history || []).forEach((h, idx) => {
        rows.push({
          key: `hist-${p.id}-${h.id}`,
          payment: p,
          paidAt: h.paidAt,
          dueDate: h.dueDate,
          amount: h.amount,
          isLatestRecurring: idx === 0,
          entry: h,
        });
      });
    });
    return rows.sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  }, [payments, catFilter]);

  const parseQuickAmount = (raw: string): number | null => {
    const normalized = raw.trim().replace(',', '.');
    if (!normalized) return null;
    const val = Number(normalized);
    return Number.isFinite(val) && val >= 0 ? Math.round(val * 100) / 100 : null;
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = qTitle.trim();
    if (!title || !qDate) return;
    const amt = parseQuickAmount(qAmount);
    const dayNum = Number(qDate.slice(8, 10)) || 1;
    onQuickAddPago({
      title,
      amountText: amt !== null ? String(amt) : '',
      dueDate: qDate,
      freq: qFreq,
      dayOfMonth: dayNum,
      cat: 'casa',
      autopay: false,
      showInCal: true,
      notes: '',
    });
    setQTitle('');
    setQAmount('');
  };

  const renderPendingRow = (p: PaymentItem) => {
    const urg = paymentUrgency(p.dueDate, d);
    const amtTxt = formatEuro(p.amount);
    const isRecurring = p.freq !== 'once';

    return (
      <div key={p.id} className={`pg-row${urg.kind === 'overdue' ? ' overdue' : ''}`}>
        <button
          type="button"
          className="pg-chk"
          onClick={() => onMarkPaid(p.id)}
          aria-label={
            isRecurring
              ? `Marcar pagado este ciclo y pasar al siguiente: ${p.title}`
              : `Marcar como pagado: ${p.title}`
          }
          title={isRecurring ? 'Marcar este mes como pagado' : 'Marcar como pagado'}
          dangerouslySetInnerHTML={{ __html: CHECK_SVG }}
        />

        <button type="button" className="pg-main" onClick={() => onEditPago(p)}>
          <span className="pg-title-line">
            <b>{p.title}</b>
          </span>
          <span className="pg-meta">
            {(urg.kind === 'overdue' || urg.kind === 'today') && (
              <span className={`pg-urg ${urg.kind}`}>
                <span className="pg-urg-ic" dangerouslySetInnerHTML={{ __html: ALERT_SVG }} />
                <span>{urg.text}</span>
              </span>
            )}
            {(urg.kind === 'overdue' || urg.kind === 'today') && <span aria-hidden="true">·</span>}
            <span>{PAYMENT_CAT_LABEL[p.cat]}</span>
            <span aria-hidden="true">·</span>
            <span className="pg-freq-txt">
              {isRecurring && (
                <span className="pg-rep-ic" dangerouslySetInnerHTML={{ __html: REPEAT_SVG }} />
              )}
              {paymentFreqDetail(p)}
            </span>
            {p.autopay && (
              <>
                <span aria-hidden="true">·</span>
                <span>Domiciliado</span>
              </>
            )}
            {p.showInCal === false && (
              <>
                <span aria-hidden="true">·</span>
                <span>Sin aviso en calendario</span>
              </>
            )}
          </span>
        </button>

        <button
          type="button"
          className="pg-right"
          onClick={() => onEditPago(p)}
          aria-label={`Editar ${p.title}`}
        >
          <b className={`pg-amt${amtTxt ? '' : ' open'}`}>
            {amtTxt || 'Sin importe'}
          </b>
          <small className={urg.kind === 'overdue' ? 'overdue' : undefined}>
            {urg.kind === 'soon' ? urg.text : fmtS(p.dueDate)}
          </small>
        </button>
      </div>
    );
  };

  return (
    <div className="pg-wrap">
      <div className="head">
        <h1>Pagos</h1>
        <p className="sub">Recibos fijos, fechas clave y cosas por pagar</p>
      </div>

      <div className="card hasbot pg-sum-card">
        <CardOrnaments botanical="espiga" side="l" ornament="pinza" color="nude" />
        <div className="pg-sum-top">
          <div>
            <div className="label" style={{ margin: 0 }}>
              Pendiente este mes
            </div>
            <div className="pg-hero-num">
              {summary.monthCount === 0
                ? '0 €'
                : summary.monthTotal > 0
                  ? formatEuro(summary.monthTotal)
                  : 'Importe abierto'}
            </div>
            <p className="pg-sum-sub">
              {summary.monthCount === 0
                ? 'Nada pendiente por vencer este mes'
                : `${summary.monthCount} ${summary.monthCount === 1 ? 'pago pendiente' : 'pagos pendientes'}${
                    summary.monthOpenAmount > 0
                      ? ` · ${summary.monthOpenAmount} sin importe fijo`
                      : ''
                  }`}
            </p>
          </div>
          <button
            type="button"
            className="btn pg-new-btn"
            onClick={() => onOpenNewPago()}
          >
            + Apuntar pago
          </button>
        </div>

        <div className="pg-kpis">
          <div className="pg-kpi">
            <span className="pg-kpi-k">
              {summary.overdueCount > 0 ? 'Vencidos' : 'Próximos 7 días'}
            </span>
            <b className={summary.overdueCount > 0 ? 'pg-kpi-warn' : undefined}>
              {summary.overdueCount > 0 ? summary.overdueCount : summary.soon7Count}
            </b>
          </div>
          <div className="pg-kpi">
            <span className="pg-kpi-k">Pagado este mes</span>
            <b>
              {summary.paidThisMonthTotal > 0
                ? formatEuro(summary.paidThisMonthTotal)
                : summary.paidThisMonthCount > 0
                  ? `${summary.paidThisMonthCount} marcados`
                  : '0 €'}
            </b>
          </div>
        </div>
      </div>

      <form className="card pg-quick" onSubmit={handleQuickSubmit}>
        <div className="pg-quick-head">
          <div className="label" style={{ margin: 0 }}>
            Apunte rápido
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {onOpenVoice && (
              <button
                type="button"
                className="lnk"
                onClick={() => onOpenVoice('pago')}
              >
                Con voz
              </button>
            )}
            <button
              type="button"
              className="lnk"
              onClick={() => {
                const amt = parseQuickAmount(qAmount);
                onOpenNewPago({
                  title: qTitle.trim(),
                  amountText: amt !== null ? String(amt) : '',
                  dueDate: qDate || d,
                  freq: qFreq,
                  dayOfMonth: Number((qDate || d).slice(8, 10)) || 1,
                });
              }}
            >
              Más opciones…
            </button>
          </div>
        </div>
        <div className="pg-quick-row1 voz-field-row">
          <input
            value={qTitle}
            onChange={(e) => setQTitle(e.target.value)}
            placeholder="Ej. Comedor del niño, IBI, regalo…"
            aria-label="Concepto del pago"
            autoComplete="off"
          />
          <VoiceMicButton
            onTranscript={(txt) => {
              const parsed = parseSpokenNote(txt, d);
              setQTitle((prev) => (prev ? `${prev} ${parsed.title}` : parsed.title));
              if (parsed.amountText) setQAmount(parsed.amountText);
              if (parsed.date) setQDate(parsed.date);
              if (parsed.freq !== 'once' || /\b(puntual|una vez)\b/i.test(txt)) {
                setQFreq(parsed.freq);
              }
            }}
            onError={onVoiceError}
            ariaLabel="Dictar pago"
          />
        </div>
        <div className="pg-quick-row2">
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={qAmount}
            onChange={(e) => setQAmount(e.target.value)}
            placeholder="€ (opc.)"
            aria-label="Importe en euros (opcional)"
            className="pg-q-amt"
          />
          <input
            type="date"
            value={qDate}
            onChange={(e) => setQDate(e.target.value)}
            aria-label="Fecha de vencimiento"
            className="pg-q-date"
            required
          />
          <select
            value={qFreq}
            onChange={(e) => setQFreq(e.target.value as PaymentFreq)}
            aria-label="Frecuencia"
            className="pg-q-freq"
          >
            <option value="once">Puntual</option>
            <option value="monthly">Cada mes</option>
            <option value="quarterly">Cada 3 meses</option>
            <option value="yearly">Cada año</option>
          </select>
          <button type="submit" className="btn pg-q-btn">
            Añadir
          </button>
        </div>
      </form>

      <div className="seg" role="tablist" aria-label="Vista de pagos">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'pendientes'}
          className={subTab === 'pendientes' ? 'on' : undefined}
          onClick={() => setSubTab('pendientes')}
        >
          Por pagar{filteredActive.length ? ` (${filteredActive.length})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'fijos'}
          className={subTab === 'fijos' ? 'on' : undefined}
          onClick={() => setSubTab('fijos')}
        >
          Fijos{recurringList.length ? ` (${recurringList.length})` : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'pagados'}
          className={subTab === 'pagados' ? 'on' : undefined}
          onClick={() => setSubTab('pagados')}
        >
          Pagados
        </button>
      </div>

      <div className="pg-cats" role="group" aria-label="Filtrar por categoría">
        <button
          type="button"
          className={`pg-cat-btn${catFilter === 'all' ? ' on' : ''}`}
          aria-pressed={catFilter === 'all'}
          onClick={() => setCatFilter('all')}
        >
          Todos
        </button>
        {PAYMENT_CAT_LIST.map(([catKey, catLabel]) => (
          <button
            type="button"
            key={catKey}
            className={`pg-cat-btn${catFilter === catKey ? ' on' : ''}`}
            aria-pressed={catFilter === catKey}
            onClick={() => setCatFilter(catKey)}
          >
            {catLabel}
          </button>
        ))}
      </div>

      {subTab === 'pendientes' && (
        <>
          {filteredActive.length === 0 ? (
            <div className="card pg-empty-card">
              <div
                className="pg-empty-ic"
                dangerouslySetInnerHTML={{ __html: RECEIPT_SVG }}
                aria-hidden="true"
              />
              <p className="empty" style={{ margin: '6px 0 0' }}>
                {catFilter === 'all'
                  ? 'Aquí puedes apuntar recibos mensuales como el comedor el día 7, impuestos anuales como el IBI o un regalo pendiente.'
                  : `No hay pagos pendientes en ${PAYMENT_CAT_LABEL[catFilter].toLowerCase()}.`}
              </p>
            </div>
          ) : (
            <div className="card pg-list-card">
              {groupedPending.urgent.length > 0 && (
                <section className="pg-grp">
                  <div className="label">Vencidos y hoy</div>
                  {groupedPending.urgent.map(renderPendingRow)}
                </section>
              )}
              {groupedPending.thisMonth.length > 0 && (
                <section className="pg-grp">
                  <div className="label">Este mes</div>
                  {groupedPending.thisMonth.map(renderPendingRow)}
                </section>
              )}
              {groupedPending.later.length > 0 && (
                <section className="pg-grp">
                  <div className="label">Más adelante</div>
                  {groupedPending.later.map(renderPendingRow)}
                </section>
              )}
            </div>
          )}
        </>
      )}

      {subTab === 'fijos' && (
        <div className="card pg-list-card">
          {recurringList.length === 0 ? (
            <p className="empty">
              Aún no tienes pagos fijos. Crea uno mensual, trimestral o anual (como el comedor, el IBI o el seguro) y cada vez que lo marques pagado pasará solo al siguiente ciclo.
            </p>
          ) : (
            recurringList.map((p) => (
              <div key={p.id} className="pg-row">
                <button
                  type="button"
                  className="pg-chk"
                  onClick={() => onMarkPaid(p.id)}
                  aria-label={`Marcar pagado este ciclo: ${p.title}`}
                  title="Marcar este ciclo como pagado"
                  dangerouslySetInnerHTML={{ __html: CHECK_SVG }}
                />
                <button type="button" className="pg-main" onClick={() => onEditPago(p)}>
                  <span className="pg-title-line">
                    <b>{p.title}</b>
                  </span>
                  <span className="pg-meta">
                    <span>{PAYMENT_FREQ_LABEL[p.freq]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{paymentFreqDetail(p)}</span>
                    {p.autopay && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Domiciliado</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>Próximo: {fmtS(p.dueDate)}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="pg-right"
                  onClick={() => onEditPago(p)}
                  aria-label={`Editar ${p.title}`}
                >
                  <b className={`pg-amt${formatEuro(p.amount) ? '' : ' open'}`}>
                    {formatEuro(p.amount) || 'Sin importe'}
                  </b>
                  <small>{(p.history || []).length ? `${p.history!.length} pagados` : 'Nuevo'}</small>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'pagados' && (
        <div className="card pg-list-card">
          {paidRows.length === 0 ? (
            <p className="empty">
              Cuando marques un pago como hecho aparecerá aquí su historial.
            </p>
          ) : (
            paidRows.slice(0, 40).map((item) => {
              const p = item.payment;
              const canUndo = p.freq === 'once' || item.isLatestRecurring;
              const amtTxt = formatEuro(item.amount);
              return (
                <div key={item.key} className="pg-row pg-row-paid">
                  <span className="pg-done-ic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: CHECK_SVG }} />
                  <button type="button" className="pg-main" onClick={() => onEditPago(p)}>
                    <span className="pg-title-line">
                      <b>{p.title}</b>
                    </span>
                    <span className="pg-meta">
                      <span>Pagado el {fmtS(item.paidAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{PAYMENT_CAT_LABEL[p.cat]}</span>
                      {p.freq !== 'once' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Corresp. {fmtS(item.dueDate)}</span>
                        </>
                      )}
                    </span>
                  </button>
                  <div className="pg-paid-side">
                    <b className={`pg-amt${amtTxt ? '' : ' open'}`}>
                      {amtTxt || 'Sin importe'}
                    </b>
                    {canUndo && (
                      <button
                        type="button"
                        className="lnk pg-undo-btn"
                        onClick={() => onUndoPaid(p.id)}
                      >
                        Deshacer
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
