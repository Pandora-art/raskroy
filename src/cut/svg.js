// SVG для лазера: только контуры реза, без рамок и подписей.
import { bbox, perimeter } from '../core/geom.js';
import { partForCut } from '../core/offset.js';
import { layoutParts } from './layout.js';

const f = (v) => (Math.round(v * 1000) / 1000).toString();

export function pathD(pts) {
  if (!pts || !pts.length) return '';
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += `L${f(pts[i][0])},${f(pts[i][1])}`;
  return d + 'Z';
}

/** Чистый файл реза одного листа (мм, 1:1). */
export function sheetCutSvg(sheet, { kerf = 0, sheetW = 210, sheetH = 297, title = '', engraving = null } = {}) {
  const paths = [];
  for (const item of sheet.items) {
    const cut = partForCut(item, kerf);
    paths.push(pathD(cut.outline));
    for (const h of cut.holes) paths.push(pathD(h));
  }
  const engrave = engraving && engraving.segments?.length
    ? `<g id="engrave" fill="none" stroke="#1e88e5" stroke-width="0.22" stroke-linecap="round">${engraving.segments.map(([x1, y1, x2, y2]) => `<line x1="${f(x1 + (engraving.x || 0))}" y1="${f(y1 + (engraving.y || 0))}" x2="${f(x2 + (engraving.x || 0))}" y2="${f(y2 + (engraving.y || 0))}"/>`).join('')}</g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(sheetW)}mm" height="${f(sheetH)}mm" viewBox="0 0 ${f(sheetW)} ${f(sheetH)}" version="1.1">
<title>${escapeXml(title || `Лист ${sheet.index + 1}`)}</title>
<desc>Раскрой: контуры реза в миллиметрах. Красный слой — рез, синий — гравировка.</desc>
<g id="cut" fill="none" stroke="#ff0000" stroke-width="0.1" stroke-linecap="round" stroke-linejoin="round" shape-rendering="geometricPrecision">
${paths.filter(Boolean).map((d) => `<path d="${d}"/>`).join('\n')}
</g>
${engrave}
</svg>`;
}

/** Предпросмотр листа с подписями (не для резки). */
export function sheetPreviewSvg(sheet, { sheetW = 210, sheetH = 297, margin = 5, labels = true, engraving = null } = {}) {
  const els = [];
  els.push(`<rect x="0" y="0" width="${sheetW}" height="${sheetH}" fill="#fffdf8"/>`);
  els.push(`<rect x="${margin}" y="${margin}" width="${sheetW - 2 * margin}" height="${sheetH - 2 * margin}" fill="none" stroke="#d8cbb8" stroke-width="0.25" stroke-dasharray="2 2"/>`);
  for (const it of sheet.items) {
    els.push(`<path d="${pathD(it.outline)}" fill="#f3e3c6" fill-opacity="0.72" stroke="#a63e1c" stroke-width="0.45" stroke-linejoin="round"/>`);
    for (const h of it.holes) els.push(`<path d="${pathD(h)}" fill="#fffdf8" stroke="#a63e1c" stroke-width="0.35"/>`);
    if (labels && it.w > 26 && it.h > 16) {
      const cx = it.x + it.w / 2;
      const cy = it.y + it.h / 2;
      const size = Math.max(3, Math.min(4.6, it.w / 16));
      const name = escapeXml(it.name.length > 30 ? it.name.slice(0, 29) + '…' : it.name);
      els.push(`<text x="${f(cx)}" y="${f(cy - size * 0.4)}" font-family="-apple-system, 'Segoe UI', Arial, sans-serif" font-size="${f(size)}" fill="#4a341f" text-anchor="middle">${name}</text>`);
      els.push(`<text x="${f(cx)}" y="${f(cy + size * 1.1)}" font-family="-apple-system, 'Segoe UI', Arial, sans-serif" font-size="${f(size * 0.8)}" fill="#8a6a48" text-anchor="middle">${f(it.w)} × ${f(it.h)} мм</text>`);
    }
  }
  if (engraving && engraving.segments?.length) {
    els.push(`<g id="engrave" fill="none" stroke="#1e88e5" stroke-width="0.35" opacity="0.9">${engraving.segments.map(([x1, y1, x2, y2]) => `<line x1="${f(x1 + (engraving.x || 0))}" y1="${f(y1 + (engraving.y || 0))}" x2="${f(x2 + (engraving.x || 0))}" y2="${f(y2 + (engraving.y || 0))}"/>`).join('')}</g>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${sheetW} ${sheetH}" preserveAspectRatio="xMidYMid meet">${els.join('\n')}</svg>`;
}

/** Компактная «картинка набора деталей» для карточки каталога. */
export function compactPreviewSvg(parts, { width = 240, height = 150, pad = 6 } = {}) {
  const L = layoutParts(parts, { sheetW: 900, sheetH: 900, margin: 2, gap: 2, kerf: 0, allowRotate: false });
  const items = L.items;
  if (!items.length) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"></svg>`;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const it of items) {
    minX = Math.min(minX, it.x);
    minY = Math.min(minY, it.y);
    maxX = Math.max(maxX, it.x + it.w);
    maxY = Math.max(maxY, it.y + it.h);
  }
  const sc = Math.min((width - 2 * pad) / (maxX - minX || 1), (height - 2 * pad) / (maxY - minY || 1));
  const ox = (width - (maxX - minX) * sc) / 2 - minX * sc;
  const oy = (height - (maxY - minY) * sc) / 2 - minY * sc;
  const els = [];
  for (const it of items) {
    const tr = (pts) => pts.map(([x, y]) => [ox + x * sc, oy + y * sc]);
    els.push(`<path d="${pathD(tr(it.outline))}" fill="#f5e6cc" fill-opacity="0.85" stroke="#b34a24" stroke-width="0.9" stroke-linejoin="round"/>`);
    for (const h of it.holes) els.push(`<path d="${pathD(tr(h))}" fill="#fffdf8" stroke="#b34a24" stroke-width="0.7"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">${els.join('')}</svg>`;
}

function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
