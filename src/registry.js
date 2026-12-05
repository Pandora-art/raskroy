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
  const raw = buildModel(model, { thickness: config.thickness, fit: config.fit, params: cfg.params || {} });
  const scale = modelScale(raw.parts, config);
  const built = scale === 1 ? raw : { ...raw, parts: raw.parts.map((part) => scalePart(part, scale)) };
  const layout = layoutParts(built.parts, {
    sheetW: config.sheetW,
    sheetH: config.sheetH,
    margin: config.margin,
    gap: config.gap,
    kerf: config.kerf,
    allowRotate: true,
  });
  const prepared = { model, config, params: built.params, parts: built.parts, layout, notes: built.notes || [], scale };
  prepared.warnings = modelWarnings(prepared);
  if (scale !== 1 && model.category !== 'felt') {
    prepared.warnings.push(`Масштаб ${Math.round(scale * 100)} %: пазы и шипы изменились — проверьте тестовым пазом.`);
  }
  prepared.stats = {
    ...layout.stats,
    sheets: layout.sheets.length,
    parts: layout.items.length,
    partCount: built.parts.reduce((s, p) => s + (p.qty || 1), 0),
    area: built.parts.reduce((s, p) => s + Math.abs(area(p.outline)) * (p.qty || 1), 0),
  };
  prepared.assembly = assemblyReport(prepared);
  return prepared;
}

/** Проверка, что все детали на месте, контуры замкнуты и раскладка полная. */
export function assemblyReport(prepared) {
  const issues = [];
  const parts = prepared.parts || [];
  const total = parts.reduce((sum, p) => sum + (p.qty || 1), 0);
  if (total < 3) issues.push('меньше трёх деталей');
  for (const part of parts) {
    if (!part.outline || part.outline.length < 3) issues.push(`пустая деталь «${part.name}»`);
    else {
      if (Math.abs(area(part.outline)) < 1) issues.push(`нулевая площадь «${part.name}»`);
      if (selfIntersections(part.outline, 1).length) issues.push(`самопересечение «${part.name}»`);
      for (const h of part.holes || []) if (!pointInPolygon(h[0], part.outline)) issues.push(`отверстие снаружи «${part.name}»`);
    }
  }
  if (prepared.layout?.unplaced?.length) issues.push(`не разложилось: ${prepared.layout.unplaced.map((u) => u.name).join(', ')}`);
  if (prepared.scale !== 1) issues.push('масштаб изменён — проверьте пазы');
  return { ok: issues.length === 0, issues, parts: prepared.stats?.partCount || parts.length, sheets: prepared.layout?.sheets?.length || 0 };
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
    const fitsA4 = (b.w <= 200.01 && b.h <= 287.01) || (b.h <= 200.01 && b.w <= 287.01);
    if (!fitsA4) errors.push(`${part.id}: ${b.w.toFixed(1)}×${b.h.toFixed(1)} мм не влезает на A4`);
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

/** Коэффициент пропорционального масштаба модели под выбранный лист. */
export function modelScale(parts, config = {}) {
  const mode = config.scaleMode || 'none';
  if (mode === 'none') return 1;
  if (mode === 'percent') return Math.max(0.1, Math.min(2, (Number(config.scalePercent) || 100) / 100));
  const margin = Number(config.margin) || 5;
  const usableW = Math.max(20, (Number(config.sheetW) || 210) - 2 * margin);
  const usableH = Math.max(20, (Number(config.sheetH) || 297) - 2 * margin);
  if (mode === 'fit') {
    let maxW = 0;
    let maxH = 0;
    for (const part of parts) {
      const b = bbox(part.outline);
      maxW = Math.max(maxW, b.w);
      maxH = Math.max(maxH, b.h);
    }
    if (!maxW || !maxH) return 1;
    return Math.min(1, usableW / maxW, usableH / maxH);
  }
  if (mode === 'area') {
    const base = (210 - 2 * 5) * (297 - 2 * 5);
    return Math.min(1, Math.sqrt((usableW * usableH) / base));
  }
  return 1;
}

export function scalePart(part, k) {
  const s = (pts) => pts.map(([x, y]) => [x * k, y * k]);
  return { ...part, outline: s(part.outline), holes: (part.holes || []).map(s) };
}

/** Габариты детали для карточки. */
export function partSize(part) {
  const b = bbox(part.outline);
  return { w: Math.round(b.w * 10) / 10, h: Math.round(b.h * 10) / 10 };
}
