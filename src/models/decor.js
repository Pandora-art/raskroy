// Декор: рамка для фото, ёлочка-пазл, домик-ночник.
import { plate, makePart, wallOutline, fingerPositions, edgePoints } from '../core/edges.js';
import { circlePts, roundRectPts, dedupe, bbox } from '../core/geom.js';
import { subtractPath, slotRect } from '../core/offset.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });

export const photoFrame = {
  id: 'photo-frame',
  name: 'Рамка для фото 10×15',
  category: 'decor',
  level: 2,
  summary: 'Рамка-сэндвич: фото вставляется сверху, сзади — упор',
  tags: ['6 деталей', 'клей', '10×15'],
  info: {
    about: 'Рамка из двух панелей и проставок: между ними остаётся щель 3 мм, фото заходит сверху. Сзади приклеены два упора, чтобы рамка стояла с наклоном.',
    steps: [
      'Приклейте две боковые и нижнюю проставки к лицевой панели.',
      'Наклейте заднюю панель на проставки — получится карман, открытый сверху.',
      'Приклейте два треугольных упора к задней панели снизу.',
      'Вставьте фото 10×15 в карман сверху.',
    ],
    tips: ['Фото 10×15 влезает без полей; если фото с полями — обрежьте края.', 'Для настенного варианта просверлите отверстие в задней панели.'],
  },
  params: [
    num('border', 'Поле рамки', 10, 25, 1, 15, 'Ширина видимой рамки вокруг фото.'),
    num('thick', 'Толщина упора', 8, 20, 1, 14, 'Высота треугольника-упора: чем больше, тем сильнее наклон.'),
  ],
  build({ t, fit, p }) {
    const photoW = 100;
    const photoH = 150;
    const border = p.border;
    const W = photoW + 2 * border;
    const H = photoH + 2 * border;
    const front = plate(W, H, [], { r: 4 });
    front.holes.push(roundRectPts(border, border, photoW, photoH, 3));
    const back = plate(W, H, [], { r: 4 });
    const sideSpacer = plate(border, H);
    const bottomSpacer = plate(photoW, border);
    const wedgeH = p.thick;
    const wedge = dedupe([[0, 0], [Math.round(W * 0.34), 0], [0, wedgeH]]);
    return {
      parts: [
        makePart('front', 'Лицевая панель', front.outline, { holes: front.holes, note: 'Окно под фото 10×15' }),
        makePart('back', 'Задняя панель', back.outline),
        makePart('side', 'Боковая проставка', sideSpacer.outline, { qty: 2, note: 'Даёт зазор 3 мм для фото' }),
        makePart('bottom', 'Нижняя проставка', bottomSpacer.outline),
        makePart('wedge', 'Упор', wedge, { qty: 2, note: 'Приклеить сзади снизу' }),
      ],
    };
  },
};

function treePolygon(H) {
  const W = Math.round(H * 0.62);
  const cx = W / 2;
  const right = [[cx, 4]];
  let y = 24;
  for (let i = 0; i < 4; i++) {
    const inner = 15 + i * 14;
    const outer = 38 + i * 20;
    right.push([cx + inner, y]);
    right.push([cx + outer, y + 38]);
    right.push([cx + outer - 9, y + 38]);
    y += 38;
  }
  right.push([cx + 26, H - 14], [cx + 26, H], [cx, H]);
  const left = right.slice(1, -1).reverse().map(([x, yy]) => [2 * cx - x, yy]);
  return dedupe([...right, ...left]);
}

export const treePuzzle = {
  id: 'tree-puzzle',
  name: 'Ёлочка-пазл',
  category: 'decor',
  level: 1,
  summary: 'Две ёлочки в замок — новогодний декор на стол',
  tags: ['2 детали', 'без клея', 'праздник'],
  info: {
    about: 'Две одинаковые ёлочки с пропилами соединяются крест-накрест и стоят сами по себе.',
    steps: ['Соедините две ёлочки пропилами крест-накрест.', 'Поставьте на стол — конструкция устойчива.'],
    tips: ['Можно покрасить или покрыть маслом до сборки.', 'Высота 200 мм хорошо смотрится на праздничном столе.'],
  },
  params: [num('height', 'Высота', 140, 260, 10, 200, 'Высота ёлочки в миллиметрах.')],
  build({ fit, p }) {
    const H = p.height;
    const poly = treePolygon(H);
    const b = bbox(poly);
    const star = 1.6;
    const a = subtractPath(poly, slotRect({ cx: b.cx, cy: b.minY - 10 + (H * 0.56 + 10) / 2, w: 3.2 + fit, h: H * 0.56 + 20 }));
    const c = subtractPath(poly, slotRect({ cx: b.cx, cy: H * 0.44 + (H + 10 - H * 0.44) / 2, w: 3.2 + fit, h: H + 10 - H * 0.44 }));
    return {
      parts: [
        makePart('a', 'Ёлочка с пропилом сверху', a),
        makePart('b', 'Ёлочка с пропилом снизу', c),
      ],
    };
  },
};

function gableOutline({ width, eaveH, t, fit, bottomTabs, finger = 12, margin = 10 }) {
  const gW = width;
  const eave = gW / 2;
  const Htot = eaveH + eave;
  const pos = fingerPositions(eaveH, { finger, margin });
  const right = pos.map((q) => ({ from: q.a, to: q.b, depth: t }));
  const left = pos.map((q) => ({ from: eaveH - q.b, to: eaveH - q.a, depth: t }));
  const bottom = bottomTabs.map((q) => ({ from: q.a, to: q.b, depth: t + 0.9 }));
  const pts = [[0, Htot]];
  pts.push(...edgePoints([0, Htot], [gW, Htot], [0, 1], bottom));
  pts.push(...edgePoints([gW, Htot], [gW, eave], [1, 0], right));
  pts.push([gW / 2, 0], [0, eave]);
  pts.push(...edgePoints([0, eave], [0, Htot], [-1, 0], left));
  return dedupe(pts);
}

function archDoor(x, y, w, h) {
  const r = w / 2;
  const pts = [[x, y + h]];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI + (i / 18) * Math.PI;
    pts.push([x + r + r * Math.cos(a), y + r + r * Math.sin(a)]);
  }
  pts.push([x + w, y + h]);
  return dedupe(pts);
}

export const houseLamp = {
  id: 'house-lamp',
  name: 'Домик-ночник',
  category: 'decor',
  level: 3,
  summary: 'Домик с окнами и двускатной крышей — под LED-свечу',
  tags: ['7 деталей', 'клей для крыши', 'свет'],
  info: {
    about: 'Домик собирается на шипах, крыша склеивается из двух панелей под 90° и просто лежит сверху. Внутрь ставится LED-свеча — свет выходит через окна и дверь.',
    steps: [
      'Соберите стены: переднюю, заднюю и две боковые с окнами.',
      'Опустите шипы стен в пазы дна.',
      'Склейте две панели крыши под 90° (можно подложить уголок) и положите на домик.',
      'Поставьте внутрь LED-свечу (не открытый огонь!).',
    ],
    tips: ['Для настоящей свечи не используйте: фанера горит.', 'Крыша держится силой тяжести — её легко снять и поставить свечу.'],
  },
  params: [
    num('width', 'Ширина', 120, 180, 5, 150, 'Внешняя ширина домика.'),
    num('depth', 'Глубина', 90, 140, 5, 110, 'Глубина; от неё зависит высота крыши.'),
    num('eave', 'Высота стен', 60, 100, 5, 90, 'Высота до начала крыши.'),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const eaveH = p.eave;
    const b = 6;
    const gW = D - 2 * t;
    const frontTabs = fingerPositions(W, { finger: 12, margin: 14, gap: 10 });
    const gableTabs = fingerPositions(gW, { finger: 12, margin: 14, gap: 10 });
    const slots = [];
    for (const q of frontTabs) {
      slots.push({ cx: b + (q.a + q.b) / 2, cy: b + t / 2, w: q.b - q.a + fit, h: t + fit });
      slots.push({ cx: b + (q.a + q.b) / 2, cy: b + D - t / 2, w: q.b - q.a + fit, h: t + fit });
    }
    for (const q of gableTabs) {
      slots.push({ cx: b + t / 2, cy: b + t + (q.a + q.b) / 2, w: t + fit, h: q.b - q.a + fit });
      slots.push({ cx: b + W - t / 2, cy: b + t + (q.a + q.b) / 2, w: t + fit, h: q.b - q.a + fit });
    }
    const base = plate(W + 2 * b, D + 2 * b, slots, { r: 6 });

    const front = wallOutline({ w: W, h: eaveH, t, fit, side: 'notches', finger: 12, margin: 10, bottomTabs: frontTabs });
    const dh = Math.min(62, eaveH - 18);
    const frontHoles = [archDoor((W - 50) / 2, eaveH - 10 - dh, 50, dh)];
    const back = wallOutline({ w: W, h: eaveH, t, fit, side: 'notches', finger: 12, margin: 10, bottomTabs: frontTabs });
    const backHoles = [roundRectPts(W / 2 - 18, 20, 36, 32, 4)];

    const gable = gableOutline({ width: gW, eaveH, t, fit, bottomTabs: gableTabs });
    const gableHole = circlePts(gW / 2, gW / 2 + eaveH * 0.42, 15);

    const slope = Math.round(gW / Math.SQRT2 + 12);
    const roof = plate(W + 16, slope, [], { r: 2 });

    return {
      parts: [
        makePart('base', 'Дно', base.outline, { holes: base.holes }),
        makePart('front', 'Передняя стена с дверью', front, { holes: frontHoles }),
        makePart('back', 'Задняя стена с окном', back, { holes: backHoles }),
        makePart('gable', 'Боковая стена с окном', gable, { qty: 2, holes: [gableHole] }),
        makePart('roof', 'Крыша', roof.outline, { qty: 2, note: 'Склеить под 90°' }),
      ],
    };
  },
};

export default [photoFrame, treePuzzle, houseLamp];
