import type { TarotCard } from '../types/universe';

const INK = '#5d4a3f';
const P = {
  skin: '#EBCBB0',
  cream: '#FFF6E4',
  gold: '#E2B94F',
  red: '#B5524A',
  terra: '#C98466',
  olive: '#9AA27F',
  blue: '#7C9CBF',
  rose: '#E3A6B1',
  lila: '#B9A3D3',
  night: '#33395A',
  white: '#FFFDF8',
  green: '#7E9468',
  brown: '#8C6B55',
  gray: '#B9B2AA',
  dgray: '#6E6A66',
  sky: '#F3E3A9',
  water: '#9FB7C9',
  black: '#2F2F3F',
  orange: '#D98A3D',
};

function S(fill: string, w?: number): string {
  return (
    ' fill="' +
    fill +
    '" stroke="' +
    INK +
    '" stroke-width="' +
    (w || 1.3) +
    '" stroke-linejoin="round" stroke-linecap="round"'
  );
}

function circ(x: number, y: number, r: number, f: string, w?: number): string {
  return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + S(f, w) + '/>';
}

function rect(x: number, y: number, w: number, h: number, f: string, rx?: number): string {
  return (
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    (rx || 0) +
    '"' +
    S(f) +
    '/>'
  );
}

function poly(pts: number[][], f: string): string {
  return (
    '<path d="M' +
    pts
      .map((p) => p[0] + ' ' + p[1])
      .join(' L') +
    ' Z"' +
    S(f) +
    '/>'
  );
}

function pth(d: string, f?: string, w?: number): string {
  return '<path d="' + d + '"' + S(f || 'none', w) + '/>';
}

function ell(x: number, y: number, rx: number, ry: number, f: string): string {
  return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"' + S(f) + '/>';
}

function lin(x1: number, y1: number, x2: number, y2: number, w?: number, c?: string): string {
  return (
    '<line x1="' +
    x1 +
    '" y1="' +
    y1 +
    '" x2="' +
    x2 +
    '" y2="' +
    y2 +
    '" stroke="' +
    (c || INK) +
    '" stroke-width="' +
    (w || 1.3) +
    '" stroke-linecap="round"/>'
  );
}

function arm(x1: number, y1: number, x2: number, y2: number, col: string): string {
  return lin(x1, y1, x2, y2, 5, INK) + lin(x1, y1, x2, y2, 3, col);
}

function star(x: number, y: number, r: number, f?: string, n?: number): string {
  const pts: number[][] = [];
  const count = n || 5;
  for (let i = 0; i < count * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / count;
    const rr = i % 2 ? r * 0.42 : r;
    pts.push([+(x + rr * Math.cos(a)).toFixed(1), +(y + rr * Math.sin(a)).toFixed(1)]);
  }
  return poly(pts, f || P.gold);
}

function sunG(x: number, y: number, r: number, f?: string): string {
  let s = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    s += poly(
      [
        [x + (r + 2) * Math.cos(a - 0.12), y + (r + 2) * Math.sin(a - 0.12)],
        [x + (r + 14) * Math.cos(a), y + (r + 14) * Math.sin(a)],
        [x + (r + 2) * Math.cos(a + 0.12), y + (r + 2) * Math.sin(a + 0.12)],
      ],
      P.orange
    );
  }
  return s + circ(x, y, r, f || P.gold);
}

function cloud(x: number, y: number, s?: number): string {
  const k = s || 1;
  return (
    ell(x, y, 26 * k, 9 * k, P.white) +
    ell(x - 14 * k, y - 6 * k, 14 * k, 10 * k, P.white) +
    ell(x + 10 * k, y - 9 * k, 16 * k, 11 * k, P.white)
  );
}

function crown(x: number, y: number, w: number): string {
  return pth(
    'M' +
      (x - w / 2) +
      ' ' +
      y +
      ' L' +
      (x - w / 2) +
      ' ' +
      (y - w * 0.45) +
      ' L' +
      (x - w / 4) +
      ' ' +
      (y - w * 0.2) +
      ' L' +
      x +
      ' ' +
      (y - w * 0.55) +
      ' L' +
      (x + w / 4) +
      ' ' +
      (y - w * 0.2) +
      ' L' +
      (x + w / 2) +
      ' ' +
      (y - w * 0.45) +
      ' L' +
      (x + w / 2) +
      ' ' +
      y +
      ' Z',
    P.gold
  );
}

interface ManOpts {
  belt?: string;
  skin?: string;
  hair?: string;
  hat?: string;
  crown?: boolean;
}

function man(x: number, y: number, h: number, robe: string, o?: ManOpts): string {
  const opts = o || {};
  const hr = h * 0.1;
  const hy = y - h + hr;
  const bt = hy + hr * 1.1;
  let s = '';
  s += pth(
    'M' +
      (x - h * 0.13) +
      ' ' +
      bt +
      ' L' +
      (x + h * 0.13) +
      ' ' +
      bt +
      ' L' +
      (x + h * 0.21) +
      ' ' +
      y +
      ' L' +
      (x - h * 0.21) +
      ' ' +
      y +
      ' Z',
    robe
  );
  if (opts.belt) s += lin(x - h * 0.13, bt + h * 0.3, x + h * 0.13, bt + h * 0.3, 2, opts.belt);
  s += circ(x, hy, hr, opts.skin || P.skin);
  if (opts.hair) {
    s += pth(
      'M' +
        (x - hr) +
        ' ' +
        hy +
        ' Q' +
        x +
        ' ' +
        (hy - hr * 1.9) +
        ' ' +
        (x + hr) +
        ' ' +
        hy +
        ' L' +
        (x + hr * 1.1) +
        ' ' +
        (hy + hr * 2.2) +
        ' L' +
        (x - hr * 1.1) +
        ' ' +
        (hy + hr * 2.2) +
        ' Z',
      opts.hair
    );
  }
  if (opts.hat) {
    s += pth(
      'M' +
        (x - hr * 1.4) +
        ' ' +
        (hy - hr * 0.3) +
        ' Q' +
        x +
        ' ' +
        (hy - hr * 2.6) +
        ' ' +
        (x + hr * 1.4) +
        ' ' +
        (hy - hr * 0.3) +
        ' Z',
      opts.hat
    );
  }
  if (opts.crown) s += crown(x, hy - hr * 0.9, hr * 2.1);
  return s;
}

function horse(x: number, y: number, k: number, col?: string): string {
  const c = col || P.white;
  let s = '';
  s +=
    lin(x - 30 * k, y - 30 * k, x - 34 * k, y, 2.6, INK) +
    lin(x - 18 * k, y - 26 * k, x - 18 * k, y, 2.6, INK) +
    lin(x + 18 * k, y - 26 * k, x + 18 * k, y, 2.6, INK) +
    lin(x + 30 * k, y - 30 * k, x + 34 * k, y, 2.6, INK);
  s += pth(
    'M' +
      (x - 38 * k) +
      ' ' +
      (y - 40 * k) +
      ' Q' +
      (x - 52 * k) +
      ' ' +
      (y - 26 * k) +
      ' ' +
      (x - 44 * k) +
      ' ' +
      (y - 4 * k),
    'none',
    2.4
  );
  s += ell(x, y - 38 * k, 40 * k, 18 * k, c);
  s += poly(
    [
      [x + 26 * k, y - 48 * k],
      [x + 46 * k, y - 76 * k],
      [x + 58 * k, y - 70 * k],
      [x + 40 * k, y - 36 * k],
    ],
    c
  );
  s += ell(x + 56 * k, y - 72 * k, 12 * k, 7 * k, c);
  s += pth(
    'M' +
      (x + 30 * k) +
      ' ' +
      (y - 50 * k) +
      ' Q' +
      (x + 36 * k) +
      ' ' +
      (y - 70 * k) +
      ' ' +
      (x + 44 * k) +
      ' ' +
      (y - 78 * k),
    'none',
    2.2
  );
  return s;
}

function bg(sky: string, ground: string | null, hy?: number): string {
  return (
    '<rect width="200" height="260" fill="' +
    sky +
    '"/>' +
    (ground ? '<rect y="' + hy + '" width="200" height="' + (260 - (hy || 0)) + '" fill="' + ground + '"/>' : '') +
    (ground ? lin(0, hy || 0, 200, hy || 0, 1.2) : '')
  );
}

function simb(palo: string, k: number): string {
  let s = '';
  if (palo === 'bastos') {
    s =
      lin(0, -46, 0, 46, 5, INK) +
      lin(0, -46, 0, 46, 3, P.brown) +
      pth('M0 -22 q-20 -2 -22 -20 q20 2 22 20', P.green) +
      pth('M0 -4 q20 -2 22 -20 q-20 2 -22 20', P.green) +
      pth('M0 16 q-18 -2 -20 -18 q18 2 20 18', P.green);
  } else if (palo === 'copas') {
    s =
      pth('M-20 -34 h40 q0 30 -20 38 q-20 -8 -20 -38 z', P.gold) +
      pth('M-14 -22 q14 10 28 0', 'none', 1.1) +
      rect(-3, 4, 6, 24, P.gold) +
      ell(0, 32, 15, 4.5, P.gold);
  } else if (palo === 'espadas') {
    s =
      poly(
        [
          [0, -46],
          [8, 12],
          [0, 18],
          [-8, 12],
        ],
        '#D9DDE3'
      ) +
      lin(0, -40, 0, 12, 1, INK) +
      rect(-22, 16, 44, 6, P.gold, 2) +
      rect(-3, 22, 6, 20, P.brown, 1) +
      circ(0, 45, 4, P.gold);
  } else {
    s = circ(0, 0, 32, P.gold) + circ(0, 0, 25, 'none', 1) + star(0, 0, 18, 'none');
  }
  return '<g transform="scale(' + k + ')">' + s + '</g>';
}

function en(x: number, y: number, k: number, palo: string): string {
  return '<g transform="translate(' + x + ' ' + y + ')">' + simb(palo, k) + '</g>';
}

const PIPS: Record<number, number[][]> = {
  2: [
    [100, 70],
    [100, 190],
  ],
  3: [
    [100, 52],
    [100, 130],
    [100, 208],
  ],
  4: [
    [62, 72],
    [138, 72],
    [62, 188],
    [138, 188],
  ],
  5: [
    [62, 72],
    [138, 72],
    [100, 130],
    [62, 188],
    [138, 188],
  ],
  6: [
    [62, 56],
    [138, 56],
    [62, 130],
    [138, 130],
    [62, 204],
    [138, 204],
  ],
  7: [
    [62, 56],
    [138, 56],
    [62, 130],
    [138, 130],
    [62, 204],
    [138, 204],
    [100, 93],
  ],
  8: [
    [62, 56],
    [138, 56],
    [62, 130],
    [138, 130],
    [62, 204],
    [138, 204],
    [100, 93],
    [100, 167],
  ],
  9: [
    [56, 52],
    [100, 52],
    [144, 52],
    [56, 130],
    [100, 130],
    [144, 130],
    [56, 208],
    [100, 208],
    [144, 208],
  ],
  10: [
    [62, 42],
    [138, 42],
    [62, 100],
    [138, 100],
    [62, 158],
    [138, 158],
    [62, 216],
    [138, 216],
    [100, 71],
    [100, 187],
  ],
};

const FONDO: Record<string, [string, string, number]> = {
  bastos: ['#F2D9A6', '#C98466', 190],
  copas: ['#F3D5D8', '#9FB7C9', 190],
  espadas: ['#D8D3E6', '#B9B2AA', 200],
  oros: ['#EFE3B9', '#9AA27F', 195],
};

const ROBA: Record<string, string> = {
  bastos: '#C98466',
  copas: '#7C9CBF',
  espadas: '#9C93B8',
  oros: '#B08D3C',
};

function menor(c: TarotCard): string {
  const p = c.grupo;
  const f = FONDO[p];
  const n = c.numero;
  let s = bg(f[0], f[1], f[2]);
  const r = ROBA[p];
  if (n === 1) {
    s += cloud(100, 235, 1.5) + sunG(100, 95, 46, '#FBEFC7').replace(/fill="#E2B94F"/g, 'fill="#FBEFC7"');
    s += en(100, 110, 1.7, p);
  } else if (n <= 10) {
    const k = n >= 9 ? 0.52 : n >= 7 ? 0.62 : 0.72;
    PIPS[n].forEach((q) => {
      s += en(q[0], q[1], k, p);
    });
  } else if (n === 11) {
    s += man(100, 215, 150, r, { hat: r, belt: P.gold });
    s += arm(88, 120, 60, 150, r);
    s += arm(112, 120, 138, 100, r);
    s += en(142, 88, 0.5, p);
    s += pth('M96 72 q10 -34 24 -30', 'none', 2);
  } else if (n === 12) {
    s += horse(86, 228, 1.5, P.white);
    s += man(104, 160, 92, r, { hat: '#D9DDE3', belt: P.gold });
    s += pth('M104 70 q-4 -24 8 -30', 'none', 2.4);
    s += arm(112, 128, 140, 112, r);
    s += en(148, 96, 0.5, p);
  } else {
    s += rect(54, 40, 92, 200, '#8C6B55', 10) + rect(66, 56, 68, 180, '#A98466', 8);
    s += man(100, 232, 170, r, { crown: true, belt: P.gold });
    s += arm(88, 138, 58, 176, r);
    s += arm(112, 138, 142, 112, r);
    if (n === 13) {
      s += pth('M80 56 q20 -26 40 0', 'none', 2);
      s += en(150, 96, 0.55, p);
    } else {
      s += lin(150, 52, 150, 150, 3, INK);
      s += en(150, 86, 0.5, p);
    }
  }
  return s;
}

const MAYOR: (() => string)[] = [
  () =>
    bg(P.sky, null) +
    sunG(150, 52, 20) +
    poly(
      [
        [0, 190],
        [62, 118],
        [118, 190],
      ],
      P.white
    ) +
    poly(
      [
        [70, 190],
        [132, 140],
        [200, 190],
      ],
      '#E9E4DA'
    ) +
    poly(
      [
        [0, 205],
        [124, 205],
        [132, 260],
        [0, 260],
      ],
      P.olive
    ) +
    lin(0, 205, 124, 205, 1.2) +
    man(92, 206, 92, '#E6A15A', { hat: P.red, belt: P.brown }) +
    lin(112, 206, 118, 120, 2.4) +
    circ(120, 118, 9, P.brown) +
    ell(52, 206, 16, 8, P.white) +
    circ(36, 198, 5, P.white) +
    circ(160, 222, 5, P.white) +
    circ(172, 226, 4, P.rose),
  () =>
    bg(P.sky, P.olive, 200) +
    pth('M100 52 C86 38 86 66 100 52 C114 38 114 66 100 52', 'none', 2) +
    rect(52, 172, 96, 14, P.brown) +
    lin(62, 186, 62, 236, 3) +
    lin(138, 186, 138, 236, 3) +
    man(100, 172, 118, P.white, { belt: P.gold, crown: false }) +
    pth('M80 112 L120 112 L128 172 L72 172 Z', P.red) +
    arm(88, 102, 70, 128, P.red) +
    arm(112, 102, 134, 64, P.red) +
    lin(134, 64, 140, 50, 3, P.white) +
    en(66, 166, 0.2, 'copas') +
    en(86, 166, 0.2, 'oros') +
    en(114, 166, 0.2, 'espadas') +
    en(134, 166, 0.2, 'bastos') +
    circ(30, 230, 5, P.red) +
    circ(170, 226, 5, P.white) +
    circ(44, 214, 5, P.white),
  () =>
    bg('#CFD8E6', null) +
    rect(24, 34, 30, 196, P.black) +
    rect(146, 34, 30, 196, P.white) +
    rect(54, 40, 92, 190, '#8FA9C4') +
    circ(76, 70, 7, P.red) +
    circ(100, 56, 7, P.red) +
    circ(124, 70, 7, P.red) +
    circ(76, 100, 7, P.red) +
    circ(124, 100, 7, P.red) +
    ell(100, 236, 36, 8, '#B9B2AA') +
    man(100, 232, 150, '#5B7FA3', { crown: true, belt: P.white }) +
    pth('M84 208 q-14 -18 0 -34 q-6 18 0 34', P.white) +
    rect(94, 150, 22, 16, P.white, 2),
  () => {
    let s = bg('#CFE3D0', '#E8D58A', 170);
    for (let i = 0; i < 14; i++) s += lin(10 + i * 14, 172, 10 + i * 14, 232, 2, '#C9A24D');
    s += rect(48, 196, 104, 30, P.rose, 8) + man(100, 210, 128, '#F3D5D8', { hair: '#C98466' });
    for (let j = 0; j < 7; j++) s += circ(78 + j * 7, 70 + Math.abs(3 - j) * 2, 3.2, P.gold);
    s +=
      pth('M26 196 q-14 -2 -12 -18 q12 -8 12 4 q0 -12 12 -4 q2 16 -12 18', P.red) +
      lin(150, 130, 168, 170, 2.6) +
      circ(150, 128, 7, P.gold);
    return s;
  },
  () => {
    let s =
      bg('#F2D9A6', null) +
      poly(
        [
          [0, 150],
          [40, 90],
          [90, 150],
        ],
        '#C98466'
      ) +
      poly(
        [
          [70, 150],
          [130, 80],
          [200, 150],
        ],
        '#B5524A'
      ) +
      rect(54, 70, 92, 170, P.brown, 8) +
      circ(60, 70, 10, P.gold) +
      circ(140, 70, 10, P.gold) +
      man(100, 232, 160, P.red, { crown: true, belt: P.gold }) +
      rect(70, 160, 60, 30, '#8C6B55', 3);
    s +=
      arm(88, 110, 62, 150, P.red) +
      lin(62, 150, 58, 70, 3, INK) +
      circ(58, 66, 7, P.gold) +
      arm(112, 110, 138, 134, P.red) +
      circ(142, 136, 9, P.gold) +
      pth('M100 190 q-20 20 0 40', 'none', 1.2);
    return s;
  },
  () =>
    bg('#E3D5B5', null) +
    rect(26, 30, 28, 200, P.dgray) +
    rect(146, 30, 28, 200, P.dgray) +
    pth('M26 30 h28 M146 30 h28', 'none', 3) +
    man(100, 226, 150, P.red, { belt: P.gold }) +
    rect(88, 66, 24, 10, P.gold, 2) +
    rect(90, 56, 20, 10, P.gold, 2) +
    rect(92, 46, 16, 10, P.gold, 2) +
    arm(88, 112, 66, 140, P.red) +
    arm(112, 112, 134, 100, P.red) +
    lin(138, 50, 138, 200, 3) +
    lin(128, 70, 148, 70, 3) +
    lin(130, 88, 146, 88, 3) +
    lin(132, 106, 144, 106, 3) +
    man(64, 236, 56, '#B5524A', { hair: '#8C6B55' }) +
    man(138, 236, 56, '#7C9CBF', { hair: '#8C6B55' }),
  () =>
    bg('#CFE3EA', '#9AA27F', 200) +
    sunG(100, 44, 18) +
    ell(60, 104, 30, 10, P.white) +
    ell(140, 104, 30, 10, P.white) +
    poly(
      [
        [100, 70],
        [70, 130],
        [130, 130],
      ],
      '#B9A3D3'
    ) +
    circ(100, 64, 9, P.skin) +
    pth('M70 70 q-26 20 -10 54 M130 70 q26 20 10 54', 'none', 2.4) +
    pth('M62 122 q20 -10 76 0', 'none', 1.2) +
    man(46, 230, 100, '#EBCBB0', { hair: '#C98466' }) +
    man(154, 230, 106, P.red, { hair: '#8C6B55' }) +
    poly(
      [
        [84, 200],
        [100, 130],
        [116, 200],
      ],
      '#7E9468'
    ) +
    circ(100, 120, 18, P.green) +
    circ(94, 116, 3.5, P.red) +
    circ(108, 124, 3.5, P.red),
  () => {
    let s =
      bg('#B8C3D3', null) +
      rect(14, 150, 26, 60, P.gray) +
      rect(160, 150, 26, 60, P.gray) +
      rect(56, 52, 88, 24, P.blue) +
      lin(56, 76, 56, 150, 2) +
      lin(144, 76, 144, 150, 2);
    for (let i = 0; i < 6; i++) s += star(66 + i * 14, 64, 4, P.white);
    s +=
      rect(56, 150, 88, 70, '#D9DDE3', 4) +
      rect(66, 196, 68, 24, P.gold, 3) +
      man(100, 172, 96, '#8B93A8', { crown: true, belt: P.gold }) +
      circ(52, 226, 12, P.black) +
      circ(148, 226, 12, P.white) +
      lin(40, 230, 62, 230, 2) +
      lin(138, 230, 160, 230, 2);
    return s;
  },
  () =>
    bg('#F2E2A8', '#9AA27F', 190) +
    poly(
      [
        [0, 190],
        [50, 110],
        [100, 190],
      ],
      '#9FB7C9'
    ) +
    poly(
      [
        [80, 190],
        [150, 100],
        [200, 190],
      ],
      '#B8C3D3'
    ) +
    pth('M80 42 C66 28 66 56 80 42 C94 28 94 56 80 42', 'none', 2) +
    ell(112, 214, 54, 24, P.orange) +
    circ(166, 196, 24, P.red) +
    circ(166, 196, 16, P.orange) +
    circ(172, 194, 3, INK) +
    man(72, 232, 128, P.white, { hair: '#E2B94F' }) +
    arm(84, 176, 134, 196, P.white),
  () =>
    bg('#B8C3D3', '#F4F4F4', 210) +
    poly(
      [
        [0, 210],
        [60, 120],
        [120, 210],
      ],
      P.white
    ) +
    poly(
      [
        [90, 210],
        [160, 100],
        [200, 210],
      ],
      '#E6EAF0'
    ) +
    pth('M100 70 q-40 10 -44 80 l-6 74 l100 0 l-10 -74 q-6 -70 -40 -80 z', '#8B93A8') +
    circ(100, 84, 13, P.skin) +
    pth('M82 84 q18 -34 36 0', '#8B93A8') +
    lin(142, 60, 142, 226, 3.4, INK) +
    rect(124, 112, 22, 26, P.gold, 3) +
    star(135, 125, 8, P.white, 6) +
    arm(110, 140, 128, 128, '#8B93A8'),
  () => {
    let s =
      bg('#BFD3E6', null) +
      circ(100, 130, 66, P.gold) +
      circ(100, 130, 24, P.cream) +
      circ(100, 130, 5, P.red);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      s += lin(
        100 + 24 * Math.cos(a),
        130 + 24 * Math.sin(a),
        100 + 66 * Math.cos(a),
        130 + 66 * Math.sin(a),
        2.2,
        INK
      );
    }
    s +=
      circ(100, 130, 66, 'none', 2.6) +
      circ(100, 130, 42, 'none', 1.2) +
      circ(30, 40, 14, P.red) +
      circ(170, 40, 14, P.blue) +
      circ(30, 220, 14, P.green) +
      circ(170, 220, 14, P.gold) +
      pth('M16 160 q10 30 40 30 q-24 -14 -24 -40', 'none', 3) +
      pth('M34 100 q20 -10 40 -4', 'none', 2);
    return s;
  },
  () =>
    bg('#C0594E', null) +
    rect(22, 40, 24, 200, P.gray) +
    rect(154, 40, 24, 200, P.gray) +
    rect(66, 150, 68, 64, '#8C6B55', 3) +
    man(100, 226, 150, P.red, { crown: true, belt: P.gold }) +
    poly(
      [
        [84, 126],
        [116, 126],
        [120, 226],
        [80, 226],
      ],
      P.white
    ) +
    arm(88, 120, 62, 140, P.red) +
    arm(112, 120, 136, 100, P.red) +
    lin(140, 36, 140, 100, 3, INK) +
    poly(
      [
        [130, 36],
        [150, 36],
        [140, 18],
      ],
      '#D9DDE3'
    ) +
    lin(46, 146, 62, 140, 3) +
    lin(46, 146, 34, 170, 2) +
    lin(62, 140, 50, 174, 2) +
    ell(34, 172, 10, 3, P.gold) +
    ell(50, 176, 10, 3, P.gold),
  () =>
    bg('#CFE3EA', null) +
    rect(36, 44, 128, 12, P.green) +
    rect(44, 44, 12, 176, P.green) +
    rect(144, 44, 12, 176, P.green) +
    lin(100, 56, 100, 86, 2.2) +
    '<g transform="rotate(180 100 130)">' +
    man(100, 216, 104, P.blue, { belt: P.gold, hair: '#E2B94F' }) +
    '</g>' +
    circ(100, 176, 16, 'none', 2.4) +
    pth('M100 160 a16 16 0 0 1 0 32', 'none', 2.4) +
    '<circle cx="100" cy="190" r="18" fill="#E2B94F" fill-opacity=".35" stroke="#C9A24D" stroke-width="2"/>' +
    lin(100, 86, 100, 118, 2.2) +
    poly(
      [
        [0, 240],
        [200, 240],
        [200, 260],
        [0, 260],
      ],
      P.olive
    ),
  () =>
    bg('#EBDCC0', '#B9B2AA', 200) +
    rect(30, 70, 26, 130, P.dgray) +
    rect(144, 70, 26, 130, P.dgray) +
    ell(100, 200, 44, 6, '#C98466') +
    ell(100, 130, 0, 0, 'none') +
    circ(100, 198, 34, P.gold) +
    poly(
      [
        [0, 200],
        [200, 200],
        [200, 260],
        [0, 260],
      ],
      '#9FB7C9'
    ) +
    sunG(100, 198, 24, P.gold) +
    rect(72, 200, 56, 40, '#9FB7C9') +
    horse(104, 226, 1.1, P.white) +
    man(100, 168, 76, P.black, { crown: false, hat: P.black }) +
    lin(80, 164, 80, 100, 2.6) +
    poly(
      [
        [80, 100],
        [112, 104],
        [112, 128],
        [80, 124],
      ],
      P.black
    ) +
    star(96, 114, 6, P.white) +
    man(60, 246, 50, P.skin, {}),
  () => {
    let s =
      bg('#E3EEF2', '#9AA27F', 184) +
      ell(100, 220, 70, 26, P.water) +
      poly(
        [
          [130, 184],
          [160, 100],
          [190, 184],
        ],
        '#B8C3D3'
      ) +
      sunG(160, 96, 14) +
      man(100, 214, 150, P.white, { hair: '#E2B94F' }) +
      poly(
        [
          [60, 60],
          [100, 20],
          [140, 60],
          [100, 112],
        ],
        'none'
      );
    s +=
      pth('M70 80 q-30 -10 -34 -40 q30 8 34 40', P.white) +
      pth('M130 80 q30 -10 34 -40 q-30 8 -34 40', P.white) +
      circ(100, 44, 18, 'none', 2.4) +
      en(60, 124, 0.34, 'copas') +
      en(142, 124, 0.34, 'copas') +
      pth('M64 136 q16 40 38 60 q22 -14 38 -60', 'none', 2) +
      pth('M70 226 q6 -20 14 -4 M120 230 q8 -22 14 -4', 'none', 1.6);
    return s;
  },
  () => {
    let s =
      bg('#3E3A4A', null) +
      rect(60, 170, 80, 30, P.gray) +
      poly(
        [
          [100, 10],
          [110, 36],
          [92, 36],
        ],
        'none'
      );
    s +=
      pth('M60 100 q-34 -30 -30 -70 q30 20 56 40 z', P.dgray) +
      pth('M140 100 q34 -30 30 -70 q-30 20 -56 40 z', P.dgray) +
      poly(
        [
          [84, 150],
          [116, 150],
          [122, 172],
          [78, 172],
        ],
        P.dgray
      ) +
      circ(100, 100, 22, P.gray) +
      pth(
        'M84 90 q-8 -22 4 -30 q2 14 8 20 M116 90 q8 -22 -4 -30 q-2 14 -8 20',
        'none',
        2.6
      ) +
      star(100, 36, 20, P.gold).replace(/<path/, '<path transform="rotate(180 100 36)"') +
      circ(94, 98, 3, P.red) +
      circ(106, 98, 3, P.red) +
      pth('M90 112 q10 8 20 0', 'none', 1.8) +
      poly(
        [
          [78, 126],
          [122, 126],
          [130, 172],
          [70, 172],
        ],
        P.gray
      ) +
      man(60, 236, 60, P.skin, {}) +
      man(140, 236, 60, P.skin, {}) +
      lin(66, 200, 92, 176, 1.8) +
      lin(134, 200, 108, 176, 1.8);
    return s;
  },
  () => {
    let s =
      bg('#3B3A5A', null) +
      rect(70, 70, 60, 150, P.gray) +
      poly(
        [
          [64, 70],
          [136, 70],
          [100, 24],
        ],
        P.gold
      ) +
      rect(88, 100, 24, 24, '#E9C86A') +
      rect(88, 150, 24, 24, '#E9C86A') +
      pth('M150 16 L124 66 L142 66 L112 120', 'none', 4.4).replace(
        /stroke="#5d4a3f"/,
        'stroke="#F3D77A"'
      );
    for (let i = 0; i < 8; i++) {
      s += poly(
        [
          [24 + i * 22, 236],
          [30 + i * 22, 206 + (i % 3) * 6],
          [36 + i * 22, 236],
        ],
        i % 2 ? P.orange : P.red
      );
    }
    s +=
      man(30, 160, 50, P.red, {}) +
      man(172, 150, 50, P.blue, {}) +
      poly(
        [
          [0, 236],
          [200, 236],
          [200, 260],
          [0, 260],
        ],
        P.dgray
      );
    return s;
  },
  () => {
    let s = bg('#CFE0EE', '#C9B79A', 190) + star(100, 56, 28, P.gold, 8);
    [
      [48, 34],
      [152, 34],
      [36, 86],
      [164, 86],
      [64, 114],
      [136, 114],
      [100, 22],
    ].forEach((q) => {
      s += star(q[0], q[1], 9, P.gold);
    });
    s +=
      ell(100, 222, 66, 22, P.water) +
      man(86, 214, 100, P.skin, { hair: '#E2B94F' }) +
      arm(80, 160, 66, 190, P.skin) +
      arm(96, 164, 128, 184, P.skin) +
      pth('M130 184 q10 20 0 30', 'none', 1.8) +
      pth('M60 192 q-10 12 4 22', 'none', 1.8) +
      rect(124, 172, 14, 16, P.terra, 3) +
      rect(54, 184, 14, 16, P.terra, 3) +
      rect(150, 150, 8, 64, P.brown) +
      circ(154, 138, 22, P.green) +
      ell(154, 128, 6, 4, P.red);
    return s;
  },
  () =>
    bg('#2F3A5A', null) +
    circ(100, 70, 36, P.gold) +
    circ(114, 70, 30, '#2F3A5A') +
    lin(86, 64, 92, 70, 1.4) +
    lin(86, 78, 94, 76, 1.4) +
    pth('M82 56 q-6 -10 0 -18 M76 66 q-10 4 -12 12', 'none', 1.6) +
    rect(10, 110, 30, 100, P.gray) +
    rect(160, 110, 30, 100, P.gray) +
    pth('M100 250 q-30 -20 0 -44 q30 -22 0 -50 q-12 -12 0 -26', 'none', 10)
      .replace(/stroke="#5d4a3f"/, 'stroke="#F6EBD3"')
      .replace('stroke-width="10"', 'stroke-width="14"') +
    ell(60, 200, 18, 10, P.gray) +
    circ(78, 196, 7, P.gray) +
    ell(142, 200, 18, 10, P.dgray) +
    circ(124, 196, 7, P.dgray) +
    poly(
      [
        [0, 226],
        [200, 226],
        [200, 260],
        [0, 260],
      ],
      '#7C9CBF'
    ) +
    ell(100, 236, 10, 6, P.red),
  () => {
    let s =
      bg('#CFE3EA', '#E8D58A', 180) +
      sunG(100, 66, 36, P.gold) +
      circ(92, 62, 3, INK) +
      circ(108, 62, 3, INK) +
      pth('M92 78 q8 6 16 0', 'none', 1.6) +
      rect(0, 176, 200, 20, P.gray);
    [34, 70, 130, 166].forEach((x) => {
      s += lin(x, 176, x, 130, 2.4, P.green) + circ(x, 124, 12, P.gold) + circ(x, 124, 5, P.brown);
    });
    s +=
      horse(98, 244, 1.5, P.white) +
      man(106, 176, 70, P.skin, {}) +
      lin(120, 160, 144, 110, 2.4) +
      poly(
        [
          [144, 110],
          [176, 114],
          [172, 134],
          [144, 130],
        ],
        P.red
      );
    return s;
  },
  () => {
    let s =
      bg('#CBCAD6', null) +
      poly(
        [
          [0, 190],
          [50, 140],
          [100, 190],
        ],
        '#9FB7C9'
      ) +
      poly(
        [
          [100, 190],
          [150, 130],
          [200, 190],
        ],
        '#B8C3D3'
      ) +
      cloud(60, 62, 1.2) +
      cloud(150, 70, 1.2) +
      man(100, 90, 70, P.white, { hair: '#E2B94F' }) +
      pth('M70 60 q-30 -6 -36 -34 q30 4 36 34', P.white) +
      pth('M130 60 q30 -6 36 -34 q-30 4 -36 34', P.white) +
      poly(
        [
          [120, 50],
          [160, 38],
          [160, 66],
        ],
        P.gold
      ) +
      rect(132, 70, 40, 26, P.white, 2) +
      lin(152, 72, 152, 94, 1.6) +
      lin(142, 82, 162, 82, 1.6);
    [
      [40, 226],
      [100, 232],
      [160, 226],
    ].forEach((q) => {
      s +=
        rect(q[0] - 26, q[1] - 10, 52, 22, P.gray, 3) +
        man(q[0], q[1] - 8, 56, P.skin, {}) +
        lin(q[0] - 6, q[1] - 52, q[0] - 18, q[1] - 76, 2.4, P.skin) +
        lin(q[0] + 6, q[1] - 52, q[0] + 18, q[1] - 76, 2.4, P.skin);
    });
    return s;
  },
  () => {
    let s = bg('#F3E3A9', null) + ell(100, 130, 62, 92, 'none');
    s +=
      '<ellipse cx="100" cy="130" rx="62" ry="92" fill="none" stroke="#7E9468" stroke-width="12"/><ellipse cx="100" cy="130" rx="62" ry="92" fill="none" stroke="' +
      INK +
      '" stroke-width="1.2"/>' +
      rect(86, 32, 28, 10, P.red, 4) +
      rect(86, 220, 28, 10, P.red, 4) +
      man(100, 200, 104, '#B9A3D3', { hair: '#8C6B55' }) +
      pth('M70 120 q30 -40 62 -6', 'none', 3).replace(/stroke="#5d4a3f"/, 'stroke="#E3A6B1"') +
      arm(88, 120, 66, 106, '#B9A3D3') +
      arm(112, 120, 136, 104, '#B9A3D3') +
      circ(24, 24, 12, P.gold) +
      circ(176, 24, 12, P.red) +
      circ(24, 236, 12, P.green) +
      circ(176, 236, 12, P.blue);
    return s;
  },
];

export function tarotCardArtSvg(c: TarotCard): string {
  return c.grupo === 'arcano mayor' ? MAYOR[c.numero]() : menor(c);
}
