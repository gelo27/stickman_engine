// @ українські звуки: форманти, шум і форма рота
// Фонеми: фізика й артикуляція (хвилевід на 24 ділянки + LF)

// Будує гладкий профіль тракту для приголосного: нейтральна основа + звуження
function makeConsonantAreas(cIdx, minArea, width, lipArea = 2.2, pharynxArea = 2.8) {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const x = i / 23;
    const base = pharynxArea + (lipArea - pharynxArea) * x;
    const d = (i - cIdx) / width;
    const pinch = Math.exp(-d * d);
    const a = base * (1 - pinch) + minArea * pinch;
    out.push(Number(Math.max(0.02, a).toFixed(2)));
  }
  return out;
}

export const PHONEMES = {
  // ГОЛОСНІ (exact reference targets + sagittal tract geometry)
  'а': {
    c: 'V', f1: 760, f2: 1250, f3: 2550, f4: 3500, dur: 0.115, cIdx: 5,
    areas: [2.15, 1.70, 1.36, 1.12, 1.00, 0.97, 1.06, 1.31, 1.84, 2.87, 4.88, 7.60, 8.20, 8.40, 8.40, 8.20, 7.80, 7.40, 7.00, 6.80, 6.60, 6.40, 6.20, 6.00],
    jaw: 0.88, tongueX: 0.35, tongueY: 0.12, tongueTip: 0.08, lips: 0.65
  },
  'о': {
    c: 'V', f1: 500, f2: 880, f3: 2450, f4: 3400, dur: 0.115, cIdx: 22,
    areas: [4.63, 3.61, 2.65, 1.90, 1.40, 1.12, 1.01, 1.05, 1.29, 1.83, 2.92, 4.98, 7.20, 7.80, 7.80, 7.40, 6.80, 6.00, 5.10, 4.20, 3.24, 2.30, 1.65, 1.26],
    jaw: 0.58, tongueX: 0.22, tongueY: 0.45, tongueTip: 0.05, lips: -0.58
  },
  'у': {
    c: 'V', f1: 320, f2: 700, f3: 2300, f4: 3300, dur: 0.115, cIdx: 23,
    areas: [2.71, 1.85, 1.13, 0.66, 0.41, 0.35, 0.35, 0.35, 0.57, 1.29, 3.65, 6.40, 7.50, 7.80, 7.80, 7.60, 7.20, 6.60, 5.80, 4.80, 2.90, 1.70, 0.68, 0.36],
    jaw: 0.32, tongueX: 0.15, tongueY: 0.82, tongueTip: 0.05, lips: -0.88
  },
  'е': {
    c: 'V', f1: 565, f2: 1920, f3: 2580, f4: 3550, dur: 0.110, cIdx: 16,
    areas: [0.48, 0.52, 0.62, 0.80, 1.10, 1.54, 2.19, 2.97, 3.73, 4.30, 4.54, 4.42, 4.07, 3.62, 3.19, 2.86, 2.64, 2.53, 2.50, 2.54, 2.61, 2.65, 2.63, 2.53],
    jaw: 0.60, tongueX: 0.72, tongueY: 0.52, tongueTip: 0.22, lips: 0.28
  },
  'и': {
    c: 'V', f1: 410, f2: 1600, f3: 2370, f4: 3450, dur: 0.105, cIdx: 17,
    areas: [0.96, 0.82, 0.78, 0.83, 0.96, 1.18, 1.48, 1.81, 2.12, 2.34, 2.41, 2.32, 2.12, 1.89, 1.64, 1.45, 1.30, 1.20, 1.12, 1.08, 1.04, 0.99, 0.93, 0.86],
    jaw: 0.44, tongueX: 0.58, tongueY: 0.62, tongueTip: 0.28, lips: 0.12
  },
  'і': {
    c: 'V', f1: 270, f2: 2380, f3: 3150, f4: 3800, dur: 0.110, cIdx: 16,
    areas: [0.61, 0.88, 1.32, 1.96, 2.77, 3.62, 4.24, 4.38, 3.96, 3.17, 2.30, 1.56, 1.03, 0.69, 0.49, 0.38, 0.35, 0.35, 0.40, 0.53, 0.79, 1.27, 2.15, 3.68],
    jaw: 0.22, tongueX: 0.92, tongueY: 0.92, tongueTip: 0.42, lips: 0.42
  },

  // СОНОРНІ
  'м': {
    c: 'N', f1: 250, f2: 1000, f3: 2200, f4: 3200, av: 0.12, nz: 1000, velum: 0.95, dur: 0.085, cIdx: 23,
    areas: makeConsonantAreas(23, 0.025, 1.8, 0.025, 3.0),
    jaw: 0.10, tongueX: 0.42, tongueY: 0.38, tongueTip: 0.15, lips: -0.98
  },
  'н': {
    c: 'N', f1: 260, f2: 1500, f3: 2450, f4: 3400, av: 0.125, nz: 1650, velum: 0.92, dur: 0.080, cIdx: 19,
    areas: makeConsonantAreas(19, 0.025, 1.7, 2.0, 2.9),
    jaw: 0.22, tongueX: 0.66, tongueY: 0.68, tongueTip: 0.96, lips: 0.15
  },
  'л': {
    c: 'L', f1: 360, f2: 1100, f3: 2500, f4: 3450, av: 0.28, dur: 0.075, cIdx: 19,
    areas: makeConsonantAreas(19, 0.32, 1.8, 2.4, 2.5),
    jaw: 0.36, tongueX: 0.44, tongueY: 0.54, tongueTip: 0.88, lips: 0.12
  },
  'р': {
    c: 'T', f1: 420, f2: 1350, f3: 2150, f4: 3250, av: 0.40, ah: 0.04, trill: 1.0, dur: 0.075, cIdx: 19,
    areas: makeConsonantAreas(19, 0.34, 1.8, 2.2, 2.6),
    jaw: 0.34, tongueX: 0.56, tongueY: 0.60, tongueTip: 0.86, lips: 0.14
  },
  'й': {
    c: 'L', f1: 275, f2: 2220, f3: 2950, f4: 3650, av: 0.20, dur: 0.065, cIdx: 16,
    areas: [0.75, 1.05, 1.55, 2.20, 2.95, 3.65, 4.10, 4.10, 3.70, 2.95, 2.15, 1.45, 0.95, 0.64, 0.42, 0.32, 0.28, 0.32, 0.44, 0.65, 0.98, 1.48, 2.25, 3.20],
    jaw: 0.24, tongueX: 0.88, tongueY: 0.90, tongueTip: 0.40, lips: 0.32
  },
  'в': {
    c: 'L', f1: 315, f2: 850, f3: 2200, f4: 3200, av: 0.29, af: 0.05, nf: 3500, nq: 0.8, dur: 0.075, cIdx: 22,
    areas: makeConsonantAreas(22, 0.18, 1.8, 0.45, 3.0),
    jaw: 0.20, tongueX: 0.30, tongueY: 0.42, tongueTip: 0.12, lips: -0.62
  },

  // ЩІЛИННІ
  'з': {
    c: 'F', f1: 280, f2: 1550, f3: 2500, f4: 3500, av: 0.17, af: 0.21, nf: 5600, nq: 2.0, dur: 0.085, cIdx: 20,
    areas: makeConsonantAreas(20, 0.13, 1.6, 1.8, 3.2),
    jaw: 0.16, tongueX: 0.72, tongueY: 0.74, tongueTip: 0.84, lips: 0.18
  },
  'ж': {
    c: 'F', f1: 345, f2: 1510, f3: 2180, f4: 3290, av: 0.39, af: 0.48, nf: 2310, nq: 1.22, dur: 0.112, cIdx: 17,
    areas: makeConsonantAreas(17, 0.16, 1.9, 1.4, 3.0),
    jaw: 0.22, tongueX: 0.64, tongueY: 0.76, tongueTip: 0.76, lips: -0.35
  },
  'г': {
    c: 'F', f1: 450, f2: 1100, f3: 2300, f4: 3300, av: 0.22, ah: 0.12, af: 0.04, nf: 1500, nq: 0.8, dur: 0.075, cIdx: 6,
    areas: makeConsonantAreas(6, 0.35, 2.4, 2.8, 1.6),
    jaw: 0.44, tongueX: 0.28, tongueY: 0.42, tongueTip: 0.12, lips: 0.15
  },
  'с': {
    c: 'F', f1: 300, f2: 1600, f3: 2600, f4: 3600, av: 0, af: 0.55, nf: 6400, nq: 1.8, dur: 0.095, cIdx: 20,
    areas: makeConsonantAreas(20, 0.11, 1.5, 1.8, 3.2),
    jaw: 0.14, tongueX: 0.74, tongueY: 0.75, tongueTip: 0.88, lips: 0.20
  },
  'ш': {
    c: 'F', f1: 320, f2: 1700, f3: 2450, f4: 3450, av: 0, af: 0.58, nf: 2900, nq: 1.6, dur: 0.095, cIdx: 17,
    areas: makeConsonantAreas(17, 0.14, 1.8, 1.4, 3.1),
    jaw: 0.20, tongueX: 0.66, tongueY: 0.78, tongueTip: 0.78, lips: -0.38
  },
  'ф': {
    c: 'F', f1: 300, f2: 1000, f3: 2300, f4: 3300, av: 0, af: 0.26, nf: 4200, nq: 0.6, dur: 0.085, cIdx: 22,
    areas: makeConsonantAreas(22, 0.12, 1.6, 0.28, 3.0),
    jaw: 0.14, tongueX: 0.40, tongueY: 0.42, tongueTip: 0.12, lips: -0.72
  },
  'х': {
    c: 'F', f1: 450, f2: 1100, f3: 2300, f4: 3300, av: 0, af: 0.20, ah: 0.12, nf: 1700, nq: 0.9, dur: 0.085, cIdx: 12,
    areas: makeConsonantAreas(12, 0.18, 2.2, 2.5, 2.8),
    jaw: 0.36, tongueX: 0.26, tongueY: 0.76, tongueTip: 0.10, lips: 0.10
  },

  // ВИБУХОВІ
  'б': {
    c: 'P', f1: 240, f2: 850, f3: 2200, f4: 3200, av: 0, vb: 0.06, af: 0.10, nf: 1200, nq: 0.7, dur: 0.070, cIdx: 23,
    areas: makeConsonantAreas(23, 0.02, 1.6, 0.02, 3.0),
    jaw: 0.08, tongueX: 0.42, tongueY: 0.38, tongueTip: 0.15, lips: -1.0
  },
  'д': {
    c: 'P', f1: 260, f2: 1650, f3: 2550, f4: 3500, av: 0, vb: 0.06, af: 0.13, nf: 3200, nq: 1.1, dur: 0.070, cIdx: 19,
    areas: makeConsonantAreas(19, 0.02, 1.6, 2.0, 2.9),
    jaw: 0.16, tongueX: 0.68, tongueY: 0.70, tongueTip: 1.0, lips: 0.15
  },
  'ґ': {
    c: 'P', f1: 280, f2: 1250, f3: 2200, f4: 3200, av: 0, vb: 0.06, af: 0.10, nf: 1800, nq: 1.1, dur: 0.070, cIdx: 12,
    areas: makeConsonantAreas(12, 0.02, 2.0, 2.4, 2.6),
    jaw: 0.24, tongueX: 0.24, tongueY: 0.88, tongueTip: 0.10, lips: 0.12
  },
  'п': {
    c: 'P', f1: 300, f2: 900, f3: 2200, f4: 3200, av: 0, af: 0.28, ah: 0.20, nf: 1300, nq: 0.7, dur: 0.075, cIdx: 23,
    areas: makeConsonantAreas(23, 0.02, 1.6, 0.02, 3.0),
    jaw: 0.08, tongueX: 0.42, tongueY: 0.38, tongueTip: 0.15, lips: -1.0
  },
  'т': {
    c: 'P', f1: 300, f2: 1700, f3: 2600, f4: 3600, av: 0, af: 0.32, ah: 0.18, nf: 3600, nq: 1.0, dur: 0.075, cIdx: 19,
    areas: makeConsonantAreas(19, 0.02, 1.6, 2.0, 2.9),
    jaw: 0.16, tongueX: 0.70, tongueY: 0.72, tongueTip: 1.0, lips: 0.15
  },
  'к': {
    c: 'P', f1: 290, f2: 1510, f3: 2150, f4: 3350, av: 0, af: 0.48, ah: 0.18, nf: 1770, nq: 2.35, dur: 0.092, cIdx: 12,
    areas: makeConsonantAreas(12, 0.02, 2.0, 2.4, 2.6),
    jaw: 0.24, tongueX: 0.24, tongueY: 0.88, tongueTip: 0.10, lips: 0.12
  },

  // АФРИКАТИ
  'ц': {
    c: 'A', f1: 300, f2: 1650, f3: 2600, f4: 3600, av: 0, af: 0.55, nf: 6000, nq: 1.8, dur: 0.100, cIdx: 20,
    areas: makeConsonantAreas(20, 0.02, 1.6, 1.8, 3.1),
    jaw: 0.15, tongueX: 0.72, tongueY: 0.75, tongueTip: 0.94, lips: 0.18
  },
  'ч': {
    c: 'A', f1: 320, f2: 1750, f3: 2500, f4: 3500, av: 0, af: 0.55, nf: 3200, nq: 1.6, dur: 0.100, cIdx: 17,
    areas: makeConsonantAreas(17, 0.02, 1.8, 1.4, 3.0),
    jaw: 0.20, tongueX: 0.66, tongueY: 0.78, tongueTip: 0.84, lips: -0.35
  },
  'дз': {
    c: 'A', f1: 300, f2: 1660, f3: 2570, f4: 3560, av: 0.19, vb: 0.095, af: 0.36, nf: 5500, nq: 1.7, dur: 0.103, cIdx: 20,
    areas: makeConsonantAreas(20, 0.02, 1.6, 1.8, 3.1),
    jaw: 0.16, tongueX: 0.72, tongueY: 0.75, tongueTip: 0.94, lips: 0.18
  },
  'дж': {
    c: 'A', f1: 320, f2: 1680, f3: 2410, f4: 3430, av: 0.21, vb: 0.105, af: 0.40, nf: 2810, nq: 1.55, dur: 0.106, cIdx: 17,
    areas: makeConsonantAreas(17, 0.02, 1.8, 1.4, 3.0),
    jaw: 0.20, tongueX: 0.66, tongueY: 0.78, tongueTip: 0.84, lips: -0.35
  }
};
