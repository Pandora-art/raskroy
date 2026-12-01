#!/usr/bin/env node
// Быстрый предпросмотр раскладки модели: SVG + PNG в .cache/preview/.
//   node tools/dev-preview.mjs <id> [--param=key=value] [--thickness=3] [--kerf=0.15] [--scale=2.2]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './pack-common.mjs';

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--')) || 'box';
const get = (k, d) => {
  const a = args.find((x) => x.startsWith(`--${k}=`));
  return a ? a.slice(k.length + 3) : d;
};
const params = {};
for (const a of args) {
  const m = /^--param=([^=]+)=(.+)$/.exec(a);
  if (m) params[m[1]] = Number(m[2]);
}
const thickness = Number(get('thickness', 3));
const kerf = Number(get('kerf', 0.15));
const fit = Number(get('fit', 0.15));
const scale = Number(get('scale', 2.2));

const { MODELS } = await import('../src/models/index.js');
const { layoutParts } = await import('../src/cut/layout.js');
const model = MODELS.find((m) => m.id === id);
if (!model) {
  console.error('Нет модели', id, '— есть:', MODELS.map((m) => m.id).join(', '));
  process.exit(1);
}
const p = Object.fromEntries(model.params.map((x) => [x.id, x.default]));
Object.assign(p, params);
const built = model.build({ t: thickness, fit, kerf, p });
const L = layoutParts(built.parts, { kerf });
const pad = 8;
const W = L.sheetW;
const H = L.sheetH * L.sheets.length + pad * (L.sheets.length + 1);
const partsSvg = [];
L.sheets.forEach((sheet, si) => {
  const oy = pad + si * (H + pad) / L.sheets.length;
  partsSvg.push(`<rect x="0" y="${oy}" width="${W}" height="${H}" fill="#fff" stroke="#bbb" stroke-width="0.3"/>`);
  for (const it of sheet.items) {
    const d = (pts) => 'M' + pts.map((q) => `${(q[0]).toFixed(2)},${(q[1] + oy).toFixed(2)}`).join('L') + 'Z';
    partsSvg.push(`<path d="${d(it.outline)}" fill="#f6e7cf" fill-opacity="0.55" stroke="#b3401f" stroke-width="0.35"/>`);
    for (const h of it.holes) partsSvg.push(`<path d="${d(h)}" fill="#fff" stroke="#b3401f" stroke-width="0.3"/>`);
    const cx = it.x + it.w / 2;
    const cy = it.y + oy + it.h / 2;
    const nm = it.name.length > 28 ? it.name.slice(0, 27) + '…' : it.name;
    partsSvg.push(`<text x="${cx}" y="${cy - 2}" font-family="Helvetica" font-size="3.6" fill="#3a2a1a" text-anchor="middle">${nm}</text>`);
    partsSvg.push(`<text x="${cx}" y="${cy + 2.4}" font-family="Helvetica" font-size="3" fill="#7a5a3a" text-anchor="middle">${it.w.toFixed(0)} × ${it.h.toFixed(0)} мм</text>`);
  }
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/>${partsSvg.join('')}</svg>`;
const dir = path.join(ROOT, '.cache/preview');
fs.mkdirSync(dir, { recursive: true });
const svgFile = path.join(dir, `${id}.svg`);
const pngFile = path.join(dir, `${id}.png`);
fs.writeFileSync(svgFile, svg);
const px = Math.round(W * scale);
execFileSync('python3', [path.join(ROOT, 'tools/svg2png.py'), svgFile, pngFile, String(px)], { stdio: 'pipe' });
console.log(JSON.stringify({ id, parts: built.parts.length, sheets: L.sheets.length, stats: L.stats, png: pngFile, svg: svgFile }, null, 2));
