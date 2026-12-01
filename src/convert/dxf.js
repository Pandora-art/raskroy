// Импорт DXF: LINE, LWPOLYLINE, POLYLINE, CIRCLE, ARC, ELLIPSE, SPLINE. Результат — мм, Y вниз.

const UNIT_MM = { 0: 1, 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000, 8: 0.0254, 9: 0.001, 10: 914.4, 14: 100 };

function bulgeArc(p0, p1, bulge, seg = 24) {
  if (Math.abs(bulge) < 1e-9) return [p1];
  const theta = 4 * Math.atan(bulge);
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const chord = Math.hypot(dx, dy);
  if (chord < 1e-9) return [p1];
  const r = chord / (2 * Math.sin(Math.abs(theta) / 2));
  const mx = (p0[0] + p1[0]) / 2;
  const my = (p0[1] + p1[1]) / 2;
  const h = Math.sqrt(Math.max(0, r * r - (chord / 2) ** 2));
  const ux = -dy / chord;
  const uy = dx / chord;
  const sign = bulge > 0 ? -1 : 1;
  const cx = mx + ux * h * sign * (Math.abs(theta) > Math.PI ? -1 : 1);
  const cy = my + uy * h * sign * (Math.abs(theta) > Math.PI ? -1 : 1);
  const a0 = Math.atan2(p0[1] - cy, p0[0] - cx);
  const steps = Math.max(3, Math.ceil((Math.abs(theta) / (Math.PI / 18))));
  const out = [];
  for (let i = 1; i <= steps; i++) {
    const a = a0 + (theta * i) / steps;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

function bspline(cps, degree = 3, knots = null) {
  if (cps.length < 2) return cps;
  const n = cps.length - 1;
  const p = Math.min(degree, n);
  if (!knots || knots.length !== cps.length + p + 1) {
    knots = [];
    for (let i = 0; i < cps.length + p + 1; i++) knots.push(i < p + 1 ? 0 : i > n ? 1 : (i - p) / (n - p + 1));
  }
  const out = [];
  const samples = Math.max(16, cps.length * 8);
  for (let s = 0; s <= samples; s++) {
    const u = (knots[p] || 0) + ((knots[n + 1] ?? 1) - (knots[p] || 0)) * (s / samples);
    const k = (() => {
      let i = p;
      while (i < n && u >= (knots[i + 1] ?? 1)) i++;
      return Math.min(i, n);
    })();
    const d = [];
    for (let j = 0; j <= p; j++) d.push(cps[Math.max(0, Math.min(n, k - p + j))]);
    for (let r = 1; r <= p; r++) {
      for (let j = p; j >= r; j--) {
        const i = k - p + j;
        const den = (knots[i + p - r + 1] ?? 0) - (knots[i] ?? 0);
        const a = den > 1e-12 ? (u - (knots[i] ?? 0)) / den : 0;
        d[j] = [(1 - a) * d[j - 1][0] + a * d[j][0], (1 - a) * d[j - 1][1] + a * d[j][1]];
      }
    }
    out.push(d[p]);
  }
  return out;
}

export function parseDxf(text) {
  const warnings = [];
  const raw = String(text).replace(/\r/g, '').split('\n');
  const pairs = [];
  for (let i = 0; i + 1 < raw.length; i += 2) pairs.push({ code: raw[i].trim(), value: raw[i + 1] });
  let insUnits = 4;
  for (let i = 0; i < pairs.length - 2; i++) {
    if (pairs[i].value === '$INSUNITS' && pairs[i + 1].code === '70') insUnits = Number(pairs[i + 2]?.value) || 0;
  }
  const unit = UNIT_MM[insUnits] ?? 1;
  if (!(insUnits in UNIT_MM)) warnings.push(`Неизвестные единицы DXF ($$INSUNITS=${insUnits}) — считаю миллиметрами.`);

  const groups = [];
  for (let i = 0; i < pairs.length; i++) {
    if (pairs[i].code === '0') {
      const type = pairs[i].value.trim().toUpperCase();
      const g = { type, values: {} };
      let j = i + 1;
      while (j < pairs.length && pairs[j].code !== '0') {
        const code = pairs[j].code;
        if (!g.values[code]) g.values[code] = [];
        g.values[code].push(pairs[j].value);
        j++;
      }
      if (['LWPOLYLINE', 'POLYLINE', 'VERTEX', 'SEQEND', 'LINE', 'CIRCLE', 'ARC', 'ELLIPSE', 'SPLINE', 'INSERT'].includes(type)) groups.push(g);
      i = j - 1;
    }
  }

  const paths = [];
  const val = (g, code, idx = 0) => Number(g.values[code]?.[idx] ?? 0);
  const nums = (g, code) => (g.values[code] || []).map(Number);

  for (let gi = 0; gi < groups.length; gi++) {
    const g = groups[gi];
    if (g.type === 'LINE') {
      paths.push({ pts: [[val(g, '10'), val(g, '20')], [val(g, '11'), val(g, '21')]], closed: false });
    } else if (g.type === 'CIRCLE') {
      const cx = val(g, '10');
      const cy = val(g, '20');
      const r = val(g, '40');
      if (r > 0) paths.push({ pts: circle(cx, cy, r), closed: true });
    } else if (g.type === 'ARC') {
      const cx = val(g, '10');
      const cy = val(g, '20');
      const r = val(g, '40');
      let a0 = (val(g, '50') * Math.PI) / 180;
      let a1 = (val(g, '51') * Math.PI) / 180;
      if (a1 <= a0) a1 += Math.PI * 2;
      const pts = [];
      const steps = Math.max(4, Math.ceil(((a1 - a0) / (Math.PI / 18))));
      for (let i = 0; i <= steps; i++) pts.push([cx + r * Math.cos(a0 + ((a1 - a0) * i) / steps), cy + r * Math.sin(a0 + ((a1 - a0) * i) / steps)]);
      paths.push({ pts, closed: false });
    } else if (g.type === 'LWPOLYLINE') {
      const xs = nums(g, '10');
      const ys = nums(g, '20');
      const bulges = nums(g, '42');
      const flags = val(g, '70');
      const pts = [];
      for (let i = 0; i < xs.length; i++) {
        pts.push([xs[i], ys[i]]);
        if (i < xs.length - 1 || (flags & 1)) {
          const b = bulges[i] || 0;
          if (b) {
            const next = i < xs.length - 1 ? [xs[i + 1], ys[i + 1]] : [xs[0], ys[0]];
            const arc = bulgeArc([xs[i], ys[i]], next, b);
            for (let k = 0; k < arc.length - 1; k++) pts.push(arc[k]);
          }
        }
      }
      paths.push({ pts, closed: !!(flags & 1) });
    } else if (g.type === 'POLYLINE') {
      const flags = val(g, '70');
      const pts = [];
      let j = gi + 1;
      const verts = [];
      while (j < groups.length && groups[j].type === 'VERTEX') {
        const v = groups[j];
        verts.push({ p: [val(v, '10'), val(v, '20')], b: val(v, '42') });
        j++;
      }
      for (let i = 0; i < verts.length; i++) {
        pts.push(verts[i].p);
        const b = verts[i].b;
        if (b) {
          const next = i < verts.length - 1 ? verts[i + 1].p : verts[0].p;
          const arc = bulgeArc(verts[i].p, next, b);
          for (let k = 0; k < arc.length - 1; k++) pts.push(arc[k]);
        }
      }
      if (pts.length) paths.push({ pts, closed: !!(flags & 1) });
      gi = j;
    } else if (g.type === 'ELLIPSE') {
      const c = [val(g, '10'), val(g, '20')];
      const major = [val(g, '11'), val(g, '21')];
      const ratio = val(g, '40');
      const a0 = val(g, '41');
      const a1 = val(g, '42') || Math.PI * 2;
      const rx = Math.hypot(major[0], major[1]);
      const ry = rx * ratio;
      const rot = Math.atan2(major[1], major[0]);
      const pts = [];
      const steps = Math.max(8, Math.ceil(((a1 - a0) / (Math.PI / 18))));
      for (let i = 0; i <= steps; i++) {
        const a = a0 + ((a1 - a0) * i) / steps;
        const x = rx * Math.cos(a);
        const y = ry * Math.sin(a);
        pts.push([c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot)]);
      }
      paths.push({ pts, closed: Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6 });
    } else if (g.type === 'SPLINE') {
      const xs = nums(g, '10');
      const ys = nums(g, '20');
      const knots = nums(g, '40');
      const cps = xs.map((x, i) => [x, ys[i] ?? 0]);
      if (cps.length >= 2) {
        const degree = Math.max(1, Math.min(3, Math.round(val(g, '71')) || 3));
        const pts = bspline(cps, degree, knots.length ? knots : null);
        paths.push({ pts, closed: false });
        warnings.push('SPLINE импортирован приближённо — проверьте форму.');
      }
    } else if (g.type === 'INSERT') {
      warnings.push('Вставки блоков (INSERT) не поддерживаются — разложите блок в DXF.');
    }
  }

  const out = paths.map((p) => ({
    pts: p.pts.map(([x, y]) => [x * unit, -y * unit]),
    closed: p.closed,
  }));
  return { paths: out, unit, warnings, insUnits };
}

function circle(cx, cy, r, seg = 72) {
  const out = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}
