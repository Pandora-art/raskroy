// Компенсация ширины реза и чистка контуров через Clipper (порт Clipper 6, MIT).
// Внутри Clipper целые координаты, поэтому миллиметры умножаем на 1000 (микроны).
import ClipperLib from 'clipper-lib';
import { area, bbox, dedupe, pointInPolygon } from './geom.js';

const S = 1000;

export function toClipper(pts) {
  const p = dedupe(pts, 0.002);
  const out = p.map(([x, y]) => ({ X: Math.round(x * S), Y: Math.round(y * S) }));
  return out;
}

export function fromClipper(path) {
  return path.map((p) => [p.X / S, p.Y / S]);
}

export function clipperArea(pts) {
  return Math.abs(area(dedupe(pts))) ;
}

/** Убрать самопересечения и вырожденные участки замкнутого контура. Оставляет самый большой результат. */
export function cleanClosed(pts) {
  const p = toClipper(pts);
  if (p.length < 3) return [];
  const sol = ClipperLib.Clipper.SimplifyPolygons([p], ClipperLib.PolyFillType.pftNonZero);
  if (!sol.length) return [];
  sol.sort((a, b) => Math.abs(ClipperLib.Clipper.Area(b)) - Math.abs(ClipperLib.Clipper.Area(a)));
  return fromClipper(sol[0]);
}

/**
 * Смещение замкнутого контура. delta > 0 — наружу (материала больше), delta < 0 — внутрь.
 * Возвращает массив контуров (обычно один).
 */
export function offsetClosed(pts, delta, { miter = 2, arcTolerance = 0.05 } = {}) {
  if (!pts || pts.length < 3 || Math.abs(delta) < 1e-9) return [dedupe(pts, 0.002)];
  const p = toClipper(pts);
  if (p.length < 3) return [];
  const co = new ClipperLib.ClipperOffset(miter, arcTolerance * S);
  co.AddPath(p, ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etClosedPolygon);
  const sol = new ClipperLib.Paths();
  try {
    co.Execute(sol, delta * S);
  } catch {
    return [];
  }
  return sol
    .map(fromClipper)
    .map((q) => dedupe(q, 0.002))
    .filter((q) => q.length >= 3 && Math.abs(area(q)) > 0.02)
    .sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
}

/**
 * Готовит контуры детали к резке: наружный контур расширяем на kerf/2, отверстия сжимаем на kerf/2.
 * Так после вырезания деталь получается ровно по номиналу.
 */
export function partForCut(part, kerf) {
  const k = Math.max(0, Number(kerf) || 0);
  const outer = k > 0 ? offsetClosed(part.outline, k / 2)[0] : dedupe(part.outline, 0.002);
  const holes = [];
  for (const h of part.holes || []) {
    if (!h || h.length < 3) continue;
    const o = k > 0 ? offsetClosed(h, -k / 2)[0] : dedupe(h, 0.002);
    if (o && o.length >= 3 && Math.abs(area(o)) > 0.05) holes.push(o);
  }
  return { ...part, outline: outer || dedupe(part.outline, 0.002), holes };
}

/** Площадь материала детали (наружный контур минус отверстия), мм². */
export function partArea(part) {
  let a = Math.abs(area(part.outline));
  for (const h of part.holes || []) a -= Math.abs(area(h));
  return Math.max(0, a);
}

/** Лежит ли контур целиком внутри другого (для определения отверстий). */
export function isInside(inner, outer) {
  if (!inner.length || !outer.length) return false;
  return inner.every((p) => pointInPolygon(p, outer));
}

export function partBBox(part) {
  const b = bbox(part.outline);
  return b;
}

/** Общая площадь и габариты набора деталей. */
export function partsBounds(parts) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of parts) {
    const b = bbox(p.outline);
    minX = Math.min(minX, b.minX);
    minY = Math.min(minY, b.minY);
    maxX = Math.max(maxX, b.maxX);
    maxY = Math.max(maxY, b.maxY);
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 0, maxY: 0, w: 0, h: 0 };
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY };
}

export { ClipperLib };

/** Вычитает из контура один или несколько замкнутых контуров (например, паз, открытый на край). */
export function subtractPath(subject, clips) {
  const c = new ClipperLib.Clipper();
  c.AddPath(toClipper(subject), ClipperLib.PolyType.ptSubject, true);
  for (const clip of Array.isArray(clips[0][0]) ? clips : [clips]) c.AddPath(toClipper(clip), ClipperLib.PolyType.ptClip, true);
  const tree = new ClipperLib.Paths();
  c.Execute(ClipperLib.ClipType.ctDifference, tree, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  if (!tree.length) return [];
  tree.sort((a, b) => Math.abs(ClipperLib.Clipper.Area(b)) - Math.abs(ClipperLib.Clipper.Area(a)));
  return fromClipper(tree[0]);
}

/** Прямоугольный паз (может быть повёрнут) для вычитания из контура. */
export function slotRect({ cx, cy, w, h, angle = 0 }) {
  const hw = w / 2;
  const hh = h / 2;
  const base = [[cx - hw, cy - hh], [cx + hw, cy - hh], [cx + hw, cy + hh], [cx - hw, cy + hh]];
  if (!angle) return base;
  const a = (angle * Math.PI) / 180;
  const s = Math.sin(a);
  const co = Math.cos(a);
  return base.map(([x, y]) => [cx + (x - cx) * co - (y - cy) * s, cy + (x - cx) * s + (y - cy) * co]);
}

/** Объединение двух замкнутых контуров (для петель подвесок). */
export function unionPath(a, b) {
  const c = new ClipperLib.Clipper();
  c.AddPath(toClipper(a), ClipperLib.PolyType.ptSubject, true);
  c.AddPath(toClipper(b), ClipperLib.PolyType.ptClip, true);
  const tree = new ClipperLib.Paths();
  c.Execute(ClipperLib.ClipType.ctUnion, tree, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  if (!tree.length) return [];
  tree.sort((x, y) => Math.abs(ClipperLib.Clipper.Area(y)) - Math.abs(ClipperLib.Clipper.Area(x)));
  return fromClipper(tree[0]);
}
