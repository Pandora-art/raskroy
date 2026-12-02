// Праздничная и подарочная коллекция: игрушки, бирки, закладки, брелоки, подставки.
import { plate, makePart } from '../core/edges.js';
import { circlePts, dedupe, bbox } from '../core/geom.js';
import { subtractPath, slotRect } from '../core/offset.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });
const hole = (cx, cy, r, seg = 24) => circlePts(cx, cy, r, seg);

function starPts(cx, cy, R, r, points = 5, rot = -90) {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((rot + (i * 180) / points) * Math.PI) / 180;
    const rad = i % 2 ? r : R;
    out.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
  }
  return dedupe(out);
}

function heartPts(cx, cy, size) {
  const pts = [];
  for (let i = 0; i < 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([x, y]);
  }
  const b = bbox(pts);
  const k = size / Math.max(b.w, b.h);
  return pts.map(([x, y]) => [cx + (x - b.cx) * k, cy + (y - b.cy) * k]);
}

const ORNAMENTS = [
  ['orn-star', 'Звезда', (S) => starPts(S / 2, S / 2, S / 2 - 4, S * 0.2, 5), [50, 12]],
  ['orn-snowflake', 'Снежинка', (S) => starPts(S / 2, S / 2, S / 2 - 4, S * 0.22, 6, 0), [50, 30]],
  ['orn-heart', 'Сердце', (S) => heartPts(S / 2, S / 2 + 2, S * 0.86), [35, 25]],
  ['orn-moon', 'Полумесяц', (S) => subtractPath(circlePts(52, 52, 44, 72), circlePts(72, 42, 38, 72)), [30, 50]],
  ['orn-tree', 'Ёлочка', (S) => dedupe([[50, 2], [58, 22], [52, 22], [64, 46], [55, 46], [70, 76], [58, 76], [58, 94], [42, 94], [42, 76], [30, 76], [45, 46], [36, 46], [48, 22], [42, 22]]), [50, 12]],
  ['orn-bell', 'Колокольчик', (S) => dedupe([[38, 18], [62, 18], [66, 30], [62, 55], [76, 82], [80, 92], [20, 92], [24, 82], [38, 55], [34, 30]]), [50, 30]],
  ['orn-bauble', 'Ёлочный шар', (S) => circlePts(S / 2, S / 2 + 4, S * 0.44, 72), [54, 20]],
  ['orn-candy', 'Леденец', (S) => dedupe([[28, 10], [45, 10], [52, 22], [52, 36], [42, 46], [26, 46], [16, 36], [16, 26], [24, 26], [24, 32], [30, 38], [40, 38], [44, 32], [44, 24], [36, 18], [28, 18]]), [32, 16]],
  ['orn-gift', 'Подарок', (S) => dedupe([[22, 26], [36, 26], [43, 12], [50, 24], [57, 12], [64, 26], [78, 26], [78, 86], [22, 86]]), [50, 34]],
  ['orn-holly', 'Остролист', (S) => {
    const pts = [];
    for (let i = 0; i < 80; i++) {
      const a = (i / 80) * Math.PI * 2;
      const r = S * (0.36 + 0.11 * Math.cos(5 * a));
      pts.push([S / 2 + r * Math.cos(a), S / 2 + r * Math.sin(a)]);
    }
    return dedupe(pts);
  }, [50, 12]],
];

function ornamentModel([id, name, shape, [hx, hy]]) {
  return {
    id,
    name: `Ёлочная игрушка «${name}»`,
    category: 'holiday',
    level: 1,
    summary: 'Подвесная игрушка из фанеры с отверстием под нить',
    tags: ['1 деталь', 'без сборки', 'праздник'],
    info: {
      about: 'Плоская игрушка с отверстием под нить или ленту. Можно покрасить, покрыть блеском или оставить натуральной.',
      steps: ['Вырежьте игрушку.', 'Проденьте нить или ленту в отверстие.', 'Повесьте на ёлку.'],
      tips: ['Красьте до того, как вдеть нить.', 'Для блеска используйте акриловый лак.'],
    },
    params: [num('size', 'Размер', 70, 110, 5, 95, 'Высота игрушки.')],
    build({ p }) {
      const k = p.size / 100;
      const outline = shape(100).map(([x, y]) => [x * k, y * k]);
      return { parts: [makePart('ornament', 'Игрушка', outline, { holes: [hole(hx * k, hy * k, 2.2 * k, 16)] })] };
    },
  };
}

const TAGS = [
  ['tag-star', 'Бирка «Звезда»', (S) => starPts(25, 48, 16, 7, 5), 25, 12],
  ['tag-heart', 'Бирка «Сердце»', (S) => heartPts(25, 48, 28), 25, 12],
  ['tag-tree', 'Бирка «Ёлочка»', (S) => dedupe([[25, 32], [32, 46], [28, 46], [36, 60], [30, 60], [40, 76], [10, 76], [20, 60], [14, 60], [22, 46], [18, 46]]), 25, 12],
  ['tag-circle', 'Бирка «Круг»', (S) => circlePts(25, 50, 15, 40), 25, 12],
  ['tag-snow', 'Бирка «Снежинка»', (S) => starPts(25, 50, 16, 7, 6, 0), 25, 12],
];

function tagModel([id, name, deco, hx, hy]) {
  return {
    id,
    name,
    category: 'holiday',
    level: 1,
    summary: 'Подарочная бирка с фигурным окошком',
    tags: ['1 деталь', 'без сборки', 'подарки'],
    info: {
      about: 'Бирка для подарка с отверстием под ленту и фигурным окошком.',
      steps: ['Вырежьте бирку.', 'Напишите имя или пожелание.', 'Привяжите к подарку.'],
      tips: ['Пишите карандашом или акриловым маркером.', 'Можно вырезать из цветной фанеры.'],
    },
    params: [num('size', 'Высота', 60, 110, 5, 85)],
    build({ p }) {
      const k = p.size / 85;
      const tag = plate(50 * k, 85 * k, [], { r: 8 * k });
      tag.holes.push(hole(hx * k, hy * k, 2.2 * k, 16), deco(50).map(([x, y]) => [x * k, y * k]));
      return { parts: [makePart('tag', 'Бирка', tag.outline, { holes: tag.holes })] };
    },
  };
}

const BOOKMARKS = [
  ['book-circles', 'Закладка «Три круга»', (h) => [hole(25, 55, 9), hole(25, 85, 9), hole(25, 115, 9)]],
  ['book-wave', 'Закладка «Волна»', () => [dedupe([[10, 80], [20, 70], [30, 80], [40, 70], [40, 120], [30, 110], [20, 120], [10, 110]])]],
  ['book-moon', 'Закладка «Луна»', () => [subtractPath(circlePts(25, 95, 18, 40), circlePts(33, 87, 15, 40))]],
  ['book-tree', 'Закладка «Ёлка»', () => [dedupe([[25, 65], [34, 82], [29, 82], [38, 100], [31, 100], [42, 122], [8, 122], [19, 100], [12, 100], [21, 82], [16, 82]])]],
  ['book-hex', 'Закладка «Соты»', () => [circlePts(25, 80, 9, 6), circlePts(25, 105, 9, 6), circlePts(25, 130, 9, 6)]],
];

function bookmarkModel([id, name, pattern]) {
  return {
    id,
    name,
    category: 'stationery',
    level: 1,
    summary: 'Закладка с фигурным окном и отверстием под кисточку',
    tags: ['1 деталь', 'без сборки', 'книги'],
    info: {
      about: 'Тонкая закладка с отверстием под кисточку и декоративным окном.',
      steps: ['Вырежьте закладку.', 'Проденьте кисточку или ленту.', 'Пользуйтесь книгой.'],
      tips: ['Для прочности выбирайте фанеру без сучков.', 'Кисточку можно сделать из ниток.'],
    },
    params: [num('size', 'Длина', 150, 200, 5, 180)],
    build({ p }) {
      const k = p.size / 180;
      const b = plate(50 * k, 180 * k, [], { r: 10 * k });
      b.holes.push(hole(25 * k, 12 * k, 2.4 * k, 16), ...pattern(180).map((ring) => ring.map(([x, y]) => [x * k, y * k])));
      return { parts: [makePart('bookmark', 'Закладка', b.outline, { holes: b.holes })] };
    },
  };
}

const KEYCHAINS = [
  ['key-tag', 'Брелок «Бирка»', (S) => plate(45, 60, [], { r: 8 }), 22, 10],
  ['key-circle', 'Брелок «Круг»', () => ({ outline: circlePts(25, 32, 22, 48), holes: [] }), 25, 20],
  ['key-hex', 'Брелок «Шестигранник»', () => ({ outline: circlePts(25, 32, 22, 6), holes: [] }), 25, 30],
  ['key-star', 'Брелок «Звезда»', () => ({ outline: starPts(25, 32, 22, 9, 5), holes: [] }), 25, 30],
  ['key-heart', 'Брелок «Сердце»', () => ({ outline: heartPts(25, 32, 40), holes: [] }), 25, 30],
];

function keychainModel([id, name, shape, hx, hy]) {
  return {
    id,
    name,
    category: 'stationery',
    level: 1,
    summary: 'Брелок из фанеры с отверстием под кольцо',
    tags: ['1 деталь', 'без сборки', 'ключи'],
    info: {
      about: 'Плоский брелок с отверстием под металлическое кольцо.',
      steps: ['Вырежьте брелок.', 'Проденьте кольцо.', 'Повесьте на ключи.'],
      tips: ['Кольцо продаётся в швейном магазине.', 'Можно выжечь имя или рисунок.'],
    },
    params: [num('size', 'Размер', 35, 55, 1, 45)],
    build({ p }) {
      const k = p.size / 45;
      const s = shape(50);
      const outline = s.outline.map(([x, y]) => [x * k, y * k]);
      return { parts: [makePart('keychain', 'Брелок', outline, { holes: [hole(hx * k, hy * k, 1.8 * k, 16)] })] };
    },
  };
}

const COASTERS = [
  ['coaster-honey', 'Подставка «Соты»', (S) => [circlePts(32, 32, 8, 6), circlePts(68, 32, 8, 6), circlePts(50, 50, 8, 6), circlePts(32, 68, 8, 6), circlePts(68, 68, 8, 6)]],
  ['coaster-leaf', 'Подставка «Лист»', (S) => [(() => {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push([50 + 18 * Math.sin(Math.PI * t), 22 + 56 * t]); }
    for (let i = 20; i >= 0; i--) { const t = i / 20; pts.push([50 - 18 * Math.sin(Math.PI * t), 22 + 56 * t]); }
    return dedupe(pts);
  })()]],
  ['coaster-star', 'Подставка «Звезда»', (S) => [starPts(50, 50, 34, 14, 5)]],
  ['coaster-dots', 'Подставка «Точки»', (S) => [circlePts(30, 30, 5), circlePts(70, 30, 5), circlePts(30, 70, 5), circlePts(70, 70, 5), circlePts(50, 50, 5)]],
  ['coaster-grid', 'Подставка «Сетка»', (S) => {
    const out = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push({ cx: 32 + c * 18, cy: 32 + r * 18, w: 10, h: 10 });
    return out;
  }],
];

function coasterModel([id, name, pattern]) {
  return {
    id,
    name,
    category: 'kitchen',
    level: 1,
    summary: 'Набор из четырёх подставок под чашки с резным узором',
    tags: ['4 детали', 'без сборки', 'кухня'],
    info: {
      about: 'Четыре одинаковые подставки под чашки. Узор — сквозные отверстия, они же помогают сцеплению с чашкой.',
      steps: ['Вырежьте четыре подставки.', 'Отшлифуйте и покройте маслом.', 'Поставьте чашку.'],
      tips: ['Покройте влагостойким маслом.', 'Можно связать лентой и подарить.'],
    },
    params: [num('size', 'Размер', 80, 100, 5, 95)],
    build({ p }) {
      const k = p.size / 100;
      const c = plate(100 * k, 100 * k, [], { r: 12 * k });
      c.holes.push(...pattern(100).map((h) => (Array.isArray(h) ? h.map(([x, y]) => [x * k, y * k]) : slotRect({ cx: h.cx * k, cy: h.cy * k, w: h.w * k, h: h.h * k }))));
      return { parts: [makePart('coaster', 'Подставка', c.outline, { qty: 4, holes: c.holes })] };
    },
  };
}

export const ornaments = ORNAMENTS.map(ornamentModel);
export const tags = TAGS.map(tagModel);
export const bookmarks = BOOKMARKS.map(bookmarkModel);
export const keychains = KEYCHAINS.map(keychainModel);
export const coasters = COASTERS.map(coasterModel);

export default [...ornaments, ...tags, ...bookmarks, ...keychains, ...coasters];
