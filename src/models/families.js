// Чайные домики, картотеки, шкатулки, кормушки, подвижные календари и кукольный дом.
import { houseKit, boxWithLid } from './houseKit.js';
import { boxKit } from './box.js';
import { plate, makePart } from '../core/edges.js';

const num = (id, label, min, max, step, value) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм' });

const TEA = [
  ['tea-uyut', 'Чайный домик «Уют»', 120, 90, 110, 42, true, true],
  ['tea-skazka', 'Чайный домик «Сказка»', 135, 100, 125, 52, true, true],
  ['tea-romashka', 'Чайный домик «Ромашка»', 110, 90, 100, 38, true, false],
  ['tea-lesnoy', 'Чайный домик «Лесной»', 145, 105, 135, 58, true, true],
  ['tea-pryanichny', 'Чайный домик «Пряничный»', 125, 95, 115, 45, true, false],
  ['tea-noch', 'Чайный домик «Ночь»', 100, 85, 120, 40, true, true],
  ['tea-sad', 'Чайный домик «Сад»', 140, 100, 120, 48, true, false],
  ['tea-mayak', 'Чайный домик «Маяк»', 90, 80, 145, 35, true, true],
  ['tea-soty', 'Чайный домик «Соты»', 130, 95, 105, 44, true, false],
  ['tea-mini', 'Чайный домик «Мини»', 80, 70, 90, 30, true, false],
];
const TEA_NAMES = new Set(TEA.map((t) => t[0]));

const CARDS = [
  ['card-recipes', 'Картотека «Рецепты»', 180, 120, 110, 4],
  ['card-index', 'Картотека «Адреса»', 160, 100, 90, 3],
  ['card-herbs', 'Картотека «Травы»', 140, 100, 100, 4],
  ['card-seeds', 'Картотека «Семена»', 180, 110, 80, 5],
  ['card-wine', 'Картотека «Вино»', 170, 110, 120, 3],
  ['card-books', 'Картотека «Книги»', 180, 120, 100, 2],
  ['card-photo', 'Картотека «Фото»', 150, 110, 90, 3],
  ['card-crafts', 'Картотека «Рукоделие»', 170, 120, 100, 4],
  ['card-notes', 'Картотека «Заметки»', 130, 90, 85, 2],
  ['card-mini', 'Картотека «Мини»', 110, 80, 70, 1],
];

const JEWEL = [
  ['jewel-classic', 'Шкатулка «Классика»', 160, 110, 60, true, false, 0],
  ['jewel-ring', 'Шкатулка «Кольца»', 140, 100, 55, true, true, 3],
  ['jewel-necklace', 'Шкатулка «Бусы»', 180, 120, 50, true, true, 2],
  ['jewel-small', 'Шкатулка «Малая»', 110, 80, 45, true, false, 0],
  ['jewel-box', 'Шкатулка с лотком', 160, 110, 65, true, true, 1],
  ['jewel-heart', 'Шкатулка «Сердце»', 130, 100, 50, true, false, 0],
  ['jewel-tower', 'Шкатулка «Башня»', 120, 90, 80, true, true, 1],
  ['jewel-double', 'Шкатулка двойная', 180, 120, 70, true, true, 4],
  ['jewel-flat', 'Шкатулка плоская', 170, 120, 40, true, false, 0],
  ['jewel-mini', 'Шкатулка «Мини»', 90, 70, 40, true, false, 0],
];

const FEEDERS = [
  ['feed-cottage', 'Кормушка «Домик»', 140, 110, 140, 50],
  ['feed-tower', 'Кормушка «Терем»', 160, 120, 170, 60],
  ['feed-window', 'Кормушка «Окно»', 120, 90, 130, 45],
  ['feed-gable', 'Кормушка «Двускатная»', 150, 110, 150, 55],
  ['feed-mini', 'Кормушка «Мини»', 100, 80, 110, 35],
  ['feed-big', 'Кормушка «Большая»', 180, 130, 180, 65],
  ['feed-simple', 'Кормушка «Простая»', 130, 100, 120, 40],
  ['feed-roof', 'Кормушка «С крышей»', 160, 120, 160, 55],
  ['feed-squirrel', 'Кормушка «Белка»', 170, 120, 150, 60],
  ['feed-balcony', 'Кормушка «Балкон»', 150, 100, 130, 50],
];

const CALENDARS = [
  ['cal-classic', 'Календарь «Классика»', 50, 190],
  ['cal-mini', 'Календарь «Мини»', 40, 160],
  ['cal-wide', 'Календарь «Широкий»', 55, 200],
  ['cal-arch', 'Календарь «Арка»', 50, 180],
  ['cal-two', 'Календарь «Два кубика»', 45, 170],
  ['cal-stand', 'Календарь «На подставке»', 50, 190],
  ['cal-desk', 'Календарь «Настольный»', 52, 180],
  ['cal-compact', 'Календарь «Компакт»', 42, 160],
  ['cal-big', 'Календарь «Большой»', 60, 200],
  ['cal-gift', 'Календарь «Подарочный»', 55, 190],
];

function housePreview(W, D, H, roofH, kind = 'house') {
  return { kind, W, D, H, roofH, floors: 1, label: 'Готовый домик' };
}
function boxPreview(W, D, H, lid = true, tray = false) {
  return { kind: 'box', W, D, H, lid, tray, label: 'Готовая шкатулка' };
}

const teaModels = TEA.map(([id, name, W, D, H, roofH, windows, chimney]) => ({
  id,
  name,
  category: 'kitchen',
  level: 2,
  summary: 'Чайный домик с двускатной крышей и окошками',
  tags: ['домик', 'чай', 'склейка'],
  preview: housePreview(W, D, H, roofH),
  info: {
    about: 'Чайный домик: коробка на шипах, двускатная крыша и фронтоны. Окошки и дверь вырезаны; внутри — место для чайных пакетиков или свечи.',
    steps: ['Соберите коробку.', 'Приклейте фронтоны и скаты крыши.', 'Вставьте чай или свечу.'],
    tips: ['Крышу удобно клеить на малярный скотч.', 'Для свечи используйте термостойкую подложку.'],
  },
  params: [num('width', 'Ширина', Math.max(60, W - 30), Math.min(180, W + 10), 5, W), num('depth', 'Глубина', Math.max(50, D - 20), Math.min(140, D + 10), 5, D), num('height', 'Высота', Math.max(60, H - 30), Math.min(150, H + 10), 5, H), num('roof', 'Высота крыши', 25, 70, 5, roofH)],
  build({ t, fit, p }) {
    return { parts: houseKit({ W: p.width, D: p.depth, H: p.height, t, fit, roofH: p.roof, windows, door: true, chimney }).parts };
  },
}));

const cardModels = CARDS.map(([id, name, W, D, H, dividers]) => ({
  id,
  name,
  category: 'storage',
  level: 2,
  summary: 'Картотека с крышкой и разделителями',
  tags: ['картотека', 'крышка', 'разделители'],
  preview: boxPreview(W, D, H, true, false),
  info: {
    about: 'Картотека для рецептов, семян или заметок. Внутри разделители, сверху крышка.',
    steps: ['Соберите коробку.', 'Вставьте разделители.', 'Закройте крышкой.'],
    tips: ['Подпишите разделители маркером.', 'Для карточек 100 × 150 мм подойдёт ширина 160 мм.'],
  },
  params: [num('width', 'Ширина', Math.max(90, W - 30), Math.min(180, W + 10), 5, W), num('depth', 'Глубина', Math.max(60, D - 20), Math.min(130, D + 10), 5, D), num('height', 'Высота', Math.max(50, H - 20), Math.min(130, H + 10), 5, H)],
  build({ t, fit, p }) {
    return { parts: boxWithLid({ W: p.width, D: p.depth, H: p.height, t, fit, dividers, lid: true }) };
  },
}));

const jewelModels = JEWEL.map(([id, name, W, D, H, lid, tray, dividers]) => ({
  id,
  name,
  category: 'storage',
  level: 2,
  summary: tray ? 'Шкатулка с крышкой и внутренним лотком' : 'Шкатулка с крышкой на шипах',
  tags: ['шкатулка', 'крышка', 'украшения'],
  preview: boxPreview(W, D, H, lid, tray),
  info: {
    about: 'Шкатулка для украшений: коробка на шипах, крышка и, где предусмотрено, внутренний лоток.',
    steps: ['Соберите коробку.', 'Вставьте лоток и разделители.', 'Закройте крышкой.'],
    tips: ['Лоток можно обшить тканью.', 'Для колец сделайте узкие перегородки.'],
  },
  params: [num('width', 'Ширина', Math.max(70, W - 30), Math.min(180, W + 10), 5, W), num('depth', 'Глубина', Math.max(50, D - 20), Math.min(130, D + 10), 5, D), num('height', 'Высота', Math.max(30, H - 15), Math.min(100, H + 10), 5, H)],
  build({ t, fit, p }) {
    return { parts: boxWithLid({ W: p.width, D: p.depth, H: p.height, t, fit, dividers, lid, tray }) };
  },
}));

const feederModels = FEEDERS.map(([id, name, W, D, H, roofH]) => ({
  id,
  name,
  category: 'garden',
  level: 2,
  summary: 'Кормушка-домик с жёрдочкой и подвесом',
  tags: ['кормушка', 'птицы', 'сад'],
  preview: housePreview(W, D, H, roofH),
  info: {
    about: 'Кормушка-домик: открытая передняя стенка, жёрдочка и отверстие для подвеса. Крыша защищает корм от снега.',
    steps: ['Соберите корпус.', 'Приклейте жёрдочку и крышу.', 'Проденьте шнур в отверстие и повесьте.'],
    tips: ['Покройте льняным маслом, но не лаком внутри.', 'Зимой вешайте на высоте 1,5–2 м.'],
  },
  params: [num('width', 'Ширина', Math.max(80, W - 30), Math.min(180, W + 10), 5, W), num('depth', 'Глубина', Math.max(60, D - 20), Math.min(130, D + 10), 5, D), num('height', 'Высота', Math.max(80, H - 30), Math.min(180, H + 10), 5, H), num('roof', 'Высота крыши', 30, 75, 5, roofH)],
  build({ t, fit, p }) {
    return { parts: houseKit({ W: p.width, D: p.depth, H: p.height, t, fit, roofH: p.roof, windows: false, door: false, frontOpen: true, perch: true, hanger: true }).parts };
  },
}));

function calendarParts({ cube, standW, t, fit }) {
  const c = boxKit({ W: cube, D: cube, H: cube, t, fit, dividers: 0 });
  const parts = c.parts.map((p) => ({ ...p, id: `cube1-${p.id}`, name: `Кубик 1: ${p.name}`, qty: 1 }));
  const c2 = boxKit({ W: cube, D: cube, H: cube, t, fit, dividers: 0 });
  parts.push(...c2.parts.map((p) => ({ ...p, id: `cube2-${p.id}`, name: `Кубик 2: ${p.name}`, qty: 1 })));
  const slots = [
    { cx: 28, cy: 35, w: t + fit, h: 70 },
    { cx: standW - 28, cy: 35, w: t + fit, h: 70 },
  ];
  const base = plate(standW, 70, slots, { r: 5 });
  parts.push(makePart('cal-base', 'Основание календаря', base.outline, { holes: base.holes, note: 'Пазы под стойки' }));
  parts.push(makePart('cal-upright', 'Стойка', plate(60, 120, [], { r: 4 }).outline, { qty: 2, note: 'Вставляется в основание' }));
  parts.push(makePart('cal-bar', 'Перекладина', plate(standW, 20, [], { r: 3 }).outline, { note: 'Сверху стоек' }));
  return parts;
}

const calendarModels = CALENDARS.map(([id, name, cube, standW]) => ({
  id,
  name,
  category: 'decor',
  level: 2,
  summary: 'Подвижный календарь из двух кубиков на подставке',
  tags: ['календарь', 'кубики', 'подставка'],
  preview: { kind: 'calendar', W: standW, D: 70, H: 150, cube, label: 'Готовый календарь' },
  info: {
    about: 'Вечный календарь: два кубика с числами и подставка. Кубики поворачиваются, числа наносятся гравировкой или маркером.',
    steps: ['Соберите кубики.', 'Соберите подставку.', 'Нанесите числа на грани и поставьте кубики.'],
    tips: ['Числа удобно выжечь лазером.', 'Для месяцев добавьте карточки на перекладину.'],
  },
  params: [num('cube', 'Ребро кубика', 35, 65, 1, cube), num('stand', 'Ширина подставки', 150, 200, 5, standW)],
  build({ t, fit, p }) {
    return { parts: calendarParts({ cube: p.cube, standW: p.stand, t, fit }) };
  },
}));

function dollhouseParts({ t, fit }) {
  const parts = [];
  for (let floor = 1; floor <= 3; floor++) {
    const kit = boxKit({ W: 180, D: 120, H: 100, t, fit, dividers: 0 });
    for (const p of kit.parts) {
      if (p.id === 'front') continue; // открытая передняя стена
      parts.push({ ...p, id: `f${floor}-${p.id}`, name: `Этаж ${floor}: ${p.name}` });
    }
  }
  const roof = plate(132, 105, [], { r: 2 });
  const gable = [[0, 0], [192, 0], [96, -50]];
  parts.push(makePart('roof', 'Крыша, скат', roof.outline, { qty: 2, note: 'Склеить' }));
  parts.push(makePart('gable', 'Фронтон крыши', gable, { qty: 2, note: 'Треугольник' }));
  // мебель
  parts.push(makePart('bed', 'Кровать: основа', plate(80, 50, [], { r: 3 }).outline, { note: 'Спальня' }));
  parts.push(makePart('bed-head', 'Кровать: спинка', plate(80, 25, [], { r: 3 }).outline));
  parts.push(makePart('table', 'Стол: столешница', plate(55, 35, [], { r: 3 }).outline, { note: 'Кухня' }));
  parts.push(makePart('table-leg', 'Стол: ножка', plate(8, 30, [], { r: 1 }).outline, { qty: 4 }));
  parts.push(makePart('chair-seat', 'Стул: сиденье', plate(26, 26, [], { r: 3 }).outline, { qty: 2 }));
  parts.push(makePart('chair-back', 'Стул: спинка', plate(26, 22, [], { r: 3 }).outline, { qty: 2 }));
  parts.push(makePart('sofa', 'Диван: сиденье', plate(70, 32, [], { r: 4 }).outline, { note: 'Гостиная' }));
  parts.push(makePart('sofa-back', 'Диван: спинка', plate(70, 24, [], { r: 3 }).outline));
  parts.push(makePart('shelf-side', 'Полка: боковина', plate(28, 70, [], { r: 2 }).outline, { qty: 2 }));
  parts.push(makePart('shelf', 'Полка: полка', plate(60, 18, [], { r: 2 }).outline, { qty: 3 }));
  parts.push(makePart('step', 'Ступенька', plate(30, 12, [], { r: 1 }).outline, { qty: 8, note: 'Лестница' }));
  parts.push(makePart('rug', 'Коврик', plate(80, 50, [], { r: 6 }).outline));
  return parts;
}

const dollhouse = {
  id: 'dollhouse-3',
  name: 'Кукольный дом на 3 этажа с мебелью',
  category: 'toys',
  level: 3,
  summary: 'Трёхэтажный дом с открытым фасадом, лестницей и мебелью',
  tags: ['кукольный дом', '3 этажа', 'мебель'],
  preview: { kind: 'dollhouse', W: 180, D: 120, H: 300, roofH: 50, floors: 3, label: 'Кукольный дом' },
  info: {
    about: 'Трёхэтажный кукольный дом с открытым фасадом. В комплекте кровать, стол, стулья, диван, полка, лестница и коврик.',
    steps: ['Соберите три этажа.', 'Поставьте этажи друг на друга и закрепите.', 'Приклейте крышу и расставьте мебель.'],
    tips: ['Для устойчивости проклейте стыки этажей.', 'Мебель можно красить отдельно.'],
  },
  params: [],
  build({ t, fit }) {
    return { parts: dollhouseParts({ t, fit }) };
  },
};

export default [...teaModels, ...cardModels, ...jewelModels, ...feederModels, ...calendarModels, dollhouse];
