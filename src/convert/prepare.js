// Сборка контуров из SVG/DXF в детали: склейка разомкнутых путей, поиск отверстий, масштаб, раскладка.
import { area, bbox, centroid, dedupe, dist, pointInPolygon } from '../core/geom.js';
import { layoutParts } from '../cut/layout.js';

const TOL = 0.8;

function repPoint(pts) {
  const c = centroid(pts);
  if (pointInPolygon(c, pts)) return c;
  const p = pts[0];
  return [p[0] + (c[0] - p[0]) * 0.05, p[1] + (c[1] - p[1]) * 0.05];
}

/** Склеивает разомкнутые пути в замкнутые контуры. */
export function joinContours(paths, tol = TOL) {
  const doubles = [];
  const open = [];
  for (const p of paths) {
    const pts = dedupe(p.pts, 0.01);
    if (pts.length < 2) continue;
    if (p.closed || dist(pts[0], pts[pts.length - 1]) <= tol) {
      doubles.push({ pts, closed: true, frame: !!p.frame });
    } else open.push({ pts: pts.slice(), closed: false });
  }
  const used = new Array(open.length).fill(false);
  const loops = [];
  for (let i = 0; i < open.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    let loop = open[i].pts.slice();
    let guard = 0;
    while (guard++ < 5000 && dist(loop[loop.length - 1], loop[0]) > tol) {
      let found = -1;
      let reverse = false;
      for (let j = 0; j < open.length; j++) {
        if (used[j]) continue;
        const a = open[j].pts[0];
        const b = open[j].pts[open[j].pts.length - 1];
        if (dist(loop[loop.length - 1], a) <= tol) {
          found = j;
          reverse = false;
          break;
        }
        if (dist(loop[loop.length - 1], b) <= tol) {
          found = j;
          reverse = true;
          break;
        }
      }
      if (found < 0) {
        // попробуем нарастить с начала
        for (let j = 0; j < open.length; j++) {
          if (used[j]) continue;
          const a = open[j].pts[0];
          const b = open[j].pts[open[j].pts.length - 1];
          if (dist(loop[0], b) <= tol) {
            loop = open[j].pts.concat(loop.slice(1));
            used[j] = true;
            break;
          }
          if (dist(loop[0], a) <= tol) {
            loop = open[j].pts.slice().reverse().concat(loop.slice(1));
            used[j] = true;
            break;
          }
        }
        continue;
      }
      used[found] = true;
      const add = reverse ? open[found].pts.slice().reverse() : open[found].pts;
      loop = loop.concat(add.slice(1));
    }
    if (dist(loop[0], loop[loop.length - 1]) <= tol) {
      loops.push({ pts: loop.slice(0, -1), closed: true });
    } else {
      loops.push({ pts: loop, closed: false });
    }
  }
  return [...doubles, ...loops];
}

function bboxCovers(outer, inner) {
  const a = bbox(outer);
  const b = bbox(inner);
  return a.minX - 0.5 <= b.minX && a.minY - 0.5 <= b.minY && a.maxX + 0.5 >= b.maxX && a.maxY + 0.5 >= b.maxY;
}

function insidePoly(outer, inner) {
  if (!bboxCovers(outer, inner)) return false;
  return pointInPolygon(repPoint(inner), outer) || pointInPolygon(inner[0], outer);
}

/**
 * Превращает контуры в детали: верхний уровень — детали, вложенные — отверстия.
 * @returns {{parts:Array, dropped:number, warnings:string[]}}
 */
export function contoursToParts(paths, { removePageFrame = true } = {}) {
  const warnings = [];
  const loops = joinContours(paths).filter((p) => {
    const a = Math.abs(area(p.pts));
    return p.pts.length >= 3 && a > 0.4;
  });
  let dropped = 0;
  for (const p of loops) {
    if (!p.closed) {
      dropped++;
      warnings.push('Один разомкнутый контур не удалось замкнуть — пропущен.');
    }
  }
  let closed = loops.filter((p) => p.closed);
  if (!closed.length) return { parts: [], dropped, warnings };

  if (removePageFrame) {
    closed = closed.filter((p) => {
      if (!p.frame) return true;
      const hasInside = closed.some((q) => q !== p && insidePoly(p.pts, q.pts));
      if (hasInside) {
        warnings.push('Рамка листа удалена — оставлены только детали.');
        return false;
      }
      return true;
    });
  }

  if (removePageFrame && closed.length > 1) {
    const all = bbox(closed.flatMap((p) => p.pts));
    let big = null;
    for (const p of closed) {
      const b = bbox(p.pts);
      const covers = b.w >= all.w * 0.95 && b.h >= all.h * 0.95;
      const thin = Math.abs(area(p.pts)) < 0.35 * b.w * b.h;
      if (covers && thin) big = p;
    }
    if (big) {
      closed = closed.filter((p) => p !== big);
      warnings.push('Рамка листа удалена — оставлены только детали.');
    }
  }

  const n = closed.length;
  const parents = new Array(n).fill(-1);
  const depths = new Array(n).fill(0);
  const areas = closed.map((p) => Math.abs(area(p.pts)));
  for (let i = 0; i < n; i++) {
    let best = -1;
    let bestArea = Infinity;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      if (areas[j] <= areas[i]) continue;
      if (insidePoly(closed[j].pts, closed[i].pts) && areas[j] < bestArea) {
        best = j;
        bestArea = areas[j];
      }
    }
    parents[i] = best;
  }
  for (let i = 0; i < n; i++) {
    let d = 0;
    let p = parents[i];
    let guard = 0;
    while (p >= 0 && guard++ < 50) {
      d++;
      p = parents[p];
    }
    depths[i] = d;
  }
  const parts = [];
  for (let i = 0; i < n; i++) {
    if (depths[i] % 2 !== 0) continue;
    const holes = [];
    for (let j = 0; j < n; j++) {
      if (parents[j] === i && depths[j] === depths[i] + 1) holes.push(closed[j].pts);
    }
    const b = bbox(closed[i].pts);
    if (b.w < 1 || b.h < 1) continue;
    parts.push({
      id: `import-${parts.length + 1}`,
      name: `Деталь ${parts.length + 1}`,
      qty: 1,
      outline: closed[i].pts,
      holes,
      note: `${b.w.toFixed(1)} × ${b.h.toFixed(1)} мм`,
    });
  }
  parts.sort((a, b) => Math.abs(area(b.outline)) - Math.abs(area(a.outline)));
  parts.forEach((p, i) => {
    p.name = `Деталь ${i + 1}`;
  });
  if (!parts.length) warnings.push('Не удалось выделить ни одной детали.');
  return { parts, dropped, warnings };
}

/** Масштаб и раскладка импортированных деталей. */
export function prepareImport(paths, opts = {}) {
  const {
    sheetW = 210,
    sheetH = 297,
    margin = 5,
    gap = 4,
    kerf = 0.15,
    fit = 'auto',
    scalePercent = 100,
    removePageFrame = true,
    allowRotate = true,
  } = opts;
  const { parts, dropped, warnings } = contoursToParts(paths, { removePageFrame });
  if (!parts.length) return { parts, layout: null, warnings, scale: 1, dropped };
  const all = bbox(parts.flatMap((p) => [p.outline, ...p.holes].flat()));
  const usableW = sheetW - 2 * margin;
  const usableH = sheetH - 2 * margin;
  let scale = Number(scalePercent) / 100 || 1;
  if (fit === 'auto') {
    const maxW = Math.max(...parts.map((p) => bbox(p.outline).w));
    const maxH = Math.max(...parts.map((p) => bbox(p.outline).h));
    if (maxW > usableW || maxH > usableH) scale = Math.min(usableW / maxW, usableH / maxH) * 0.995;
    else scale = 1;
  }
  if (scale !== 1) {
    for (const p of parts) {
      p.outline = p.outline.map(([x, y]) => [x * scale, y * scale]);
      p.holes = p.holes.map((h) => h.map(([x, y]) => [x * scale, y * scale]));
    }
    warnings.push(`Размер изменён до ${Math.round(scale * 100)} %, чтобы детали влезли на A4.`);
  }
  const layout = layoutParts(parts, { sheetW, sheetH, margin, gap, kerf, allowRotate });
  return { parts, layout, warnings, scale, dropped, sourceBox: all };
}
