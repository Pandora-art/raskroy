// Готовые файлы: SVG и DXF по листам + ZIP с инструкцией.
import { sheetCutSvg, sheetPreviewSvg } from './svg.js';
import { sheetDxf } from './dxf.js';
import { makeZip } from './zip.js';
import { bbox } from '../core/geom.js';
import { defaultParams } from '../models/index.js';
import { engravingSvg, engravingDxf } from '../engrave.js';

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'model';

export function buildReadme(prepared) {
  const { model, config, params, layout, parts } = prepared;
  const lines = [];
  lines.push(`РАСКРОЙ — ${model.name}`);
  lines.push('='.repeat(48));
  lines.push('');
  lines.push('Что это');
  lines.push('---------');
  lines.push('Готовые контуры для лазерной резки фанеры. Файлы в этом архиве — в миллиметрах, масштаб 1:1.');
  lines.push('Красный слой (SVG) / слой CUT (DXF) — линия реза. Ничего другого в файлах нет.');
  lines.push('');
  lines.push(`Материал: фанера ${config.thickness} мм`);
  lines.push(`Ширина реза (компенсация): ${config.kerf} мм`);
  lines.push(`Зазор в соединениях: ${config.fit} мм`);
  lines.push(`Лист: ${config.sheetW} × ${config.sheetH} мм, поля ${config.margin} мм`);
  lines.push(`Деталей: ${layout.items.length}, листов: ${layout.sheets.length}`);
  lines.push(`Длина реза: ${(layout.stats.cutLength / 1000).toFixed(2)} м, врезок: ${layout.stats.paths}`);
  lines.push(`Оценка времени: ~${layout.stats.minutes} мин при подаче ${config.speed} мм/мин`);
  lines.push('');
  lines.push('Параметры модели');
  lines.push('----------------');
  for (const spec of model.params || []) {
    const v = params[spec.id];
    lines.push(`  ${spec.label}: ${v}${spec.unit ? ' ' + spec.unit : ''}`);
  }
  lines.push('');
  lines.push('Детали');
  lines.push('------');
  for (const part of parts) {
    const b = bbox(part.outline);
    lines.push(`  ${part.name}${part.qty > 1 ? ` × ${part.qty}` : ''} — ${b.w.toFixed(1)} × ${b.h.toFixed(1)} мм`);
  }
  lines.push('');
  lines.push('Раскладка по листам');
  lines.push('--------------------');
  layout.sheets.forEach((s, i) => {
    lines.push(`  Лист ${i + 1}: ${s.items.map((it) => it.name).join(', ')}`);
  });
  lines.push('');
  lines.push('Сборка');
  lines.push('------');
  for (const step of model.info?.steps || []) lines.push(`  • ${step}`);
  if (model.info?.tips?.length) {
    lines.push('');
    lines.push('Советы');
    lines.push('------');
    for (const tip of model.info.tips) lines.push(`  • ${tip}`);
  }
  lines.push('');
  lines.push('Как резать');
  lines.push('----------');
  lines.push('1. Загрузите SVG или DXF в программу станка (LightBurn, RDWorks, LaserGRBL…).');
  lines.push('2. Проверьте, что единицы — миллиметры, а масштаб — 100 %.');
  lines.push('3. Детали уже разложены по листам A4 с полями; ничего не двигайте без необходимости.');
  lines.push('4. Фокус на верхнюю поверхность фанеры, продувка включена.');
  lines.push('5. Сначала вырежьте один тестовый паз и проверьте посадку шипа.');
  lines.push('');
  lines.push('Если паз слишком тугой — увеличьте «зазор» в программе на 0,05–0,1 мм и пересоберите файл.');
  lines.push('Если слишком свободный — уменьшите зазор.');
  lines.push('');
  lines.push('© 2026 Раскрой. Программа работает офлайн.');
  return '\ufeff' + lines.join('\r\n') + '\r\n';
}

/** Все файлы модели: SVG/DXF по листам + README + ZIP. */
export function modelExport(prepared) {
  const { model, config, layout } = prepared;
  const base = `raskroy-${slug(model.id)}`;
  const files = [];
  layout.sheets.forEach((sheet, i) => {
    const engraving = prepared.engraving && prepared.engraving.sheet === i ? prepared.engraving : null;
    files.push({ name: `${base}-list-${i + 1}.svg`, text: sheetCutSvg(sheet, { kerf: config.kerf, sheetW: config.sheetW, sheetH: config.sheetH, title: `${model.name}, лист ${i + 1}`, engraving }) });
    files.push({ name: `${base}-list-${i + 1}.dxf`, text: sheetDxf(sheet, { kerf: config.kerf, sheetW: config.sheetW, sheetH: config.sheetH, title: `${model.name}, лист ${i + 1}`, engraving }) });
  });
  if (prepared.engraving) {
    files.push({ name: `${base}-engraving.svg`, text: engravingSvg(prepared.engraving.segments, prepared.engraving.width, prepared.engraving.height) });
    files.push({ name: `${base}-engraving.dxf`, text: engravingDxf(prepared.engraving.segments, config.sheetH) });
  }
  files.push({ name: 'README.txt', text: buildReadme(prepared) });
  files.push({ name: `${base}-preview.svg`, text: previewAll(prepared) });
  const zip = makeZip(files);
  return { files, zip, base };
}

/** Предпросмотр всех листов одним SVG (для печати/проверки, не для резки). */
export function previewAll(prepared) {
  const { layout, config } = prepared;
  const sheets = layout.sheets;
  const gap = 12;
  const W = sheets.length * config.sheetW + (sheets.length - 1) * gap;
  const H = config.sheetH;
  const parts = sheets.map((s, i) => {
    const inner = sheetPreviewSvg(s, { sheetW: config.sheetW, sheetH: config.sheetH, margin: config.margin })
      .replace(/^<svg[^>]*>/, '')
      .replace(/<\/svg>$/, '');
    return `<g transform="translate(${i * (config.sheetW + gap)},0)">${inner}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}


/** Экспорт импортированного набора (конвертер). */
export function importExport(prepared, config) {
  const files = [];
  const base = 'raskroy-converter';
  prepared.layout.sheets.forEach((sheet, i) => {
    files.push({ name: `${base}-list-${i + 1}.svg`, text: sheetCutSvg(sheet, { kerf: config.kerf, sheetW: config.sheetW, sheetH: config.sheetH, title: `Импорт, лист ${i + 1}` }) });
    files.push({ name: `${base}-list-${i + 1}.dxf`, text: sheetDxf(sheet, { kerf: config.kerf, sheetW: config.sheetW, sheetH: config.sheetH, title: `Импорт, лист ${i + 1}` }) });
  });
  const lines = [];
  lines.push('РАСКРОЙ — импортированные контуры');
  lines.push('='.repeat(48));
  lines.push('');
  lines.push(`Деталей: ${prepared.parts.length}, листов: ${prepared.layout.sheets.length}`);
  lines.push(`Фанера: ${config.thickness} мм, ширина реза: ${config.kerf} мм`);
  lines.push(`Лист: ${config.sheetW} × ${config.sheetH} мм, поля ${config.margin} мм`);
  lines.push(`Длина реза: ${(prepared.layout.stats.cutLength / 1000).toFixed(2)} м, оценка: ~${prepared.layout.stats.minutes} мин`);
  lines.push('');
  lines.push('Детали:');
  prepared.parts.forEach((p, i) => {
    const b = bbox(p.outline);
    lines.push(`  Деталь ${i + 1} — ${b.w.toFixed(1)} × ${b.h.toFixed(1)} мм, отверстий: ${p.holes.length}`);
  });
  lines.push('');
  lines.push('Файлы: SVG и DXF по листам, миллиметры, масштаб 1:1. Красный слой / CUT — рез.');
  lines.push('Проверьте посадку на тестовом пазе; при необходимости измените зазор/масштаб в конвертере.');
  lines.push('');
  lines.push('© 2026 Раскрой.');
  files.push({ name: 'README.txt', text: '\ufeff' + lines.join('\r\n') + '\r\n' });
  const zip = makeZip(files);
  return { files, zip, base };
}
