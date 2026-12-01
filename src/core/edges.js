// Шиповые соединения и детали-пластины для фанеры 3 мм.
// Все размеры в миллиметрах. Деталь рисуется в своих координатах: (0,0) — левый верхний угол, Y вниз.
import { add, bbox, dedupe, dist, mul, norm, roundRectPts, sub, rotatePoint } from './geom.js';

/**
 * Позиции «пальцев» вдоль ребра длиной length, отступя margin от краёв.
 * Возвращает [{a, b}] — начало и конец каждого шипа.
 */
export function fingerPositions(length, { finger = 12, margin = 10, gap = 10 } = {}) {
  const span = length - 2 * margin;
  if (span <= 2) return [];
  const n = Math.max(1, Math.round(span / (finger + gap)));
  const pitch = span / n;
  const fw = Math.min(finger, Math.max(4, pitch * 0.72));
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = margin + i * pitch;
    out.push({ a, b: a + fw });
  }
  return out;
}

/** Прямоугольник с отверстиями. holes: [{cx,cy,w,h,angle}] (угол в градусах, по часовой). */
export function plate(w, h, holes = [], { x = 0, y = 0, r = 0 } = {}) {
  const outline = r > 0 ? roundRectPts(x, y, w, h, r, 5) : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const rings = holes.map((s) => {
    const hw = s.w / 2;
    const hh = s.h / 2;
    const cx = s.cx;
    const cy = s.cy;
    const base = [[cx - hw, cy - hh], [cx + hw, cy - hh], [cx + hw, cy + hh], [cx - hw, cy + hh]];
    return s.angle ? base.map((p) => rotatePoint(p, [cx, cy], s.angle)) : base;
  });
  return { outline: dedupe(outline), holes: rings.map((r2) => dedupe(r2)) };
}

export function edgePoints(a, b, normal, features = []) {
  const dir = norm(sub(b, a));
  const L = dist(a, b);
  const at = (d) => [a[0] + dir[0] * d, a[1] + dir[1] * d];
  const out = [];
  features = features.slice().sort((x, y) => x.from - y.from);
  for (const f of features) {
    const from = Math.max(0, Math.min(L, f.from));
    const to = Math.max(0, Math.min(L, f.to));
    if (to - from < 1e-4) continue;
    const off = mul(normal, f.depth);
    out.push(at(from), add(at(from), off), add(at(to), off), at(to));
  }
  out.push([b[0], b[1]]);
  return out;
}

/**
 * Прямоугольная стенка/панель с шипами по краям.
 *  side: 'tabs' — шипы наружу на левом и правом торце; 'notches' — пазы внутрь;
 *        'none' — ровные торцы.
 *  bottomTabs / topTabs: позиции [{a,b}] от левого края, шипы наружу на глубину depth.
 */
export function wallOutline({
  w,
  h,
  t = 3,
  fit = 0.12,
  side = 'none',
  finger = 12,
  margin = 10,
  bottomTabs = [],
  topTabs = [],
  bottomDepth = t + 0.9,
  topDepth = t + 0.9,
  bottomSide = null,
}) {
  const pos = fingerPositions(h, { finger, margin });
  const right = [];
  const left = [];
  if (side === 'tabs') {
    for (const p of pos) {
      right.push({ from: h - p.b, to: h - p.a, depth: t });
      left.push({ from: p.a, to: p.b, depth: t });
    }
  } else if (side === 'notches') {
    for (const p of pos) {
      const a = Math.max(0, p.a - fit / 2);
      const b = p.b + fit / 2;
      right.push({ from: h - b, to: h - a, depth: -(t + fit) });
      left.push({ from: a, to: b, depth: -(t + fit) });
    }
  }
  const bottom = bottomTabs.map((p) => ({ from: w - p.b, to: w - p.a, depth: bottomDepth }));
  const top = topTabs.map((p) => ({ from: p.a, to: p.b, depth: topDepth }));
  const pts = [[0, 0]];
  pts.push(...edgePoints([0, 0], [w, 0], [0, -1], top));
  pts.push(...edgePoints([w, 0], [w, h], [1, 0], right));
  pts.push(...edgePoints([w, h], [0, h], [0, 1], bottom));
  pts.push(...edgePoints([0, h], [0, 0], [-1, 0], left));
  return dedupe(pts);
}

/** Прямоугольная деталь с длинными пазами (для дна, крышки, подставок). */
export function slottedPlate(w, h, slots, { r = 0 } = {}) {
  return plate(w, h, slots, { r });
}

/** Совместимость: прямоугольник без отверстий. */
export function rect(w, h) {
  return [[0, 0], [w, 0], [w, h], [0, h]];
}

/** Деталь с именем и количеством. */
export function makePart(id, name, outline, { qty = 1, holes = [], mirror = false, note = '', material = 'ply' } = {}) {
  return { id, name, qty, outline, holes, mirror, note, material };
}

/** Габарит детали. */
export function partSize(part) {
  const b = bbox(part.outline);
  return { w: Math.round(b.w * 10) / 10, h: Math.round(b.h * 10) / 10 };
}
