// Вторая большая партия моделей: док для ноутбука, часы, кухня, хранение.
import { plate, makePart } from '../core/edges.js';
import { circlePts, dedupe, bbox } from '../core/geom.js';
import { slotRect, subtractPath } from '../core/offset.js';
import { boxKit } from './box.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });
const hole = (cx, cy, r, seg = 28) => circlePts(cx, cy, r, seg);

export const laptopDock = {
  id: 'laptop-dock',
  name: 'Док для ноутбука',
  category: 'desk',
  level: 1,
  summary: 'Вертикальная подставка: ноутбук стоит на ребре и не греется',
  tags: ['3 детали', 'без клея', 'ноутбук'],
  info: {
    about: 'Ноутбук ставится вертикально между двумя стойками. Так он занимает меньше места на столе и лучше охлаждается.',
    steps: ['Вставьте стойки в пазы дна.', 'Поставьте ноутбук между стойками на ребро.'],
    tips: ['Для ноутбука толще 20 мм увеличьте зазор до 28–30 мм.', 'Наклейте на дно войлочные ножки, чтобы не скользило.'],
  },
  params: [
    num('width', 'Ширина дна', 150, 190, 5, 180),
    num('depth', 'Глубина', 100, 130, 5, 120),
    num('height', 'Высота стоек', 70, 120, 5, 100),
    num('gap', 'Зазор под ноутбук', 16, 34, 1, 22, 'Толщина ноутбука плюс 2–4 мм.'),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const uprightD = D - 20;
    const c1 = W / 2 - p.gap / 2 - t / 2;
    const c2 = W / 2 + p.gap / 2 + t / 2;
    const base = plate(W, D, [
      { cx: c1, cy: D / 2, w: t + fit, h: uprightD + fit },
      { cx: c2, cy: D / 2, w: t + fit, h: uprightD + fit },
    ], { r: 8 });
    const upright = plate(uprightD, H + t + 0.9, [], { r: 5 });
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes }),
        makePart('upright', 'Стойка', upright.outline, { qty: 2 }),
      ],
    };
  },
};

export const watchStand = {
  id: 'watch-stand',
  name: 'Подставка для часов',
  category: 'desk',
  level: 1,
  summary: 'Маленькая T-стойка: часы на виду, ремешок не заламывается',
  tags: ['3 детали', 'без клея', 'часы'],
  info: {
    about: 'Стойка с перекладиной. Часы надеваются ремешком на перекладину и висят как на мини-манекене.',
    steps: ['Вставьте стойку в дно.', 'Проденьте перекладину через паз стойки.', 'Наденьте часы на перекладину.'],
    tips: ['Для широкого ремешка увеличьте длину перекладины.', 'Подойдёт и для браслетов.'],
  },
  params: [
    num('width', 'Ширина дна', 80, 120, 5, 100),
    num('height', 'Высота', 70, 120, 5, 95),
    num('bar', 'Длина перекладины', 55, 90, 5, 70),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = 70;
    const H = p.height;
    const base = plate(W, D, [{ cx: W / 2, cy: D / 2, w: t + fit, h: 50 + fit }], { r: 8 });
    const post = plate(50, H + t + 0.9, [{ cx: 25, cy: 20, w: 20 + fit, h: t + fit }], { r: 5 });
    const bar = plate(p.bar, 20, [], { r: 5 });
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes }),
        makePart('post', 'Стойка', post.outline, { holes: post.holes }),
        makePart('bar', 'Перекладина', bar.outline),
      ],
    };
  },
};

export const cardHolder = {
  id: 'card-holder',
  name: 'Подставка для визиток',
  category: 'desk',
  level: 1,
  summary: 'Карман для визиток и карточек — всегда под рукой',
  tags: ['3 детали', 'без клея', 'визитки'],
  info: {
    about: 'Задняя стенка и передний бортик вставляются в дно. Визитки стоят между ними.',
    steps: ['Вставьте заднюю стенку и бортик в пазы дна.', 'Поставьте визитки между ними.'],
    tips: ['Подходит для карточек 90 × 50 мм.', 'Для большого количества визиток сделайте заднюю стенку выше.'],
  },
  params: [
    num('width', 'Ширина', 90, 140, 5, 110),
    num('height', 'Высота задней стенки', 40, 80, 5, 55),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = 80;
    const base = plate(W, D, [
      { cx: W / 2, cy: 15, w: W - 20 + fit, h: t + fit },
      { cx: W / 2, cy: D - 18, w: W - 20 + fit, h: t + fit },
    ], { r: 8 });
    const back = plate(W - 20, p.height + t + 0.9, [], { r: 5 });
    const lip = plate(W - 20, 20 + t + 0.9, [], { r: 5 });
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes }),
        makePart('back', 'Задняя стенка', back.outline),
        makePart('lip', 'Передний бортик', lip.outline),
      ],
    };
  },
};

export const teaOrganizer = {
  id: 'tea-organizer',
  name: 'Органайзер для чая',
  category: 'kitchen',
  level: 1,
  summary: 'Три отделения для чайных пакетиков и сахара',
  tags: ['7 деталей', 'без клея', 'чай'],
  info: {
    about: 'Небольшая открытая коробка с двумя перегородками. Пакетики не рассыпаются по шкафу.',
    steps: ['Вставьте перегородки в пазы дна.', 'Соберите стенки и опустите их в дно.'],
    tips: ['Для больших пакетиков увеличьте глубину до 90 мм.', 'Внутрь можно положить пакетик с силикагелем.'],
  },
  params: [
    num('width', 'Ширина', 120, 170, 5, 150),
    num('depth', 'Глубина', 60, 100, 5, 80),
    num('height', 'Высота', 45, 80, 5, 60),
  ],
  build({ t, fit, p }) {
    return boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, dividers: 2 });
  },
};

export const cuttingBoard = {
  id: 'cutting-board',
  name: 'Разделочная доска',
  category: 'kitchen',
  level: 1,
  summary: 'Доска с удобной ручкой — для нарезки и подачи',
  tags: ['1 деталь', 'без сборки', 'кухня'],
  info: {
    about: 'Доска с отверстием-ручкой. Один рез — и готово.',
    steps: ['Вырежьте доску.', 'Отшлифуйте кромки и покройте пищевым маслом.'],
    tips: ['Не мойте в посудомоечной машине.', 'Для мяса и рыбы сделайте отдельную доску.'],
  },
  params: [
    num('width', 'Ширина', 120, 190, 5, 180),
    num('height', 'Длина', 180, 280, 5, 250),
  ],
  build({ p }) {
    const outline = plate(p.width, p.height, [], { r: 18 });
    outline.holes.push(hole(p.width / 2, 18, 7, 28));
    return { parts: [makePart('board', 'Доска', outline.outline, { holes: outline.holes })] };
  },
};

export const spongeTray = {
  id: 'sponge-tray',
  name: 'Подставка для губок',
  category: 'kitchen',
  level: 1,
  summary: 'Низкий лоток с дренажом: губка сохнет, вода стекает',
  tags: ['5 деталей', 'без клея', 'мойка'],
  info: {
    about: 'Низкий лоток с прорезями в дне. Вода стекает, губки и щётки не киснут.',
    steps: ['Соберите лоток и опустите стенки в дно.', 'Поставьте у мойки и положите губки.'],
    tips: ['Прорези в дне лучше прочищать раз в неделю.', 'Покройте лоток влагостойким маслом.'],
  },
  params: [
    num('width', 'Ширина', 120, 170, 5, 140),
    num('depth', 'Глубина', 70, 110, 5, 90),
    num('height', 'Высота', 22, 40, 2, 30),
  ],
  build({ t, fit, p }) {
    const kit = boxKit({ W: p.width, D: p.depth, H: p.height, t, fit });
    const bottom = kit.parts.find((x) => x.id === 'bottom');
    for (let i = 0; i < 5; i++) {
      bottom.holes.push(slotRect({ cx: 18 + i * ((p.width - 36) / 4), cy: p.depth / 2, w: 5, h: p.depth - 30 }));
    }
    return { parts: kit.parts };
  },
};

export const stationeryOrganizer = {
  id: 'stationery-organizer',
  name: 'Органайзер для канцелярии',
  category: 'storage',
  level: 1,
  summary: 'Четыре отделения для ручек, скрепок и линеек',
  tags: ['8 деталей', 'без клея', 'канцелярия'],
  info: {
    about: 'Коробка с тремя перегородками. Всё мелкое на виду и не катается по столу.',
    steps: ['Вставьте перегородки в дно.', 'Соберите стенки и опустите их в пазы дна.'],
    tips: ['Для длинных линеек увеличьте глубину до 100 мм.', 'Можно подписать отделения маркером.'],
  },
  params: [
    num('width', 'Ширина', 140, 180, 5, 170),
    num('depth', 'Глубина', 60, 100, 5, 80),
    num('height', 'Высота', 50, 90, 5, 70),
  ],
  build({ t, fit, p }) {
    return boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, dividers: 3 });
  },
};

export const magazineHolder = {
  id: 'magazine-holder',
  name: 'Держатель для журналов',
  category: 'storage',
  level: 1,
  summary: 'Журналы и книги стоят ровно, не падают',
  tags: ['3 детали', 'без клея', 'журналы'],
  info: {
    about: 'Два L-образных борта на дне удерживают журналы. Собирается без клея.',
    steps: ['Вставьте борта в пазы дна.', 'Поставьте журналы между бортами.'],
    tips: ['Для формата A4 увеличьте высоту бортов до 220 мм.', 'Можно поставить на пол или на полку.'],
  },
  params: [
    num('width', 'Ширина дна', 130, 180, 5, 150),
    num('height', 'Высота борта', 140, 220, 5, 180),
  ],
  build({ t, fit, p }) {
    const D = 80;
    const base = plate(p.width, D, [
      { cx: 20, cy: D / 2, w: t + fit, h: 70 + fit },
      { cx: p.width - 20, cy: D / 2, w: t + fit, h: 70 + fit },
    ], { r: 6 });
    const H = p.height + t + 0.9;
    const side = [[0, 0], [0, H], [70, H], [70, H - 18], [20, H - 18], [20, 0]];
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes }),
        makePart('side', 'Борт', side, { qty: 2, mirror: true }),
      ],
    };
  },
};

export const handleBox = {
  id: 'handle-box',
  name: 'Ящик с ручкой',
  category: 'storage',
  level: 1,
  summary: 'Коробка с прорезью-ручкой: удобно переносить',
  tags: ['5 деталей', 'без клея', 'ящик'],
  info: {
    about: 'Открытая коробка на шипах с ручкой в передней стенке. Для инструментов, мелочей и игрушек.',
    steps: ['Соберите стенки и опустите их шипами в дно.', 'Возьмите за ручку и переносите.'],
    tips: ['Не поднимайте тяжёлое за одну стенку.', 'Для прочности проклейте пазы ПВА.'],
  },
  params: [
    num('width', 'Ширина', 120, 170, 5, 140),
    num('depth', 'Глубина', 80, 120, 5, 100),
    num('height', 'Высота', 60, 100, 5, 80),
  ],
  build({ t, fit, p }) {
    const kit = boxKit({ W: p.width, D: p.depth, H: p.height, t, fit });
    const front = kit.parts.find((x) => x.id === 'front');
    front.holes.push(slotRect({ cx: p.width / 2, cy: p.height / 2 + 10, w: 50 + fit, h: 18 }));
    return { parts: kit.parts };
  },
};

/* ───────────────── декор ───────────────── */

function starPts(cx, cy, R, r, points = 5, rot = -90) {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((rot + (i * 180) / points) * Math.PI) / 180;
    const rad = i % 2 ? r : R;
    out.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
  }
  return dedupe(out);
}

function flowerPts(cx, cy, R, petals = 8) {
  const out = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const rad = R * (0.8 + 0.2 * Math.cos(petals * a));
    out.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
  }
  return dedupe(out);
}

export const wallClock = {
  id: 'wall-clock',
  name: 'Настенные часы',
  category: 'decor',
  level: 2,
  summary: 'Циферблат с метками и двумя стрелками из фанеры',
  tags: ['3 детали', 'часовой механизм', 'декор'],
  info: {
    about: 'Фанера — циферблат и стрелки. Нужен готовый часовой механизм с осью 8 мм; он вставляется в центральное отверстие.',
    steps: ['Вырежьте циферблат и стрелки.', 'Вставьте механизм в центральное отверстие.', 'Наденьте часовую и минутную стрелки на оси механизма.'],
    tips: ['Механизм берите с длиной оси под 3-мм фанеру.', 'Метки можно закрасить контрастной краской.'],
  },
  params: [{ id: 'size', label: 'Диаметр циферблата', type: 'number', min: 140, max: 190, step: 5, default: 180, unit: 'мм' }],
  build({ p }) {
    const S = p.size;
    const c = S / 2;
    const face = plate(S, S, [], { r: 6 });
    face.holes.push(hole(c, c, 4.5, 28));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      face.holes.push(hole(c + Math.cos(a) * (S / 2 - 14), c + Math.sin(a) * (S / 2 - 14), 2.2, 16));
    }
    const hour = plate(80, 12, [], { r: 6 });
    hour.holes.push(hole(4, 6, 2.4, 16));
    const minute = plate(110, 8, [], { r: 4 });
    minute.holes.push(hole(4, 4, 2.4, 16));
    return {
      parts: [
        makePart('face', 'Циферблат', face.outline, { holes: face.holes }),
        makePart('hour', 'Часовая стрелка', hour.outline, { holes: hour.holes }),
        makePart('minute', 'Минутная стрелка', minute.outline, { holes: minute.holes }),
      ],
    };
  },
};

export const vase = {
  id: 'vase',
  name: 'Ваза для сухоцветов',
  category: 'decor',
  level: 2,
  summary: 'Две панели с силуэтом вазы — сухие стебли стоят ровно',
  tags: ['2 детали', 'без клея', 'сухоцветы'],
  info: {
    about: 'Две одинаковые панели с пропилом соединяются крест-накрест. В центр можно поставить пробирку или просто сухие стебли.',
    steps: ['Соедините панели пропилами.', 'Поставьте в центр сухоцветы или пробирку с водой.'],
    tips: ['Для живой воды используйте стеклянную пробирку.', 'Покройте маслом, чтобы фанера не боялась влаги.'],
  },
  params: [
    num('width', 'Ширина', 90, 140, 5, 120),
    num('height', 'Высота', 120, 190, 5, 160),
  ],
  build({ fit, p }) {
    const W = p.width;
    const H = p.height;
    const profile = [
      [0.38, 0], [0.62, 0], [0.66, 0.1], [0.8, 0.28], [0.92, 0.55], [0.97, 0.8], [0.93, 0.93], [0.82, 1],
      [0.18, 1], [0.07, 0.93], [0.03, 0.8], [0.08, 0.55], [0.2, 0.28], [0.34, 0.1],
    ].map(([x, y]) => [x * W, y * H]);
    const outline = subtractPath(profile, slotRect({ cx: W / 2, cy: H * 0.28, w: 3.2 + fit, h: H * 0.56 }));
    return {
      parts: [
        makePart('panel', 'Панель вазы', outline, { qty: 2, note: 'Соединить крест-накрест' }),
      ],
    };
  },
};

export const plantStand = {
  id: 'plant-stand',
  name: 'Подставка для растений',
  category: 'decor',
  level: 1,
  summary: 'Полка-подиум для горшка: растение выше и виднее',
  tags: ['3 детали', 'без клея', 'растения'],
  info: {
    about: 'Две боковины и полка на сквозных пазах. Горшок ставится на полку.',
    steps: ['Вставьте полку в паз одной боковины.', 'Наденьте вторую боковину.', 'Поставьте горшок.'],
    tips: ['Для тяжёлого горшка увеличьте толщину полки или поставьте две полки.', 'Проверьте, что горшок не шире полки.'],
  },
  params: [
    num('width', 'Ширина полки', 140, 190, 5, 180),
    num('depth', 'Глубина', 100, 140, 5, 120),
    num('height', 'Высота', 100, 160, 5, 130),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const side = plate(D, H, [{ cx: D / 2, cy: 20, w: D - 20 + fit, h: t + fit }], { r: 6 });
    const shelf = plate(W, D - 20, [], { r: 3 });
    return {
      parts: [
        makePart('side', 'Боковина', side.outline, { qty: 2, holes: side.holes }),
        makePart('shelf', 'Полка', shelf.outline),
      ],
    };
  },
};

export const starLamp = {
  id: 'star-lamp',
  name: 'Ночник-звезда',
  category: 'decor',
  level: 2,
  summary: 'Звезда из двух панелей — под LED-свечу',
  tags: ['2 детали', 'без клея', 'свет'],
  info: {
    about: 'Две звезды с пропилами соединяются крест-накрест. Внутрь ставится LED-свеча.',
    steps: ['Соедините звёзды пропилами.', 'Поставьте внутрь LED-свечу.'],
    tips: ['Только LED, не открытый огонь.', 'Можно добавить гирлянду на батарейке.'],
  },
  params: [{ id: 'size', label: 'Размер', type: 'number', min: 140, max: 190, step: 5, default: 180, unit: 'мм' }],
  build({ fit, p }) {
    const S = p.size;
    const star = starPts(S / 2, S / 2, S / 2 - 4, S * 0.2, 5);
    const outline = subtractPath(star, slotRect({ cx: S / 2, cy: S * 0.3, w: 3.2 + fit, h: S * 0.62 }));
    return { parts: [makePart('star', 'Звезда', outline, { qty: 2 })] };
  },
};

export const flowerPanel = {
  id: 'flower-panel',
  name: 'Панно-цветок',
  category: 'decor',
  level: 2,
  summary: 'Три слоя лепестков — объёмное панно на стену',
  tags: ['3 детали', 'клей', 'панно'],
  info: {
    about: 'Три резных круга складываются в объёмный цветок. Слои склеиваются со смещением.',
    steps: ['Вырежьте три круга.', 'Склейте их со смещением, чтобы лепестки смотрели в разные стороны.', 'Приклейте на стену или щит.'],
    tips: ['Используйте клей для дерева и прижмите грузом на 30 минут.', 'Можно покрасить слои в разные оттенки.'],
  },
  params: [{ id: 'size', label: 'Диаметр', type: 'number', min: 140, max: 190, step: 5, default: 180, unit: 'мм' }],
  build({ p }) {
    const S = p.size;
    const sizes = [S, S * 0.76, S * 0.5];
    return {
      parts: sizes.map((d, i) => makePart(`layer-${i + 1}`, `Слой ${i + 1}`, flowerPts(d / 2 + (S - d) / 2, S / 2, d / 2 - 2, 8 + i * 2), { note: i === 0 ? 'Нижний слой' : 'Верхний слой' })),
    };
  },
};

export const birdFeeder = {
  id: 'bird-feeder',
  name: 'Кормушка для птиц',
  category: 'decor',
  level: 2,
  summary: 'Открытая кормушка с крышей и дренажом',
  tags: ['4 детали', 'без клея', 'птицы'],
  info: {
    about: 'Лоток с двумя боковинами и крышей. Корм насыпается на дно, птицы садятся на край.',
    steps: ['Вставьте боковины в пазы дна.', 'Положите крышу сверху.', 'Насыпьте корм и повесьте кормушку.'],
    tips: ['Просверлите в дне дренажные отверстия, чтобы корм не мок.', 'Не используйте солёные и жареные семечки.'],
  },
  params: [
    num('width', 'Ширина', 150, 190, 5, 180),
    num('depth', 'Глубина', 110, 150, 5, 140),
    num('height', 'Высота', 80, 130, 5, 110),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const base = plate(W, D, [
      { cx: 25, cy: D / 2, w: t + fit, h: D - 20 + fit },
      { cx: W - 25, cy: D / 2, w: t + fit, h: D - 20 + fit },
    ], { r: 8 });
    for (let i = 0; i < 4; i++) base.holes.push(hole(30 + (i % 2) * (W - 60), 30 + Math.floor(i / 2) * (D - 60), 3.5, 20));
    const side = plate(D - 20, H + t + 0.9, [], { r: 6 });
    const roof = plate(W + 10, D + 10, [], { r: 6 });
    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes }),
        makePart('side', 'Боковина', side.outline, { qty: 2 }),
        makePart('roof', 'Крыша', roof.outline),
      ],
    };
  },
};

/* ───────────────── игрушки ───────────────── */

const PIPS = {
  0: [],
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
};

export const domino = {
  id: 'domino',
  name: 'Домино',
  category: 'toys',
  level: 1,
  summary: '28 костяшек с точками — настольная игра целиком из фанеры',
  tags: ['28 деталей', 'без сборки', 'игра'],
  info: {
    about: 'Полный набор домино: 28 костяшек с точками-отверстиями. Точки можно закрасить или оставить пустыми.',
    steps: ['Вырежьте все костяшки.', 'Отшлифуйте кромки и отверстия.', 'Играйте по обычным правилам домино.'],
    tips: ['Для игры в дорогу сшейте мешочек.', 'Точки удобно закрасить акриловой краской.'],
  },
  params: [
    num('length', 'Длина костяшки', 36, 50, 1, 42),
    num('width', 'Ширина', 18, 26, 1, 22),
    num('pip', 'Диаметр точки', 2.5, 4, 0.5, 3),
  ],
  build({ p }) {
    const L = p.length;
    const W = p.width;
    const R = p.pip;
    const tiles = [];
    for (let a = 0; a <= 6; a++) {
      for (let b = a; b <= 6; b++) {
        const t = plate(L, W, [], { r: 3 });
        const halves = [a, b];
        for (let s = 0; s < 2; s++) {
          const n = halves[s];
          const cx = L * (s === 0 ? 0.25 : 0.75);
          for (const [dx, dy] of PIPS[n]) t.holes.push(hole(cx + dx * R * 2.1, W / 2 + dy * R * 2.1, R / 2, 18));
        }
        tiles.push(makePart(`tile-${a}-${b}`, `Костяшка ${a}:${b}`, t.outline, { holes: t.holes }));
      }
    }
    return { parts: tiles };
  },
};

function xPts(size) {
  const s = size;
  const a = size * 0.2;
  return dedupe([
    [0, 0], [a, 0], [s / 2, s / 2 - a], [s - a, 0], [s, 0], [s, a], [s / 2 + a, s / 2], [s, s - a], [s, s], [s - a, s],
    [s / 2, s / 2 + a], [a, s], [0, s], [0, s - a], [s / 2 - a, s / 2], [0, a],
  ]);
}

export const ticTacToe = {
  id: 'tic-tac-toe',
  name: 'Крестики-нолики',
  category: 'toys',
  level: 2,
  summary: 'Поле с ячейками и 10 фигур — игра на весь стол',
  tags: ['12 деталей', 'клей', 'игра'],
  info: {
    about: 'Поле с девятью ячейками и фигуры X и O. Задняя пластина приклеивается снизу, чтобы фигуры не проваливались.',
    steps: ['Приклейте заднюю пластину к полю.', 'Вырежьте 5 крестиков и 5 ноликов.', 'Играйте!'],
    tips: ['Ячейки 50 × 50 мм — под фигуры 40 × 40 мм.', 'Покрасьте X и O в разные цвета.'],
  },
  params: [{ id: 'size', label: 'Сторона поля', type: 'number', min: 170, max: 190, step: 5, default: 180, unit: 'мм' }],
  build({ p }) {
    const S = p.size;
    const cell = 50;
    const gap = 5;
    const start = (S - (cell * 3 + gap * 2)) / 2;
    const holes = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) holes.push({ cx: start + cell / 2 + c * (cell + gap), cy: start + cell / 2 + r * (cell + gap), w: cell, h: cell });
    const board = plate(S, S, holes, { r: 5 });
    const back = plate(S, S, [], { r: 5 });
    const x = xPts(40);
    const o = { outline: circlePts(20, 20, 20, 48), holes: [hole(20, 20, 14, 40)] };
    return {
      parts: [
        makePart('board', 'Поле', board.outline, { holes: board.holes }),
        makePart('back', 'Задняя пластина', back.outline),
        makePart('x', 'Крестик', x, { qty: 5 }),
        makePart('o', 'Нолик', o.outline, { qty: 5, holes: o.holes }),
      ],
    };
  },
};

export const boatToy = {
  id: 'boat-toy',
  name: 'Кораблик-конструктор',
  category: 'toys',
  level: 1,
  summary: 'Кораблик на двух ножках — стоит и не падает',
  tags: ['3 детали', 'без клея', 'детям'],
  info: {
    about: 'Плоский корпус кораблика на двух ножках-перекладинах. Ножки проходят через пропилы в днище.',
    steps: ['Проденьте ножки в пропилы корпуса.', 'Поставьте кораблик.'],
    tips: ['Можно покрасить корпус и нарисовать иллюминаторы.', 'Для игры в воде покройте лаком.'],
  },
  params: [{ id: 'scale', label: 'Размер', type: 'number', min: 80, max: 105, step: 5, default: 100, unit: '%' }],
  build({ fit, p }) {
    const k = p.scale / 100;
    const hull = dedupe([[0, 40], [20, 20], [40, 40], [120, 40], [140, 20], [160, 40], [150, 70], [10, 70]].map(([x, y]) => [x * k, y * k]));
    const body = subtractPath(hull, [
      slotRect({ cx: 55 * k, cy: 64 * k, w: 4 + fit, h: 16 * k }),
      slotRect({ cx: 105 * k, cy: 64 * k, w: 4 + fit, h: 16 * k }),
    ]);
    const foot = plate(60 * k, 40 * k, [], { r: 8 });
    return {
      parts: [
        makePart('hull', 'Корпус', body),
        makePart('foot', 'Ножка', foot.outline, { qty: 2 }),
      ],
    };
  },
};

export const carToy = {
  id: 'car-toy',
  name: 'Машинка-конструктор',
  category: 'toys',
  level: 1,
  summary: 'Машинка на двух колёсах: корпус и два колеса',
  tags: ['3 детали', 'без клея', 'детям'],
  info: {
    about: 'Плоский корпус машинки на двух колёсах-дисках. Колёса проходят через пропилы в днище и держатся за счёт трения.',
    steps: ['Проденьте колёса в пропилы корпуса.', 'Поставьте машинку на колёса.'],
    tips: ['Для катания вставьте в центр колёс деревянную ось.', 'Покрасьте корпус до сборки.'],
  },
  params: [{ id: 'scale', label: 'Размер', type: 'number', min: 80, max: 110, step: 5, default: 100, unit: '%' }],
  build({ t, fit, p }) {
    const k = p.scale / 100;
    const bodyPts = [
      [0, 55], [15, 55], [25, 38], [45, 26], [100, 26], [120, 34], [140, 42], [160, 52], [160, 65], [0, 65],
    ].map(([x, y]) => [x * k, y * k]);
    const body = subtractPath(bodyPts, [
      slotRect({ cx: 50 * k, cy: 57 * k, w: t + fit, h: 22 * k }),
      slotRect({ cx: 110 * k, cy: 57 * k, w: t + fit, h: 22 * k }),
    ]);
    const wheel = { outline: circlePts(20 * k, 20 * k, 20 * k, 48), holes: [hole(20 * k, 20 * k, 3.5 * k, 16)] };
    return {
      parts: [
        makePart('body', 'Корпус', body, { holes: [slotRect({ cx: 70 * k, cy: 38 * k, w: 30 * k, h: 12 })] }),
        makePart('wheel', 'Колесо', wheel.outline, { qty: 2, holes: wheel.holes }),
      ],
    };
  },
};

export const rocketToy = {
  id: 'rocket-toy',
  name: 'Ракета-конструктор',
  category: 'toys',
  level: 1,
  summary: 'Ракета на стартовой площадке: корпус и стабилизатор',
  tags: ['3 детали', 'без клея', 'детям'],
  info: {
    about: 'Корпус ракеты вставляется в стартовую площадку, стабилизатор проходит сквозь корпус. Собирается без клея.',
    steps: ['Вставьте корпус в площадку.', 'Проденьте стабилизатор сквозь корпус.', 'Поставьте ракету.'],
    tips: ['Покрасьте корпус до сборки.', 'Стабилизатор можно сдвинуть по высоте.'],
  },
  params: [{ id: 'scale', label: 'Размер', type: 'number', min: 80, max: 105, step: 5, default: 100, unit: '%' }],
  build({ t, fit, p }) {
    const k = p.scale / 100;
    const body = subtractPath(dedupe([[60, 0], [80, 30], [95, 70], [95, 170], [115, 185], [115, 190], [5, 190], [5, 185], [25, 170], [25, 70], [40, 30]].map(([x, y]) => [x * k, y * k])), slotRect({ cx: 60 * k, cy: 150 * k, w: 4 + fit, h: 60 * k }));
    const base = plate(120 * k, 130 * k, [{ cx: 60 * k, cy: 65 * k, w: t + fit, h: 120 * k + fit }], { r: 8 });
    const fin = plate(160 * k, 60 * k, [], { r: 8 });
    return {
      parts: [
        makePart('base', 'Стартовая площадка', base.outline, { holes: base.holes }),
        makePart('body', 'Корпус', body, { holes: [hole(60 * k, 40 * k, 5 * k, 20)] }),
        makePart('fin', 'Стабилизатор', fin.outline),
      ],
    };
  },
};

export default [laptopDock, watchStand, cardHolder, teaOrganizer, cuttingBoard, spongeTray, stationeryOrganizer, magazineHolder, handleBox, wallClock, vase, plantStand, starLamp, flowerPanel, birdFeeder, domino, ticTacToe, boatToy, carToy, rocketToy];
