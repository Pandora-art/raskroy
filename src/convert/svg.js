// Импорт SVG: пути, фигуры, группы с transform, единицы и viewBox → контуры в миллиметрах (Y вниз).
const MM = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6, px: 25.4 / 96, '': 1 };

function parseNumber(s) {
  const v = Number(String(s).trim());
  return Number.isFinite(v) ? v : 0;
}

export function parseLength(value, forceUnit) {
  if (value == null || value === '') return null;
  const s = String(value).trim();
  const m = /^(-?[\d.]+(?:e[-+]?\d+)?)\s*([a-z%]*)$/i.exec(s);
  if (!m) return null;
  const num = Number(m[1]);
  let unit = (m[2] || '').toLowerCase();
  if (forceUnit && forceUnit !== 'auto' && MM[forceUnit] !== undefined) unit = forceUnit;
  if (unit === '%') return null;
  return num * (MM[unit] ?? 1);
}

function parseAttrs(text) {
  const out = {};
  const re = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;
  let m;
  while ((m = re.exec(text))) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? '';
  return out;
}

function matMul(A, B) {
  return [
    A[0] * B[0] + A[2] * B[1],
    A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3],
    A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4],
    A[1] * B[4] + A[3] * B[5] + A[5],
  ];
}

function applyM(m, p) {
  return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
}

export function parseTransform(text) {
  let m = [1, 0, 0, 1, 0, 0];
  if (!text) return m;
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let match;
  while ((match = re.exec(text))) {
    const args = match[2].split(/[\s,]+/).map(Number).filter((v) => Number.isFinite(v));
    let t = [1, 0, 0, 1, 0, 0];
    if (match[1] === 'matrix' && args.length >= 6) t = args.slice(0, 6);
    else if (match[1] === 'translate') t = [1, 0, 0, 1, args[0] || 0, args[1] || 0];
    else if (match[1] === 'scale') t = [args[0] ?? 1, 0, 0, args[1] ?? args[0] ?? 1, 0, 0];
    else if (match[1] === 'rotate') {
      const a = ((args[0] || 0) * Math.PI) / 180;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const rot = [c, s, -s, c, 0, 0];
      if (args.length >= 3) {
        const cx = args[1];
        const cy = args[2];
        t = matMul(matMul([1, 0, 0, 1, cx, cy], rot), [1, 0, 0, 1, -cx, -cy]);
      } else t = rot;
    } else if (match[1] === 'skewX') t = [1, 0, Math.tan(((args[0] || 0) * Math.PI) / 180), 1, 0, 0];
    else if (match[1] === 'skewY') t = [1, Math.tan(((args[0] || 0) * Math.PI) / 180), 0, 1, 0, 0];
    m = matMul(m, t);
  }
  return m;
}

/** Разбор d в массив контуров [{pts, closed}] (в единицах SVG). */
export function parsePathData(d) {
  const tokens = String(d).match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  const out = [];
  let i = 0;
  let cmd = '';
  let cur = [0, 0];
  let start = [0, 0];
  let prevCtrl = null;
  let prevQCtrl = null;
  let pts = [];
  let closed = false;
  const push = (p) => {
    if (!pts.length || Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]) > 1e-7) pts.push(p);
  };
  const flush = () => {
    if (pts.length >= 2) out.push({ pts: pts.slice(), closed });
    pts = [];
    closed = false;
  };
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) {
      cmd = tokens[i++];
      if (cmd === 'Z' || cmd === 'z') {
        closed = true;
        flush();
        cur = [start[0], start[1]];
        prevCtrl = prevQCtrl = null;
        continue;
      }
    }
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    if (C === 'M') {
      const x = num();
      const y = num();
      flush();
      cur = rel ? [cur[0] + x, cur[1] + y] : [x, y];
      start = [cur[0], cur[1]];
      push(cur);
      cmd = rel ? 'l' : 'L';
      prevCtrl = prevQCtrl = null;
    } else if (C === 'L') {
      const x = num();
      const y = num();
      cur = rel ? [cur[0] + x, cur[1] + y] : [x, y];
      push(cur);
      prevCtrl = prevQCtrl = null;
    } else if (C === 'H') {
      const x = num();
      cur = [rel ? cur[0] + x : x, cur[1]];
      push(cur);
      prevCtrl = prevQCtrl = null;
    } else if (C === 'V') {
      const y = num();
      cur = [cur[0], rel ? cur[1] + y : y];
      push(cur);
      prevCtrl = prevQCtrl = null;
    } else if (C === 'C') {
      const c1 = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      const c2 = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      const p = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      for (let k = 1; k <= 18; k++) {
        const t = k / 18;
        const mt = 1 - t;
        pts.push([
          mt ** 3 * cur[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t ** 3 * p[0],
          mt ** 3 * cur[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t ** 3 * p[1],
        ]);
      }
      prevCtrl = c2;
      prevQCtrl = null;
      cur = p;
    } else if (C === 'S') {
      const c2 = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      const p = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      const c1 = prevCtrl ? [2 * cur[0] - prevCtrl[0], 2 * cur[1] - prevCtrl[1]] : [cur[0], cur[1]];
      for (let k = 1; k <= 18; k++) {
        const t = k / 18;
        const mt = 1 - t;
        pts.push([
          mt ** 3 * cur[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t ** 3 * p[0],
          mt ** 3 * cur[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t ** 3 * p[1],
        ]);
      }
      prevCtrl = c2;
      prevQCtrl = null;
      cur = p;
    } else if (C === 'Q') {
      const c = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      const p = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      for (let k = 1; k <= 14; k++) {
        const t = k / 14;
        const mt = 1 - t;
        pts.push([mt * mt * cur[0] + 2 * mt * t * c[0] + t * t * p[0], mt * mt * cur[1] + 2 * mt * t * c[1] + t * t * p[1]]);
      }
      prevQCtrl = c;
      prevCtrl = null;
      cur = p;
    } else if (C === 'T') {
      const p = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      const c = prevQCtrl ? [2 * cur[0] - prevQCtrl[0], 2 * cur[1] - prevQCtrl[1]] : [cur[0], cur[1]];
      for (let k = 1; k <= 14; k++) {
        const t = k / 14;
        const mt = 1 - t;
        pts.push([mt * mt * cur[0] + 2 * mt * t * c[0] + t * t * p[0], mt * mt * cur[1] + 2 * mt * t * c[1] + t * t * p[1]]);
      }
      prevQCtrl = c;
      prevCtrl = null;
      cur = p;
    } else if (C === 'A') {
      const rx = Math.abs(num());
      const ry = Math.abs(num());
      const rot = num();
      const large = num() ? 1 : 0;
      const sweep = num() ? 1 : 0;
      const p = rel ? [cur[0] + num(), cur[1] + num()] : [num(), num()];
      const arc = arcPoints(cur, p, rx, ry, rot, large, sweep);
      for (const q of arc) pts.push(q);
      cur = p;
      prevCtrl = prevQCtrl = null;
    } else {
      i++;
    }
    if (pts.length === 1) {
      // команда MOVETO с несколькими парами: продолжение L
    }
  }
  flush();
  return out;
}

/** SVG-дуга (endpoint) → точки. */
export function arcPoints(p0, p1, rx, ry, phiDeg, largeArc, sweep) {
  if (rx < 1e-9 || ry < 1e-9) return [p1];
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (p0[0] - p1[0]) / 2;
  const dy = (p0[1] - p1[1]) / 2;
  const x1 = cos * dx + sin * dy;
  const y1 = -sin * dx + cos * dy;
  let rxs = rx * rx;
  let rys = ry * ry;
  const lambda = (x1 * x1) / rxs + (y1 * y1) / rys;
  if (lambda > 1) {
    const s = Math.sqrt(lambda);
    rx *= s;
    ry *= s;
    rxs = rx * rx;
    rys = ry * ry;
  }
  const sign = largeArc === sweep ? -1 : 1;
  const num1 = rxs * rys - rxs * y1 * y1 - rys * x1 * x1;
  const den = rxs * y1 * y1 + rys * x1 * x1;
  const coef = sign * Math.sqrt(Math.max(0, num1 / den));
  const cx1 = (coef * rx * y1) / ry;
  const cy1 = (-coef * ry * x1) / rx;
  const cx = cos * cx1 - sin * cy1 + (p0[0] + p1[0]) / 2;
  const cy = sin * cx1 + cos * cy1 + (p0[1] + p1[1]) / 2;
  const ang = (ux, uy, vx, vy) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1;
    let a = Math.acos(Math.max(-1, Math.min(1, dot / len)));
    if (ux * vy - uy * vx < 0) a = -a;
    return a;
  };
  const theta1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry);
  let dTheta = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
  if (!sweep && dTheta > 0) dTheta -= Math.PI * 2;
  if (sweep && dTheta < 0) dTheta += Math.PI * 2;
  const steps = Math.max(4, Math.ceil(Math.abs(dTheta) / (Math.PI / 18)));
  const out = [];
  for (let i = 1; i <= steps; i++) {
    const t = theta1 + (dTheta * i) / steps;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    out.push([cx + cos * x - sin * y, cy + sin * x + cos * y]);
  }
  return out;
}

function shapePolylines(name, a) {
  const out = [];
  const num = (k, d = 0) => (a[k] === undefined ? d : parseNumber(a[k]));
  if (name === 'path') {
    out.push(...parsePathData(a.d || ''));
  } else if (name === 'rect') {
    const x = num('x');
    const y = num('y');
    const w = num('width');
    const h = num('height');
    if (w > 0 && h > 0) out.push({ pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], closed: true });
  } else if (name === 'circle') {
    const cx = num('cx');
    const cy = num('cy');
    const r = num('r');
    if (r > 0) out.push({ pts: ellipsePts(cx, cy, r, r), closed: true });
  } else if (name === 'ellipse') {
    const cx = num('cx');
    const cy = num('cy');
    const rx = num('rx');
    const ry = num('ry');
    if (rx > 0 && ry > 0) out.push({ pts: ellipsePts(cx, cy, rx, ry), closed: true });
  } else if (name === 'line') {
    out.push({ pts: [[num('x1'), num('y1')], [num('x2'), num('y2')]], closed: false });
  } else if (name === 'polyline' || name === 'polygon') {
    const pts = String(a.points || '')
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    const arr = [];
    for (let i = 0; i + 1 < pts.length; i += 2) arr.push([pts[i], pts[i + 1]]);
    if (arr.length >= 2) out.push({ pts: arr, closed: name === 'polygon' });
  }
  return out;
}

function ellipsePts(cx, cy, rx, ry, seg = 64) {
  const out = [];
  for (let i = 0; i < seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    out.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
  }
  return out;
}

/**
 * Разбирает SVG и возвращает контуры в мм.
 * @returns {{paths: Array<{pts:number[][],closed:boolean}>, widthMm:number|null, heightMm:number|null, warnings: string[], stats: object}}
 */
export function parseSvg(text, { unit = 'auto' } = {}) {
  const warnings = [];
  const paths = [];
  const skipTags = new Set(['defs', 'clippath', 'mask', 'pattern', 'marker', 'symbol', 'style', 'metadata', 'title', 'desc', 'text', 'tspan']);
  const stack = [];
  let root = null;
  let skip = 0;
  let transform = [1, 0, 0, 1, 0, 0];
  const tagRe = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([a-zA-Z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  let m;
  let first = true;
  while ((m = tagRe.exec(text))) {
    if (!m[2]) continue;
    const closing = m[1] === '/';
    const name = m[2].toLowerCase();
    const attrs = closing ? {} : parseAttrs(m[3] || '');
    const selfClose = m[4] === '/';
    if (closing) {
      const prev = stack.pop();
      if (prev) transform = prev.parent;
      if (prev && skipTags.has(prev.name)) skip = Math.max(0, skip - 1);
      continue;
    }
    const parent = transform;
    const local = parseTransform(attrs.transform);
    transform = matMul(parent, local);
    if (name === 'svg' && first) {
      first = false;
      const vb = attrs.viewbox ? attrs.viewbox.trim().split(/[\s,]+/).map(Number) : null;
      const w = parseLength(attrs.width, unit);
      const h = parseLength(attrs.height, unit);
      let s = 1;
      let ox = 0;
      let oy = 0;
      if (vb && vb.length === 4) {
        ox = vb[0];
        oy = vb[1];
        if (w && vb[2] > 0) s = w / vb[2];
        else if (h && vb[3] > 0) s = h / vb[3];
      } else if (w && unit !== 'auto') {
        s = 1;
      }
      root = { s, ox, oy, w, h, vb };
      if (!vb && !w) warnings.push('В SVG нет width и viewBox — считаю единицы миллиметрами.');
    }
    const isSkipped = skip > 0 || skipTags.has(name);
    if (!isSkipped) {
      const shapes = shapePolylines(name, attrs);
      const docW = root?.vb ? root.vb[2] : root?.w || 0;
      const docH = root?.vb ? root.vb[3] : root?.h || 0;
      const frameShape = name === 'rect' && String(attrs.fill || '').toLowerCase() === 'none' && docW > 0 && docH > 0 &&
        Number(attrs.width) >= docW * 0.9 && Number(attrs.height) >= docH * 0.9;
      for (const sh of shapes) {
        const pts = sh.pts.map((p) => {
          const q = applyM(transform, p);
          return [(q[0] - (root?.ox || 0)) * (root?.s || 1), (q[1] - (root?.oy || 0)) * (root?.s || 1)];
        });
        if (pts.length >= 2) paths.push({ pts, closed: sh.closed, source: name, frame: frameShape });
      }
      if (name === 'use') warnings.push('Тег <use> не поддерживается — вставьте содержимое символа в документ.');
    }
    if (name === 'svg') first = false;
    if (!selfClose) {
      stack.push({ name, parent });
      if (skipTags.has(name)) skip++;
    }
  }
  if (!paths.length) warnings.push('В файле не найдено контуров (path, rect, circle, polyline…).');
  return { paths, warnings, root };
}
