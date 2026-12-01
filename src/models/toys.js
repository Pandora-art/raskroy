// Игрушки: динозавр-конструктор на двух ногах.
import { makePart } from '../core/edges.js';
import { circlePts, dedupe, roundRectPts } from '../core/geom.js';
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
    const leg = dedupe([
      [0, 0], [legW, 0], [legW, legH - 12 * k], ...roundRectPts(0, 0, legW, legH, 12 * k, 6).slice(0, 0),
    ]);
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

export default [dino];
