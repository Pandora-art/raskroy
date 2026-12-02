// Модели для рабочего стола: подставки для телефона, планшета и наушников.
import { plate, makePart, wallOutline, fingerPositions } from '../core/edges.js';
import { roundRectPts, dedupe } from '../core/geom.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });

export const phoneStand = {
  id: 'phone-stand',
  name: 'Подставка для телефона',
  category: 'desk',
  level: 1,
  summary: 'Три детали, без клея: телефон лежит под удобным углом',
  tags: ['3 детали', 'без клея', '10 минут'],
  info: {
    about: 'Простая подставка из трёх деталей. Задняя стенка и передний бортик вставляются в пазы дна — клей не нужен.',
    steps: [
      'Вставьте заднюю стенку в дальний паз дна.',
      'Вставьте передний бортик в ближний паз.',
      'Поставьте телефон: низ упирается в бортик, спинка лежит на задней стенке.',
    ],
    tips: ['Для телефона в чехле увеличьте глубину дна на 5–10 мм.', 'Если подставка скользит, наклейте под дно четыре кружка из войлока.'],
  },
  params: [
    num('width', 'Ширина телефона', 90, 150, 5, 120, 'Ширина подставки; телефон должен помещаться между краями.'),
    num('depth', 'Глубина дна', 70, 110, 5, 90, 'Чем глубже дно, тем сильнее наклон.'),
    num('height', 'Высота задней стенки', 60, 110, 5, 85, 'Опора для спинки телефона.'),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const baseW = W + 10;
    const base = plate(baseW, D, [
      { cx: baseW / 2, cy: 14, w: W + fit, h: t + fit },
      { cx: baseW / 2, cy: D - 16, w: W + fit, h: t + fit },
    ], { r: 8 });
    const back = plate(W, H + t + 0.9, [{ cx: W / 2, cy: 18, w: 40, h: 8 }], { r: 6 });
    const lip = plate(W, 24 + t + 0.9, [], { r: 5 });
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes, note: 'Два паза: под бортик и заднюю стенку' }),
        makePart('back', 'Задняя стенка', back.outline, { holes: back.holes, note: 'Отверстие для кабеля' }),
        makePart('lip', 'Передний бортик', lip.outline, { note: 'Держит телефон от сползания' }),
      ],
    };
  },
};

export const tabletStand = {
  id: 'tablet-stand',
  name: 'Подставка для планшета и книг',
  category: 'desk',
  level: 2,
  summary: 'Раскладная опора: две боковины, бортик и дно на пазах',
  tags: ['4 детали', 'без клея', 'планшет'],
  info: {
    about: 'Планшет или книга лежит на двух боковинах и упирается в передний бортик. Угол наклона задают боковины.',
    steps: [
      'Вставьте боковины в длинные пазы дна (они одинаковые).',
      'Вставьте передний бортик в короткий паз.',
      'Поставьте планшет: нижний край — за бортик, спинка — на скосы боковин.',
    ],
    tips: ['Для тяжёлой книги сделайте боковины выше и дно глубже.', 'Проверьте, что планшет не шире расстояния между боковинами.'],
  },
  params: [
    num('width', 'Ширина дна', 150, 200, 5, 190, 'Максимум 200 мм — иначе не поместится на A4.'),
    num('depth', 'Глубина дна', 110, 150, 5, 140, 'Чем больше, тем устойчивее.'),
    num('height', 'Высота боковин', 130, 200, 5, 170, 'Задний высокий край боковины.'),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const sideDepth = D - 10;
    const base = plate(W, D, [
      { cx: 20, cy: D / 2, w: t + fit, h: sideDepth + fit },
      { cx: W - 20, cy: D / 2, w: t + fit, h: sideDepth + fit },
      { cx: W / 2, cy: 16, w: W - 56 + fit, h: t + fit },
    ], { r: 10 });
    const profile = dedupe([
      [0, H - 35],
      [sideDepth - 10, 0],
      [sideDepth, 10],
      [sideDepth, H + t + 0.9],
      [0, H + t + 0.9],
    ]);
    const lip = plate(W - 56, 35 + t + 0.9, [], { r: 6 });
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes, note: 'Пазы под боковины и бортик' }),
        makePart('side', 'Боковина', profile, { qty: 2, note: 'Скос — опора для планшета' }),
        makePart('lip', 'Передний бортик', lip.outline, { note: 'Не даёт планшету соскользнуть' }),
      ],
    };
  },
};

export const headphoneStand = {
  id: 'headphone-stand',
  name: 'Держатель для наушников',
  category: 'desk',
  level: 1,
  summary: 'Стойка с перекладиной: наушники всегда на месте',
  tags: ['3 детали', 'без клея', 'стойка'],
  info: {
    about: 'Стойка собирается из дна, вертикальной стойки и перекладины. Перекладина проходит через паз в стойке.',
    steps: [
      'Вставьте стойку в паз дна.',
      'Проденьте перекладину через прямоугольный паз в верхней части стойки.',
      'Повесьте наушники на перекладину.',
    ],
    tips: ['Проверьте, что паз в стойке совпадает по высоте с перекладиной.', 'Для тяжёлых наушников увеличьте ширину дна.'],
  },
  params: [
    num('width', 'Ширина дна', 100, 140, 5, 120, 'Устойчивость стойки.'),
    num('height', 'Высота стойки', 170, 240, 5, 200, 'От дна до перекладины.'),
    num('bar', 'Длина перекладины', 130, 180, 5, 150, 'Наушники висят на её концах.'),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = 90;
    const H = p.height;
    const postW = 70;
    const barL = p.bar;
    const base = plate(W, D, [{ cx: W / 2, cy: D / 2, w: t + fit, h: postW + fit }], { r: 8 });
    const post = plate(postW, H + t + 0.9, [{ cx: postW / 2, cy: 25, w: t + fit, h: 40 }], { r: 6 });
    const bar = dedupe([
      [0, 0], [28, 0], [48, 8], [barL / 2, 13], [barL - 48, 8], [barL - 28, 0], [barL, 0],
      [barL, 40], [0, 40],
    ]);
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes, note: 'Паз под стойку' }),
        makePart('post', 'Стойка', post.outline, { holes: post.holes, note: 'Паз под перекладину' }),
        makePart('bar', 'Перекладина', bar, { note: 'С выемкой, чтобы наушники не съезжали' }),
      ],
    };
  },
};

export const bookends = {
  id: 'bookends',
  name: 'Подставка для книг',
  category: 'desk',
  level: 1,
  summary: 'Пара L-образных упоров: книги стоят ровно',
  tags: ['2 детали', 'без сборки', 'книги'],
  info: {
    about: 'Два зеркальных L-образных упора. Книги ставятся между ними, вес книг прижимает длинную ножку к столу.',
    steps: ['Поставьте упоры на стол на расстоянии стопки книг.', 'Вставьте книги между вертикальными стенками.'],
    tips: ['Для тяжёлых альбомов увеличьте глубину ножки до 140 мм.', 'Наклейте под ножки тонкий войлок.'],
  },
  params: [
    { id: 'depth', label: 'Глубина ножки', type: 'number', min: 80, max: 140, step: 5, default: 110, unit: 'мм', help: 'Чем длиннее ножка, тем устойчивее.' },
    { id: 'height', label: 'Высота стенки', type: 'number', min: 100, max: 180, step: 5, default: 140, unit: 'мм' },
    { id: 'back', label: 'Ширина стенки', type: 'number', min: 20, max: 45, step: 1, default: 28, unit: 'мм' },
  ],
  build({ p }) {
    const d = p.depth;
    const h = p.height;
    const back = Math.min(p.back, d - 20);
    const outline = [[0, 0], [0, h], [d, h], [d, h - 18], [back, h - 18], [back, 0]];
    return {
      parts: [
        { id: 'bookend', name: 'Упор для книг', qty: 2, mirror: true, outline, holes: [], note: 'Пара: левый и правый' },
      ],
    };
  },
};

export default [phoneStand, tabletStand, headphoneStand, bookends];
