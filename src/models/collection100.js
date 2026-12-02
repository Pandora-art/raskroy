// Коллекция 100: геометрические подвески, подставки, закладки, брелоки и коробки.
import { plate, makePart } from '../core/edges.js';
import { circlePts, dedupe, bbox } from '../core/geom.js';
import { slotRect, subtractPath, unionPath } from '../core/offset.js';
import { boxKit, lidKit } from './box.js';

const TAU = Math.PI * 2;
const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });
const hole = (cx, cy, r, seg = 24) => circlePts(cx, cy, r, seg);

function starPts(cx, cy, R, inner, points, rot = -90) {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((rot + (i * 180) / points) * Math.PI) / 180;
    out.push([cx + (i % 2 ? inner : R) * Math.cos(a), cy + (i % 2 ? inner : R) * Math.sin(a)]);
  }
  return dedupe(out);
}
function radialPts(cx, cy, R, petals, amp = 0.2, phase = 0) {
  const out = [];
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * TAU;
    const r = R * (1 - amp + amp * Math.cos(petals * a + phase));
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return dedupe(out);
}
function polygonPts(cx, cy, R, n, rot = -90) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = ((rot + (i * 360) / n) * Math.PI) / 180;
    out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
  }
  return dedupe(out);
}
function ringShape(cx, cy, R, thickness) {
  return { outline: circlePts(cx, cy, R, 72), holes: [circlePts(cx, cy, R - thickness, 64)] };
}
function pendant(shape) {
  const tab = [[46, -10], [54, -10], [54, 30], [46, 30]];
  const s = Array.isArray(shape) ? { outline: shape, holes: [] } : shape;
  return { outline: unionPath(s.outline, tab), holes: [...(s.holes || []), hole(50, 4, 2.2, 16)] };
}
function leafPts(cx, cy, w, h) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([cx + (w / 2) * Math.sin(Math.PI * t), cy - h / 2 + h * t]); }
  for (let i = 24; i >= 0; i--) { const t = i / 24; pts.push([cx - (w / 2) * Math.sin(Math.PI * t), cy - h / 2 + h * t]); }
  return dedupe(pts);
}
function heartPts(cx, cy, size) {
  const pts = [];
  for (let i = 0; i < 60; i++) {
    const t = (i / 60) * TAU;
    pts.push([16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
  }
  const b = bbox(pts);
  const k = size / Math.max(b.w, b.h);
  return pts.map(([x, y]) => [cx + (x - b.cx) * k, cy + (y - b.cy) * k]);
}
function treePts(cx, cy, w, h) {
  return dedupe([
    [cx, cy - h / 2], [cx + w * 0.16, cy - h * 0.28], [cx + w * 0.08, cy - h * 0.28],
    [cx + w * 0.34, cy + h * 0.05], [cx + w * 0.2, cy + h * 0.05], [cx + w * 0.5, cy + h * 0.38],
    [cx - w * 0.5, cy + h * 0.38], [cx - w * 0.2, cy + h * 0.05], [cx - w * 0.34, cy + h * 0.05],
    [cx - w * 0.08, cy - h * 0.28], [cx - w * 0.16, cy - h * 0.28],
  ]);
}

function ornamentModel({ id, name, shape, note }) {
  return {
    id,
    name,
    category: 'holiday',
    level: 1,
    summary: 'Геометрическая подвеска из фанеры с петлёй под нить',
    tags: ['1 деталь', 'без сборки', 'праздник'],
    info: {
      about: 'Плоская подвеска с готовой петлёй. Красиво смотрится серией из нескольких фигур.',
      steps: ['Вырежьте подвеску.', 'Проденьте нить в петлю.', 'Повесьте на ёлку или в окно.'],
      tips: ['Соберите гирлянду из 5–7 разных фигур.', 'Красьте до того, как вдеть нить.'],
    },
    params: [num('size', 'Размер', 60, 110, 5, 95)],
    build({ p }) {
      const k = p.size / 100;
      const s = pendant(shape(100));
      return { parts: [makePart('ornament', 'Подвеска', s.outline.map(([x, y]) => [x * k, y * k]), { holes: s.holes.map((h) => h.map(([x, y]) => [x * k, y * k])), note })] };
    },
  };
}

const ORNAMENT_SPECS = [];
for (let n = 6; n <= 15; n++) ORNAMENT_SPECS.push({ id: `pend-star-${n}`, name: `Подвеска «Звезда ${n}»`, shape: (S) => starPts(S / 2, S / 2, S / 2 - 2, S * 0.21, n) });
for (const n of [6, 8, 10, 12]) ORNAMENT_SPECS.push({ id: `pend-snow-${n}`, name: `Подвеска «Снежинка ${n}»`, shape: (S) => starPts(S / 2, S / 2, S / 2 - 2, S * 0.13, n) });
for (const n of [5, 6, 7, 8, 9, 10, 12, 16]) ORNAMENT_SPECS.push({ id: `pend-flower-${n}`, name: `Подвеска «Цветок ${n}»`, shape: (S) => radialPts(S / 2, S / 2, S / 2 - 2, n, 0.22) });
for (const n of [6, 8, 9, 10, 12, 14, 16, 18]) ORNAMENT_SPECS.push({ id: `pend-gear-${n}`, name: `Подвеска «Шестерёнка ${n}»`, shape: (S) => starPts(S / 2, S / 2, S / 2 - 2, S * 0.37, n) });
for (const n of [3, 4, 5, 6, 8, 10]) ORNAMENT_SPECS.push({ id: `pend-poly-${n}`, name: `Подвеска «Многоугольник ${n}»`, shape: (S) => polygonPts(S / 2, S / 2, S / 2 - 2, n) });
for (const n of [8, 12]) ORNAMENT_SPECS.push({ id: `pend-sun-${n}`, name: `Подвеска «Солнце ${n}»`, shape: (S) => starPts(S / 2, S / 2, S / 2 - 2, S * 0.29, n * 2) });
for (const [id, name, R, th] of [['pend-ring-1', 'Подвеска «Кольцо»', 44, 9], ['pend-ring-2', 'Подвеска «Тонкое кольцо»', 44, 5]]) ORNAMENT_SPECS.push({ id, name, shape: (S) => ringShape(S / 2, S / 2, R * S / 100, th * S / 100) });

export const ornaments100 = ORNAMENT_SPECS.map(ornamentModel);

/* ───────── подставки под чашки ───────── */

const coasterPatterns = [
  ['cst-dots', 'Точки', () => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => hole(32 + c * 18, 32 + r * 18, 4.5))) ],
  ['cst-grid', 'Сетка', () => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => ({ cx: 32 + c * 18, cy: 32 + r * 18, w: 10, h: 10 }))) ],
  ['cst-hex', 'Соты', () => [hole(30, 30, 6, 6), hole(70, 30, 6, 6), hole(50, 50, 6, 6), hole(30, 70, 6, 6), hole(70, 70, 6, 6)]],
  ['cst-leaf', 'Лист', () => [leafPts(50, 50, 36, 50)]],
  ['cst-star5', 'Звезда', () => [starPts(50, 50, 34, 14, 5)]],
  ['cst-star6', 'Звезда 6', () => [starPts(50, 50, 34, 12, 6)]],
  ['cst-snow', 'Снежинка', () => [starPts(50, 50, 34, 8, 8)]],
  ['cst-sun', 'Солнце', () => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return { cx: 50 + Math.cos(a) * 30, cy: 50 + Math.sin(a) * 30, w: 14, h: 4, angle: (a * 180) / Math.PI }; })],
  ['cst-waves', 'Волны', () => [hole(30, 32, 6), hole(50, 26, 6), hole(70, 32, 6), hole(30, 52, 6), hole(50, 46, 6), hole(70, 52, 6), hole(30, 72, 6), hole(50, 66, 6), hole(70, 72, 6)]],
  ['cst-chevron', 'Шеврон', () => [dedupe([[22, 40], [50, 26], [78, 40], [70, 40], [50, 32], [30, 40]]), dedupe([[22, 62], [50, 48], [78, 62], [70, 62], [50, 54], [30, 62]])]],
  ['cst-ringdots', 'Кольцо точек', () => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return hole(50 + Math.cos(a) * 26, 50 + Math.sin(a) * 26, 3.5); })],
  ['cst-cross', 'Крест', () => [{ cx: 50, cy: 50, w: 12, h: 34 }, { cx: 50, cy: 50, w: 34, h: 12 }]],
  ['cst-diamonds', 'Ромбы', () => [dedupe([[50, 24], [64, 42], [50, 60], [36, 42]]), dedupe([[50, 48], [64, 66], [50, 84], [36, 66]])]],
  ['cst-moon', 'Луна', () => [subtractPath(circlePts(50, 50, 30, 48), circlePts(60, 42, 25, 48))]],
  ['cst-heart', 'Сердце', () => [heartPts(50, 50, 50)]],
  ['cst-tree', 'Ёлка', () => [treePts(50, 50, 46, 60)]],
  ['cst-flower', 'Цветок', () => [radialPts(50, 50, 32, 8, 0.25)]],
  ['cst-mosaic', 'Мозаика', () => [0, 1, 2, 3].flatMap((r) => [0, 1, 2, 3].map((c) => ({ cx: 26 + c * 16, cy: 26 + r * 16, w: 9, h: 9 }))) ],
  ['cst-diagonal', 'Диагональ', () => [0, 1, 2, 3].map((i) => ({ cx: 30 + i * 12, cy: 30 + i * 12, w: 6, h: 38, angle: 45 }))],
  ['cst-spiral', 'Спираль', () => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 1.8; return { cx: 50 + Math.cos(a) * (12 + i * 2), cy: 50 + Math.sin(a) * (12 + i * 2), w: 9, h: 4, angle: (a * 180) / Math.PI }; })],
];

function toHoles(pattern, k) {
  return pattern.map((h) => Array.isArray(h) ? h.map(([x, y]) => [x * k, y * k]) : slotRect({ cx: h.cx * k, cy: h.cy * k, w: h.w * k, h: h.h * k, angle: h.angle || 0 }));
}

export const coasters100 = coasterPatterns.map(([id, name, pattern]) => ({
  id,
  name: `Подставка «${name}»`,
  category: 'kitchen',
  level: 1,
  summary: 'Набор из четырёх подставок под чашки с резным узором',
  tags: ['4 детали', 'без сборки', 'кухня'],
  info: {
    about: 'Четыре одинаковые подставки под чашки. Узор — сквозные отверстия, они же помогают сцеплению с чашкой.',
    steps: ['Вырежьте четыре подставки.', 'Отшлифуйте и покройте маслом.', 'Поставьте чашку.'],
    tips: ['Для улицы покройте лаком.', 'Свяжите набор лентой — получится подарок.'],
  },
  params: [num('size', 'Размер', 80, 100, 5, 95)],
  build({ p }) {
    const k = p.size / 100;
    const c = plate(100 * k, 100 * k, [], { r: 12 * k });
    c.holes.push(...toHoles(pattern(), k));
    return { parts: [makePart('coaster', 'Подставка', c.outline, { qty: 4, holes: c.holes })] };
  },
}));

/* ───────── закладки ───────── */

const bookmarkPatterns = [
  ['bm-circles', 'Три круга', () => [hole(25, 50, 8), hole(25, 80, 8), hole(25, 110, 8)]],
  ['bm-circles5', 'Пять кругов', () => [40, 60, 80, 100, 120].map((y) => hole(25, y, 6))],
  ['bm-wave', 'Волна', () => [dedupe([[10, 75], [25, 62], [40, 75], [40, 115], [25, 102], [10, 115]])]],
  ['bm-chevron', 'Шеврон', () => [dedupe([[10, 70], [25, 56], [40, 70], [40, 80], [25, 66], [10, 80]]), dedupe([[10, 110], [25, 96], [40, 110], [40, 120], [25, 106], [10, 120]])]],
  ['bm-moon', 'Луна', () => [subtractPath(circlePts(25, 90, 18, 40), circlePts(32, 84, 15, 40))]],
  ['bm-tree', 'Ёлка', () => [treePts(25, 95, 28, 55)]],
  ['bm-star', 'Звезда', () => [starPts(25, 92, 20, 8, 5)]],
  ['bm-heart', 'Сердце', () => [heartPts(25, 92, 30)]],
  ['bm-hex', 'Соты', () => [70, 95, 120].map((y) => hole(25, y, 8, 6))],
  ['bm-diamond', 'Ромб', () => [dedupe([[25, 66], [40, 92], [25, 118], [10, 92]])]],
  ['bm-sun', 'Солнце', () => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU; return { cx: 25 + Math.cos(a) * 14, cy: 92 + Math.sin(a) * 14, w: 8, h: 4, angle: (a * 180) / Math.PI }; })],
  ['bm-leaf', 'Лист', () => [leafPts(25, 92, 24, 46)]],
  ['bm-snow', 'Снежинка', () => [starPts(25, 92, 20, 7, 6)]],
  ['bm-cross', 'Крест', () => [{ cx: 25, cy: 92, w: 8, h: 26 }, { cx: 25, cy: 92, w: 26, h: 8 }]],
  ['bm-ladder', 'Лестница', () => [60, 80, 100, 120].map((y) => ({ cx: 25, cy: y, w: 30, h: 4 }))],
  ['bm-zigzag', 'Зигзаг', () => [dedupe([[8, 70], [20, 82], [32, 70], [42, 82], [42, 90], [32, 78], [20, 90], [8, 78]])]],
  ['bm-dots', 'Горошек', () => [0, 1, 2, 3].flatMap((r) => [0, 1].map((c) => hole(17 + c * 16, 65 + r * 20, 3.5)))],
  ['bm-flower', 'Цветок', () => [radialPts(25, 92, 18, 8, 0.25)]],
  ['bm-arrow', 'Стрела', () => [dedupe([[25, 65], [38, 90], [30, 90], [30, 118], [20, 118], [20, 90], [12, 90]])]],
  ['bm-mountain', 'Горы', () => [dedupe([[6, 118], [20, 82], [28, 100], [36, 70], [44, 118]])]],
];

export const bookmarks100 = bookmarkPatterns.map(([id, name, pattern]) => ({
  id,
  name: `Закладка «${name}»`,
  category: 'stationery',
  level: 1,
  summary: 'Закладка с фигурным окном и отверстием под кисточку',
  tags: ['1 деталь', 'без сборки', 'книги'],
  info: {
    about: 'Тонкая закладка с отверстием под кисточку и декоративным окном.',
    steps: ['Вырежьте закладку.', 'Проденьте кисточку.', 'Пользуйтесь книгой.'],
    tips: ['Кисточку можно сделать из ниток.', 'Для прочности выбирайте фанеру без сучков.'],
  },
  params: [num('size', 'Длина', 150, 200, 5, 180)],
  build({ p }) {
    const k = p.size / 180;
    const b = plate(50 * k, 180 * k, [], { r: 10 * k });
    b.holes.push(hole(25 * k, 12 * k, 2.4 * k, 16), ...toHoles(pattern(), k));
    return { parts: [makePart('bookmark', 'Закладка', b.outline, { holes: b.holes })] };
  },
}));

/* ───────── брелоки ───────── */

function keyShape(shape) {
  const tab = [[21, -6], [29, -6], [29, 16], [21, 16]];
  const s = Array.isArray(shape) ? { outline: shape, holes: [] } : shape;
  return { outline: unionPath(s.outline, tab), holes: [...(s.holes || []), hole(25, 3, 1.8, 16)] };
}

const KEYCHAIN_SPECS = [
  ['kc-tag', 'Бирка', () => plate(45, 60, [], { r: 8 }), 'tag'],
  ['kc-circle', 'Круг', () => circlePts(25, 32, 22, 48), 'circle'],
  ['kc-hex', 'Шестигранник', () => circlePts(25, 32, 22, 6), 'hex'],
  ['kc-star5', 'Звезда', () => starPts(25, 32, 22, 9, 5), 'star'],
  ['kc-star6', 'Звезда 6', () => starPts(25, 32, 22, 8, 6), 'star'],
  ['kc-heart', 'Сердце', () => heartPts(25, 32, 40), 'heart'],
  ['kc-diamond', 'Ромб', () => dedupe([[25, 8], [47, 32], [25, 56], [3, 32]]), 'diamond'],
  ['kc-oval', 'Овал', () => ({ outline: circlePts(25, 32, 22, 48).map(([x, y]) => [25 + (x - 25) * 1.35, y]), holes: [] }), 'oval'],
  ['kc-cross', 'Крест', () => dedupe([[20, 10], [30, 10], [30, 22], [42, 22], [42, 32], [30, 32], [30, 54], [20, 54], [20, 32], [8, 32], [8, 22], [20, 22]]), 'cross'],
  ['kc-tree', 'Ёлка', () => treePts(25, 30, 36, 46), 'tree'],
];

export const keychains100 = KEYCHAIN_SPECS.map(([id, name, shape, tag]) => ({
  id,
  name: `Брелок «${name}»`,
  category: 'stationery',
  level: 1,
  summary: 'Брелок из фанеры с отверстием под кольцо',
  tags: ['1 деталь', 'без сборки', 'ключи'],
  info: {
    about: 'Плоский брелок с отверстием под металлическое кольцо.',
    steps: ['Вырежьте брелок.', 'Проденьте кольцо.', 'Повесьте на ключи.'],
    tips: ['Кольцо продаётся в швейном магазине.', 'Можно выжечь имя.'],
  },
  params: [num('size', 'Размер', 35, 55, 1, 45)],
  build({ p }) {
    const k = p.size / 45;
    const s = keyShape(shape());
    return { parts: [makePart('keychain', 'Брелок', s.outline.map(([x, y]) => [x * k, y * k]), { holes: s.holes.map((h) => h.map(([x, y]) => [x * k, y * k])) })] };
  },
}));

/* ───────── коробки ───────── */

const BOX_SPECS = [
  ['bx-cable', 'Коробка для кабелей', 160, 100, 50, 0, true, false, 'Кабели и зарядки не путаются'],
  ['bx-firstaid', 'Аптечка', 180, 120, 80, 2, true, false, 'Бинты, пластыри и лекарства в одном месте'],
  ['bx-craft', 'Коробка для рукоделия', 180, 120, 60, 4, true, false, 'Пять отделений для ниток и фурнитуры'],
  ['bx-makeup', 'Органайзер для косметики', 160, 100, 60, 3, true, false, 'Кисти и тюбики по отделениям'],
  ['bx-socks', 'Ящик для носков', 180, 120, 30, 5, false, false, 'Шесть ячеек для пар носков'],
  ['bx-cutlery', 'Лоток для приборов', 180, 120, 40, 5, false, false, 'Шесть отделений для ложек и вилок'],
  ['bx-seed-small', 'Коробка для семян малая', 120, 80, 50, 0, true, false, 'Компактная шкатулка для пакетиков'],
  ['bx-tea-small', 'Чайная шкатулка малая', 100, 80, 60, 0, true, false, 'Для одного-двух сортов чая'],
  ['bx-brush', 'Стакан для кистей', 70, 70, 120, 0, false, false, 'Высокий стакан для кистей и карандашей'],
  ['bx-parts', 'Коробка для крепежа', 140, 90, 40, 3, true, false, 'Четыре ячейки для саморезов и гаек'],
];

function boxParams(W, D, H, maxW = 188) {
  return [num('width', 'Ширина', Math.max(70, W - 30), Math.min(maxW, W + 10), 5, W), num('depth', 'Глубина', Math.max(50, D - 20), Math.min(150, D + 10), 5, D), num('height', 'Высота', Math.max(25, H - 15), Math.min(140, H + 10), 5, H)];
}

export const boxes100 = BOX_SPECS.map(([id, name, W, D, H, dividers, lid, handle, summary]) => ({
  id,
  name,
  category: 'storage',
  level: 1,
  summary,
  tags: [`${1 + 4 + dividers + (lid ? 5 : 0)} деталей`, lid ? 'с крышкой' : 'без крышки', 'хранение'],
  info: {
    about: lid ? 'Коробка на шипах с крышкой. Собирается без клея.' : 'Открытая коробка на шипах. Собирается без клея.',
    steps: ['Соберите коробку.', lid ? 'Накройте крышкой.' : 'Разложите мелочи.'],
    tips: ['Для тяжёлых вещей проклейте пазы.', 'Подпишите коробку маркером.'],
  },
  params: boxParams(W, D, H, lid ? 180 : 188),
  build({ t, fit, p }) {
    const kit = boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, dividers });
    if (lid) kit.parts.push(...lidKit({ W: p.width, D: p.depth, t, fit }).parts);
    return { parts: kit.parts };
  },
}));

export default [...ornaments100, ...coasters100, ...bookmarks100, ...keychains100, ...boxes100];
