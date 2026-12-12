import type { EventColor, HabitPeriod, MainTab, PaymentCat, PaymentFreq } from '../types/universe';

export const SUG = [
  'Soy suficiente tal y como soy',
  'Merezco descansar sin culpa',
  'Confío en mi ritmo',
  'Lo que es para mí llega con calma',
  'Cuido de mí con ternura',
];

export const AREAS = [
  'Personal',
  'Salud y bienestar',
  'Relaciones',
  'Trabajo y negocios',
  'Economía',
  'Aprendizaje',
  'Espiritualidad',
  'Ocio y viajes',
];

export const QS = [
  '¿Qué te enorgullece de este año?',
  '¿Qué te ha enseñado?',
  '¿Qué momento guardarías para siempre?',
  '¿Qué te gustaría soltar?',
  '¿Qué quieres cultivar el año que viene?',
  'Una palabra o una intención para el próximo año',
];

export const QD: [string, [string, string, string]][] = [
  ['¿Cómo quieres que sea hoy?', ['Tranquilo', 'Productivo', 'Libre']],
  ['¿Qué necesita tu cuerpo?', ['Moverse', 'Descansar', 'Comer bien']],
  ['¿Qué te daría alegría hoy?', ['Un paseo', 'Música', 'Compañía']],
  ['¿Cómo está tu energía?', ['Alta', 'Media', 'Baja']],
  ['¿Qué quieres soltar hoy?', ['Prisa', 'Dudas', 'Exigencia']],
  ['¿Qué color te define hoy?', ['Terracota', 'Salvia', 'Rosa']],
  ['¿Qué te gustaría cuidar?', ['Mi cuerpo', 'Mi mente', 'Mi casa']],
  ['¿Cuál es tu prioridad hoy?', ['Una tarea', 'Descansar', 'Alguien']],
  ['¿Cómo te hablas hoy?', ['Con ternura', 'Con paciencia', 'Con orgullo']],
  ['¿Qué te hace falta hoy?', ['Calma', 'Ánimo', 'Foco']],
  ['¿Qué pequeño gesto harás por ti?', ['Una pausa', 'Agua', 'Aire fresco']],
  ['¿Qué te inspira hoy?', ['Naturaleza', 'Una charla', 'Un libro']],
];

export const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const MESES_LOWER = [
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

export const DIA = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export const MON = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export const DL = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export const RQ = [
  '¿Qué te enorgullece de este mes?',
  '¿Qué te ha enseñado?',
  '¿Qué momento guardarías para siempre?',
  '¿Qué te gustaría soltar?',
  '¿Qué quieres cultivar el mes que viene?',
];

export const RSP = [
  '¿Qué semilla quieres plantar este año?',
  '¿A quién o a qué has cuidado con más ternura?',
  '¿Qué está floreciendo en ti?',
  '¿Qué has empezado de nuevo?',
  '¿Qué te ha dado una alegría sencilla?',
  '¿Cómo va tu año comparado con lo que soñaste en enero?',
  '¿Qué te ha hecho sentir libre?',
  '¿Qué descanso necesitabas y te has dado?',
  '¿Qué quieres retomar con calma?',
  '¿Qué estás soltando, como las hojas que caen?',
  '¿Qué agradeces de este año hasta ahora?',
  '¿Qué te llevas de este año y qué le dices al año que viene?',
];

export const SYM: [string, string, string][] = [
  ['calambres', 'Calambres', '<path d="M3 14l3-4 3 6 3-8 3 8 3-6 3 4"/>'],
  ['cabeza', 'Dolor de cabeza', '<path d="M13 3L6 13h5l-1 8 7-10h-5z"/>'],
  ['hinchazon', 'Hinchazón', '<ellipse cx="12" cy="11" rx="6.5" ry="8"/><path d="M12 19v3"/>'],
  ['cansancio', 'Cansancio', '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>'],
  ['animo', 'Ánimo bajo', '<circle cx="12" cy="12" r="8.5"/><circle cx="9.2" cy="10" r=".7"/><circle cx="14.8" cy="10" r=".7"/><path d="M8.5 16.5q3.5-3 7 0"/>'],
  ['antojos', 'Antojos', '<path d="M4 13a8 8 0 0116 0z"/><path d="M5 17h14"/>'],
  ['acne', 'Acné', '<circle cx="8" cy="9" r="1.6"/><circle cx="15" cy="8" r="1.2"/><circle cx="12" cy="15" r="1.8"/>'],
  ['sensib', 'Sensibilidad', '<path d="M12 19s-7-4.4-7-9.5A3.8 3.8 0 0112 7a3.8 3.8 0 017 2.5C19 14.6 12 19 12 19z"/>'],
];

export const INT: ['ligera' | 'media' | 'abundante', string][] = [
  ['ligera', 'Ligera'],
  ['media', 'Media'],
  ['abundante', 'Abundante'],
];

export const PRI = ['Sin prioridad', 'Baja', 'Media', 'Alta'];

export const PER: Record<HabitPeriod, string> = {
  day: 'al día',
  week: 'a la semana',
  month: 'al mes',
  year: 'al año',
};

export const PL: Record<HabitPeriod, string> = {
  day: 'hoy',
  week: 'esta semana',
  month: 'este mes',
  year: 'este año',
};

export const UN: Record<HabitPeriod, [string, string]> = {
  day: ['día', 'días'],
  week: ['semana', 'semanas'],
  month: ['mes', 'meses'],
  year: ['año', 'años'],
};

export const EVC: Record<EventColor, string> = {
  acc: 'var(--acc)',
  sage: 'var(--sage)',
  rose: 'var(--rose)',
  nude: 'var(--nude)',
  wine: '#8E3B46',
  lav: '#9C82B5',
  gold: '#C9A24D',
  sky: '#7F9AA8',
};

export const EVC_LABEL: Record<EventColor, string> = {
  acc: 'Terracota',
  sage: 'Salvia',
  rose: 'Rosa',
  nude: 'Arena',
  wine: 'Vino',
  lav: 'Lavanda',
  gold: 'Ámbar',
  sky: 'Bruma',
};

export const REMINDER_OPTS: [string, string][] = [
  ['0', 'A la hora'],
  ['5', '5 min antes'],
  ['10', '10 min antes'],
  ['15', '15 min antes'],
  ['30', '30 min antes'],
  ['60', '1 hora antes'],
  ['120', '2 horas antes'],
  ['1440', '1 día antes'],
  ['10080', '1 semana antes'],
];

export const PAYMENT_CAT_LIST: [PaymentCat, string][] = [
  ['casa', 'Casa y recibos'],
  ['familia', 'Familia y cole'],
  ['regalos', 'Regalos'],
  ['coche', 'Coche'],
  ['salud', 'Salud'],
  ['suscripciones', 'Suscripciones'],
  ['otros', 'Otros'],
];

export const PAYMENT_CAT_LABEL: Record<PaymentCat, string> = {
  casa: 'Casa y recibos',
  familia: 'Familia y cole',
  regalos: 'Regalos',
  coche: 'Coche',
  salud: 'Salud',
  suscripciones: 'Suscripciones',
  otros: 'Otros',
};

export const PAYMENT_FREQ_LIST: [PaymentFreq, string][] = [
  ['once', 'Puntual (una vez)'],
  ['monthly', 'Cada mes'],
  ['bimonthly', 'Cada 2 meses'],
  ['quarterly', 'Cada 3 meses'],
  ['semiannual', 'Cada 6 meses'],
  ['yearly', 'Cada año'],
];

export const PAYMENT_FREQ_LABEL: Record<PaymentFreq, string> = {
  once: 'Puntual',
  monthly: 'Cada mes',
  bimonthly: 'Cada 2 meses',
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  yearly: 'Cada año',
};

export const NAV_ORDER: MainTab[] = ['hoy', 'calendario', 'yo', 'mundo'];

export const NAV_NAMES: Record<MainTab, string> = {
  hoy: 'Hoy',
  calendario: 'Calendario',
  yo: 'Mi yo',
  mundo: 'Mi mundo',
};

export const SEC_COLORS: Record<MainTab, string> = {
  hoy: '#B9826B',
  calendario: '#766052',
  yo: '#D9BFC0',
  mundo: '#D8BFB0',
};

export const NAV_ICONS: Record<MainTab, string> = {
  hoy: '<circle cx="20" cy="20" r="14.5" fill="#F2DCA2" fill-opacity=".38"/><ellipse cx="20" cy="7.3" rx="2.3" ry="4.5" fill="#E4BA5E" stroke="#B9826B" stroke-opacity=".45" stroke-width=".8"/><ellipse cx="20" cy="32.7" rx="2.3" ry="4.5" fill="#E4BA5E" stroke="#B9826B" stroke-opacity=".45" stroke-width=".8"/><ellipse cx="7.3" cy="20" rx="4.5" ry="2.3" fill="#E4BA5E" stroke="#B9826B" stroke-opacity=".45" stroke-width=".8"/><ellipse cx="32.7" cy="20" rx="4.5" ry="2.3" fill="#E4BA5E" stroke="#B9826B" stroke-opacity=".45" stroke-width=".8"/><ellipse cx="20" cy="8.4" rx="1.9" ry="3.7" transform="rotate(45 20 20)" fill="#D89A7E" fill-opacity=".92" stroke="#B9826B" stroke-opacity=".45" stroke-width=".8"/><ellipse cx="20" cy="8.4" rx="1.9" ry="3.7" transform="rotate(135 20 20)" fill="#D89A7E" fill-opacity=".92" stroke="#B9826B" stroke-opacity=".45" stroke-width=".8"/><ellipse cx="20" cy="8.4" rx="1.9" ry="3.7" transform="rotate(225 20 20)" fill="#D89A7E" fill-opacity=".92" stroke="#B9826B" stroke-opacity=".45" stroke-width=".8"/><ellipse cx="20" cy="8.4" rx="1.9" ry="3.7" transform="rotate(315 20 20)" fill="#D89A7E" fill-opacity=".92" stroke="#B9826B" stroke-opacity=".45" stroke-width=".8"/><circle cx="20" cy="20" r="7.5" fill="#F1CF7A" stroke="#B9826B" stroke-width="1.15"/><circle cx="17.8" cy="17.6" r="2.5" fill="#FFFCF7" fill-opacity=".55"/><circle cx="20.6" cy="20.6" r="3.4" fill="#E2A45E" fill-opacity=".28"/>',
  calendario: '<rect x="9" y="10.5" width="24" height="23" rx="5.2" fill="#D8BFB0" fill-opacity=".42"/><rect x="7" y="8.5" width="24.5" height="23.5" rx="5.2" fill="#FFFCF7" stroke="#8A6E5C" stroke-width="1.2"/><path d="M7 13.7A5.2 5.2 0 0 1 12.2 8.5h14.1a5.2 5.2 0 0 1 5.2 5.2v2.3H7v-2.3z" fill="#C98F78" stroke="#8A6E5C" stroke-width="1.15"/><path d="M14 5.8v4.6M24.5 5.8v4.6" stroke="#766052" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="20.4" r="1.35" fill="#D8BFB0"/><circle cx="19.2" cy="20.4" r="1.35" fill="#D8BFB0"/><circle cx="25.5" cy="20.4" r="1.35" fill="#D8BFB0"/><circle cx="13" cy="26.2" r="1.35" fill="#D8BFB0"/><circle cx="25.5" cy="26.2" r="1.35" fill="#D8BFB0"/><circle cx="19.2" cy="26.2" r="3.1" fill="#A7AA91" stroke="#7F836C" stroke-width=".9"/><circle cx="19.2" cy="26.2" r="1.1" fill="#FFFCF7"/><ellipse cx="32.4" cy="9.2" rx="2.4" ry="4.4" transform="rotate(34 32.4 9.2)" fill="#9FB0A2" stroke="#7F8F82" stroke-width=".8"/><ellipse cx="34.2" cy="13.2" rx="1.9" ry="3.4" transform="rotate(64 34.2 13.2)" fill="#A7AA91" stroke="#7F836C" stroke-width=".8"/>',
  yo: '<circle cx="20" cy="21" r="14" fill="#E6CBCB" fill-opacity=".3"/><ellipse cx="11.5" cy="27.2" rx="3.4" ry="7.2" transform="rotate(-58 11.5 27.2)" fill="#A7AA91" fill-opacity=".92" stroke="#7F836C" stroke-width=".9"/><ellipse cx="28.5" cy="27.2" rx="3.4" ry="7.2" transform="rotate(58 28.5 27.2)" fill="#8F937B" fill-opacity=".92" stroke="#6E735D" stroke-width=".9"/><ellipse cx="20" cy="18.5" rx="4.6" ry="9.2" transform="rotate(-44 20 28.5)" fill="#E6CBCB" stroke="#B9826B" stroke-opacity=".55" stroke-width=".9"/><ellipse cx="20" cy="18.5" rx="4.6" ry="9.2" transform="rotate(44 20 28.5)" fill="#E6CBCB" stroke="#B9826B" stroke-opacity=".55" stroke-width=".9"/><ellipse cx="20" cy="18" rx="4.5" ry="10.2" transform="rotate(-22 20 29)" fill="#D9BFC0" stroke="#B9826B" stroke-opacity=".6" stroke-width=".95"/><ellipse cx="20" cy="18" rx="4.5" ry="10.2" transform="rotate(22 20 29)" fill="#D9BFC0" stroke="#B9826B" stroke-opacity=".6" stroke-width=".95"/><ellipse cx="20" cy="17.5" rx="4.8" ry="11.2" fill="#D58E9B" stroke="#9C5E67" stroke-opacity=".65" stroke-width="1.05"/><circle cx="20" cy="23.5" r="2.1" fill="#E8C677" stroke="#B9826B" stroke-width=".75"/><path d="M16.5 29.2q3.5 1.8 7 0" fill="none" stroke="#8F937B" stroke-width="1.2" stroke-linecap="round"/>',
  mundo: '<path d="M32.52 14.98A14.8 4.4 -24 0 0 5.48 27.02" fill="none" stroke="#C98F78" stroke-opacity=".42" stroke-width="1.4" stroke-linecap="round"/><circle cx="19" cy="21" r="10.5" fill="#C7D7CE" stroke="#7F8F82" stroke-width="1.15"/><path d="M12.5 15.8c2-.5 3.8.5 4.2 2.2.3 1.4-1.1 2.4-.8 4 .3 1.3 1.5 2.2 2 3.3-2.5-.2-5.2-2.2-6-5-.4-1.6 0-3.2.6-4.5z" fill="#8F937B" fill-opacity=".88"/><path d="M22.2 13.8c1.9.7 3.6 2.2 4.3 4.1-.7.7-1.7.8-2.2 1.7-.5.9.5 1.9.3 3-.3 1.5-1.5 2.6-2.9 3-.6-1.2-.2-2.7-.9-3.9-.8-1.4-2.3-1.4-2.5-2.8-.2-1.6 1.7-3.4 3.9-5.1z" fill="#A7AA91" fill-opacity=".9"/><circle cx="15.2" cy="16.4" r="2.2" fill="#FFFCF7" fill-opacity=".45"/><path d="M5.48 27.02A14.8 4.4 -24 0 0 32.52 14.98" fill="none" stroke="#C98F78" stroke-width="1.65" stroke-linecap="round"/><path d="M32.5 5.2l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="#C9A24D" stroke="#B9826B" stroke-opacity=".45" stroke-width=".6"/><circle cx="8.8" cy="10.8" r="2" fill="#B5A1C9" fill-opacity=".85" stroke="#9C82B5" stroke-width=".6"/>',
};

export const CALENDAR_DIAL_SVG =
  '<rect x="4.2" y="5.6" width="15.6" height="14.2" rx="3.2"/><path d="M4.2 10h15.6M8.6 3.5v3.4M15.4 3.5v3.4"/><circle cx="12" cy="14.8" r="1.45"/>';

export const CHECK_SVG =
  '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-6.5"/></svg>';

export const GEAR_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/></svg>';

export const DROP_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 4.5 5.5 7 5.5 10.5a5.5 5.5 0 01-11 0C6.5 10 9 7.5 12 3z" fill="currentColor"/></svg>';

export const DROP_OUTLINE_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c2.8 4.2 5.2 6.6 5.2 10a5.2 5.2 0 01-10.4 0c0-3.4 2.4-5.8 5.2-10z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';

export const OV_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" fill="currentColor"/></svg>';

export const CAKE_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5c1 1.1 1 2.4 0 3.3-1-.9-1-2.2 0-3.3z" fill="currentColor" stroke="none"/><path d="M12 6.5V9"/><rect x="4.5" y="13" width="15" height="7" rx="2"/><path d="M6.5 13V10.5A1.5 1.5 0 018 9h8a1.5 1.5 0 011.5 1.5V13"/><path d="M4.5 16c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0"/></svg>';

export const RECEIPT_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-2.5-1.5L13 21l-2.5-1.5L8 21l-2-1.5V3z"/><path d="M9 8h6M9 12h6M9 16h3.5"/></svg>';

export const WIDGET_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="7.5" height="7.5" rx="2"/><rect x="13" y="4" width="7.5" height="7.5" rx="2"/><rect x="3.5" y="13.5" width="7.5" height="6.5" rx="2"/><rect x="13" y="13.5" width="7.5" height="6.5" rx="2"/></svg>';

export const HABIT_ICONS = {
  drop: '<path d="M12 4c3 4 5 6.5 5 9.5a5 5 0 01-10 0C7 10.5 9 8 12 4z"/>',
  leaf: '<path d="M5 19c0-8 4-13 14-14 0 9-5 13-12 13"/><path d="M5 19c3-4 6-7 9-9"/>',
  book: '<path d="M4 5.5C7 4 10 4.5 12 6c2-1.5 5-2 8-.5V19c-3-1.5-6-1-8 .5C10 18 7 17.5 4 19z"/><path d="M12 6v13"/>',
  moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  heart: '<path d="M12 19s-7-4.4-7-9.5A3.8 3.8 0 0112 7a3.8 3.8 0 017 2.5C19 14.6 12 19 12 19z"/>',
  run: '<circle cx="14" cy="5" r="1.8"/><path d="M8 20l3-6 3 2 2-5M11 14l-1-4 4-1 3 3"/>',
  pen: '<path d="M5 20l3.5-1 10-10a2.1 2.1 0 00-3-3l-10 10z"/><path d="M14 7l3 3"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
};

export const HABIT_KEYWORDS: [string, string][] = [
  ['agua', 'drop'],
  ['beber', 'drop'],
  ['medit', 'leaf'],
  ['respir', 'leaf'],
  ['leer', 'book'],
  ['lectura', 'book'],
  ['dorm', 'moon'],
  ['sueñ', 'moon'],
  ['sol', 'sun'],
  ['pase', 'sun'],
  ['camin', 'run'],
  ['ejerc', 'run'],
  ['deporte', 'run'],
  ['entren', 'run'],
  ['escrib', 'pen'],
  ['diario', 'pen'],
  ['gratit', 'heart'],
];

const WC: Record<string, string> = { rose: '#D9BFC0', sage: '#A7AA91', nude: '#D8BFB0' };
const PC: Record<string, string> = { acc: '#B9826B', rose: '#C99A9C', sage: '#8F937B' };

export const ADN = {
  washi: (c?: string) =>
    `<svg class="adn w" viewBox="0 0 92 28" width="92" height="28" aria-hidden="true"><path d="M3 4L89 2L87 8L90 14L87 20L89 26L3 25L6 19L3 14L6 8Z" fill="${WC[c || 'rose']}" fill-opacity=".85"/><g stroke="#fff" stroke-opacity=".45" stroke-width="2"><path d="M22 3v22M38 3v22M54 3v22M70 3v22"/></g></svg>`,
  pin: (c?: string) =>
    `<svg class="adn p" viewBox="0 0 30 34" width="28" height="32" aria-hidden="true"><ellipse cx="17" cy="29" rx="7" ry="2.4" fill="#3b2c22" opacity=".18"/><path d="M15 17L15 30" stroke="#8a7a6d" stroke-width="1.6" stroke-linecap="round"/><circle cx="15" cy="12" r="9.5" fill="${PC[c || 'acc']}"/><circle cx="11.5" cy="8.5" r="3" fill="#fff" opacity=".4"/></svg>`,
  clip: () =>
    '<svg class="adn c" viewBox="0 0 26 44" width="24" height="40" aria-hidden="true"><path d="M8 8v24a5 5 0 0 0 10 0V10a3 3 0 0 0-6 0v20" fill="none" stroke="#9c9388" stroke-width="2" stroke-linecap="round"/></svg>',
  pinza: () =>
    '<svg class="adn n" viewBox="0 0 24 46" width="22" height="42" aria-hidden="true"><path d="M4 3h6v20l-2 4v16H4zM14 3h6v38h-4V27l-2-4z" fill="#D8BFB0" stroke="#B9826B" stroke-width="1"/><circle cx="12" cy="24" r="2.5" fill="#9c9388"/></svg>',
};

const pet = (
  n: number,
  cy: number,
  rx: number,
  ry: number,
  off: number,
  fill: string,
  op: number
) =>
  Array.from(
    { length: n },
    (_, i) =>
      `<ellipse cx="0" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${off + (i * 360) / n})" fill="${fill}" fill-opacity="${op}" stroke="#B9826B" stroke-opacity=".35" stroke-width=".7"/>`
  ).join('');

const stem = (a: [number, number], b: [number, number], c: [number, number], col: string) =>
  `<path d="M${a}Q${b} ${c}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round"/>`;

function leafAlong(
  a: [number, number],
  b: [number, number],
  c: [number, number],
  n: number,
  fill: string,
  rx: number,
  ry: number,
  ang: number
) {
  let o = '';
  for (let i = 0; i < n; i++) {
    const t = (i + 0.6) / (n + 0.2);
    const u = 1 - t;
    const x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0];
    const y = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
    const k = 1 - t * 0.45;
    [-1, 1].forEach((sg) => {
      o += `<ellipse cx="${(x + sg * rx * 0.9).toFixed(1)}" cy="${y.toFixed(1)}" rx="${(rx * k).toFixed(1)}" ry="${(ry * k).toFixed(1)}" transform="rotate(${sg * ang} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${fill}" fill-opacity=".9"/>`;
    });
  }
  return o;
}

export type BotanicalKey =
  | 'peonia'
  | 'rosa'
  | 'helecho'
  | 'mariposa'
  | 'rama-eucalipto'
  | 'margarita'
  | 'espiga'
  | 'lavanda';

export const BOTANICAL_ILL: Record<BotanicalKey, () => string> = {
  peonia: () =>
    '<svg viewBox="0 0 120 120"><ellipse cx="38" cy="100" rx="12" ry="26" transform="rotate(-35 38 100)" fill="#A7AA91" fill-opacity=".8"/><ellipse cx="80" cy="102" rx="11" ry="24" transform="rotate(38 80 102)" fill="#8F937B" fill-opacity=".8"/><g transform="translate(60 56)">' +
    pet(8, -20, 14, 20, 0, '#E6CBCB', 0.95) +
    pet(6, -14, 11, 16, 22, '#D9BFC0', 1) +
    pet(5, -8, 8, 11, 10, '#CBA2A5', 1) +
    '<circle r="4" fill="#B9826B" opacity=".85"/></g></svg>',
  rosa: () =>
    '<svg viewBox="0 0 120 120"><ellipse cx="34" cy="96" rx="11" ry="22" transform="rotate(-45 34 96)" fill="#A7AA91" fill-opacity=".8"/><ellipse cx="86" cy="96" rx="11" ry="22" transform="rotate(45 86 96)" fill="#8F937B" fill-opacity=".8"/><g transform="translate(60 54)"><circle r="30" fill="#E2B9B3"/><circle r="22" fill="#D9A5A0"/><circle r="14" fill="#CF958F"/><path d="M-6 0a6 6 0 1 1 6 6a10 10 0 1 1 -10 -10a15 15 0 1 1 15 15" fill="none" stroke="#B9826B" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/></g></svg>',
  helecho: () =>
    '<svg viewBox="0 0 120 120">' +
    stem([34, 114], [44, 58], [84, 6], '#7F836C') +
    leafAlong([34, 114], [44, 58], [84, 6], 10, '#9A9E86', 3.2, 11, 62) +
    '</svg>',
  mariposa: () =>
    '<svg viewBox="0 0 120 120"><g transform="translate(60 60)"><ellipse cx="-24" cy="-14" rx="26" ry="18" transform="rotate(-28 -24 -14)" fill="#C98F78" fill-opacity=".92"/><ellipse cx="24" cy="-14" rx="26" ry="18" transform="rotate(28 24 -14)" fill="#C98F78" fill-opacity=".92"/><ellipse cx="-18" cy="16" rx="17" ry="12" transform="rotate(25 -18 16)" fill="#E3C3AE"/><ellipse cx="18" cy="16" rx="17" ry="12" transform="rotate(-25 18 16)" fill="#E3C3AE"/><circle cx="-26" cy="-16" r="4" fill="#F7F2EA" fill-opacity=".7"/><circle cx="26" cy="-16" r="4" fill="#F7F2EA" fill-opacity=".7"/><ellipse cx="0" cy="0" rx="3" ry="22" fill="#766052"/><path d="M0 -22Q-8 -36 -14 -38M0 -22Q8 -36 14 -38" stroke="#766052" fill="none" stroke-width="1.3" stroke-linecap="round"/></g></svg>',
  'rama-eucalipto': () =>
    '<svg viewBox="0 0 120 120">' +
    stem([16, 114], [54, 66], [102, 12], '#7F8F82') +
    leafAlong([16, 114], [54, 66], [102, 12], 7, '#9FB0A2', 7, 8, 18) +
    '</svg>',
  margarita: () =>
    '<svg viewBox="0 0 120 120"><path d="M60 70V116" stroke="#8F937B" stroke-width="2"/><ellipse cx="44" cy="100" rx="8" ry="16" transform="rotate(-40 44 100)" fill="#A7AA91" fill-opacity=".8"/><g transform="translate(60 48)">' +
    pet(12, -17, 6, 14, 0, '#FFFCF7', 1) +
    '<circle r="7" fill="#D8BFB0" stroke="#B9826B" stroke-opacity=".5"/></g></svg>',
  espiga: () =>
    '<svg viewBox="0 0 120 120">' +
    stem([52, 114], [58, 66], [70, 14], '#B9826B') +
    leafAlong([52, 114], [58, 66], [70, 14], 6, '#D8B47C', 5.2, 10, 34) +
    '<circle cx="70" cy="14" r="4.5" fill="#C9A24D" fill-opacity=".85"/></svg>',
  lavanda: () =>
    '<svg viewBox="0 0 120 120">' +
    stem([42, 114], [54, 66], [76, 16], '#7F8F82') +
    stem([58, 114], [62, 72], [88, 28], '#8F937B') +
    leafAlong([54, 66], [66, 40], [76, 16], 5, '#9C82B5', 4.5, 6, 26) +
    leafAlong([62, 72], [75, 50], [88, 28], 4, '#B5A1C9', 4, 5.5, 26) +
    '</svg>',
};

export const SECTION_BOTANICAL: Partial<
  Record<MainTab, [keyof typeof ADN, string | undefined, BotanicalKey, 'l' | 'r']>
> = {
  calendario: ['pin', 'acc', 'rama-eucalipto', 'l'],
  yo: ['pin', 'rose', 'rosa', 'l'],
};

export interface MundoCardDef {
  id: 'habitos' | 'pagos' | 'widgets' | 'libros' | 'cine' | 'momentos' | 'proyectos' | 'anio';
  title: string;
  desc: string;
  ill: BotanicalKey;
  ornament: keyof typeof ADN;
  color?: string;
  live: boolean;
}

export const MUNDO_CARDS: MundoCardDef[] = [
  {
    id: 'habitos',
    title: 'Hábitos',
    desc: 'Pequeños gestos, constancia suave.',
    ill: 'peonia',
    ornament: 'washi',
    color: 'sage',
    live: true,
  },
  {
    id: 'pagos',
    title: 'Pagos',
    desc: 'Recibos fijos, fechas clave y cosas por pagar.',
    ill: 'espiga',
    ornament: 'pinza',
    color: 'nude',
    live: true,
  },
  {
    id: 'widgets',
    title: 'Widgets',
    desc: 'Tus widgets del calendario para Hoy o para llevar.',
    ill: 'lavanda',
    ornament: 'washi',
    color: 'rose',
    live: true,
  },
  {
    id: 'libros',
    title: 'Libros',
    desc: 'Tus lecturas, con calma y una buena taza de té.',
    ill: 'rama-eucalipto',
    ornament: 'washi',
    color: 'sage',
    live: true,
  },
  {
    id: 'cine',
    title: 'Cine',
    desc: 'Películas, series y la música que te acompañó.',
    ill: 'margarita',
    ornament: 'pin',
    color: 'rose',
    live: true,
  },
  {
    id: 'momentos',
    title: 'Momentos',
    desc: 'Viajes, fotos y recuerdos que quieres guardar.',
    ill: 'mariposa',
    ornament: 'clip',
    live: true,
  },
  {
    id: 'proyectos',
    title: 'Proyectos',
    desc: 'Costura, crochet y todo lo que haces con tus manos.',
    ill: 'helecho',
    ornament: 'washi',
    color: 'nude',
    live: true,
  },
  {
    id: 'anio',
    title: 'Mi año',
    desc: 'Tu retrospectiva y tus reflexiones.',
    ill: 'rosa',
    ornament: 'pin',
    color: 'acc',
    live: true,
  },
];
