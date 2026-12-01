// Геометрия «Раскроя»: миллиметры, ось Y вниз, точка — [x, y].
// Никаких внешних зависимостей: всё, что нужно для контуров лазерной резки.

export const EPS = 1e-6;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const round = (v, d = 0.01) => Math.round(v / d) * d;
export const deg = (rad) => (rad * 180) / Math.PI;
export const rad = (d) => (d * Math.PI) / 180;

export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mul = (a, k) => [a[0] * k, a[1] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
export const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
export const len = (a) => Math.hypot(a[0], a[1]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const norm = (a) => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};
export const rot90 = (a) => [-a[1], a[0]];

/** Поворот точки вокруг центра на угол в градусах (по часовой стрелке в экранных координатах). */
export function rotatePoint(p, c, angleDeg) {
  const a = rad(angleDeg);
  const s = Math.sin(a);
  const co = Math.cos(a);
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co];
}

export function rotatePts(pts, c, angleDeg) {
  return pts.map((p) => rotatePoint(p, c, angleDeg));
}

export function translatePts(pts, dx, dy) {
  return pts.map((p) => [p[0] + dx, p[1] + dy]);
}

export function scalePts(pts, kx, ky = kx) {
  return pts.map((p) => [p[0] * kx, p[1] * ky]);
}

export function mirrorXPts(pts, x0 = 0) {
  return pts.map((p) => [2 * x0 - p[0], p[1]]);
}

export function bbox(pts) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

/** Знаковая площадь (shoelace). */
export function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

/** Длина замкнутого или открытого контура. */
export function perimeter(pts, closed = true) {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) s += dist(pts[i], pts[i + 1]);
  if (closed && pts.length > 2) s += dist(pts[pts.length - 1], pts[0]);
  return s;
}

export function centroid(pts) {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    const f = p[0] * q[1] - q[0] * p[1];
    a += f;
    cx += (p[0] + q[0]) * f;
    cy += (p[1] + q[1]) * f;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-9) {
    const b = bbox(pts);
    return [b.cx, b.cy];
  }
  return [cx / (6 * a), cy / (6 * a)];
}

/** Точка внутри многоугольника (ray casting). */
export function pointInPolygon(p, poly) {
  const [x, y] = p;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const hit = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-12) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

/** Убирает повторяющиеся подряд точки и замыкающую точку, если она совпала с первой. */
export function dedupe(pts, eps = 0.001) {
  const out = [];
  for (const p of pts) {
    if (!out.length || dist(out[out.length - 1], p) > eps) out.push([p[0], p[1]]);
  }
  while (out.length > 2 && dist(out[0], out[out.length - 1]) <= eps) out.pop();
  return out;
}

/** Замкнуть контур: добавляет первую точку в конец, если её нет. */
export function closeRing(pts) {
  const q = dedupe(pts);
  if (q.length && dist(q[0], q[q.length - 1]) > 1e-6) q.push([q[0][0], q[0][1]]);
  return q;
}

export function isRingClosed(pts, eps = 0.2) {
  return pts.length > 2 && dist(pts[0], pts[pts.length - 1]) <= eps;
}

/** Пересечение двух отрезков (с точкой, если есть). */
export function segIntersect(a, b, c, d) {
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  const sx = d[0] - c[0];
  const sy = d[1] - c[1];
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return null;
  const qx = c[0] - a[0];
  const qy = c[1] - a[1];
  const t = (qx * sy - qy * sx) / den;
  const u = (qx * ry - qy * rx) / den;
  if (t <= 1e-9 || t >= 1 - 1e-9 || u <= 1e-9 || u >= 1 - 1e-9) return null;
  return [a[0] + t * rx, a[1] + t * ry];
}

/** Самопересечения контура (без соседних сегментов). */
export function selfIntersections(pts, limit = 1) {
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    for (let j = i + 1; j < n; j++) {
      if (j === i || (j + 1) % n === i || j === (i + 1) % n) continue;
      const c = pts[j];
      const d = pts[(j + 1) % n];
      const p = segIntersect(a, b, c, d);
      if (p) {
        out.push(p);
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}

/** Упрощение ломаной (Дуглас–Пекер). */
export function simplify(pts, tol = 0.05) {
  if (pts.length < 3) return pts.slice();
  const sq = tol * tol;
  const getSqSegDist = (p, a, b) => {
    let x = a[0];
    let y = a[1];
    let dx = b[0] - x;
    let dy = b[1] - y;
    if (dx !== 0 || dy !== 0) {
      const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
      if (t > 1) {
        x = b[0];
        y = b[1];
      } else if (t > 0) {
        x += dx * t;
        y += dy * t;
      }
    }
    dx = p[0] - x;
    dy = p[1] - y;
    return dx * dx + dy * dy;
  };
  const run = (first, last, out) => {
    let maxd = sq;
    let idx = -1;
    for (let i = first + 1; i < last; i++) {
      const d = getSqSegDist(pts[i], pts[first], pts[last]);
      if (d > maxd) {
        idx = i;
        maxd = d;
      }
    }
    if (idx > 0) {
      if (idx - first > 1) run(first, idx, out);
      out.push(pts[idx]);
      if (last - idx > 1) run(idx, last, out);
    }
  };
  const out = [pts[0]];
  run(0, pts.length - 1, out);
  out.push(pts[pts.length - 1]);
  return out;
}

/** Дуга окружности точками (углы в градусах, по часовой стрелке при cw=true). */
export function arcPts(cx, cy, r, a0, a1, cw = true, maxSeg = 6) {
  let delta = a1 - a0;
  if (cw && delta < 0) delta += 360;
  if (!cw && delta > 0) delta -= 360;
  const steps = Math.max(2, Math.ceil(Math.abs(delta) / maxSeg));
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const a = rad(a0 + (delta * i) / steps);
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

/** Скруглённый прямоугольник точками. */
export function roundRectPts(x, y, w, h, r = 4, seg = 5) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rr <= 0.001) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const pts = [];
  const corner = (cx, cy, a0, a1) => {
    for (let i = 0; i <= seg; i++) {
      const a = rad(a0 + ((a1 - a0) * i) / seg);
      pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
  };
  corner(x + w - rr, y + rr, -90, 0);
  corner(x + w - rr, y + h - rr, 0, 90);
  corner(x + rr, y + h - rr, 90, 180);
  corner(x + rr, y + rr, 180, 270);
  return dedupe(pts);
}

export function circlePts(cx, cy, r, seg = 64) {
  const out = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

/** Точки на эллипсе. */
export function ellipsePts(cx, cy, rx, ry, rotationDeg = 0, seg = 64) {
  const out = [];
  const c = Math.cos(rad(rotationDeg));
  const s = Math.sin(rad(rotationDeg));
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const x = rx * Math.cos(a);
    const y = ry * Math.sin(a);
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}
