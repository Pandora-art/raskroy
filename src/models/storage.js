// Хранение: органайзер для ручек, шкатулка с крышкой, ключница.
import { plate, makePart } from '../core/edges.js';
import { circlePts, dedupe, bbox } from '../core/geom.js';
import { boxKit, lidKit } from './box.js';
import { slotRect } from '../core/offset.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });

/** Сердечко точками (для резного окошка в крышке). */
export function heartPts(cx, cy, size = 50, seg = 72) {
  const pts = [];
  for (let i = 0; i < seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([x, y]);
  }
  const b = bbox(pts);
  const k = size / Math.max(b.w, b.h);
  return pts.map(([x, y]) => [cx + (x - b.cx) * k, cy + (y - b.cy) * k]);
}

export const penOrganizer = {
  id: 'pen-organizer',
  name: 'Органайзер для ручек',
  category: 'storage',
  level: 1,
  summary: 'Коробка с перегородкой: ручки, карандаши и линейка',
  tags: ['6 деталей', 'без клея', 'коробка'],
  info: {
    about: 'Открытая коробка на шипах с перегородкой. Дно с пазами, стенки и перегородка вставляются без клея.',
    steps: [
      'Вставьте перегородку в длинный паз дна.',
      'Соберите четыре стенки: шипы передней и задней входят в пазы боковых.',
      'Опустите собранные стенки шипами в пазы дна — коробка готова.',
    ],
    tips: ['Если шипы сидят туго, пройдитесь по ним мелкой наждачкой.', 'Для клея достаточно капли ПВА в пазах — но конструкция держится и так.'],
  },
  params: [
    num('width', 'Ширина', 110, 180, 5, 150, 'Внешняя ширина коробки.'),
    num('depth', 'Глубина', 70, 140, 5, 90, 'Внешняя глубина.'),
    num('height', 'Высота', 60, 110, 5, 90, 'Высота стенок.'),
  ],
  build({ t, fit, p }) {
    return boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, divider: true });
  },
};

export const casket = {
  id: 'casket',
  name: 'Шкатулка с крышкой',
  category: 'storage',
  level: 2,
  summary: 'Коробка на шипах и крышка с сердечком — без единой капли клея',
  tags: ['10 деталей', 'без клея', 'сердечко'],
  info: {
    about: 'Шкатулка собирается на шипах: дно, четыре стенки и крышка с бортиком. В крышке — резное сердечко.',
    steps: [
      'Соберите коробку: стенки между собой, затем шипы в пазы дна.',
      'Соберите бортик крышки и вставьте его шипы в пазы крышки.',
      'Накройте коробку крышкой. Внутрь можно положить бархат или фетр.',
    ],
    tips: ['Шипы крышки проходят через пластину — снаружи получаются аккуратные квадратики.', 'Уменьшите ширину на 10 мм, если нужна коробка под узкую полку.'],
  },
  params: [
    num('width', 'Ширина', 120, 180, 5, 180, 'Внешняя ширина; максимум 180 — иначе дно не влезет на A4.'),
    num('depth', 'Глубина', 90, 160, 5, 120, 'Внешняя глубина.'),
    num('height', 'Высота', 50, 90, 5, 70, 'Высота стенок коробки.'),
  ],
  build({ t, fit, p }) {
    const box = boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, divider: false });
    const lid = lidKit({ W: p.width, D: p.depth, t, fit, rimH: 18 });
    // сердечко в крышке
    const lidPlate = lid.parts[0];
    const lb = bbox(lidPlate.outline);
    lidPlate.holes.push(heartPts(lb.cx, lb.cy, Math.min(70, lb.w * 0.36)));
    return { parts: [...box.parts, ...lid.parts] };
  },
};

export const keyHolder = {
  id: 'key-holder',
  name: 'Ключница настенная',
  category: 'storage',
  level: 1,
  summary: 'Планка с крючками: ключи не теряются в прихожей',
  tags: ['4 детали', 'без клея', 'прихожая'],
  info: {
    about: 'Ключница вешается на два самореза. Крючки — отдельные детали, они проходят через пазы планки.',
    steps: [
      'Вставьте крючки в пазы планки с лицевой стороны.',
      'Прикрутите планку к стене двумя саморезами (по 4 мм).',
      'Проверьте, что крючки держатся плотно; при необходимости капните ПВА.',
    ],
    tips: ['Длина крючка 50 мм — хватает на связку из 5–6 ключей.', 'Для гипсокартона возьмите дюбели.'],
  },
  params: [
    num('width', 'Ширина планки', 120, 190, 5, 160, 'Максимум 190 мм — чтобы влезло на A4.'),
    num('hooks', 'Крючков', 2, 5, 1, 3, 'Сколько крючков вырезать.'),
    num('height', 'Высота планки', 70, 110, 5, 90, 'Высота декоративной планки.'),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const H = p.height;
    const n = Math.round(p.hooks);
    const xs = [];
    const step = (W - 40) / Math.max(1, n - 1);
    for (let i = 0; i < n; i++) xs.push(n === 1 ? W / 2 : 20 + i * step);
    const back = plate(W, H, xs.map((x) => ({ cx: x, cy: Math.round(H * 0.58), w: t + fit, h: 18 })), { r: 12 });
    back.holes.push(circlePts(22, 14, 3.2), circlePts(W - 22, 14, 3.2));
    const hook = dedupe([
      [-t, 0], [42, 0], [42, -8], [50, -8], [50, 10], [-t, 10],
    ]);
    return {
      parts: [
        makePart('back', 'Планка', back.outline, { holes: back.holes, note: 'Два отверстия под саморезы' }),
        makePart('hook', 'Крючок', hook, { qty: n, note: 'Проходит через паз планки' }),
      ],
    };
  },
};

export const piggyBank = {
  id: 'piggy-bank',
  name: 'Копилка',
  category: 'storage',
  level: 2,
  summary: 'Коробка с крышкой и щелью для монет',
  tags: ['10 деталей', 'без клея', 'монеты'],
  info: {
    about: 'Копилка собирается на шипах, сверху — крышка с монетной щелью. Крышка снимается, когда пора доставать накопления.',
    steps: [
      'Соберите коробку: стенки между собой, затем шипы в пазы дна.',
      'Соберите бортик крышки и вставьте его в пазы крышки.',
      'Накройте коробку крышкой и бросайте монеты в щель.',
    ],
    tips: ['Щель 40 × 5 мм подходит для монет до 5 рублей.', 'Внутрь можно положить кусочек бархата, чтобы монеты не гремели.'],
  },
  params: [
    num('width', 'Ширина', 110, 160, 5, 140),
    num('depth', 'Глубина', 80, 130, 5, 100),
    num('height', 'Высота', 55, 100, 5, 80),
  ],
  build({ t, fit, p }) {
    const box = boxKit({ W: p.width, D: p.depth, H: p.height, t, fit });
    const lid = lidKit({ W: p.width, D: p.depth, t, fit, rimH: 18 });
    const lidPlate = lid.parts[0];
    const b = bbox(lidPlate.outline);
    lidPlate.holes.push(slotRect({ cx: b.cx, cy: b.cy, w: 40, h: 5 }));
    return { parts: [...box.parts, ...lid.parts] };
  },
};

export const batteryOrganizer = {
  id: 'battery-organizer',
  name: 'Органайзер для батареек',
  category: 'storage',
  level: 1,
  summary: 'Коробка с перегородками: AA и AAA по ячейкам',
  tags: ['8 деталей', 'без клея', 'батарейки'],
  info: {
    about: 'Открытая коробка с несколькими перегородками. В каждой ячейке — свой размер батареек.',
    steps: ['Вставьте перегородки в пазы дна.', 'Соберите стенки и опустите их шипами в дно.', 'Разложите батарейки по ячейкам.'],
    tips: ['Для батареек AA хватает глубины 60 мм и высоты 50 мм.', 'Подпишите ячейки маркером по фанере.'],
  },
  params: [
    num('width', 'Ширина', 140, 180, 5, 170),
    num('depth', 'Глубина', 50, 80, 5, 65),
    num('height', 'Высота', 40, 70, 5, 50),
    num('dividers', 'Перегородок', 1, 4, 1, 3, 'Количество ячеек — на одну больше.'),
  ],
  build({ t, fit, p }) {
    return boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, dividers: Math.round(p.dividers) });
  },
};

export default [penOrganizer, casket, keyHolder, piggyBank, batteryOrganizer];
