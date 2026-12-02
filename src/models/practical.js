// Практическая партия: коробки, подставки, кухня, сад и игры.
import { plate, makePart } from '../core/edges.js';
import { circlePts, dedupe } from '../core/geom.js';
import { slotRect, subtractPath } from '../core/offset.js';
import { boxKit, lidKit } from './box.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });
const hole = (cx, cy, r, seg = 28) => circlePts(cx, cy, r, seg);
const starPts = (cx, cy, R, r, points = 5) => {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((i * 180) / points - 90) * Math.PI / 180;
    out.push([cx + (i % 2 ? r : R) * Math.cos(a), cy + (i % 2 ? r : R) * Math.sin(a)]);
  }
  return dedupe(out);
};

function boxModel({ id, name, category, summary, tags, info, W, D, H, dividers, lid, handle, params }) {
  return {
    id,
    name,
    category,
    level: 1,
    summary,
    tags,
    info,
    params,
    build({ t, fit, p }) {
      const kit = boxKit({ W: p.width || W, D: p.depth || D, H: p.height || H, t, fit, dividers: Math.round(p.dividers ?? dividers ?? 0) });
      if (lid) {
        const l = lidKit({ W: p.width || W, D: p.depth || D, t, fit });
        kit.parts.push(...l.parts);
      }
      if (handle) {
        const front = kit.parts.find((x) => x.id === 'front');
        const W2 = p.width || W;
        front.holes.push(slotRect({ cx: W2 / 2, cy: 20, w: 50 + fit, h: 16 }));
      }
      return { parts: kit.parts };
    },
  };
}

const commonParams = (W, D, H) => [
  num('width', 'Ширина', Math.max(80, W - 40), Math.min(180, W + 20), 5, W),
  num('depth', 'Глубина', Math.max(50, D - 30), Math.min(160, D + 30), 5, D),
  num('height', 'Высота', Math.max(25, H - 20), Math.min(140, H + 20), 5, H),
];

export const jewelryTray = boxModel({
  id: 'jewelry-tray', name: 'Лоток для украшений', category: 'storage',
  summary: 'Низкий лоток с отделениями для колец и серёжек',
  tags: ['7 деталей', 'без клея', 'украшения'],
  info: { about: 'Низкая коробка с двумя перегородками. Кольца и серёжки не теряются.', steps: ['Соберите лоток.', 'Разложите украшения по отделениям.'], tips: ['Положите внутрь бархат или фетр.', 'Можно сделать несколько лотков и поставить друг на друга.'] },
  W: 160, D: 100, H: 26, dividers: 2,
  params: commonParams(160, 100, 26),
});

export const screwOrganizer = boxModel({
  id: 'screw-organizer', name: 'Органайзер для саморезов', category: 'storage',
  summary: 'Пять ячеек для крепежа — всё под рукой',
  tags: ['9 деталей', 'без клея', 'крепёж'],
  info: { about: 'Коробка с четырьмя перегородками. Саморезы, гайки и шайбы сортируются по размеру.', steps: ['Вставьте перегородки.', 'Соберите коробку.', 'Разложите крепёж.'], tips: ['Подпишите ячейки маркером.', 'Для тяжёлого крепежа проклейте пазы.'] },
  W: 170, D: 90, H: 45, dividers: 4,
  params: commonParams(170, 90, 45),
});

export const teaCaddy = boxModel({
  id: 'tea-caddy', name: 'Чайная шкатулка', category: 'kitchen',
  summary: 'Коробка с крышкой для чая и сладостей',
  tags: ['10 деталей', 'без клея', 'чай'],
  info: { about: 'Шкатулка на шипах с крышкой. Внутрь помещается несколько сортов чая.', steps: ['Соберите коробку и крышку.', 'Накройте крышкой.'], tips: ['Для герметичности положите внутрь пакетик.', 'Крышка снимается, ничего не откручивается.'] },
  W: 130, D: 90, H: 60, lid: true,
  params: commonParams(130, 90, 60),
});

export const seedBox = boxModel({
  id: 'seed-box', name: 'Коробка для семян', category: 'garden',
  summary: 'Шкатулка для пакетиков семян с крышкой',
  tags: ['10 деталей', 'без клея', 'сад'],
  info: { about: 'Коробка с крышкой для семян. Пакетики не мнутся и не теряются.', steps: ['Соберите коробку.', 'Сложите пакетики и накройте крышкой.'], tips: ['Подпишите крышку годом.', 'Храните в сухом месте.'] },
  W: 150, D: 100, H: 60, lid: true,
  params: commonParams(150, 100, 60),
});

export const pencilCup = boxModel({
  id: 'pencil-cup', name: 'Стакан для карандашей', category: 'desk',
  summary: 'Высокий открытый стакан на шипах',
  tags: ['5 деталей', 'без клея', 'карандаши'],
  info: { about: 'Высокая узкая коробка без дна? Нет — с дном, на шипах. Для карандашей и кистей.', steps: ['Соберите стакан.', 'Поставьте карандаши.'], tips: ['Для кистей сделайте стакан выше.', 'Можно поставить несколько стаканов рядом.'] },
  W: 80, D: 80, H: 110,
  params: [num('height', 'Высота', 80, 140, 5, 110), num('width', 'Ширина', 70, 110, 5, 80)],
});

export const toolTray = boxModel({
  id: 'tool-tray', name: 'Лоток для инструментов', category: 'storage',
  summary: 'Низкий ящик с ручкой для мелочей и инструмента',
  tags: ['5 деталей', 'без клея', 'инструмент'],
  info: { about: 'Низкий лоток с ручкой. Удобно переносить крепёж и мелкий инструмент.', steps: ['Соберите лоток.', 'Возьмите за ручку.'], tips: ['Для тяжёлого инструмента проклейте пазы.', 'Не поднимайте за одну стенку.'] },
  W: 180, D: 110, H: 40, handle: true,
  params: commonParams(180, 110, 40),
});

/* ───────── подставки ───────── */

function sideProfile(W, H, slope = 35) {
  return dedupe([[0, H - slope], [W - 8, 0], [W, 8], [W, H], [0, H]]);
}

export const recipeStand = {
  id: 'recipe-stand', name: 'Подставка для рецептов', category: 'kitchen',
  level: 2, summary: 'Кулинарная книга стоит под удобным углом',
  tags: ['4 детали', 'без клея', 'кухня'],
  info: { about: 'Наклонная подставка для книги или планшета. Бортик не даёт страницам соскользнуть.', steps: ['Вставьте боковины в дно.', 'Вставьте бортик.', 'Поставьте книгу.'], tips: ['Для большой книги увеличьте ширину.', 'Проверьте, что книга не шире подставки.'] },
  params: [num('width', 'Ширина', 150, 200, 5, 180), num('depth', 'Глубина', 110, 150, 5, 130), num('height', 'Высота', 120, 190, 5, 150)],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const base = plate(W, D, [
      { cx: 20, cy: D / 2, w: t + fit, h: D - 20 + fit },
      { cx: W - 20, cy: D / 2, w: t + fit, h: D - 20 + fit },
      { cx: W / 2, cy: 16, w: W - 56 + fit, h: t + fit },
    ], { r: 8 });
    const side = sideProfile(D - 20, H, 35);
    const lip = plate(W - 56, 30 + t + 0.9, [], { r: 6 });
    return { parts: [makePart('base', 'Дно', base.outline, { holes: base.holes }), makePart('side', 'Боковина', side, { qty: 2 }), makePart('lip', 'Бортик', lip.outline)] };
  },
};

export const remoteHolder = {
  id: 'remote-holder', name: 'Держатель для пульта', category: 'desk',
  level: 1, summary: 'Пульт лежит на виду и не теряется',
  tags: ['3 детали', 'без клея', 'пульт'],
  info: { about: 'Низкий лоток с двумя бортами. Пульт лежит под рукой.', steps: ['Вставьте борта в дно.', 'Положите пульт.'], tips: ['Для двух пультов увеличьте ширину.', 'Наклейте войлок на дно.'] },
  params: [num('width', 'Ширина', 100, 160, 5, 130), num('height', 'Высота борта', 30, 60, 5, 40)],
  build({ t, fit, p }) {
    const W = p.width;
    const D = 80;
    const H = p.height + t + 0.9;
    const base = plate(W, D, [
      { cx: 20, cy: D / 2, w: t + fit, h: D - 20 + fit },
      { cx: W - 20, cy: D / 2, w: t + fit, h: D - 20 + fit },
    ], { r: 8 });
    const side = plate(60, H, [{ cx: 30, cy: 28, w: 40, h: 16 }], { r: 8 });
    return { parts: [makePart('base', 'Дно', base.outline, { holes: base.holes }), makePart('side', 'Борт', side.outline, { qty: 2, holes: side.holes })] };
  },
};

export const controllerStand = {
  id: 'controller-stand', name: 'Подставка для геймпада', category: 'desk',
  level: 1, summary: 'Геймпад стоит на подставке, а не валяется',
  tags: ['3 детали', 'без клея', 'геймпад'],
  info: { about: 'Две боковины с вырезом держат геймпад. Собирается без клея.', steps: ['Вставьте боковины в дно.', 'Поставьте геймпад в вырез.'], tips: ['Проверьте ширину геймпада.', 'Для двух геймпадов сделайте две подставки.'] },
  params: [num('width', 'Ширина', 140, 190, 5, 160), num('height', 'Высота', 50, 90, 5, 70)],
  build({ t, fit, p }) {
    const W = p.width;
    const D = 90;
    const H = p.height;
    const base = plate(W, D, [
      { cx: 20, cy: D / 2, w: t + fit, h: D - 20 + fit },
      { cx: W - 20, cy: D / 2, w: t + fit, h: D - 20 + fit },
    ], { r: 8 });
    const side = plate(70, H + t + 0.9, [{ cx: 35, cy: 18, w: 44, h: 26 }], { r: 8 });
    return { parts: [makePart('base', 'Дно', base.outline, { holes: base.holes }), makePart('side', 'Боковина', side.outline, { qty: 2, holes: side.holes })] };
  },
};

export const boardStand = {
  id: 'board-stand', name: 'Подставка для доски', category: 'kitchen',
  level: 1, summary: 'Разделочная доска стоит вертикально и сохнет',
  tags: ['3 детали', 'без клея', 'доска'],
  info: { about: 'Два L-образных борта на дне держат доску вертикально.', steps: ['Вставьте борта в дно.', 'Поставьте доску между ними.'], tips: ['Подходит для досок толщиной до 12 мм.', 'Ставьте на поддон, чтобы вода не текла на стол.'] },
  params: [num('width', 'Ширина дна', 120, 180, 5, 150), num('height', 'Высота', 80, 140, 5, 110)],
  build({ t, fit, p }) {
    const W = p.width;
    const D = 80;
    const base = plate(W, D, [
      { cx: 25, cy: D / 2, w: t + fit, h: D - 20 + fit },
      { cx: W - 25, cy: D / 2, w: t + fit, h: D - 20 + fit },
    ], { r: 8 });
    const H = p.height + t + 0.9;
    const side = [[0, 0], [0, H], [60, H], [60, H - 18], [18, H - 18], [18, 0]];
    return { parts: [makePart('base', 'Дно', base.outline, { holes: base.holes }), makePart('side', 'Борт', side, { qty: 2, mirror: true })] };
  },
};

/* ───────── кухня ───────── */

export const knifeBlock = {
  id: 'knife-block', name: 'Подставка для ножей', category: 'kitchen',
  level: 2, summary: 'Пять прорезей для ножей — безопасно и аккуратно',
  tags: ['6 деталей', 'без клея', 'ножи'],
  info: { about: 'Коробка с крышкой-гребёнкой. Ножи вставляются в прорези и не тупятся о дно.', steps: ['Соберите коробку.', 'Положите сверху гребёнку.', 'Вставьте ножи в прорези.'], tips: ['Не мойте в посудомоечной машине.', 'Прорези можно подогнать под толщину ножей.'] },
  params: [num('width', 'Ширина', 140, 185, 5, 180), num('depth', 'Глубина', 80, 120, 5, 100), num('height', 'Высота', 70, 110, 5, 90)],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const kit = boxKit({ W, D, H, t, fit });
    const slots = [];
    for (let i = 0; i < 5; i++) slots.push({ cx: 25 + i * ((W - 50) / 4), cy: D / 2, w: 4 + fit, h: D - 30 });
    const top = plate(W + 12, D + 12, slots, { r: 6 });
    kit.parts.push(makePart('top', 'Гребёнка для ножей', top.outline, { holes: top.holes }));
    return { parts: kit.parts };
  },
};

export const mugTree = {
  id: 'mug-tree', name: 'Дерево для кружек', category: 'kitchen',
  level: 2, summary: 'Шесть кружек висят на дереве — полки свободны',
  tags: ['6 деталей', 'без клея', 'кружки'],
  info: { about: 'Стойка с четырьмя перекладинами. Кружки вешаются за ручку.', steps: ['Вставьте стойку в дно.', 'Проденьте перекладины.', 'Повесьте кружки.'], tips: ['Проверьте, что ручки кружек проходят на перекладину.', 'Для тяжёлых кружек сделайте дно шире.'] },
  params: [num('width', 'Ширина дна', 110, 150, 5, 130), num('height', 'Высота', 180, 240, 5, 220)],
  build({ t, fit, p }) {
    const W = p.width;
    const H = p.height;
    const base = plate(W, W, [{ cx: W / 2, cy: W / 2, w: t + fit, h: 60 + fit }], { r: 8 });
    const post = plate(60, H + t + 0.9, [0, 1, 2, 3].map((i) => ({ cx: 30, cy: 50 + i * 40, w: 20 + fit, h: t + fit })), { r: 5 });
    const arm = plate(80, 20, [], { r: 6 });
    return { parts: [makePart('base', 'Дно', base.outline, { holes: base.holes }), makePart('post', 'Стойка', post.outline, { holes: post.holes }), makePart('arm', 'Перекладина', arm.outline, { qty: 4 })] };
  },
};

export const utensilHolder = {
  id: 'utensil-holder', name: 'Стакан для utensils', category: 'kitchen',
  level: 1, summary: 'Высокий контейнер для лопаток и венчиков',
  tags: ['7 деталей', 'без клея', 'кухня'],
  info: { about: 'Высокая коробка с двумя перегородками. Лопатки, венчики и щипцы стоят отдельно.', steps: ['Соберите коробку.', 'Разложите utensils.'], tips: ['Покройте маслом, чтобы не бояться брызг.', 'Для длинных предметов увеличьте высоту.'] },
  params: [num('width', 'Ширина', 100, 140, 5, 120), num('depth', 'Глубина', 80, 120, 5, 100), num('height', 'Высота', 110, 160, 5, 140)],
  build({ t, fit, p }) {
    return boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, dividers: 2 });
  },
};

/* (statка названа по-русски ниже) */
utensilHolder.name = 'Стакан для кухонных приборов';
utensilHolder.summary = 'Высокий контейнер для лопаток, венчиков и щипцов';
utensilHolder.info.steps = ['Соберите коробку.', 'Разложите приборы.'];

/* ───────── сад ───────── */

export const insectHotel = {
  id: 'insect-hotel', name: 'Домик для насекомых', category: 'garden',
  level: 3, summary: 'Открытый домик с ячейками под трубочки и шишки',
  tags: ['7 деталей', 'без клея', 'насекомые'],
  info: { about: 'Домик без передней стенки. Ячейки заполняются бамбуковыми трубочками, шишками и корой.', steps: ['Соберите корпус.', 'Положите крышу.', 'Заполните ячейки трубками и шишками.'], tips: ['Вешайте на солнечную сторону.', 'Не красьте внутри.'] },
  params: [num('width', 'Ширина', 150, 180, 5, 180), num('depth', 'Глубина', 100, 140, 5, 120), num('height', 'Высота', 140, 190, 5, 160)],
  build({ t, fit, p }) {
    const kit = boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, dividers: 2 });
    const back = kit.parts.find((x) => x.id === 'front');
    back.qty = 1;
    back.name = 'Задняя стенка';
    const roof = plate(p.width + 16, p.depth + 16, [], { r: 6 });
    kit.parts.push(makePart('roof', 'Крыша', roof.outline));
    return { parts: kit.parts };
  },
};

export const plantLabels = {
  id: 'plant-labels', name: 'Садовые таблички', category: 'garden',
  level: 1, summary: 'Пять табличек для грядок и горшков',
  tags: ['5 деталей', 'без сборки', 'сад'],
  info: { about: 'Таблички с заострённым низом. Надпишите название растения маркером.', steps: ['Вырежьте таблички.', 'Напишите название.', 'Воткните в землю.'], tips: ['Пишите водостойким маркером.', 'Для улицы покройте маслом.'] },
  params: [num('size', 'Высота', 80, 120, 5, 100)],
  build({ p }) {
    const H = p.size;
    const W = 40;
    const outline = dedupe([[0, 0], [W, 0], [W, H - 20], [W / 2, H], [0, H - 20]]);
    return { parts: [makePart('label', 'Табличка', outline, { qty: 5, holes: [hole(W / 2, 14, 4, 16)] })] };
  },
};

export const seedTray = {
  id: 'seed-tray', name: 'Кассета для рассады', category: 'garden',
  level: 1, summary: 'Четыре ячейки для рассады с дренажом',
  tags: ['8 деталей', 'без клея', 'рассада'],
  info: { about: 'Низкая коробка с тремя перегородками. В каждой ячейке — свой сорт рассады.', steps: ['Соберите кассету.', 'Насыпьте грунт.', 'Посейте семена.'], tips: ['Поставьте кассету на поддон.', 'Для дренажа просверлите отверстия в дне.'] },
  params: [num('width', 'Ширина', 150, 185, 5, 180), num('depth', 'Глубина', 90, 130, 5, 120), num('height', 'Высота', 35, 70, 5, 50)],
  build({ t, fit, p }) {
    const kit = boxKit({ W: p.width, D: p.depth, H: p.height, t, fit, dividers: 3 });
    const bottom = kit.parts.find((x) => x.id === 'bottom');
    for (let i = 0; i < 8; i++) bottom.holes.push(hole(20 + (i % 4) * ((p.width - 40) / 3), 25 + Math.floor(i / 4) * (p.depth - 50), 3.5, 20));
    return { parts: kit.parts };
  },
};

/* ───────── игрушки ───────── */

export const blocks = {
  id: 'blocks', name: 'Набор фигур', category: 'toys',
  level: 1, summary: 'Шесть развивающих фигур для малышей',
  tags: ['6 деталей', 'без сборки', 'детям'],
  info: { about: 'Квадрат, треугольник, круг, шестигранник, звезда и крест. Изучайте формы и цвета.', steps: ['Вырежьте фигуры.', 'Покрасьте в разные цвета.', 'Складывайте узоры.'], tips: ['Отшлифуйте кромки.', 'Для малышей сделайте фигуры крупнее.'] },
  params: [num('size', 'Размер фигуры', 50, 80, 5, 60)],
  build({ p }) {
    const S = p.size;
    const c = S / 2;
    const square = plate(S, S, [], { r: 4 });
    const triangle = [[c, 2], [S - 2, S - 2], [2, S - 2]];
    const circle = { outline: circlePts(c, c, c - 2, 56), holes: [] };
    const hex = { outline: circlePts(c, c, c - 2, 6), holes: [] };
    const star = starPts(c, c, c - 2, S * 0.18, 5);
    const cross = dedupe([[c - 10, 0], [c + 10, 0], [c + 10, c - 10], [S, c - 10], [S, c + 10], [c + 10, c + 10], [c + 10, S], [c - 10, S], [c - 10, c + 10], [0, c + 10], [0, c - 10], [c - 10, c - 10]]);
    return { parts: [makePart('square', 'Квадрат', square.outline), makePart('triangle', 'Треугольник', triangle), makePart('circle', 'Круг', circle.outline), makePart('hex', 'Шестигранник', hex.outline), makePart('star', 'Звезда', star), makePart('cross', 'Крест', cross)] };
  },
};

export const fishPuzzle = {
  id: 'fish-puzzle', name: 'Рыбка-конструктор', category: 'toys',
  level: 1, summary: 'Рыбка на плавниках из трёх деталей',
  tags: ['3 детали', 'без клея', 'детям'],
  info: { about: 'Плоская рыбка на двух плавниках. Плавники проходят через пропилы.', steps: ['Проденьте плавники.', 'Поставьте рыбку.'], tips: ['Нарисуйте чешую и глаз.', 'Покройте лаком для игры в воде.'] },
  params: [num('scale', 'Размер', 80, 110, 5, 100, '%')],
  build({ fit, p }) {
    const k = p.scale / 100;
    const fish = dedupe([[0, 35], [20, 15], [50, 20], [80, 15], [110, 20], [140, 35], [110, 50], [80, 45], [50, 50], [20, 45]].map(([x, y]) => [x * k, y * k]));
    const body = subtractPath(fish, [slotRect({ cx: 55 * k, cy: 42 * k, w: 4 + fit, h: 14 * k }), slotRect({ cx: 105 * k, cy: 42 * k, w: 4 + fit, h: 14 * k })]);
    const fin = plate(45 * k, 30 * k, [], { r: 8 });
    return { parts: [makePart('body', 'Тело', body, { holes: [hole(120 * k, 32 * k, 2.6 * k, 16)] }), makePart('fin', 'Плавник', fin.outline, { qty: 2 })] };
  },
};

export const stackingRings = {
  id: 'stacking-rings', name: 'Пирамидка', category: 'toys',
  level: 2, summary: 'Пять колец на стойке — классическая пирамидка',
  tags: ['7 деталей', 'без клея', 'детям'],
  info: { about: 'Стойка с пятью кольцами. Кольца можно красить в разные цвета и считать.', steps: ['Вставьте стойку в дно.', 'Наденьте кольца по размеру.'], tips: ['Для малышей сделайте кольца крупнее.', 'Проверьте, что кольца свободно проходят на стойку.'] },
  params: [num('size', 'Диаметр кольца', 70, 100, 5, 80)],
  build({ t, fit, p }) {
    const S = p.size;
    const base = plate(100, 100, [{ cx: 50, cy: 50, w: 20 + fit, h: 60 + fit }], { r: 8 });
    const post = plate(20, 200, [], { r: 4 });
    const ring = { outline: circlePts(S / 2, S / 2, S / 2, 56), holes: [hole(S / 2, S / 2, 16, 36)] };
    return { parts: [makePart('base', 'Дно', base.outline, { holes: base.holes }), makePart('post', 'Стойка', post.outline), makePart('ring', 'Кольцо', ring.outline, { qty: 5, holes: ring.holes })] };
  },
};

export const spinningTop = {
  id: 'spinning-top', name: 'Волчок', category: 'toys',
  level: 2, summary: 'Три диска и ось — крутится как настоящий',
  tags: ['4 детали', 'клей', 'детям'],
  info: { about: 'Три диска на оси. Диски склеиваются, ось вставляется в центр.', steps: ['Склейте диски.', 'Вставьте ось.', 'Закрутите волчок.'], tips: ['Центр тяжести должен быть внизу.', 'Проверьте, что ось не выступает снизу.'] },
  params: [num('size', 'Диаметр', 60, 90, 5, 75)],
  build({ p }) {
    const S = p.size;
    const disc = (d) => { const x = plate(d, d, [], { r: 6 }); x.holes.push(hole(d / 2, d / 2, 4, 16)); return x; };
    return { parts: [makePart('disc-large', 'Большой диск', disc(S).outline, { holes: disc(S).holes, qty: 2 }), makePart('disc-small', 'Малый диск', disc(S * 0.68).outline, { holes: disc(S * 0.68).holes }), makePart('axle', 'Ось', plate(8, S * 1.15, [], { r: 2 }).outline)] };
  },
};

export default [jewelryTray, screwOrganizer, teaCaddy, seedBox, pencilCup, toolTray, recipeStand, remoteHolder, controllerStand, boardStand, knifeBlock, mugTree, utensilHolder, insectHotel, plantLabels, seedTray, blocks, fishPuzzle, stackingRings, spinningTop];
