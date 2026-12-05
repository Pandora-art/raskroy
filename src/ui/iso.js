// Изометрический предпросмотр собранного изделия (схема, не для резки).
const C = Math.cos(Math.PI / 6);
const S = 0.5;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function makeProjector(W, D, H, maxW = 560, maxH = 420) {
  const pts = [];
  const p = (x, y, z) => [((x - y) * C), ((x + y) * S - z)];
  for (const x of [0, W]) for (const y of [0, D]) for (const z of [0, H]) pts.push(p(x, y, z));
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of pts) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  const pad = 24;
  const sc = Math.min((maxW - 2 * pad) / (maxX - minX || 1), (maxH - 2 * pad) / (maxY - minY || 1));
  const ox = (maxW - (maxX - minX) * sc) / 2 - minX * sc;
  const oy = (maxH - (maxY - minY) * sc) / 2 - minY * sc;
  return (x, y, z) => {
    const [a, b] = p(x, y, z);
    return [ox + a * sc, oy + b * sc];
  };
}
const ptsStr = (pts) => pts.map(([x, y]) => `${(Math.round(x * 10) / 10).toFixed(1)},${(Math.round(y * 10) / 10).toFixed(1)}`).join(' ');
const poly = (pts, fill, stroke = '#8c4a2b', sw = 1.4) => `<polygon points="${ptsStr(pts)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
const line = (a, b, stroke = '#8c4a2b', sw = 1.2, dash = '') => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="${stroke}" stroke-width="${sw}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;

function boxFaces(P, x0, y0, z0, W, D, H, palette = ['#eedcbd', '#f8ead0', '#d9c09b']) {
  const v = (x, y, z) => P(x0 + x, y0 + y, z0 + z);
  const out = [];
  out.push(poly([v(0, 0, 0), v(W, 0, 0), v(W, 0, H), v(0, 0, H)], palette[0])); // front
  out.push(poly([v(W, 0, 0), v(W, D, 0), v(W, D, H), v(W, 0, H)], palette[2])); // right
  out.push(poly([v(0, 0, H), v(W, 0, H), v(W, D, H), v(0, D, H)], palette[1])); // top
  return out;
}

function houseBody(P, W, D, H, roofH, color = '#eedcbd') {
  const els = [];
  els.push(...boxFaces(P, 0, 0, 0, W, D, H));
  const v = (x, y, z) => P(x, y, z);
  const e = 6;
  // фронтон передней стены
  els.push(poly([v(0, 0, H), v(W, 0, H), v(W / 2, 0, H + roofH)], color));
  // дверь и окна — на передней стене, до бокового ската
  els.push(poly([v(W * 0.42, 0, 0), v(W * 0.58, 0, 0), v(W * 0.58, 0, H * 0.30), v(W * 0.42, 0, H * 0.30)], '#9d6239', '#6d3c22', 1));
  for (const fx of [0.23]) {
    els.push(poly([v(W * (fx - 0.06), 0, H * 0.30), v(W * (fx + 0.06), 0, H * 0.30), v(W * (fx + 0.06), 0, H * 0.43), v(W * (fx - 0.06), 0, H * 0.43)], '#f6e2b0', '#6d3c22', 1));
  }
  // боковой скат крыши: от правого свеса к коньку
  els.push(poly([v(W, 0, H), v(W + e, 0, H), v(W + e, D / 2, H + roofH), v(W, D / 2, H + roofH)], '#cf9868'));
  els.push(poly([v(W, D, H), v(W + e, D, H), v(W + e, D / 2, H + roofH), v(W, D / 2, H + roofH)], '#b97a4f'));
  // конёк и передний свес
  els.push(line(v(-e, 0, H), v(W + e, 0, H), '#7a4226', 1.8));
  els.push(line(v(W + e, 0, H), v(W + e, D, H), '#7a4226', 1.4));
  els.push(line(v(W + e, D / 2, H + roofH), v(W / 2, D / 2, H + roofH), '#7a4226', 1.2, '4 3'));
  return els;
}

function calendarPreview(P, W, D, H, cube = 50) {
  const els = [];
  // основание
  els.push(...boxFaces(P, 0, 0, 0, W, 70, 12, ['#ead6b4', '#f8e7cc', '#d8c09a']));
  // стойки
  els.push(poly([P(20, 35, 12), P(28, 35, 12), P(28, 35, H), P(20, 35, H)], '#d8b184'));
  els.push(poly([P(W - 28, 35, 12), P(W - 20, 35, 12), P(W - 20, 35, H), P(W - 28, 35, H)], '#d8b184'));
  // кубики
  els.push(...boxFaces(P, W / 2 - cube - 8, 20, 38, cube, cube, cube, ['#f2d7a4', '#fff0d2', '#d8b67e']));
  els.push(...boxFaces(P, W / 2 + 8, 20, 38, cube, cube, cube, ['#f2d7a4', '#fff0d2', '#d8b67e']));
  return els;
}

function dollhousePreview(P, W, D, H, roofH) {
  const els = [];
  const floorH = H / 3;
  for (let i = 0; i < 3; i++) {
    const z = i * floorH;
    // задняя и боковые стены
    els.push(poly([P(0, D, z), P(W, D, z), P(W, D, z + floorH), P(0, D, z + floorH)], '#e7d2ae'));
    els.push(poly([P(0, 0, z), P(0, D, z), P(0, D, z + floorH), P(0, 0, z + floorH)], '#dfc7a1'));
    els.push(poly([P(W, 0, z), P(W, D, z), P(W, D, z + floorH), P(W, 0, z + floorH)], '#d3b58a'));
    // пол
    els.push(poly([P(0, 0, z), P(W, 0, z), P(W, D, z), P(0, D, z)], '#f3dfbd'));
    // передние стойки и балки открытого фасада
    els.push(poly([P(0, 0, z), P(5, 0, z), P(5, 0, z + floorH), P(0, 0, z + floorH)], '#c99a6c'));
    els.push(poly([P(W - 5, 0, z), P(W, 0, z), P(W, 0, z + floorH), P(W - 5, 0, z + floorH)], '#c99a6c'));
    els.push(poly([P(0, 0, z + floorH - 4), P(W, 0, z + floorH - 4), P(W, 0, z + floorH), P(0, 0, z + floorH)], '#c99a6c'));
    // мебель
    const fz = z + 1;
    els.push(poly([P(12, 26, fz), P(38, 26, fz), P(38, 54, fz), P(12, 54, fz)], '#b97a4f', '#7a4226', 1));
    els.push(poly([P(50, 30, fz), P(68, 30, fz), P(68, 48, fz), P(50, 48, fz)], '#c99a6c', '#7a4226', 1));
    els.push(poly([P(76, 38, fz), P(95, 38, fz), P(95, 48, fz), P(76, 48, fz)], '#b97a4f', '#7a4226', 1));
    if (i === 0) els.push(poly([P(W / 2 - 10, 0, z), P(W / 2 + 10, 0, z), P(W / 2 + 10, 0, z + 34), P(W / 2 - 10, 0, z + 34)], '#9d6239', '#6d3c22', 1));
    if (i < 2) {
      els.push(line(P(60, 60, z + floorH), P(100, 60, z + floorH), '#8a5a34', 1.6));
      els.push(line(P(60, 60, z + floorH), P(60, 60, z + floorH + 14), '#8a5a34', 1.4));
    }
  }
  // крыша: фронтон и правый скат
  els.push(poly([P(0, 0, H), P(W, 0, H), P(W / 2, 0, H + roofH)], '#eedcbd'));
  els.push(poly([P(W, 0, H), P(W + 6, 0, H), P(W + 6, D, H), P(W, D, H)], '#c78d5e'));
  els.push(line(P(0, 0, H), P(W, 0, H), '#7a4226', 1.9));
  els.push(line(P(W / 2, 0, H + roofH), P(W / 2, D, H + roofH), '#7a4226', 1.3, '4 3'));
  return els;
}
export function productPreviewSvg(p) {
  if (!p) return '';
  const kind = p.kind || 'box';
  const W = Math.max(20, Number(p.W) || 150);
  const D = Math.max(20, Number(p.D) || 100);
  const H = Math.max(20, Number(p.H) || (kind === 'dollhouse' ? 300 : 110));
  const roofH = Math.max(10, Number(p.roofH) || 45);
  const maxH = kind === 'dollhouse' ? 500 : 400;
  const P = makeProjector(W, D, H + (kind === 'house' || kind === 'dollhouse' ? roofH : 0), 600, maxH);
  let els = [];
  if (kind === 'house') els = houseBody(P, W, D, H, roofH);
  else if (kind === 'calendar') els = calendarPreview(P, W, D, H, p.cube || 50);
  else if (kind === 'dollhouse') els = dollhousePreview(P, W, D, H, roofH);
  else {
    els = boxFaces(P, 0, 0, 0, W, D, H);
    if (p.lid) els.push(poly([P(-4, -4, H), P(W + 4, -4, H), P(W + 4, D + 4, H), P(-4, D + 4, H)], '#d8b184', '#7d4a2e', 1.2));
    if (p.tray) els.push(poly([P(12, 12, H - 2), P(W - 12, 12, H - 2), P(W - 12, D - 12, H - 2), P(12, D - 12, H - 2)], '#c98e5e', '#7d4a2e', 1));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 ${maxH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(p.label || 'Готовое изделие')}">${els.join('')}</svg>`;
}
