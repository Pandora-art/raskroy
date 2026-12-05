#!/usr/bin/env node
// Автотесты «Раскроя»: модели, раскладка, компенсация реза, SVG/DXF, конвертер.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { MODELS, getModel } from '../src/models/index.js';
import { validateModel, prepareModel } from '../src/registry.js';
import { DEFAULT_CONFIG } from '../src/models/index.js';
import { partForCut } from '../src/core/offset.js';
import { bbox, area, selfIntersections } from '../src/core/geom.js';
import { sheetCutSvg } from '../src/cut/svg.js';
import { sheetDxf } from '../src/cut/dxf.js';
import { modelExport, importExport } from '../src/cut/export.js';
import { makeZip } from '../src/cut/zip.js';
import { imageToSegments } from '../src/engrave.js';
import { parseSvg } from '../src/convert/svg.js';
import { parseDxf } from '../src/convert/dxf.js';
import { contoursToParts, prepareImport } from '../src/convert/prepare.js';

let pass = 0;
let fail = 0;
const failures = [];
function ok(name) {
  pass++;
  process.stdout.write('.');
}
function bad(name, detail) {
  fail++;
  failures.push(`${name}: ${detail}`);
  process.stdout.write('F');
}
function check(name, cond, detail = '') {
  if (cond) ok(name);
  else bad(name, detail);
}
function approx(a, b, tol = 0.05) {
  return Math.abs(a - b) <= tol;
}

// ── 1. Компенсация реза ──
{
  const outer = [[0, 0], [100, 0], [100, 100], [0, 100]];
  const hole = [[30, 30], [70, 30], [70, 70], [30, 70]];
  const cut = partForCut({ outline: outer, holes: [hole] }, 0.2);
  const ob = bbox(cut.outline);
  const hb = bbox(cut.holes[0]);
  check('kerf: наружный контур расширен', approx(ob.w, 100.2) && approx(ob.h, 100.2), `${ob.w}×${ob.h}`);
  check('kerf: отверстие сжато', approx(hb.w, 39.8) && approx(hb.h, 39.8), `${hb.w}×${hb.h}`);
  check('kerf: площадь детали больше', Math.abs(area(cut.outline)) > Math.abs(area(outer)));
}

// ── 2. Модели: все варианты параметров ──
for (const model of MODELS) {
  const defaults = Object.fromEntries(model.params.map((p) => [p.id, p.default]));
  const variants = [['default', defaults]];
  for (const spec of model.params) {
    if (spec.type === 'number') {
      variants.push([`${spec.id}=min`, { ...defaults, [spec.id]: spec.min }]);
      variants.push([`${spec.id}=max`, { ...defaults, [spec.id]: spec.max }]);
    } else if (spec.type === 'select') {
      for (const o of spec.options) variants.push([`${spec.id}=${o.value}`, { ...defaults, [spec.id]: o.value }]);
    }
  }
  for (const [name, params] of variants) {
    const tag = `${model.id}/${name}`;
    const { errors, built, layout } = validateModel(model, { params });
    check(`${tag}: геометрия`, errors.length === 0, errors.join('; '));
    if (errors.length) continue;
    check(`${tag}: раскладка`, layout.unplaced.length === 0 && layout.sheets.length > 0);
    check(`${tag}: детали не пустые`, built.parts.every((p) => p.outline.length >= 3));
    // все контуры реза внутри листа
    const prepared = prepareModel(model.id, { params });
    for (const sheet of prepared.layout.sheets) {
      for (const item of sheet.items) {
        const cut = partForCut(item, prepared.config.kerf);
        for (const contour of [cut.outline, ...cut.holes]) {
          const b = bbox(contour);
          check(`${tag}: контур в листе`, b.minX >= -0.01 && b.minY >= -0.01 && b.maxX <= prepared.config.sheetW + 0.01 && b.maxY <= prepared.config.sheetH + 0.01, `${b.minX.toFixed(1)},${b.minY.toFixed(1)}–${b.maxX.toFixed(1)},${b.maxY.toFixed(1)}`);
          check(`${tag}: контур без самопересечений`, selfIntersections(contour, 1).length === 0);
        }
      }
    }
  }
}

// ── 3. Экспорт и обратный импорт SVG/DXF ──
{
  const model = getModel('casket');
  const prepared = prepareModel(model.id);
  const sheet = prepared.layout.sheets[0];
  const svg = sheetCutSvg(sheet, { kerf: 0.15, sheetW: 210, sheetH: 297 });
  check('svg: размеры листа', /width="210mm"/.test(svg) && /height="297mm"/.test(svg));
  const svgPaths = parseSvg(svg).paths;
  check('svg: контуры читаются', svgPaths.length > 0 && svgPaths.every((p) => p.pts.length >= 3));
  const dxf = sheetDxf(sheet, { kerf: 0.15, sheetW: 210, sheetH: 297 });
  const dxfPaths = parseDxf(dxf).paths;
  check('dxf: контуры читаются', dxfPaths.length === svgPaths.length, `${dxfPaths.length} vs ${svgPaths.length}`);
  check('dxf: только ASCII', /^[\x09\x0a\x0d\x20-\x7e]*$/.test(dxf));
  check('dxf: единицы мм', /INSUNITS\r?\n70\r?\n4/.test(dxf));

  // экспорт всех моделей: SVG и DXF должны читаться обратно
  for (const m of MODELS) {
    const pr = prepareModel(m.id);
    for (let si = 0; si < pr.layout.sheets.length; si++) {
      const sheet = pr.layout.sheets[si];
      const sv = parseSvg(sheetCutSvg(sheet, { kerf: 0.15, sheetW: 210, sheetH: 297 })).paths;
      const dx = parseDxf(sheetDxf(sheet, { kerf: 0.15, sheetW: 210, sheetH: 297 })).paths;
      check(`${m.id}/${si}: svg-экспорт`, sv.length > 0 && sv.every((p) => p.pts.length >= 3));
      check(`${m.id}/${si}: dxf-экспорт`, dx.length === sv.length, `${dx.length} vs ${sv.length}`);
    }
  }

  const e = modelExport(prepared);
  check('zip: файлы по листам', e.files.filter((f) => f.name.includes('-list-') && f.name.endsWith('.svg')).length === prepared.layout.sheets.length);
  check('zip: README', e.files.some((f) => f.name === 'README.txt'));
  const tmp = path.join(os.tmpdir(), 'raskroy-test.zip');
  fs.writeFileSync(tmp, e.zip);
  const unzip = spawnSync('unzip', ['-t', tmp], { encoding: 'utf8' });
  check('zip: архив целый', unzip.status === 0, String(unzip.stderr || unzip.stdout).slice(0, 200));
  fs.rmSync(tmp, { force: true });
}

// ── 4. Конвертер ──
{
  const sample = `<svg xmlns="http://www.w3.org/2000/svg" width="180mm" height="120mm" viewBox="0 0 180 120">
    <g transform="translate(10,10) rotate(0)"><rect x="0" y="0" width="80" height="50" rx="3"/><rect x="20" y="15" width="20" height="15"/></g>
    <rect x="100" y="20" width="40" height="80"/>
  </svg>`;
  const parsed = parseSvg(sample);
  check('svg-импорт: контуры', parsed.paths.length === 3, String(parsed.paths.length));
  const { parts } = contoursToParts(parsed.paths);
  check('svg-импорт: 2 детали', parts.length === 2, String(parts.length));
  check('svg-импорт: отверстие найдено', parts.some((p) => p.holes.length === 1));
  const prepared = prepareImport(parsed.paths, { kerf: 0.15 });
  check('svg-импорт: раскладка', prepared.layout && prepared.layout.sheets.length === 1 && prepared.layout.unplaced.length === 0);

  // разомкнутые линии складываются в квадрат
  const lines = `<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="60mm" viewBox="0 0 60 60">
    <line x1="10" y1="10" x2="50" y2="10"/><line x1="50" y1="10" x2="50" y2="50"/>
    <line x1="50" y1="50" x2="10" y2="50"/><line x1="10" y1="50" x2="10" y2="10"/>
  </svg>`;
  const joined = contoursToParts(parseSvg(lines).paths);
  check('svg-импорт: склейка линий', joined.parts.length === 1 && joined.parts[0].outline.length >= 4, String(joined.parts.length));

  // рамка листа удаляется
  const framed = `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
    <rect x="2" y="2" width="206" height="293" fill="none" stroke="#000"/>
    <rect x="20" y="20" width="60" height="40"/><rect x="100" y="20" width="60" height="40"/>
  </svg>`;
  const noFrame = contoursToParts(parseSvg(framed).paths, { removePageFrame: true });
  check('svg-импорт: рамка удалена', noFrame.parts.length === 2, String(noFrame.parts.length));

  // авто-масштаб
  const big = `<svg xmlns="http://www.w3.org/2000/svg" width="400mm" height="200mm" viewBox="0 0 400 200"><rect x="0" y="0" width="400" height="200"/></svg>`;
  const scaled = prepareImport(parseSvg(big).paths, { fit: 'auto' });
  check('svg-импорт: авто-масштаб', scaled.scale < 1 && scaled.parts.length === 1, String(scaled.scale));

  // DXF
  const dxf = `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n` +
    `0\nLWPOLYLINE\n8\n0\n90\n4\n70\n1\n10\n10\n20\n10\n10\n90\n20\n10\n10\n90\n20\n60\n10\n10\n20\n60\n` +
    `0\nENDSEC\n0\nEOF`;
  const d = parseDxf(dxf);
  check('dxf-импорт: один контур', d.paths.length === 1 && d.paths[0].closed);
  const dp = contoursToParts(d.paths);
  check('dxf-импорт: деталь', dp.parts.length === 1 && dp.parts[0].outline.length === 4);

  // экспорт конвертера
  const ip = prepareImport(parseSvg(sample).paths, { kerf: 0.15 });
  const ie = importExport(ip, { thickness: 3, kerf: 0.15, sheetW: 210, sheetH: 297, margin: 5 });
  check('конвертер: экспорт', ie.files.some((f) => f.name.endsWith('.dxf')) && ie.zip.length > 500);
}

// ── 5. ZIP вручную ──
{
  const z = makeZip([{ name: 'a.txt', text: 'привет' }, { name: 'b.bin', bytes: new Uint8Array([1, 2, 3]) }]);
  check('zip: сигнатура', z[0] === 0x50 && z[1] === 0x4b);
}

// ── 6. Форматы и пропорциональный масштаб ──
for (const [sheetW, sheetH, id] of [[148, 210, 'phone-stand'], [105, 148, 'phone-stand'], [148, 210, 'phone-stand'], [105, 148, 'phone-stand'], [74, 105, 'phone-stand']]) {
  const x = prepareModel(id, { ...DEFAULT_CONFIG, sheetW, sheetH, scaleMode: 'area' });
  const expected = Math.sqrt(((sheetW - 10) * (sheetH - 10)) / (200 * 287));
  if (Math.abs(x.scale - expected) > 0.01) bad(`scale ${id} ${sheetW}x${sheetH}`, `${x.scale} != ${expected}`);
  else ok(`scale ${id} ${sheetW}x${sheetH}`);
  if (!x.parts.length || !x.layout.sheets.length) bad(`scaled parts ${id}`, 'пустая раскладка');
  else ok(`scaled parts ${id}`);
}
const a5fit = prepareModel('phone-stand', { ...DEFAULT_CONFIG, sheetW: 148, sheetH: 210, scaleMode: 'fit' });
if (!(a5fit.scale > 0.5 && a5fit.scale <= 1)) bad('fit scale', a5fit.scale);
else ok('fit scale');

// ── 7. Гравировка и предпросмотр ──
{
  const g = new Uint8Array(64);
  g.fill(255);
  for (let y = 2; y < 6; y++) for (let x = 3; x < 5; x++) g[y * 8 + x] = 0;
  const e = imageToSegments(g, 8, 8, { widthMm: 40 });
  if (e.segments.length !== 4) bad('engrave segments', e.segments.length); else ok('engrave segments');
  const tea = prepareModel('tea-uyut');
  const eng = { ...e, x: 10, y: 10, sheet: 0 };
  const svg = sheetCutSvg(tea.layout.sheets[0], { kerf: 0.15, sheetW: 210, sheetH: 297, engraving: eng });
  if (!svg.includes('id="engrave"')) bad('engrave svg', 'нет слоя'); else ok('engrave svg');
  const dxf = sheetDxf(tea.layout.sheets[0], { kerf: 0.15, sheetW: 210, sheetH: 297, engraving: eng });
  if (!dxf.includes('ENGRAVE')) bad('engrave dxf', 'нет слоя'); else ok('engrave dxf');
  const ex = modelExport({ ...tea, engraving: eng });
  if (!ex.files.some((f) => f.name.endsWith('-engraving.svg'))) bad('engrave zip', 'нет файла'); else ok('engrave zip');
}
for (const id of ['tea-uyut', 'card-recipes', 'jewel-classic', 'feed-cottage', 'cal-classic', 'dollhouse-3']) {
  const m = getModel(id);
  if (!m.preview) bad(`preview ${id}`, 'нет preview'); else ok(`preview ${id}`);
}

// ── 8. Проверка сборки всех моделей ──
for (const m of MODELS) {
  const p = prepareModel(m.id);
  if (!p.assembly || !p.assembly.ok) bad(`assembly ${m.id}`, (p.assembly?.issues || ['нет отчёта']).join('; '));
  else ok(`assembly ${m.id}`);
}

console.log(`\n\nГотово: ${pass} проверок, ошибок ${fail}.`);
if (fail) {
  console.log('\nОшибки:');
  for (const f of failures) console.log('  • ' + f);
  process.exit(1);
}
