// Растровое изображение → векторная штриховка для гравировки.
// Каждая строка пикселей превращается в горизонтальные отрезки; SVG/DXF — отдельный слой ENGRAVE.
const n = (v) => (Math.round(v * 1000) / 1000).toString();

export function imageToSegments(gray, w, h, { widthMm = 80, threshold = 128, invert = false, step = 1 } = {}) {
  const scale = widthMm / Math.max(1, w);
  const segments = [];
  const st = Math.max(1, Math.round(step));
  for (let y = 0; y < h; y += st) {
    let start = -1;
    for (let x = 0; x <= w; x++) {
      const dark = x < w && ((gray[y * w + x] < threshold) !== !!invert);
      if (dark && start < 0) start = x;
      if (!dark && start >= 0) {
        segments.push([start * scale, y * scale, x * scale, y * scale]);
        start = -1;
      }
    }
  }
  return { segments, width: widthMm, height: h * scale };
}

export function engravingSvg(segments, width, height, { color = '#1e88e5', stroke = 0.22 } = {}) {
  const lines = segments.map(([x1, y1, x2, y2]) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(width)}mm" height="${n(height)}mm" viewBox="0 0 ${n(width)} ${n(height)}" version="1.1"><g id="engrave" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round">${lines}</g></svg>`;
}

export function engravingDxf(segments, sheetH, layer = 'ENGRAVE') {
  const L = [];
  const pair = (c, v) => L.push(String(c), String(v));
  pair(0, 'SECTION'); pair(2, 'TABLES');
  pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, 1);
  pair(0, 'LAYER'); pair(2, layer); pair(70, 0); pair(62, 5); pair(6, 'CONTINUOUS');
  pair(0, 'ENDTAB'); pair(0, 'ENDSEC');
  pair(0, 'SECTION'); pair(2, 'ENTITIES');
  for (const [x1, y1, x2, y2] of segments) {
    pair(0, 'LINE'); pair(8, layer);
    pair(10, n(x1)); pair(20, n(sheetH - y1)); pair(30, '0.0');
    pair(11, n(x2)); pair(21, n(sheetH - y2)); pair(31, '0.0');
  }
  pair(0, 'ENDSEC'); pair(0, 'EOF');
  return L.join('\r\n') + '\r\n';
}
