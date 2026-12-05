// Сложные объёмные макеты: круглый маяк, дерби-машина, мельница, колесо обозрения, шестерённые часы, секретная шкатулка.
import { plate, makePart } from '../core/edges.js';
import { circlePts, dedupe } from '../core/geom.js';
import { slotRect, subtractPath } from '../core/offset.js';
import { boxKit, lidKit } from './box.js';

const num = (id, label, min, max, step, value) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм' });
const starPts = (cx, cy, R, inner, points = 5) => {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const a = ((i * 180) / points - 90) * Math.PI / 180;
    out.push([cx + (i % 2 ? inner : R) * Math.cos(a), cy + (i % 2 ? inner : R) * Math.sin(a)]);
  }
  return dedupe(out);
};

function lighthouseWall(L, H, variant) {
  const base = plate(L, H, [], { r: 2 });
  const cuts = [];
  for (let x = 7; x < L - 4; x += 6) {
    const fromTop = (Math.round(x / 6) + variant) % 2 === 0;
    cuts.push(slotRect({ cx: x, cy: fromTop ? 0 : H, w: 1.1, h: 14 }));
  }
  const outline = subtractPath(base.outline, cuts);
  const holes = [];
  const w = 30;
  const h = 24;
  const positions = [
    [0.18, 0.55], [0.42, 0.35], [0.68, 0.6], [0.86, 0.4],
  ];
  positions.forEach(([fx, fy], i) => {
    const cx = L * fx;
    const cy = H * fy;
    if (i === 0) holes.push(circlePts(cx, cy, 11, 32));
    else if (i === 1) holes.push(starPts(cx, cy, 13, 6, 4));
    else if (i === 2) holes.push(slotRect({ cx, cy, w, h }));
    else holes.push(circlePts(cx, cy, 10, 6));
  });
  if (variant === 0) holes.push(slotRect({ cx: 26, cy: H - 26, w: 34, h: 52 }));
  return { outline, holes };
}

export const roundLighthouse = {
  id: 'lighthouse-round',
  name: 'Маяк круглый',
  category: 'decor',
  level: 3,
  summary: 'Круглая башня с разными окнами, фонарём и куполом',
  tags: ['круглый', 'маяк', 'сложный'],
  preview: { kind: 'lighthouse', W: 130, D: 130, H: 230, roofH: 60, label: 'Круглый маяк' },
  info: {
    about: 'Круглая башня собирается из двух гнутых панелей с керф-пропилами. На панелях — разные окна: круглое, ромб, арочное и шестигранное. Сверху фонарь, галерея и купол.',
    steps: ['Согните панели по пропилам.', 'Соедините панели в цилиндр и вставьте в нижнее кольцо.', 'Поставьте верхнее кольцо, фонарь и купол.'],
    tips: ['Пропилы не доходят до края — не отламывайте их.', 'Сгибайте медленно, можно слегка сбрызнуть водой.'],
  },
  params: [num('height', 'Высота башни', 160, 220, 10, 200), num('diameter', 'Диаметр', 100, 150, 5, 130)],
  build({ t, fit, p }) {
    const D = p.diameter;
    const H = p.height;
    const circ = Math.PI * D;
    const L = Math.ceil(circ / 3) + 4;
    const lower = plate(D + 10, D + 10, [], { r: 4 });
    lower.holes = [circlePts((D + 10) / 2, (D + 10) / 2, D / 2 - 2, 64)];
    const upper = plate(D + 6, D + 6, [], { r: 3 });
    upper.holes = [circlePts((D + 6) / 2, (D + 6) / 2, D / 2 - 2, 64)];
    const w1 = lighthouseWall(L, H, 0);
    const w2 = lighthouseWall(L, H, 1);
    const w3 = lighthouseWall(L, H, 2);
    const lanternW = 40;
    const lanternH = 55;
    const lantern = plate(lanternW, lanternH, [], { r: 3 });
    lantern.holes = [circlePts(lanternW / 2, lanternH * 0.55, 11, 32)];
    const roof = [[0, 0], [52, 0], [26, -34]];
    const parts = [
      makePart('wall-1', 'Стена маяка 1 (окна)', w1.outline, { holes: w1.holes, note: 'Керф-пропилы' }),
      makePart('wall-2', 'Стена маяка 2 (окна)', w2.outline, { holes: w2.holes, note: 'Керф-пропилы' }),
      makePart('wall-3', 'Стена маяка 3 (окна)', w3.outline, { holes: w3.holes, note: 'Керф-пропилы' }),
      makePart('ring-low', 'Нижнее кольцо', lower.outline, { holes: lower.holes }),
      makePart('ring-top', 'Верхнее кольцо', upper.outline, { holes: upper.holes }),
      makePart('base', 'Дно', plate(D, D, [], { r: 3 }).outline),
      makePart('lantern', 'Фонарь', lantern.outline, { qty: 6, holes: lantern.holes }),
      makePart('roof', 'Купол', roof, { qty: 6 }),
      makePart('finial', 'Шпиль', plate(10, 20, [], { r: 1 }).outline),
    ];
    return { parts };
  },
};

export const derbyCar = {
  id: 'derby-car',
  name: 'Машина для дерби',
  category: 'toys',
  level: 3,
  summary: 'Гоночная машина с колёсами, сиденьем и водителем',
  tags: ['машина', 'колёса', 'дерби'],
  preview: { kind: 'car', W: 170, D: 70, H: 60, label: 'Машина для дерби' },
  info: {
    about: 'Дерби-машина из фанеры: корпус, боковины, четыре колеса, сиденье и водитель. Колёса насаживаются на деревянные оси.',
    steps: ['Соберите корпус и боковины.', 'Вставьте оси и колёса.', 'Посадите водителя.'],
    tips: ['Оси — зубочистки или шканты 4 мм.', 'Колёса можно смазать воском.'],
  },
  params: [num('length', 'Длина', 130, 190, 5, 170)],
  build({ t, fit, p }) {
    const L = p.length;
    const side = [[0, 18], [12, 0], [L - 36, 0], [L, 12], [L, 34], [0, 34]];
    return {
      parts: [
        makePart('chassis', 'Шасси', plate(L, 52, [], { r: 6 }).outline),
        makePart('side', 'Боковина', side, { qty: 2 }),
        makePart('wheel', 'Колесо', circlePts(21, 21, 21, 40), { qty: 4, holes: [circlePts(21, 21, 2.5, 16)] }),
        makePart('seat', 'Сиденье', plate(48, 32, [], { r: 5 }).outline),
        makePart('driver', 'Водитель: туловище', circlePts(18, 18, 18, 32).map(([x, y]) => [x + 0, y]), { qty: 1 }),
        makePart('head', 'Водитель: голова', circlePts(12, 12, 12, 32), { qty: 1, holes: [circlePts(12, 12, 2, 12)] }),
        makePart('fin', 'Спойлер', [[0, 0], [30, 0], [30, 6], [6, 18], [0, 18]], { qty: 1 }),
      ],
    };
  },
};

export const windmill = {
  id: 'windmill',
  name: 'Ветряная мельница',
  category: 'decor',
  level: 3,
  summary: 'Мельница с четырьмя крыльями и дверью',
  tags: ['мельница', 'крылья', 'декор'],
  preview: { kind: 'windmill', W: 110, D: 110, H: 170, roofH: 60, label: 'Ветряная мельница' },
  info: {
    about: 'Мельница-коробка с двускатной крышей и четырьмя крыльями на общей оси.',
    steps: ['Соберите башню.', 'Приклейте крышу и крылья.', 'Закрепите ось сзади.'],
    tips: ['Крылья можно сделать вращающимися на зубочистке.', 'Покрасьте лопасти отдельно.'],
  },
  params: [num('height', 'Высота', 130, 200, 5, 160)],
  build({ t, fit, p }) {
    const H = p.height;
    const kit = boxKit({ W: 100, D: 100, H, t, fit, dividers: 0 });
    const front = kit.parts.find((x) => x.id === 'front');
    if (front) front.holes.push(slotRect({ cx: 50, cy: H - 24, w: 28, h: 44 }));
    const roof = plate(112, 72, [], { r: 2 });
    const gable = [[0, 0], [112, 0], [56, -42]];
    const blade = [[0, 0], [18, 0], [24, 96], [6, 96]];
    return {
      parts: [
        ...kit.parts,
        makePart('roof', 'Крыша', roof.outline, { qty: 2 }),
        makePart('gable', 'Фронтон', gable, { qty: 2 }),
        makePart('blade', 'Крыло', blade, { qty: 4, note: 'На общей оси' }),
        makePart('hub', 'Ступица', circlePts(16, 16, 16, 32), { holes: [circlePts(16, 16, 2, 12)] }),
        makePart('axle', 'Ось', plate(8, 60, [], { r: 1 }).outline),
      ],
    };
  },
};

export const ferrisWheel = {
  id: 'ferris-wheel',
  name: 'Колесо обозрения',
  category: 'decor',
  level: 3,
  summary: 'Колесо с кабинками на двух опорах',
  tags: ['колесо', 'кабинки', 'декор'],
  preview: { kind: 'ferris', W: 190, D: 90, H: 210, label: 'Колесо обозрения' },
  info: {
    about: 'Колесо обозрения из двух боковых колец, восьми спиц и кабинок. Стоит на двух опорах.',
    steps: ['Соберите кольца и спицы.', 'Закрепите кабинки.', 'Поставьте на опоры.'],
    tips: ['Ось — шкант 5 мм.', 'Кабинки можно подвесить на нитках.'],
  },
  params: [num('diameter', 'Диаметр колеса', 150, 190, 5, 180)],
  build({ t, fit, p }) {
    const D = p.diameter;
    const R = D / 2;
    const ring = plate(D, D, [], { r: 3 });
    ring.holes = [circlePts(R, R, R - 12, 64)];
    const spoke = plate(R - 8, 12, [], { r: 2 });
    const cabin = plate(30, 30, [], { r: 4 });
    const base = plate(200, 60, [], { r: 5 });
    const support = plate(70, 110, [], { r: 3 });
    return {
      parts: [
        makePart('ring', 'Боковое кольцо', ring.outline, { qty: 2, holes: ring.holes }),
        makePart('spoke', 'Спица', spoke.outline, { qty: 8 }),
        makePart('cabin', 'Кабинка', cabin.outline, { qty: 8 }),
        makePart('base', 'Основание', base.outline),
        makePart('support', 'Опора', support.outline, { qty: 2 }),
        makePart('hub', 'Ступица', circlePts(20, 20, 20, 32), { qty: 2, holes: [circlePts(20, 20, 3, 12)] }),
      ],
    };
  },
};

export const gearClock = {
  id: 'gear-clock',
  name: 'Часы с шестернями',
  category: 'decor',
  level: 3,
  summary: 'Открытый механизм: три шестерни и стрелки',
  tags: ['часы', 'шестерни', 'механизм'],
  preview: { kind: 'gears', W: 160, D: 40, H: 160, label: 'Часы с шестернями' },
  info: {
    about: 'Декоративные часы с открытым механизмом: три шестерни, стрелки и подставка.',
    steps: ['Соберите шестерни.', 'Закрепите на осях.', 'Поставьте стрелки и подставку.'],
    tips: ['Шестерни можно сделать вращающимися.', 'Оси — зубочистки.'],
  },
  params: [],
  build({ t, fit }) {
    const gear = (R, teeth, inner) => starPts(R, R, R, inner, teeth);
    return {
      parts: [
        makePart('gear-big', 'Шестерня большая', gear(50, 18, 42), { holes: [circlePts(50, 50, 5, 16)] }),
        makePart('gear-mid', 'Шестерня средняя', gear(38, 14, 31), { holes: [circlePts(38, 38, 4, 16)] }),
        makePart('gear-small', 'Шестерня малая', gear(26, 10, 21), { holes: [circlePts(26, 26, 3, 16)] }),
        makePart('hand', 'Стрелка', [[0, 0], [8, 0], [8, 70], [0, 70]], { qty: 2 }),
        makePart('base', 'Подставка', plate(120, 50, [], { r: 5 }).outline),
        makePart('post', 'Стойка', plate(30, 100, [], { r: 3 }).outline),
      ],
    };
  },
};

export const secretBox = {
  id: 'secret-box',
  name: 'Секретная шкатулка с ящиками',
  category: 'storage',
  level: 3,
  summary: 'Шкатулка с потайными ящиками и крышкой',
  tags: ['шкатулка', 'ящики', 'секрет'],
  preview: { kind: 'box', W: 170, D: 120, H: 90, lid: true, tray: true, label: 'Секретная шкатулка' },
  info: {
    about: 'Шкатулка с крышкой и двумя выдвижными ящиками. Ящики прячутся за передней панелью.',
    steps: ['Соберите корпус.', 'Вставьте ящики.', 'Закройте крышкой.'],
    tips: ['Для плавного хода отшлифуйте ящики.', 'Секрет — в порядке сборки.'],
  },
  params: [],
  build({ t, fit }) {
    const body = boxKit({ W: 170, D: 120, H: 90, t, fit, dividers: 0 });
    const lid = lidKit({ W: 170, D: 120, t, fit });
    const d1 = boxKit({ W: 140, D: 45, H: 24, t, fit, dividers: 0 });
    const d2 = boxKit({ W: 140, D: 45, H: 24, t, fit, dividers: 0 });
    const prefix = (parts, p) => parts.map((x) => ({ ...x, id: `${p}-${x.id}`, name: `${p === 'drawer1' ? 'Ящик 1' : 'Ящик 2'}: ${x.name}` }));
    return { parts: [...body.parts, ...lid.parts, ...prefix(d1.parts, 'drawer1'), ...prefix(d2.parts, 'drawer2')] };
  },
};

export default [roundLighthouse, derbyCar, windmill, ferrisWheel, gearClock, secretBox];
