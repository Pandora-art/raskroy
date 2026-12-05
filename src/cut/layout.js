// Раскладка деталей на листы A4: укладка «снизу-слева» со свободными прямоугольниками,
// поворот на 90° по необходимости, компенсация реза учитывается отдельно.
import { bbox, dedupe, translatePts, mirrorXPts } from '../core/geom.js';
import { partForCut } from '../core/offset.js';

export const SHEET = { w: 210, h: 297, margin: 5, gap: 4 };

export function expandParts(parts) {
  const out = [];
  for (const part of parts) {
    const n = Math.max(1, Math.round(part.qty || 1));
    for (let i = 0; i < n; i++) {
      out.push({
        partId: part.id,
        name: part.name,
        note: part.note || '',
        index: i,
        count: n,
        mirrored: !!part.mirror && i % 2 === 1,
        base: part,
      });
    }
  }
  return out;
}

/** Поворот на 90° по часовой и перенос в (0,0). */
export function rotate90(pts) {
  const q = pts.map(([x, y]) => [-y, x]);
  const b = bbox(q);
  return q.map(([x, y]) => [x - b.minX, y - b.minY]);
}

/**
 * Ориентирует деталь: зеркало (если нужно), поворот, перенос в (0,0).
 * Возвращает контуры без припуска на рез.
 */
export function orientPart(part, { mirrored = false, rot = 0 } = {}) {
  const b = bbox(part.outline);
  const mirror = (pts) => (mirrored ? mirrorXPts(pts, (b.minX + b.maxX) / 2) : pts.map((p) => [p[0], p[1]]));
  let outline = mirror(part.outline);
  let holes = (part.holes || []).map(mirror);
  // перенос в 0
  let nb = bbox(outline);
  outline = translatePts(outline, -nb.minX, -nb.minY);
  holes = holes.map((h) => translatePts(h, -nb.minX, -nb.minY));
  if (rot === 90) {
    // Поворачиваем контур и отверстия одной и той же матрицей, не нормализуя каждое отверстие отдельно.
    const rotated = outline.map(([x, y]) => [-y, x]);
    const rb = bbox(rotated);
    const dx = -rb.minX;
    const dy = -rb.minY;
    outline = rotated.map(([x, y]) => [x + dx, y + dy]);
    holes = holes.map((h) => h.map(([x, y]) => [-y + dx, x + dy]));
  }
  nb = bbox(outline);
  return { outline, holes, w: nb.w, h: nb.h };
}

function splitFree(rect, iw, ih, gap) {
  const out = [];
  const rightW = rect.w - iw - gap;
  if (rightW > 1) out.push({ x: rect.x + iw + gap, y: rect.y, w: rightW, h: ih });
  const topH = rect.h - ih - gap;
  if (topH > 1) out.push({ x: rect.x, y: rect.y + ih + gap, w: rect.w, h: topH });
  return out;
}

/**
 * Раскладывает детали на листы A4.
 * @returns {{sheets: Array, items: Array, unplaced: Array, stats: object}}
 */
export function layoutParts(parts, { sheetW = SHEET.w, sheetH = SHEET.h, margin = SHEET.margin, gap = SHEET.gap, allowRotate = true, kerf = 0 } = {}) {
  const usableW = sheetW - 2 * margin;
  const usableH = sheetH - 2 * margin;
  const instances = expandParts(parts);
  const work = instances.map((inst) => {
    const normal = orientPart(inst.base, { mirrored: inst.mirrored, rot: 0 });
    const turned = allowRotate ? orientPart(inst.base, { mirrored: inst.mirrored, rot: 90 }) : normal;
    return {
      ...inst,
      normal,
      turned,
      area: Math.max(normal.w * normal.h, turned.w * turned.h),
    };
  });
  work.sort((a, b) => b.area - a.area || Math.max(b.normal.w, b.normal.h) - Math.max(a.normal.w, a.normal.h));

  const sheets = [];
  const placed = [];
  const unplaced = [];

  const newSheet = () => {
    const s = {
      index: sheets.length,
      w: sheetW,
      h: sheetH,
      free: [{ x: margin, y: margin, w: usableW, h: usableH }],
      items: [],
    };
    sheets.push(s);
    return s;
  };

  for (const inst of work) {
    let best = null;
    // сначала пробуем уже открытые листы, затем новый
    for (let si = 0; si < sheets.length && !best; si++) {
      const sheet = sheets[si];
      for (let fi = 0; fi < sheet.free.length; fi++) {
        const rect = sheet.free[fi];
        const variants = [];
        if (inst.normal.w <= rect.w + 1e-6 && inst.normal.h <= rect.h + 1e-6) variants.push({ geo: inst.normal, rot: 0 });
        if (allowRotate && inst.turned.w <= rect.w + 1e-6 && inst.turned.h <= rect.h + 1e-6) variants.push({ geo: inst.turned, rot: 90 });
        if (!variants.length) continue;
        // предпочитаем вариант без поворота, затем меньший остаток по высоте
        const v = variants[0];
        const waste = rect.w * rect.h - v.geo.w * v.geo.h;
        if (!best || waste < best.waste) best = { sheet, fi, rect, geo: v.geo, rot: v.rot, waste };
        break;
      }
    }
    if (!best) {
      const sheet = newSheet();
      const rect = sheet.free[0];
      const variants = [];
      if (inst.normal.w <= rect.w + 1e-6 && inst.normal.h <= rect.h + 1e-6) variants.push({ geo: inst.normal, rot: 0 });
      if (allowRotate && inst.turned.w <= rect.w + 1e-6 && inst.turned.h <= rect.h + 1e-6) variants.push({ geo: inst.turned, rot: 90 });
      if (!variants.length) {
        unplaced.push({ ...inst, w: inst.normal.w, h: inst.normal.h, reason: 'Деталь больше листа A4' });
        continue;
      }
      best = { sheet, fi: 0, rect, geo: variants[0].geo, rot: variants[0].rot, waste: rect.w * rect.h - variants[0].geo.w * variants[0].geo.h };
    }
    const { sheet, fi, rect, geo } = best;
    const x = rect.x;
    const y = rect.y;
    sheet.free.splice(fi, 1, ...splitFree(rect, geo.w, geo.h, gap));
    // убираем слишком маленькие остатки
    sheet.free = sheet.free.filter((r) => r.w > 2 && r.h > 2);
    const item = {
      sheet: sheet.index,
      partId: inst.partId,
      name: inst.name,
      note: inst.note,
      index: inst.index,
      count: inst.count,
      mirrored: inst.mirrored,
      rot: best.rot,
      x,
      y,
      w: geo.w,
      h: geo.h,
      outline: translatePts(geo.outline, x, y),
      holes: geo.holes.map((h) => translatePts(h, x, y)),
    };
    sheet.items.push(item);
    placed.push(item);
  }

  const stats = cutStats(placed, kerf);
  return { sheets: sheets.map((s) => ({ ...s, items: s.items })), items: placed, unplaced, stats, sheetW, sheetH };
}

/** Длина реза, число врезок и оценка времени. */
export function cutStats(items, kerf = 0, { speed = 500, pierceSec = 2, overhead = 0.15 } = {}) {
  let length = 0;
  let paths = 0;
  for (const it of items) {
    const cut = partForCut({ outline: it.outline, holes: it.holes }, kerf);
    for (const p of [cut.outline, ...cut.holes]) {
      if (!p || p.length < 2) continue;
      paths++;
      for (let i = 0; i < p.length; i++) {
        const a = p[i];
        const b = p[(i + 1) % p.length];
        length += Math.hypot(b[0] - a[0], b[1] - a[1]);
      }
    }
  }
  const seconds = (length / Math.max(50, speed)) * 60 + paths * pierceSec;
  return {
    cutLength: Math.round(length),
    paths,
    minutes: Math.max(1, Math.round((seconds * (1 + overhead)) / 60)),
  };
}

/** Габариты листа с деталями. */
export function sheetContent(sheet) {
  if (!sheet.items.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const it of sheet.items) {
    minX = Math.min(minX, it.x);
    minY = Math.min(minY, it.y);
    maxX = Math.max(maxX, it.x + it.w);
    maxY = Math.max(maxY, it.y + it.h);
  }
  return { minX, minY, maxX, maxY };
}
