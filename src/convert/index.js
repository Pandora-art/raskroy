// Конвертер: определить формат, разобрать, собрать детали, разложить.
import { parseSvg } from './svg.js';
import { parseDxf } from './dxf.js';
import { prepareImport, contoursToParts } from './prepare.js';

export { parseSvg, parseDxf, prepareImport, contoursToParts };

export function parseFileText(name, text, opts = {}) {
  const lower = String(name || '').toLowerCase();
  if (lower.endsWith('.dxf')) return { ...parseDxf(text), kind: 'dxf' };
  if (lower.endsWith('.svg') || /^\s*<svg[\s>]/i.test(text)) return { ...parseSvg(text, { unit: opts.unit || 'auto' }), kind: 'svg' };
  // попробуем DXF по структуре
  if (/^\s*0\s*\r?\nSECTION/m.test(text)) return { ...parseDxf(text), kind: 'dxf' };
  throw new Error('Неизвестный формат: нужен SVG или DXF');
}

/** Несколько файлов → один набор контуров. */
export function parseFiles(files, opts = {}) {
  const paths = [];
  const warnings = [];
  const info = [];
  for (const f of files) {
    try {
      const r = parseFileText(f.name, f.text, opts);
      info.push({ name: f.name, kind: r.kind, contours: r.paths.length, warnings: r.warnings || [] });
      warnings.push(...(r.warnings || []).map((w) => `${f.name}: ${w}`));
      paths.push(...r.paths);
    } catch (e) {
      info.push({ name: f.name, error: e.message });
      warnings.push(`${f.name}: ${e.message}`);
    }
  }
  return { paths, warnings, info };
}
