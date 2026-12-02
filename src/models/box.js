// Коробки и шкатулки из фанеры 3 мм.
// Устройство: передняя и задняя стенки — во всю ширину, боковые — между ними.
// Боковые стенки несут шипы, передняя/задняя — пазы; шипы боковых проходят в пазы передней.
import { wallOutline, fingerPositions, plate, makePart } from '../core/edges.js';

export function boxKit({ W, D, H, t = 3, fit = 0.12, b = 6, finger = 12, margin = 12, divider = false, dividers = 0, r = 5 }) {
  const nDiv = Math.max(0, Math.round(dividers || (divider ? 1 : 0)));
  const baseW = W + 2 * b;
  const baseD = D + 2 * b;
  const sideW = D - 2 * t;
  const slots = [];

  const frontTabs = fingerPositions(W, { finger, margin: 14, gap: 10 });
  for (const p of frontTabs) {
    slots.push({ cx: b + (p.a + p.b) / 2, cy: b + t / 2, w: p.b - p.a + fit, h: t + fit });
    slots.push({ cx: b + (p.a + p.b) / 2, cy: b + D - t / 2, w: p.b - p.a + fit, h: t + fit });
  }
  const sideTabs = fingerPositions(sideW, { finger, margin: 14, gap: 10 });
  for (const p of sideTabs) {
    slots.push({ cx: b + t / 2, cy: b + t + (p.a + p.b) / 2, w: t + fit, h: p.b - p.a + fit });
    slots.push({ cx: b + W - t / 2, cy: b + t + (p.a + p.b) / 2, w: t + fit, h: p.b - p.a + fit });
  }
  for (let i = 0; i < nDiv; i++) slots.push({ cx: b + (W * (i + 1)) / (nDiv + 1), cy: b + D / 2, w: t + fit, h: D - 2 * t - 4 + fit });

  const base = plate(baseW, baseD, slots, { r });

  const front = wallOutline({
    w: W,
    h: H,
    t,
    fit,
    side: 'notches',
    finger,
    margin: 10,
    bottomTabs: frontTabs,
    bottomDepth: t + 0.9,
  });
  const side = wallOutline({
    w: sideW,
    h: H,
    t,
    fit,
    side: 'tabs',
    finger,
    margin: 10,
    bottomTabs: sideTabs,
    bottomDepth: t + 0.9,
  });

  const parts = [
    makePart('bottom', 'Дно', base.outline, { holes: base.holes, note: 'Пазы под шипы стенок' }),
    makePart('front', 'Стенка передняя и задняя', front, { qty: 2, note: 'Пазы под шипы боковых стенок' }),
    makePart('side', 'Стенка боковая', side, { qty: 2, note: 'Шипы по бокам и в дно' }),
  ];
  if (nDiv) {
    const divW = D - 2 * t - 4;
    const div = wallOutline({ w: divW, h: H - 12 + t + 0.9, t, fit, side: 'none' });
    parts.push(makePart('divider', nDiv > 1 ? 'Перегородка' : 'Перегородка', div, { qty: nDiv, note: 'Вставляется в паз дна' }));
  }
  return { parts, baseW, baseD };
}

export function lidKit({ W, D, t = 3, fit = 0.12, b = 5, rimH = 18, finger = 6, margin = 3 }) {
  const innerW = W + fit;
  const innerD = D + fit;
  const rimW = innerW + 2 * t;
  const rimD = innerD + 2 * t;
  const plateW = rimW + 2 * b;
  const plateD = rimD + 2 * b;

  const frontTabs = fingerPositions(rimW, { finger: 8, margin: 14, gap: 8 });
  const sideTabs = fingerPositions(innerD, { finger: 8, margin: 14, gap: 8 });
  const slots = [];
  for (const p of frontTabs) {
    slots.push({ cx: b + (p.a + p.b) / 2, cy: b + t / 2, w: p.b - p.a + fit, h: t + fit });
    slots.push({ cx: b + (p.a + p.b) / 2, cy: b + rimD - t / 2, w: p.b - p.a + fit, h: t + fit });
  }
  for (const p of sideTabs) {
    slots.push({ cx: b + t / 2, cy: b + t + (p.a + p.b) / 2, w: t + fit, h: p.b - p.a + fit });
    slots.push({ cx: b + rimW - t / 2, cy: b + t + (p.a + p.b) / 2, w: t + fit, h: p.b - p.a + fit });
  }

  const lidPlate = plate(plateW, plateD, slots, { r: 6 });
  const front = wallOutline({
    w: rimW,
    h: rimH,
    t,
    fit,
    side: 'notches',
    finger: 6,
    margin: 3,
    topTabs: frontTabs,
    topDepth: t + 0.9,
  });
  const side = wallOutline({
    w: innerD,
    h: rimH,
    t,
    fit,
    side: 'tabs',
    finger: 6,
    margin: 3,
    topTabs: sideTabs,
    topDepth: t + 0.9,
  });

  return {
    parts: [
      makePart('lid', 'Крышка', lidPlate.outline, { holes: lidPlate.holes, note: 'Пазы под бортик' }),
      makePart('lid-front', 'Бортик крышки, передний и задний', front, { qty: 2 }),
      makePart('lid-side', 'Бортик крышки, боковой', side, { qty: 2 }),
    ],
    plateW,
    plateD,
  };
}

export function openBox(opts) {
  return boxKit(opts);
}
