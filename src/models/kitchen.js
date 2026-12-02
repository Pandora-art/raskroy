// Кухня: подставка для специй и подставка для вина.
import { plate, makePart } from '../core/edges.js';
import { dedupe } from '../core/geom.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });

export const spiceRack = {
  id: 'spice-rack',
  name: 'Подставка для специй',
  category: 'kitchen',
  level: 1,
  summary: 'Две полки на сквозных пазах: баночки всегда под рукой',
  tags: ['4 детали', 'без клея', 'кухня'],
  info: {
    about: 'Боковины с прорезями и две полки. Полки проходят сквозь боковины и держатся за счёт трения — клей не нужен.',
    steps: [
      'Проденьте полки в прорези одной боковины.',
      'Наденьте на свободные концы вторую боковину.',
      'Поставьте подставку на стол и расставьте баночки.',
    ],
    tips: ['Для тяжёлых банок выберите ширину 190 мм и глубину 110 мм.', 'Наклейте на нижние кромки боковин войлочные кружки, чтобы не царапать стол.'],
  },
  params: [
    num('width', 'Ширина', 150, 190, 5, 180, 'Длина полок; максимум 190 — иначе не влезет на A4.'),
    num('depth', 'Глубина', 70, 110, 5, 100, 'Глубина полок и боковин.'),
    num('height', 'Высота', 100, 150, 5, 130, 'Высота боковин.'),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const z1 = Math.round(H - 34);
    const z2 = Math.round(H - 78);
    const side = plate(D, H, [
      { cx: D / 2, cy: z1, w: D - 24 + fit, h: t + fit },
      { cx: D / 2, cy: z2, w: D - 24 + fit, h: t + fit },
    ], { r: 6 });
    const shelf = plate(W, D - 24, [], { r: 2 });
    return {
      parts: [
        makePart('side', 'Боковина', side.outline, { qty: 2, holes: side.holes, note: 'Два сквозных паза под полки' }),
        makePart('shelf', 'Полка', shelf.outline, { qty: 2 }),
      ],
    };
  },
};

export const wineHolder = {
  id: 'wine-holder',
  name: 'Подставка для вина',
  category: 'kitchen',
  level: 1,
  summary: 'Бутылка лежит в двух вырезах — устойчиво и красиво',
  tags: ['3 детали', 'без клея', 'бутылка'],
  info: {
    about: 'Две боковины с полукруглыми вырезами вставляются в дно. Бутылка ложится в вырезы и не катится.',
    steps: ['Вставьте боковины в пазы дна.', 'Уложите бутылку в вырезы горлышком в любую сторону.'],
    tips: ['Для бутылок диаметром 80–90 мм увеличьте радиус выреза до 42 мм.', 'Не ставьте мокрую бутылку на фанеру без покрытия.'],
  },
  params: [
    num('width', 'Ширина дна', 170, 200, 5, 200, 'Максимум 200 мм — ровно лист A4.'),
    num('depth', 'Глубина', 100, 130, 5, 120, 'Длина боковин.'),
    num('height', 'Высота', 100, 140, 5, 120, 'Высота боковин.'),
    num('bottle', 'Радиус бутылки', 28, 42, 1, 37, 'Половина диаметра бутылки.'),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const R = p.bottle;
    const Htot = H + t + 0.9;
    const S = D - 20;
    const cx = S / 2;
    const pts = [[0, 0], [cx - R, 0]];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI - (i / 24) * Math.PI;
      pts.push([cx + R * Math.cos(a), R * Math.sin(a)]);
    }
    pts.push([S, 0], [S, Htot], [0, Htot]);
    const outline = dedupe(pts);
    const base = plate(W, D, [
      { cx: 25, cy: D / 2, w: t + fit, h: S + fit },
      { cx: W - 25, cy: D / 2, w: t + fit, h: S + fit },
    ], { r: 8 });
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes, note: 'Два паза под боковины' }),
        makePart('side', 'Боковина с вырезом', outline, { qty: 2, note: 'Полукруг под бутылку' }),
      ],
    };
  },
};

export default [spiceRack, wineHolder];
