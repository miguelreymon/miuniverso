import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, TarotCard } from '../types/universe';
import { MESES_LOWER } from '../data/constants';
import { TAROT_CARDS } from '../data/tarotDeck';
import { tarotCardArtSvg } from '../data/tarotArt';
import { aleatorio, capFirst, today } from '../utils/dates';

const ROMANOS = [
  '0',
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
  'XVII',
  'XVIII',
  'XIX',
  'XX',
  'XXI',
];

function fmtDiaMes(isoDate: string): string {
  const p = isoDate.split('-');
  return `${+p[2]} de ${MESES_LOWER[+p[1] - 1]}`;
}

function numeroCarta(c: TarotCard): string {
  if (c.grupo === 'arcano mayor') return ROMANOS[c.numero] ?? '';
  return c.numero <= 10 ? ROMANOS[c.numero] ?? '' : '';
}

type DrawPhase = 'idle' | 'shuffling' | 'flipping' | 'revealed';

interface CartaDelDiaViewProps {
  state: AppState;
  onDrawCard: (card: TarotCard, inv: boolean, date: string) => void;
  onToggleCartasInv: () => void;
  onBack: () => void;
}

export const CartaDelDiaView: React.FC<CartaDelDiaViewProps> = ({
  state,
  onDrawCard,
  onToggleCartasInv,
  onBack,
}) => {
  const d = today();

  const drawnToday = useMemo(() => {
    if (!state.carta || state.carta.fecha !== d) return null;
    const c = TAROT_CARDS.find((x) => x.id === state.carta?.id);
    return c ? { c, inv: !!state.carta.inv } : null;
  }, [state.carta, d]);

  const [phase, setPhase] = useState<DrawPhase>(() => (drawnToday ? 'revealed' : 'idle'));
  const [alreadyDrawnOnOpen] = useState<boolean>(() => Boolean(drawnToday));
  const [pendingCard, setPendingCard] = useState<{ c: TarotCard; inv: boolean } | null>(null);

  const shuffleTimerRef = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  const displayCard =
    phase === 'flipping' || phase === 'revealed' ? pendingCard ?? drawnToday : null;

  const canDraw = phase === 'idle' && !drawnToday;
  const isShuffling = phase === 'shuffling';
  const isFlipped = phase === 'flipping' || phase === 'revealed';
  const showResult = phase === 'revealed' && !!displayCard;

  const historyItems = useMemo(() => {
    const list =
      phase === 'shuffling' || phase === 'flipping'
        ? state.cartas.filter((_, idx) => idx < state.cartas.length - (drawnToday ? 1 : 0))
        : state.cartas;
    return list
      .slice(-7)
      .reverse()
      .map((x, idx) => {
        const c = TAROT_CARDS.find((k) => k.id === x.id);
        return c ? { key: `${x.fecha}-${x.id}-${idx}`, c, inv: !!x.inv, fecha: x.fecha } : null;
      })
      .filter((x): x is { key: string; c: TarotCard; inv: boolean; fecha: string } => x !== null);
  }, [state.cartas, phase, drawnToday]);

  const handleDraw = () => {
    if (!canDraw) return;
    const card = TAROT_CARDS[aleatorio(TAROT_CARDS.length)];
    const inv = !!state.cartasInv && aleatorio(2) === 1;
    setPendingCard({ c: card, inv });
    setPhase('shuffling');

    shuffleTimerRef.current = window.setTimeout(() => {
      setPhase('flipping');
      onDrawCard(card, inv, d);
      flipTimerRef.current = window.setTimeout(() => {
        setPhase('revealed');
      }, 1000);
    }, 1250);
  };

  return (
    <div className="cdd">
      <button type="button" className="lnk cdd-back-lnk" onClick={onBack}>
        ‹ Hoy
      </button>

      <h1>Carta del día</h1>
      <p className="cdd-sub">{fmtDiaMes(d)}</p>

      <div className="cdd-stage">
        <div className={`cdd-ghost g1${isShuffling ? ' go' : ''}`} />
        <div className={`cdd-ghost g2${isShuffling ? ' go' : ''}`} />
        <div
          className={`cdd-card3d${canDraw ? ' tap' : ''}${isShuffling ? ' shuffle' : ''}${isFlipped ? ' flipped' : ''}`}
          role={canDraw ? 'button' : undefined}
          tabIndex={canDraw ? 0 : undefined}
          aria-label={canDraw ? 'Sacar mi carta del día' : displayCard ? displayCard.c.nombre : undefined}
          onClick={canDraw ? handleDraw : undefined}
          onKeyDown={
            canDraw
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleDraw();
                  }
                }
              : undefined
          }
        >
          <div className="cdd-face cdd-back" aria-hidden="true">
            <svg viewBox="0 0 220 360">
              <g fill="none" stroke="#FFFCF7" strokeOpacity=".75" strokeWidth="1.2">
                <circle cx="110" cy="180" r="70" />
                <circle cx="110" cy="180" r="52" />
                <circle cx="110" cy="180" r="30" />
                <path d="M110 110 L120 170 L180 180 L120 190 L110 250 L100 190 L40 180 L100 170 Z" />
                <path d="M110 20 q10 20 0 40 q-10 -20 0 -40 M110 300 q10 20 0 40 q-10 -20 0 -40" />
                <circle cx="110" cy="180" r="4" fill="#FFFCF7" />
              </g>
            </svg>
          </div>
          <div className="cdd-face cdd-front">
            <div className={`cdd-inner${displayCard?.inv ? ' inv' : ''}`}>
              {displayCard && (
                <>
                  <div className="cdd-num">{numeroCarta(displayCard.c)}</div>
                  <svg
                    className="cdd-art"
                    viewBox="0 0 200 260"
                    role="img"
                    aria-label={displayCard.c.nombre}
                    dangerouslySetInnerHTML={{ __html: tarotCardArtSvg(displayCard.c) }}
                  />
                  <div className="cdd-nombre">{displayCard.c.nombre}</div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <button type="button" className="cdd-btn" disabled={!canDraw} onClick={handleDraw}>
        {phase === 'revealed' || (drawnToday && phase === 'idle')
          ? 'Tu carta de hoy ya está sacada'
          : 'Sacar mi carta del día'}
      </button>

      {showResult && displayCard && (
        <div className="cdd-res">
          <div className="tag">{displayCard.inv ? 'Invertida' : 'Tu carta de hoy'}</div>
          <h2>{displayCard.c.nombre}</h2>
          <p>{capFirst(displayCard.inv ? displayCard.c.invertida : displayCard.c.derecha)}.</p>
          {alreadyDrawnOnOpen && (
            <p className="hoy">Ya sacaste tu carta hoy. Mañana habrá otra.</p>
          )}
        </div>
      )}

      <label className="cdd-sw">
        <input
          type="checkbox"
          checked={!!state.cartasInv}
          onChange={onToggleCartasInv}
        />
        Permitir cartas invertidas
      </label>

      {historyItems.length > 0 && (
        <section className="cdd-hist">
          <h3>Mis cartas</h3>
          <ul>
            {historyItems.map((item) => (
              <li key={item.key}>
                <span>
                  {item.c.nombre}
                  {item.inv ? ' (invertida)' : ''}
                </span>
                <span>{fmtDiaMes(item.fecha)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="cdd-nota">
        Toca la carta o el botón para sacarla. Se saca una sola vez al día: si vuelves a abrirla,
        verás la misma. Cada carta puede salir derecha o invertida, al azar.
      </p>
    </div>
  );
};
