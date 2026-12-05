// +150 объёмных моделей в новых категориях.
import { boxKit, lidKit } from './box.js';
import { houseKit, boxWithLid } from './houseKit.js';
import { plate, makePart } from '../core/edges.js';
import { circlePts, dedupe } from '../core/geom.js';
import { slotRect, subtractPath } from '../core/offset.js';

const num = (id, label, min, max, step, value) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм' });
const starPts = (cx, cy, R, inner, points = 5) => {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((i * 180) / points - 90) * Math.PI / 180;
    out.push([cx + (i % 2 ? inner : R) * Math.cos(a), cy + (i % 2 ? inner : R) * Math.sin(a)]);
  }
  return dedupe(out);
};

function towerParts(W, D, H, fit, t) {
  const kit = boxKit({ W, D, H, t, fit, dividers: 0 });
  const front = kit.parts.find((p) => p.id === 'front');
  if (front) front.holes.push(slotRect({ cx: W / 2, cy: H - 24, w: 28, h: 44 }));
  const top = plate(W + 10, D + 10, [], { r: 4 });
  const crenel = plate(18, 24, [], { r: 1 });
  return { parts: [...kit.parts, makePart('top', 'Площадка', top.outline), makePart('crenel', 'Зубец', crenel.outline, { qty: 4, note: 'По углам' })], preview: { kind: 'tower', W, D, H, roofH: 0, label: 'Башня' } };
}

function bridgeParts(W, H, fit, t) {
  const side = plate(W, H, [], { r: 4 });
  const arch = circlePts(W / 2, H, Math.min(W * 0.22, H * 0.55), 48);
  const outline = subtractPath(side.outline, [arch]);
  const slat = plate(W - 10, 14, [], { r: 2 });
  const rail = plate(W - 6, 10, [], { r: 2 });
  return { parts: [makePart('side', 'Боковина моста', outline, { qty: 2, note: 'Арочный вырез' }), makePart('slat', 'Настил', slat.outline, { qty: 6 }), makePart('rail', 'Перила', rail.outline, { qty: 2 })], preview: { kind: 'bridge', W, D: 80, H, roofH: 0, label: 'Мост' } };
}

function carParts(L, fit, t) {
  const side = [[0, 16], [14, 0], [L - 40, 0], [L, 14], [L, 34], [0, 34]];
  return { parts: [makePart('chassis', 'Шасси', plate(L, 50, [], { r: 5 }).outline), makePart('side', 'Боковина', side, { qty: 2 }), makePart('wheel', 'Колесо', circlePts(20, 20, 20, 36), { qty: 4, holes: [circlePts(20, 20, 2.4, 12)] }), makePart('seat', 'Сиденье', plate(44, 30, [], { r: 4 }).outline)] };
}

function planeParts(L, fit, t) {
  const fuselage = [[0, 20], [30, 0], [L - 10, 0], [L, 20], [L - 10, 40], [30, 40]];
  return { parts: [makePart('fuselage', 'Фюзеляж', fuselage, { qty: 2 }), makePart('wing', 'Крыло', plate(L * 0.7, 28, [], { r: 6 }).outline, { qty: 2 }), makePart('tail', 'Хвост', plate(36, 30, [], { r: 4 }).outline, { qty: 2 }), makePart('prop', 'Пропеллер', plate(10, 60, [], { r: 2 }).outline, { qty: 2 })] };
}

function boatParts(L, fit, t) {
  const hull = [[0, 20], [20, 0], [L - 10, 0], [L, 20], [L - 20, 50], [10, 50]];
  return { parts: [makePart('hull', 'Борт', hull, { qty: 2 }), makePart('deck', 'Палуба', plate(L - 10, 44, [], { r: 4 }).outline), makePart('mast', 'Мачта', plate(14, 120, [], { r: 2 }).outline), makePart('sail', 'Парус', [[0, 0], [40, 30], [0, 90]], { qty: 2 })] };
}

function gearParts() {
  return { parts: [
    makePart('gear-big', 'Шестерня большая', starPts(50, 50, 50, 42, 18), { holes: [circlePts(50, 50, 5, 16)] }),
    makePart('gear-mid', 'Шестерня средняя', starPts(38, 38, 38, 31, 14), { holes: [circlePts(38, 38, 4, 16)] }),
    makePart('gear-small', 'Шестерня малая', starPts(26, 26, 26, 21, 10), { holes: [circlePts(26, 26, 3, 16)] }),
    makePart('hand', 'Стрелка', [[0, 0], [8, 0], [8, 70], [0, 70]], { qty: 2 }),
    makePart('base', 'Подставка', plate(120, 50, [], { r: 5 }).outline),
    makePart('post', 'Стойка', plate(30, 100, [], { r: 3 }).outline),
  ] };
}
function ferrisParts(D, fit, t) {
  const R = D / 2;
  const ring = plate(D, D, [], { r: 3 });
  ring.holes = [circlePts(R, R, R - 12, 64)];
  return { parts: [
    makePart('ring', 'Кольцо', ring.outline, { qty: 2, holes: ring.holes }),
    makePart('spoke', 'Спица', plate(R - 8, 12, [], { r: 2 }).outline, { qty: 8 }),
    makePart('cabin', 'Кабинка', plate(30, 30, [], { r: 4 }).outline, { qty: 8 }),
    makePart('base', 'Основание', plate(200, 60, [], { r: 5 }).outline),
    makePart('support', 'Опора', plate(70, 110, [], { r: 3 }).outline, { qty: 2 }),
    makePart('hub', 'Ступица', circlePts(20, 20, 20, 32), { qty: 2, holes: [circlePts(20, 20, 3, 12)] }),
  ] };
}
function windmillParts(H, fit, t) {
  const kit = boxKit({ W: 100, D: 100, H, t, fit, dividers: 0 });
  const roof = plate(112, 72, [], { r: 2 });
  const gable = [[0, 0], [112, 0], [56, -42]];
  const blade = [[0, 0], [18, 0], [24, 96], [6, 96]];
  return { parts: [...kit.parts, makePart('roof', 'Крыша', roof.outline, { qty: 2 }), makePart('gable', 'Фронтон', gable, { qty: 2 }), makePart('blade', 'Крыло', blade, { qty: 4 }), makePart('hub', 'Ступица', circlePts(16, 16, 16, 32), { holes: [circlePts(16, 16, 2, 12)] })] };
}

const ARCH = ['Дом у озера','Шале','Коттедж','Лесной дом','Дом-сказка','Пряничный дом','Дом с башней','Дом-студия','Дом-улей','Дом-кораблик','Башня стража','Башня маяка','Башня с часами','Башня-крепость','Башня-обсерватория','Водонапорная башня','Мост арочный','Мост-виадук','Мост-садовый','Мост-горбатый','Беседка','Павильон','Ротонда','Ворота-арка','Колокольня','Дом-терем','Дом-модерн','Дом-ферма','Дом-мастерская','Дом-библиотека'];
const TRANSPORT = ['Дерби-машина','Пикап','Гоночный болид','Фургон','Автобус','Джип','Трактор','Погрузчик','Кемпер','Пикап-вездеход','Биплан','Моноплан','Истребитель','Планер','Гидроплан','Почтовый самолёт','Парусник','Лодка','Яхта','Катер','Плоскодонка','Баркас','Буксир','Катамаран','Шлюпка','Бриг','Галеон','Паром','Тузик','Дракон-лодка'];
const MECH = ['Часы с шестернями','Часы-солнце','Часы-маятник','Часы-башня','Часы-ромашка','Часы-звезда','Механизм 1','Механизм 2','Механизм 3','Механизм 4','Колесо обозрения','Колесо малое','Колесо-ромашка','Колесо-звезда','Колесо-гигант','Колесо-садовое','Колесо-лодочка','Колесо-двойное','Колесо-ажурное','Колесо-ночное','Мельница','Мельница-башня','Мельница-домик','Мельница-великан','Мельница-мини','Мельница-садовая','Мельница-голландская','Мельница-ветряк','Мельница-декор','Мельница-ночник'];
const GAMES = ['Шахматы','Шашки','Крестики-нолики','Го','Домино-3D','Лабиринт','Башня Дженга','Деревянный пазл','Кольцеброс','Головоломка-ёж','Кубик-лабиринт','Пирамидка','Сортер','Шариковый лабиринт','Настольный футбол','Настольный хоккей','Бирюльки','Пазл-соты','Пазл-шестерёнки','Пазл-звезда','Башня-рулетка','Башня-часы','Башня-домик','Башня-крепость','Башня-маяк','Башня-корабль','Кубик-пазл','Кубик-крепость','Кубик-лабиринт 2','Кубик-ёж'];
const STORAGE = ['Комод','Ящик с секретом','Шкатулка-домик','Шкатулка-книга','Шкатулка-сердце','Шкатулка-комод','Ящик для инструментов','Ящик для чая','Ящик для специй','Ящик для семян','Ящик для вина','Ящик для карточек','Ящик для рукоделия','Ящик для украшений','Ящик для батареек'];
const DECOR = ['Ночник-домик','Ночник-башня','Ночник-мельница','Скворечник-домик','Скворечник-башня','Кормушка-домик','Кормушка-башня','Кашпо-домик','Полка-домик','Подставка-домик','Светильник-домик','Светильник-башня','Домик для насекомых','Домик для пчёл','Домик для птиц'];

function houseModel(id, name, W, D, H, roofH, chimney, windows = true) {
  return {
    id, name, category: 'architecture', level: 2, summary: 'Объёмный домик с крышей, окнами и дверью', tags: ['архитектура', 'домик', '3D'],
    preview: { kind: 'house', W, D, H, roofH, label: name },
    info: { about: 'Домик из фанеры: коробка на шипах, двускатная крыша, окна и дверь.', steps: ['Соберите корпус.', 'Приклейте крышу и фронтоны.', 'Вставьте окна/декор.'], tips: ['Красьте до сборки.', 'Для улицы покройте лаком.'] },
    params: [num('width', 'Ширина', W - 20, W + 10, 5, W), num('height', 'Высота', H - 20, H + 10, 5, H)],
    build({ t, fit, p }) { return { parts: houseKit({ W: p.width, D, H: p.height, t, fit, roofH, windows, door: true, chimney }).parts }; },
  };
}
function towerModel(id, name, W, D, H) {
  return {
    id, name, category: 'architecture', level: 2, summary: 'Башня с площадкой и зубцами', tags: ['башня', '3D'],
    preview: { kind: 'tower', W, D, H, roofH: 0, label: name },
    info: { about: 'Башня с зубцами и площадкой; внутри можно спрятать сокровища.', steps: ['Соберите корпус.', 'Поставьте площадку.', 'Приклейте зубцы.'], tips: ['Зубцы можно красить отдельно.'] },
    params: [num('height', 'Высота', H - 20, H + 10, 5, H)],
    build({ t, fit, p }) { return { parts: towerParts(W, D, p.height, fit, t).parts }; },
  };
}
function bridgeModel(id, name, W, H) {
  return {
    id, name, category: 'architecture', level: 2, summary: 'Арочный мост с настилом и перилами', tags: ['мост', '3D'],
    preview: { kind: 'bridge', W, D: 80, H, roofH: 0, label: name },
    info: { about: 'Арочный мост: две боковины, настил и перила.', steps: ['Соберите боковины.', 'Уложите настил.', 'Приклейте перила.'], tips: ['Мост можно поставить в макет железной дороги.'] },
    params: [num('length', 'Длина', W - 20, W, 5, W)],
    build({ t, fit, p }) { return { parts: bridgeParts(p.length, H, fit, t).parts }; },
  };
}
function transportModel(id, name, type, L) {
  const fun = type === 'car' ? carParts : type === 'plane' ? planeParts : boatParts;
  const category = 'transport';
  return {
    id, name, category, level: 2, summary: type === 'car' ? 'Машина с колёсами и сиденьем' : type === 'plane' ? 'Самолёт с крыльями и пропеллером' : 'Лодка с палубой и парусом', tags: ['транспорт', '3D'],
    preview: { kind: type, W: L, D: 70, H: 80, label: name },
    info: { about: 'Объёмная модель транспорта из фанеры; колёса/винт — на осях.', steps: ['Соберите корпус.', 'Поставьте колёса/крылья.', 'Добавьте декор.'], tips: ['Оси — зубочистки или шканты.'] },
    params: [num('length', 'Длина', L - 20, L + 10, 5, L)],
    build({ t, fit, p }) { return { parts: fun(p.length, fit, t).parts }; },
  };
}
function gearModel(id, name) {
  return {
    id, name, category: 'mechanisms', level: 3, summary: 'Открытый шестерённый механизм', tags: ['механизм', 'шестерни'],
    preview: { kind: 'gears', W: 160, D: 40, H: 160, label: name },
    info: { about: 'Шестерни, стрелки и стойка; механизм можно вращать.', steps: ['Соберите шестерни.', 'Закрепите на осях.', 'Поставьте стрелки.'], tips: ['Оси — зубочистки.'] },
    params: [],
    build({ t, fit }) { return { parts: gearParts().parts }; },
  };
}
function ferrisModel(id, name, D) {
  return {
    id, name, category: 'mechanisms', level: 3, summary: 'Колесо с кабинками и опорами', tags: ['колесо', 'механизм'],
    preview: { kind: 'ferris', W: D, D: 90, H: 210, label: name },
    info: { about: 'Колесо обозрения из колец, спиц и кабинок.', steps: ['Соберите кольца.', 'Поставьте спицы.', 'Подвесьте кабинки.'], tips: ['Кольца можно вращать на оси.'] },
    params: [num('diameter', 'Диаметр', D - 10, D, 5, D)],
    build({ t, fit, p }) { return { parts: ferrisParts(p.diameter, fit, t).parts }; },
  };
}
function windmillModel(id, name, H) {
  return {
    id, name, category: 'mechanisms', level: 3, summary: 'Мельница с четырьмя крыльями', tags: ['мельница', 'механизм'],
    preview: { kind: 'windmill', W: 110, D: 110, H, roofH: 60, label: name },
    info: { about: 'Мельница с крыльями на общей оси.', steps: ['Соберите башню.', 'Приклейте крышу.', 'Закрепите крылья.'], tips: ['Крылья можно сделать вращающимися.'] },
    params: [num('height', 'Высота', H - 20, H, 5, H)],
    build({ t, fit, p }) { return { parts: windmillParts(p.height, fit, t).parts }; },
  };
}
function boardModel(id, name) {
  return {
    id, name, category: 'games', level: 2, summary: 'Настольная игра в объёмной коробке', tags: ['игра', '3D'],
    preview: { kind: 'box', W: 180, D: 180, H: 30, lid: false, tray: true, label: name },
    info: { about: 'Игровое поле в невысокой коробке с фишками.', steps: ['Соберите коробку.', 'Разложите фишки.', 'Играйте.'], tips: ['Поле можно гравировать.'] },
    params: [],
    build({ t, fit }) {
      const kit = boxKit({ W: 180, D: 180, H: 26, t, fit, dividers: 0 });
      const piece = plate(20, 20, [], { r: 3 });
      return { parts: [...kit.parts, makePart('piece', 'Фишка', piece.outline, { qty: 9 })] };
    },
  };
}
function diceTowerModel(id, name) {
  return {
    id, name, category: 'games', level: 3, summary: 'Башня для бросания кубиков с полками', tags: ['игра', 'башня'],
    preview: { kind: 'tower', W: 90, D: 90, H: 170, roofH: 0, label: name },
    info: { about: 'Башня с внутренними полками: кубик падает и выкатывается.', steps: ['Соберите башню.', 'Вставьте полки.', 'Бросайте кубик.'], tips: ['Проверьте, что кубик проходит.'] },
    params: [],
    build({ t, fit }) {
      const kit = boxKit({ W: 90, D: 90, H: 170, t, fit, dividers: 0 });
      const ramp = plate(70, 40, [], { r: 3 });
      return { parts: [...kit.parts, makePart('ramp', 'Полка', ramp.outline, { qty: 3 })] };
    },
  };
}
function puzzleModel(id, name) {
  return {
    id, name, category: 'games', level: 3, summary: 'Объёмная головоломка из брусков', tags: ['пазл', '3D'],
    preview: { kind: 'puzzle', W: 150, D: 150, H: 60, label: name },
    info: { about: 'Шесть брусков с пазами собираются в объёмный куб.', steps: ['Разложите бруски.', 'Соберите куб.', 'Попробуйте разобрать.'], tips: ['Не клейте — это головоломка.'] },
    params: [],
    build({ t, fit }) {
      const bar = plate(100, 24, [], { r: 2 });
      bar.holes = [slotRect({ cx: 50, cy: 12, w: 24, h: t + fit })];
      return { parts: [makePart('bar', 'Брусок', bar.outline, { qty: 6, holes: bar.holes })] };
    },
  };
}

const archHouses = ARCH.slice(0, 15).map((name, i) => houseModel(`arch-house-${i + 1}`, name, 110 + (i % 4) * 10, 85 + (i % 3) * 5, 100 + (i % 5) * 10, 35 + (i % 4) * 5, i % 2 === 0));
const archTowers = ARCH.slice(15, 25).map((name, i) => towerModel(`arch-tower-${i + 1}`, name, 80 + (i % 3) * 10, 80 + (i % 2) * 10, 160 + (i % 4) * 15));
const archBridges = ARCH.slice(25, 30).map((name, i) => bridgeModel(`arch-bridge-${i + 1}`, name, 180 + i * 5, 80 + i * 3));
const cars = TRANSPORT.slice(0, 10).map((name, i) => transportModel(`tr-car-${i + 1}`, name, 'car', 140 + (i % 5) * 10));
const planes = TRANSPORT.slice(10, 20).map((name, i) => transportModel(`tr-plane-${i + 1}`, name, 'plane', 150 + (i % 4) * 10));
const boats = TRANSPORT.slice(20, 30).map((name, i) => transportModel(`tr-boat-${i + 1}`, name, 'boat', 140 + (i % 4) * 10));
const gears = MECH.slice(0, 10).map((name, i) => gearModel(`mech-gear-${i + 1}`, name));
const ferrises = MECH.slice(10, 20).map((name, i) => ferrisModel(`mech-ferris-${i + 1}`, name, 160 + (i % 4) * 10));
const mills = MECH.slice(20, 30).map((name, i) => windmillModel(`mech-mill-${i + 1}`, name, 140 + (i % 4) * 10));
const boards = GAMES.slice(0, 10).map((name, i) => boardModel(`game-board-${i + 1}`, name));
const towers = GAMES.slice(10, 20).map((name, i) => diceTowerModel(`game-tower-${i + 1}`, name));
const puzzles = GAMES.slice(20, 30).map((name, i) => puzzleModel(`game-puzzle-${i + 1}`, name));
const storages = STORAGE.map((name, i) => ({
  id: `extra-store-${i + 1}`, name, category: 'storage', level: 2, summary: 'Объёмный ящик/шкатулка с крышкой', tags: ['хранение', '3D'],
  preview: { kind: 'box', W: 150 + (i % 3) * 10, D: 100 + (i % 2) * 10, H: 60 + (i % 4) * 10, lid: true, tray: i % 3 === 0, label: name },
  info: { about: 'Коробка с крышкой и перегородками.', steps: ['Соберите коробку.', 'Поставьте перегородки.', 'Закройте крышкой.'], tips: ['Подпишите ящики.'] },
  params: [],
  build({ t, fit }) { return { parts: boxWithLid({ W: 150 + (i % 3) * 10, D: 100 + (i % 2) * 10, H: 60 + (i % 4) * 10, t, fit, dividers: i % 4, lid: true, tray: i % 3 === 0 }) }; },
}));
const decors = DECOR.map((name, i) => ({
  id: `extra-decor-${i + 1}`, name, category: 'decor', level: 2, summary: 'Объёмный домик-светильник/кормушка', tags: ['декор', '3D'],
  preview: { kind: 'house', W: 130, D: 100, H: 130, roofH: 45, label: name },
  info: { about: 'Домик с окнами и крышей для декора или птиц.', steps: ['Соберите корпус.', 'Приклейте крышу.', 'Добавьте окна.'], tips: ['Для улицы — лак.'] },
  params: [],
  build({ t, fit }) { return { parts: houseKit({ W: 130, D: 100, H: 130, t, fit, roofH: 45, windows: true, door: true, frontOpen: i % 2 === 0 }).parts }; },
}));
export default [...archHouses, ...archTowers, ...archBridges, ...cars, ...planes, ...boats, ...gears, ...ferrises, ...mills, ...boards, ...towers, ...puzzles, ...storages, ...decors];
