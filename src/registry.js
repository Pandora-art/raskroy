// Всё, что нужно интерфейсу: каталог, сборка модели, раскладка, проверки.
import { MODELS, CATEGORIES, LEVELS, DEFAULT_CONFIG, getModel, defaultParams, buildModel } from './models/index.js';
import { layoutParts } from './cut/layout.js';
import { partForCut } from './core/offset.js';
import { bbox, selfIntersections, pointInPolygon, area } from './core/geom.js';

export { MODELS, CATEGORIES, LEVELS, DEFAULT_CONFIG, getModel, defaultParams, buildModel };

/** Сборка + раскладка + статистика. */
export function prepareModel(id, cfg = {}) {
  const model = getModel(id);
  if (!model) throw new Error(`Нет модели ${id}`);
  const config = { ...DEFAULT_CONFIG, ...cfg };
  const built = buildModel(model, { thickness: config.thickness, fit: config.fit, params: cfg.params || {} });
  const layout = layoutParts(built.parts, {
    sheetW: config.sheetW,
    sheetH: config.sheetH,
    margin: config.margin,
    gap: config.gap,
    kerf: config.kerf,
    allowRotate: true,
  });
  const prepared = { model, config, params: built.params, parts: built.parts, layout, notes: built.notes || [] };
  prepared.warnings = modelWarnings(prepared);
  prepared.stats = {
    ...layout.stats,
    sheets: layout.sheets.length,
    parts: layout.items.length,
    partCount: built.parts.reduce((s, p) => s + (p.qty || 1), 0),
    area: built.parts.reduce((s, p) => s + Math.abs(area(p.outline)) * (p.qty || 1), 0),
  };
  return prepared;
}

/** Предупреждения для человека: деталь не влезла, контур самопересекается, отверстие снаружи. */
export function modelWarnings(prepared) {
  const out = [];
  for (const u of prepared.layout.unplaced || []) out.push(`Деталь «${u.name}» больше листа A4`);
  for (const part of prepared.parts) {
    if (!part.outline || part.outline.length < 3) out.push(`Деталь «${part.name}» пустая`);
    else if (selfIntersections(part.outline, 1).length) out.push(`Контур детали «${part.name}» самопересекается`);
    for (const h of part.holes || []) {
      if (!pointInPolygon(h[0], part.outline)) out.push(`Отверстие в «${part.name}» выходит за контур`);
    }
  }
  return [...new Set(out)];
}

/** Проверка одной модели (используется автотестами). */
export function validateModel(model, { thickness = 3, fit = 0.15, params = {} } = {}) {
  const built = buildModel(model, { thickness, fit, params });
  const errors = [];
  for (const part of [...built.parts]) {
    if (!part.outline || part.outline.length < 3) {
      errors.push(`${part.id}: пустой контур`);
      continue;
    }
    if (Math.abs(area(part.outline)) < 1) errors.push(`${part.id}: площадь почти нулевая`);
    const si = selfIntersections(part.outline, 1);
    if (si.length) errors.push(`${part.id}: самопересечение в ${si[0].map((v) => v.toFixed(1)).join(',')}`);
    const b = bbox(part.outline);
    if (b.w > 200.01 || b.h > 287.01) errors.push(`${part.id}: ${b.w.toFixed(1)}×${b.h.toFixed(1)} мм не влезает на A4`);
    for (const h of part.holes || []) {
      if (!pointInPolygon(h[0], part.outline)) errors.push(`${part.id}: отверстие снаружи`);
      if (selfIntersections(h, 1).length) errors.push(`${part.id}: самопересекающееся отверстие`);
    }
    const cut = partForCut(part, 0.15);
    if (!cut.outline || cut.outline.length < 3) errors.push(`${part.id}: контур исчез после компенсации реза`);
  }
  const layout = layoutParts(built.parts, { kerf: 0.15 });
  if (layout.unplaced.length) errors.push(`не разложилось: ${layout.unplaced.map((u) => u.name).join(', ')}`);
  return { errors, built, layout };
}

/** Габариты детали для карточки. */
export function partSize(part) {
  const b = bbox(part.outline);
  return { w: Math.round(b.w * 10) / 10, h: Math.round(b.h * 10) / 10 };
}
