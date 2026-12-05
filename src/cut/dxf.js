// DXF R12 (AC1009) с полилиниями в миллиметрах. Понимают LightBurn, RDWorks, AutoCAD, Inkscape.
import { partForCut } from '../core/offset.js';

const n = (v) => (Math.round(v * 1000) / 1000).toFixed(3);

function polyline(pts, layer = 'CUT', sheetH = 297) {
  const lines = ['0', 'POLYLINE', '8', layer, '66', '1', '70', '1'];
  for (const [x, y] of pts) {
    lines.push('0', 'VERTEX', '8', layer, '10', n(x), '20', n(sheetH - y), '30', '0.0');
  }
  lines.push('0', 'SEQEND', '8', layer);
  return lines;
}

/** Файл реза одного листа. Y перевёрнут в привычную для CAD ось «вверх». */
export function sheetDxf(sheet, { kerf = 0, sheetW = 210, sheetH = 297, title = '', engraving = null } = {}) {
  const L = [];
  const pair = (code, value) => L.push(String(code), String(value));
  pair(999, `RASKROY ${String(title || 'list ' + (sheet.index + 1)).replace(/[^\x20-\x7E]/g, ' ') }`);
  pair(0, 'SECTION'); pair(2, 'HEADER');
  pair(9, '$ACADVER'); pair(1, 'AC1009');
  pair(9, '$INSUNITS'); pair(70, 4);
  pair(9, '$MEASUREMENT'); pair(70, 1);
  pair(9, '$EXTMIN'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
  pair(9, '$EXTMAX'); pair(10, n(sheetW)); pair(20, n(sheetH)); pair(30, '0.0');
  pair(0, 'ENDSEC');
  pair(0, 'SECTION'); pair(2, 'TABLES');
  pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, engraving && engraving.segments?.length ? 2 : 1);
  pair(0, 'LAYER'); pair(2, 'CUT'); pair(70, 0); pair(62, 1); pair(6, 'CONTINUOUS');
  if (engraving && engraving.segments?.length) { pair(0, 'LAYER'); pair(2, 'ENGRAVE'); pair(70, 0); pair(62, 5); pair(6, 'CONTINUOUS'); }
  pair(0, 'ENDTAB');
  pair(0, 'ENDSEC');
  pair(0, 'SECTION'); pair(2, 'ENTITIES');
  for (const item of sheet.items) {
    const cut = partForCut(item, kerf);
    for (const pts of [cut.outline, ...cut.holes]) {
      if (!pts || pts.length < 3) continue;
      L.push(...polyline(pts, 'CUT', sheetH));
    }
  }
  if (engraving && engraving.segments?.length) {
    const ox = Number(engraving.x) || 0;
    const oy = Number(engraving.y) || 0;
    for (const [x1, y1, x2, y2] of engraving.segments) {
      pair(0, 'LINE'); pair(8, 'ENGRAVE');
      pair(10, n(x1 + ox)); pair(20, n(sheetH - (y1 + oy))); pair(30, '0.0');
      pair(11, n(x2 + ox)); pair(21, n(sheetH - (y2 + oy))); pair(31, '0.0');
    }
  }
  pair(0, 'ENDSEC'); pair(0, 'EOF');
  return L.join('\r\n') + '\r\n';
}
