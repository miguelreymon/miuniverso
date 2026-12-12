import { useCallback, useEffect, useRef, useState } from 'react';
import type { PaymentCat, PaymentFreq } from '../types/universe';
import { addDays, iso, today } from './dates';

export type VoiceEngineState = 'idle' | 'listening' | 'processing';
export type VoiceNoteKind = 'tarea' | 'evento' | 'cumple' | 'pago' | 'gratitud';

export interface ParsedVoiceNote {
  kind: VoiceNoteKind;
  title: string;
  date: string;
  allDay: boolean;
  start: string;
  dur: number;
  amountText: string;
  freq: PaymentFreq;
  dayOfMonth: number;
  cat: PaymentCat;
  birthYear: number | null;
  notes: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [idx: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [idx: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives?: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isMediaRecorderSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

export function isVoiceInputSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor()) || isMediaRecorderSupported();
}

function pickSupportedAudioMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('No se pudo leer la grabación de audio.'));
    reader.readAsDataURL(blob);
  });
}

async function transcribeAudioBlob(blob: Blob, mimeType: string): Promise<string> {
  const audioBase64 = await blobToBase64(blob);
  const resp = await fetch('/api/voice/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType }),
  });

  const payload = (await resp.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!resp.ok) {
    throw new Error(payload.error || 'No se pudo transcribir la grabación.');
  }
  return (payload.text || '').trim();
}

export interface UseVoiceDictationOptions {
  onResult: (text: string) => void;
  onInterim?: (text: string) => void;
  onError?: (message: string) => void;
  preferRecorder?: boolean;
}

export function useVoiceDictation({
  onResult,
  onInterim,
  onError,
  preferRecorder = false,
}: UseVoiceDictationOptions) {
  const [status, setStatus] = useState<VoiceEngineState>('idle');
  const statusRef = useRef<VoiceEngineState>('idle');

  const srRef = useRef<SpeechRecognitionLike | null>(null);
  const mrRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const maxTimerRef = useRef<number | null>(null);
  const srFinalRef = useRef<string>('');
  const srDeliveredRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(true);

  const onResultRef = useRef(onResult);
  const onInterimRef = useRef(onInterim);
  const onErrorRef = useRef(onError);
  onResultRef.current = onResult;
  onInterimRef.current = onInterim;
  onErrorRef.current = onError;

  const setSafeStatus = useCallback((next: VoiceEngineState) => {
    statusRef.current = next;
    if (mountedRef.current) setStatus(next);
  }, []);

  const clearMaxTimer = useCallback(() => {
    if (maxTimerRef.current !== null) {
      window.clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
  }, []);

  const releaseMediaStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  }, []);

  const cleanupAll = useCallback(() => {
    clearMaxTimer();
    if (srRef.current) {
      try {
        srRef.current.onresult = null;
        srRef.current.onerror = null;
        srRef.current.onend = null;
        srRef.current.abort();
      } catch {
        // ignore abort errors
      }
      srRef.current = null;
    }
    if (mrRef.current) {
      try {
        if (mrRef.current.state !== 'inactive') {
          mrRef.current.ondataavailable = null;
          mrRef.current.onstop = null;
          mrRef.current.onerror = null;
          mrRef.current.stop();
        }
      } catch {
        // ignore stop errors
      }
      mrRef.current = null;
    }
    chunksRef.current = [];
    releaseMediaStream();
    setSafeStatus('idle');
  }, [clearMaxTimer, releaseMediaStream, setSafeStatus]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupAll();
    };
  }, [cleanupAll]);

  const startMediaRecorder = useCallback(async () => {
    if (!isMediaRecorderSupported()) {
      setSafeStatus('idle');
      onErrorRef.current?.('Tu navegador no permite grabar audio.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredMime = pickSupportedAudioMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mrRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        cleanupAll();
        onErrorRef.current?.('No se pudo grabar el audio desde el micrófono.');
      };

      recorder.onstop = async () => {
        clearMaxTimer();
        const mime = recorder.mimeType || preferredMime || 'audio/webm';
        const recorded = chunksRef.current.slice();
        chunksRef.current = [];
        mrRef.current = null;
        releaseMediaStream();

        const blob = new Blob(recorded, { type: mime });
        if (blob.size < 400) {
          setSafeStatus('idle');
          onErrorRef.current?.('No se ha escuchado audio. Prueba a hablar un poco más cerca.');
          return;
        }

        setSafeStatus('processing');
        try {
          const text = await transcribeAudioBlob(blob, mime);
          if (!mountedRef.current) return;
          setSafeStatus('idle');
          if (!text) {
            onErrorRef.current?.('No se ha entendido ninguna palabra en el audio.');
            return;
          }
          onResultRef.current(text);
        } catch (err) {
          if (!mountedRef.current) return;
          setSafeStatus('idle');
          onErrorRef.current?.(
            err instanceof Error ? err.message : 'No se pudo transcribir la nota de voz.'
          );
        }
      };

      recorder.start(250);
      setSafeStatus('listening');
      maxTimerRef.current = window.setTimeout(() => {
        if (mrRef.current && mrRef.current.state === 'recording') {
          mrRef.current.stop();
        }
      }, 60000);
    } catch (err) {
      cleanupAll();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        onErrorRef.current?.('Permiso de micrófono denegado. Actívalo en tu navegador para dictar.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        onErrorRef.current?.('No se ha encontrado ningún micrófono disponible.');
      } else {
        onErrorRef.current?.('No se pudo activar el micrófono en este dispositivo.');
      }
    }
  }, [cleanupAll, clearMaxTimer, releaseMediaStream, setSafeStatus]);

  const start = useCallback(() => {
    if (statusRef.current !== 'idle') return;

    const SR = preferRecorder ? null : getSpeechRecognitionCtor();
    if (!SR) {
      void startMediaRecorder();
      return;
    }

    try {
      const rec = new SR();
      srRef.current = rec;
      srFinalRef.current = '';
      srDeliveredRef.current = false;

      rec.lang = 'es-ES';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      setSafeStatus('listening');

      rec.onresult = (ev) => {
        let finalSeg = '';
        let interimSeg = '';
        for (let i = 0; i < ev.results.length; i++) {
          const res = ev.results[i];
          const txt = res[0]?.transcript || '';
          if (res.isFinal) finalSeg += (finalSeg ? ' ' : '') + txt;
          else interimSeg += (interimSeg ? ' ' : '') + txt;
        }
        if (finalSeg.trim()) {
          srFinalRef.current = finalSeg.trim();
        }
        const live = [srFinalRef.current, interimSeg.trim()].filter(Boolean).join(' ').trim();
        if (live) {
          onInterimRef.current?.(live);
        }
      };

      rec.onerror = (ev) => {
        const errCode = ev?.error || 'unknown';
        srRef.current = null;
        clearMaxTimer();

        if (errCode === 'not-allowed' || errCode === 'permission-denied') {
          setSafeStatus('idle');
          onErrorRef.current?.('Permiso de micrófono denegado. Actívalo en tu navegador para dictar.');
          return;
        }
        if (errCode === 'no-speech' && !srFinalRef.current) {
          setSafeStatus('idle');
          onErrorRef.current?.('No he escuchado nada. Pulsa el micrófono e inténtalo de nuevo.');
          return;
        }

        // In embedded iframes or privacy browsers Web Speech often fails with 'network' or 'service-not-allowed'.
        // Automatically switch to MediaRecorder + server transcription when available.
        if (
          !srFinalRef.current &&
          isMediaRecorderSupported() &&
          (errCode === 'network' ||
            errCode === 'service-not-allowed' ||
            errCode === 'language-not-supported' ||
            errCode === 'audio-capture' ||
            errCode === 'aborted')
        ) {
          onInterimRef.current?.('');
          void startMediaRecorder();
          return;
        }

        setSafeStatus('idle');
        if (!srDeliveredRef.current) {
          onErrorRef.current?.('No se pudo iniciar el dictado por voz.');
        }
      };

      rec.onend = () => {
        clearMaxTimer();
        if (srRef.current !== rec) return;
        srRef.current = null;
        setSafeStatus('idle');
        const finalText = srFinalRef.current.trim();
        if (finalText && !srDeliveredRef.current) {
          srDeliveredRef.current = true;
          onInterimRef.current?.('');
          onResultRef.current(finalText);
        }
      };

      rec.start();
      maxTimerRef.current = window.setTimeout(() => {
        if (srRef.current === rec) {
          try {
            rec.stop();
          } catch {
            // ignore
          }
        }
      }, 30000);
    } catch {
      srRef.current = null;
      void startMediaRecorder();
    }
  }, [clearMaxTimer, preferRecorder, setSafeStatus, startMediaRecorder]);

  const stop = useCallback(() => {
    clearMaxTimer();
    if (mrRef.current && mrRef.current.state === 'recording') {
      try {
        mrRef.current.stop();
      } catch {
        cleanupAll();
      }
      return;
    }
    if (srRef.current) {
      try {
        srRef.current.stop();
      } catch {
        cleanupAll();
      }
    }
  }, [cleanupAll, clearMaxTimer]);

  const toggle = useCallback(() => {
    if (statusRef.current === 'listening') {
      stop();
    } else if (statusRef.current === 'idle') {
      start();
    }
  }, [start, stop]);

  return {
    status,
    isListening: status === 'listening',
    isProcessing: status === 'processing',
    supported: isVoiceInputSupported(),
    start,
    stop,
    toggle,
    cancel: cleanupAll,
  };
}

// ===== Natural-Language Spanish Parser for Spoken Notes =====

const MONTH_INDEX: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
};

// Mon=0 .. Sun=6 (matches dates.ts dow())
const WEEKDAY_INDEX: Record<string, number> = {
  lunes: 0,
  martes: 1,
  miercoles: 2,
  jueves: 3,
  viernes: 4,
  sabado: 5,
  domingo: 6,
};

const WORD_NUMS: Record<string, number> = {
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiuno: 21,
  veintiun: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  'treinta y uno': 31,
};

function stripAccents(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function parseWordOrDigitNumber(token: string): number | null {
  const clean = stripAccents(token.toLowerCase().trim());
  if (/^\d+$/.test(clean)) return Number(clean);
  return WORD_NUMS[clean] ?? null;
}

function clampDayInMonth(year: number, month: number, day: number): string {
  const maxD = new Date(year, month, 0).getDate();
  const safe = Math.max(1, Math.min(maxD, day));
  return `${year}-${String(month).padStart(2, '0')}-${String(safe).padStart(2, '0')}`;
}

function padTime(h: number, m: number): string {
  const hh = Math.max(0, Math.min(23, Math.floor(h)));
  const mm = Math.max(0, Math.min(59, Math.floor(m)));
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function parseSpokenNote(rawText: string, refDate = today()): ParsedVoiceNote {
  const original = rawText.trim().replace(/\s+/g, ' ');
  const norm = stripAccents(original.toLowerCase());

  let date = refDate;
  let dayOfMonth = Number(refDate.slice(8, 10)) || 1;
  let hasExplicitDayOfMonth = false;

  let allDay = true;
  let start = '09:00';
  let dur = 60;

  let amountText = '';
  let freq: PaymentFreq = 'once';
  let cat: PaymentCat = 'otros';
  let birthYear: number | null = null;

  const spansToStrip: string[] = [];

  // 1. Detect Euro amount (e.g. "45 euros", "96,50 €", "12 con 50 euros")
  const amtWithCentsMatch = original.match(
    /(?:de\s+|por\s+)?(\d{1,5})\s*(?:con|,|\.)\s*(\d{1,2})\s*(?:€|euros?)/i
  );
  if (amtWithCentsMatch) {
    const val = Number(`${amtWithCentsMatch[1]}.${amtWithCentsMatch[2].padEnd(2, '0')}`);
    if (Number.isFinite(val)) {
      amountText = String(Math.round(val * 100) / 100);
      spansToStrip.push(amtWithCentsMatch[0]);
    }
  } else {
    const amtMatch = original.match(/(?:de\s+|por\s+)?(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:€|euros?)/i);
    if (amtMatch) {
      const val = Number(amtMatch[1].replace(',', '.'));
      if (Number.isFinite(val)) {
        amountText = String(Math.round(val * 100) / 100);
        spansToStrip.push(amtMatch[0]);
      }
    }
  }

  // 2. Detect Frequency (for payments / recurring)
  if (/\b(cada mes|todos los meses|al mes|mensual|mensuales)\b/.test(norm)) {
    freq = 'monthly';
  } else if (/\b(cada dos meses|cada 2 meses|bimestral)\b/.test(norm)) {
    freq = 'bimonthly';
  } else if (/\b(cada tres meses|cada 3 meses|trimestral|cada trimestre)\b/.test(norm)) {
    freq = 'quarterly';
  } else if (/\b(cada seis meses|cada 6 meses|semestral|cada semestre)\b/.test(norm)) {
    freq = 'semiannual';
  } else if (/\b(cada ano|todos los anos|al ano|anual|anuales)\b/.test(norm)) {
    freq = 'yearly';
  }

  // 3. Detect Date expressions
  const refObj = new Date(refDate + 'T12:00:00');
  const refYear = refObj.getFullYear();
  const refMonth = refObj.getMonth() + 1;

  // "el día 7 de cada mes" / "día 7 de todos los meses" / "el 7 de cada mes"
  const eachMonthMatch = norm.match(
    /\b(?:el\s+)?(?:dia\s+)?(treinta y uno|[a-z]+|\d{1,2})\s+de\s+(?:cada\s+mes|todos\s+los\s+meses)\b/
  );
  if (eachMonthMatch) {
    const parsedDay = parseWordOrDigitNumber(eachMonthMatch[1]);
    if (parsedDay && parsedDay >= 1 && parsedDay <= 31) {
      dayOfMonth = parsedDay;
      hasExplicitDayOfMonth = true;
      if (freq === 'once') freq = 'monthly';
      const cand = clampDayInMonth(refYear, refMonth, parsedDay);
      date = cand >= refDate ? cand : clampDayInMonth(refMonth === 12 ? refYear + 1 : refYear, refMonth === 12 ? 1 : refMonth + 1, parsedDay);
      spansToStrip.push(eachMonthMatch[0]);
    }
  }

  // "el 15 de marzo" / "15 de marzo de 2026"
  const monthRegex = Object.keys(MONTH_INDEX).join('|');
  const dayMonthMatch = norm.match(
    new RegExp(
      `\\b(?:el\\s+)?(?:dia\\s+)?(treinta y uno|[a-z]+|\\d{1,2})\\s+de\\s+(${monthRegex})(?:\\s+de\\s+(\\d{4}))?\\b`
    )
  );
  if (!hasExplicitDayOfMonth && dayMonthMatch) {
    const dNum = parseWordOrDigitNumber(dayMonthMatch[1]);
    const mNum = MONTH_INDEX[dayMonthMatch[2]];
    const yNum = dayMonthMatch[3] ? Number(dayMonthMatch[3]) : null;
    if (dNum && dNum >= 1 && dNum <= 31 && mNum) {
      dayOfMonth = dNum;
      hasExplicitDayOfMonth = true;
      if (yNum && yNum >= 1900 && yNum <= 2100) {
        if (yNum <= refYear - 1) birthYear = yNum;
        date = clampDayInMonth(yNum >= refYear ? yNum : refYear, mNum, dNum);
      } else {
        const cand = clampDayInMonth(refYear, mNum, dNum);
        date = cand >= refDate ? cand : clampDayInMonth(refYear + 1, mNum, dNum);
      }
      spansToStrip.push(dayMonthMatch[0]);
    }
  }

  // Relative dates
  if (!hasExplicitDayOfMonth) {
    if (/\bpasado manana\b/.test(norm)) {
      date = addDays(refDate, 2);
      dayOfMonth = Number(date.slice(8, 10));
      spansToStrip.push('pasado mañana', 'pasado manana');
    } else if (/\bmanana\b/.test(norm) && !/\bde la manana\b|\bpor la manana\b/.test(norm)) {
      date = addDays(refDate, 1);
      dayOfMonth = Number(date.slice(8, 10));
      spansToStrip.push('mañana', 'manana');
    } else if (/\bhoy\b/.test(norm)) {
      date = refDate;
      dayOfMonth = Number(date.slice(8, 10));
    } else {
      const inDaysMatch = norm.match(/\b(?:en|dentro de)\s+(\d{1,2}|uno|dos|tres|cuatro|cinco|seis|siete|diez|quince)\s+dias?\b/);
      if (inDaysMatch) {
        const nDays = parseWordOrDigitNumber(inDaysMatch[1]);
        if (nDays && nDays > 0) {
          date = addDays(refDate, nDays);
          dayOfMonth = Number(date.slice(8, 10));
          spansToStrip.push(inDaysMatch[0]);
        }
      } else {
        const wdRegex = Object.keys(WEEKDAY_INDEX).join('|');
        const wdMatch = norm.match(new RegExp(`\\b(?:el\\s+proximo\\s+|este\\s+|el\\s+)?(${wdRegex})\\b`));
        if (wdMatch) {
          const targetDow = WEEKDAY_INDEX[wdMatch[1]];
          const refDow = (refObj.getDay() + 6) % 7; // Mon=0..Sun=6
          let delta = targetDow - refDow;
          if (delta <= 0) delta += 7;
          date = addDays(refDate, delta);
          dayOfMonth = Number(date.slice(8, 10));
          spansToStrip.push(wdMatch[0]);
        } else {
          const soloDiaMatch = norm.match(/\bel\s+dia\s+(\d{1,2})\b/);
          if (soloDiaMatch) {
            const dNum = Number(soloDiaMatch[1]);
            if (dNum >= 1 && dNum <= 31) {
              dayOfMonth = dNum;
              hasExplicitDayOfMonth = true;
              const cand = clampDayInMonth(refYear, refMonth, dNum);
              date = cand >= refDate
                ? cand
                : clampDayInMonth(refMonth === 12 ? refYear + 1 : refYear, refMonth === 12 ? 1 : refMonth + 1, dNum);
              spansToStrip.push(soloDiaMatch[0]);
            }
          }
        }
      }
    }
  }

  // Optional birth year phrase e.g. "nacio en 1992" / "del 1992"
  const birthYearMatch = norm.match(/\b(?:nacio en|del ano|ano)\s+(19\d{2}|20[0-2]\d)\b/);
  if (birthYearMatch) {
    birthYear = Number(birthYearMatch[1]);
    spansToStrip.push(birthYearMatch[0]);
  }

  // 4. Detect Time / Range
  const rangeMatch = norm.match(
    /\bde\s+(?:las\s+)?(\d{1,2})(?::(\d{2}))?\s+a\s+(?:las\s+)?(\d{1,2})(?::(\d{2}))?(?:\s+de\s+la\s+(manana|tarde|noche))?\b/
  );
  if (rangeMatch) {
    let sh = Number(rangeMatch[1]);
    const sm = Number(rangeMatch[2] || 0);
    let eh = Number(rangeMatch[3]);
    const em = Number(rangeMatch[4] || 0);
    const part = rangeMatch[5];
    if ((part === 'tarde' || part === 'noche') && sh >= 1 && sh <= 11) sh += 12;
    if ((part === 'tarde' || part === 'noche') && eh >= 1 && eh <= 11) eh += 12;
    if (sh < 24 && eh < 24 && sm < 60 && em < 60) {
      allDay = false;
      start = padTime(sh, sm);
      const sMin = sh * 60 + sm;
      const eMin = eh * 60 + em;
      dur = eMin > sMin ? eMin - sMin : 60;
      spansToStrip.push(rangeMatch[0]);
    }
  } else {
    const timeMatch = norm.match(
      /\b(?:a\s+las?|sobre\s+las?|a\s+la)\s+(una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|\d{1,2})(?:(?::(\d{2}))|\s+(y\s+media|y\s+cuarto|menos\s+cuarto|en\s+punto))?(?:\s+(?:de|por)\s+la\s+(manana|tarde|noche))?\b/
    );
    if (timeMatch) {
      let hr = parseWordOrDigitNumber(timeMatch[1]);
      if (hr !== null && hr >= 0 && hr <= 23) {
        let mn = timeMatch[2] ? Number(timeMatch[2]) : 0;
        const mod = timeMatch[3] || '';
        const part = timeMatch[4] || '';
        if (mod.includes('media')) mn = 30;
        else if (mod.includes('y cuarto')) mn = 15;
        else if (mod.includes('menos cuarto')) {
          hr = hr === 1 ? 12 : hr - 1;
          mn = 45;
        }
        if ((part === 'tarde' || part === 'noche') && hr >= 1 && hr <= 11) {
          hr += 12;
        } else if (part === 'noche' && hr === 12) {
          hr = 0;
        }
        allDay = false;
        start = padTime(hr, mn);
        spansToStrip.push(timeMatch[0]);
      }
    } else {
      const rawHm = original.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
      if (rawHm) {
        allDay = false;
        start = padTime(Number(rawHm[1]), Number(rawHm[2]));
        spansToStrip.push(rawHm[0]);
      }
    }
  }

  // 5. Infer Category for Payments
  if (/\b(comedor|cole|colegio|guarderia|nino|nina|hija|hijo|extraescolar|ampa|familia)\b/.test(norm)) {
    cat = 'familia';
  } else if (/\b(regalo|cumpleanos|cumple|navidad|boda|detalle)\b/.test(norm)) {
    cat = 'regalos';
  } else if (/\b(coche|itv|gasolina|taller|parking|garaje|moto|neumaticos)\b/.test(norm)) {
    cat = 'coche';
  } else if (/\b(medico|dentista|farmacia|fisio|fisioterapeuta|salud|psicolog|optica)\b/.test(norm)) {
    cat = 'salud';
  } else if (/\b(netflix|spotify|disney|hbo|amazon|gimnasio|gym|suscripcion|movil|telefono|internet|fibra|icloud)\b/.test(norm)) {
    cat = 'suscripciones';
  } else if (/\b(ibi|alquiler|hipoteca|luz|agua|gas|comunidad|basura|electricidad|casa|hogar)\b/.test(norm)) {
    cat = 'casa';
  }

  // 6. Classify Note Kind
  const hasBirthdayWords = /\b(cumpleanos|cumple)\b/.test(norm);
  const hasGratitudeWords = /^(hoy\s+)?(agradezco|doy gracias|gracias por|gratitud)\b/.test(norm) || /\bhoy agradezco\b/.test(norm);
  const hasPaymentWords =
    Boolean(amountText) ||
    /\b(pagar|pago|recibo|factura|ibi|comedor|alquiler|hipoteca|impuesto|hacienda|cuota|matricula|domiciliad[oa]|regalo de|seguro de|luz|agua|gas|internet|fibra)\b/.test(
      norm
    );
  const hasEventWords =
    !allDay ||
    /\b(reunion|cita|medico|dentista|peluqueria|cena|comida|desayuno|cafe|quedar|clase|concierto|viaje|vuelo|tren|consulta|revision|evento)\b/.test(
      norm
    );

  let kind: VoiceNoteKind = 'tarea';
  if (hasBirthdayWords && !/\bregalo\b/.test(norm) && !amountText) {
    kind = 'cumple';
    allDay = true;
  } else if (hasGratitudeWords) {
    kind = 'gratitud';
  } else if (hasPaymentWords) {
    kind = 'pago';
    if (freq === 'once' && /\bibi\b/.test(norm)) freq = 'yearly';
    if (freq === 'once' && /\b(comedor|alquiler|hipoteca|comunidad|fibra|internet|gimnasio)\b/.test(norm)) {
      freq = hasExplicitDayOfMonth ? 'monthly' : 'once';
    }
  } else if (hasEventWords) {
    kind = 'evento';
  }

  // 7. Build clean title
  let clean = original;

  // Strip time/date/amount spans matched (normalized comparison)
  spansToStrip.forEach((sp) => {
    if (!sp) return;
    const escaped = sp.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    clean = clean.replace(new RegExp(escaped, 'gi'), ' ');
    // Also try accent-aware clean for simple words
    const plain = stripAccents(sp);
    if (plain !== sp) {
      const escPlain = plain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      clean = clean.replace(new RegExp(escPlain, 'gi'), ' ');
    }
  });

  // Strip trailing frequency clauses for cleaner payment/event titles
  clean = clean
    .replace(/\b(?:cada\s+(?:mes|dos\s+meses|2\s+meses|tres\s+meses|3\s+meses|seis\s+meses|6\s+meses|a[ñn]o)|todos\s+los\s+(?:meses|a[ñn]os))\b/gi, ' ')
    .replace(/\b(?:hoy|ma[ñn]ana)\b/gi, (m, offset, str) => {
      // Only remove standalone leading/trailing hoy/mañana
      const before = str.slice(0, offset).trim();
      const after = str.slice(offset + m.length).trim();
      if (!before || !after) return ' ';
      return m;
    });

  // Strip common Spanish command prefixes
  clean = clean
    .replace(
      /^(?:apunta(?:me)?|anota(?:me)?|recu[ée]rdame|recordar|a[ñn]ad[ea]|pon(?:me)?|crea(?:me)?|guarda(?:me)?)\s+(?:que\s+)?/i,
      ''
    )
    .replace(/^(?:tengo\s+que|hay\s+que|he\s+de)\s+/i, '')
    .replace(/^(?:una\s+tarea|un\s+evento|una\s+cita|un\s+pago|un\s+recibo|un\s+cumplea[ñn]os)\s*(?:de|para|:)?\s*/i, '')
    .trim();

  if (kind === 'pago') {
    clean = clean
      .replace(/^(?:pagar(?:\s+el|\s+la|\s+los|\s+las)?|el\s+pago\s+de(?:l)?|pago\s+de(?:l)?)\s+/i, '')
      .trim();
  } else if (kind === 'cumple') {
    clean = clean
      .replace(/^(?:el\s+)?cumplea[ñn]os\s+de\s+/i, '')
      .replace(/^(?:el\s+)?cumple\s+de\s+/i, '')
      .trim();
  } else if (kind === 'gratitud') {
    clean = clean
      .replace(/^(?:hoy\s+)?(?:agradezco|doy\s+gracias\s+por|gracias\s+por)\s+/i, '')
      .trim();
  }

  clean = clean
    .replace(/\b(?:el|la|de|por|para|en|a)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/^[,\s.:;-]+|[,\s.:;-]+$/g, '')
    .trim();

  const finalTitleRaw = clean || original;
  const finalTitle = finalTitleRaw.charAt(0).toUpperCase() + finalTitleRaw.slice(1);

  if (freq === 'once') {
    dayOfMonth = Number(date.slice(8, 10)) || dayOfMonth;
  }

  return {
    kind,
    title: finalTitle,
    date,
    allDay,
    start,
    dur,
    amountText,
    freq,
    dayOfMonth,
    cat,
    birthYear,
    notes: original !== finalTitle ? '' : '',
  };
}

export { iso };
