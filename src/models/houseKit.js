// Домики, кормушки и чайные домики: коробка + двускатная крыша.
import { boxKit, lidKit } from './box.js';
import { plate, makePart } from '../core/edges.js';
import { circlePts } from '../core/geom.js';
import { slotRect } from '../core/offset.js';

export function houseKit({ W, D, H, t = 3, fit = 0.15, roofH = 45, eave = 6, windows = true, door = true, frontOpen = false, perch = false, hanger = false, chimney = false, dividers = 0 }) {
  const kit = boxKit({ W, D, H, t, fit, dividers });
  const front = kit.parts.find((p) => p.id === 'front');
  if (front) {
    if (windows) {
      front.holes.push(circlePts(W * 0.3, H * 0.62, Math.min(12, W * 0.09), 32));
      front.holes.push(circlePts(W * 0.7, H * 0.62, Math.min(12, W * 0.09), 32));
    }
    if (door) front.holes.push(slotRect({ cx: W * 0.5, cy: H - 16, w: Math.min(34, W * 0.3), h: 30 }));
    if (frontOpen) front.holes.push(circlePts(W * 0.5, H * 0.55, Math.min(30, W * 0.28), 40));
  }
  const e = eave;
  const slope = Math.hypot(W / 2 + e, roofH) + 2;
  const roof = plate(D + 2 * e, slope, [], { r: 2 });
  if (hanger) roof.holes.push(circlePts(D / 2 + e, slope * 0.2, 3, 16));
  const gableW = W + 2 * e;
  const gable = [
    [0, 0],
    [gableW, 0],
    [gableW / 2, -roofH],
  ];
  const parts = [...kit.parts, makePart('roof', 'Крыша, скат', roof.outline, { qty: 2, holes: roof.holes, note: 'Склеить под углом' }), makePart('gable', 'Фронтон', gable, { qty: 2, note: 'Треугольник под крышу' })];
  if (chimney) parts.push(makePart('chimney', 'Труба', plate(28, 46, [], { r: 2 }).outline, { note: 'Наклеить на крышу' }));
  if (perch) parts.push(makePart('perch', 'Жёрдочка', plate(W, 24, [], { r: 4 }).outline, { note: 'Приклеить к передней стенке' }));
  return { parts, kit };
}

export function boxWithLid({ W, D, H, t = 3, fit = 0.15, dividers = 0, lid = true, tray = false, trayH = 24 }) {
  const kit = boxKit({ W, D, H, t, fit, dividers });
  const parts = [...kit.parts];
  if (lid) parts.push(...lidKit({ W, D, t, fit }).parts);
  if (tray) {
    const tr = boxKit({ W: Math.max(50, W - 20), D: Math.max(40, D - 20), H: trayH, t, fit, dividers: 0 });
    parts.push(...tr.parts.map((p) => ({ ...p, id: `tray-${p.id}`, name: `Лоток: ${p.name}`, note: 'Внутренний лоток' })));
  }
  return parts;
}
