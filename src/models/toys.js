// Игрушки: динозавр-конструктор на двух ногах.
import { makePart, plate } from '../core/edges.js';
import { circlePts, dedupe } from '../core/geom.js';
import { subtractPath, slotRect } from '../core/offset.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });

function dinoPolygon(scale = 1) {
  const pts = [
    [6, 80], [12, 72], [18, 66], [24, 62], [28, 54], [34, 60], [42, 50], [48, 58],
    [56, 46], [62, 56], [70, 44], [76, 54], [84, 42], [90, 52], [98, 42], [104, 52],
    [112, 44], [118, 54], [124, 50], [130, 58], [136, 62], [142, 58], [146, 50],
    [152, 44], [158, 42], [162, 48], [160, 56], [152, 60], [144, 64], [138, 72],
    [134, 82], [128, 92], [120, 98], [112, 100],
    [60, 100], [50, 98], [42, 94], [34, 90], [26, 88], [18, 86], [10, 84],
  ];
  return dedupe(pts.map(([x, y]) => [x * scale, y * scale]));
}

export const dino = {
  id: 'dino',
  name: 'Динозавр-конструктор',
  category: 'toys',
  level: 1,
  summary: 'Стоящий динозавр из трёх деталей: тело и две ноги',
  tags: ['3 детали', 'без клея', 'детям'],
  info: {
    about: 'Плоское тело динозавра на двух ногах-перекладинах. Ноги проходят через пропилы в животе — игрушка стоит сама.',
    steps: ['Проденьте ноги в пропилы внизу тела.', 'Поставьте динозавра на ровную поверхность.'],
    tips: ['Покройте маслом или раскрасьте — фанера красиво смотрится.', 'Ноги можно сделать длиннее: игрушка будет выше.'],
  },
  params: [num('scale', 'Размер', 80, 120, 5, 100, 'Масштаб в процентах от базового 162×100 мм.')],
  build({ fit, p }) {
    const k = p.scale / 100;
    const poly = dinoPolygon(k);
    const body = subtractPath(poly, [
      slotRect({ cx: 70 * k, cy: 78 * k, w: 3.2 + fit, h: 46 * k }),
      slotRect({ cx: 100 * k, cy: 78 * k, w: 3.2 + fit, h: 46 * k }),
    ]);
    const holes = [circlePts(154 * k, 49 * k, 2.6 * k, 24), circlePts(72 * k, 72 * k, 6 * k, 28), circlePts(92 * k, 78 * k, 5 * k, 28), circlePts(110 * k, 70 * k, 6 * k, 28)];
    const legW = 45 * k;
    const legH = 70 * k;
    // нога со скруглённым низом
    const legPts = [];
    legPts.push([0, 0], [legW, 0], [legW, legH - 14 * k]);
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * (Math.PI / 2);
      legPts.push([legW - 14 * k + 14 * k * Math.cos(a), legH - 14 * k + 14 * k * Math.sin(a)]);
    }
    legPts.push([14 * k, legH]);
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI / 2 + (i / 10) * (Math.PI / 2);
      legPts.push([14 * k + 14 * k * Math.cos(a), legH - 14 * k + 14 * k * Math.sin(a)]);
    }
    return {
      parts: [
        makePart('body', 'Тело', body, { holes }),
        makePart('leg', 'Нога', dedupe(legPts), { qty: 2 }),
      ],
    };
  },
};

export const plane = {
  id: 'plane',
  name: 'Самолётик-конструктор',
  category: 'toys',
  level: 2,
  summary: 'Самолёт из четырёх деталей: крылья и хвост на пазах',
  tags: ['4 детали', 'без клея', 'детям'],
  info: {
    about: 'Плоский фюзеляж на подставке, крылья и хвост проходят сквозь пазы. Собирается и разбирается без клея.',
    steps: ['Вставьте фюзеляж в паз подставки.', 'Проденьте крылья сквозь паз в фюзеляже.', 'Вставьте хвост в задний паз.'],
    tips: ['Крылья можно сдвинуть вперёд-назад — центр тяжести меняется.', 'Покрасьте до сборки, чтобы не запачкать пазы.'],
  },
  params: [{ id: 'scale', label: 'Размер', type: 'number', min: 80, max: 105, step: 5, default: 100, unit: '%', help: 'Масштаб от базовых 180 × 70 мм.' }],
  build({ t, fit, p }) {
    const k = p.scale / 100;
    const len = 150 * k;
    const h = 70 * k;
    const baseW = 160 * k;
    const baseD = 160 * k;
    const base = plate(baseW, baseD, [{ cx: baseW / 2, cy: baseD / 2, w: t + fit, h: 150 * k + fit }], { r: 6 });
    const body = plate(len, h + t + 0.9, [
      { cx: len / 2, cy: 40 * k, w: 50 * k + fit, h: t + fit },
      { cx: len - 22 * k, cy: 40 * k, w: t + fit, h: 30 * k + fit },
    ], { r: 4 });
    body.holes.push(circlePts(len * 0.35, 20 * k, 7 * k, 24));
    const wing = plate(170 * k, 50 * k, [], { r: 3 });
    const tail = plate(70 * k, 30 * k, [], { r: 3 });
    return {
      parts: [
        makePart('base', 'Подставка', base.outline, { holes: base.holes }),
        makePart('body', 'Фюзеляж', body.outline, { holes: body.holes, note: 'Пазы под крылья и хвост' }),
        makePart('wing', 'Крылья', wing.outline),
        makePart('tail', 'Хвост', tail.outline),
      ],
    };
  },
};

export const tangram = {
  id: 'tangram',
  name: 'Танграм',
  category: 'toys',
  level: 1,
  summary: 'Семь классических фигур и рамка для сборки',
  tags: ['8 деталей', 'без сборки', 'головоломка'],
  info: {
    about: 'Классический танграм: семь фигур складываются в квадрат и в сотни других силуэтов. Рамка помогает собирать квадрат.',
    steps: ['Достаньте фигуры из рамки.', 'Сложите из них квадрат — это самая простая задача.', 'Придумывайте свои силуэты: кошку, дом, корабль.'],
    tips: ['Для игры в дорогу положите фигуры в тканевый мешочек.', 'Если фигуры туго входят в рамку, уменьшите размер на 2–3 мм.'],
  },
  params: [{ id: 'size', label: 'Сторона квадрата', type: 'number', min: 120, max: 170, step: 5, default: 160, unit: 'мм' }],
  build({ p }) {
    const size = p.size;
    const s = size / 4;
    const P = (pts) => pts.map(([x, y]) => [x * s, y * s]);
    const frame = plate(size + 30, size + 30, [{ cx: (size + 30) / 2, cy: (size + 30) / 2, w: size + 2, h: size + 2 }], { r: 4 });
    return {
      parts: [
        makePart('large-1', 'Большой треугольник 1', P([[0, 0], [4, 0], [2, 2]])),
        makePart('large-2', 'Большой треугольник 2', P([[0, 0], [2, 2], [0, 4]])),
        makePart('medium', 'Средний треугольник', P([[0, 4], [2, 4], [2, 2]])),
        makePart('small-1', 'Маленький треугольник 1', P([[4, 0], [4, 2], [3, 1]])),
        makePart('small-2', 'Маленький треугольник 2', P([[2, 2], [3, 3], [2, 4]])),
        makePart('square', 'Квадрат', P([[2, 2], [3, 1], [4, 2], [3, 3]])),
        makePart('parallelogram', 'Параллелограмм', P([[4, 2], [4, 4], [2, 4], [3, 3]])),
        makePart('frame', 'Рамка', frame.outline, { holes: frame.holes }),
      ],
    };
  },
};

export default [dino, plane, tangram];
