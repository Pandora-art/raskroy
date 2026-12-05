// Настольный органайзер-конструктор: решётка из перегородок без клея.
import { plate, makePart } from '../core/edges.js';
import { slotRect, subtractPath } from '../core/offset.js';

const num = (id, label, min, max, step, value, help) => ({ id, label, type: 'number', min, max, step, default: value, unit: 'мм', help });

function longPanel(W, H, xs, t, fit, r = 4) {
  const base = plate(W, H, [], { r });
  const clips = xs.map((x) => slotRect({ cx: x, cy: H / 4, w: t + fit, h: H / 2 }));
  return { outline: subtractPath(base.outline, clips), holes: [] };
}
function crossPanel(D, H, ys, t, fit, r = 4) {
  const base = plate(D, H, [], { r });
  const clips = ys.map((y) => slotRect({ cx: y, cy: (H * 3) / 4, w: t + fit, h: H / 2 }));
  return { outline: subtractPath(base.outline, clips), holes: [] };
}

export const constructorOrganizer = {
  id: 'constructor-organizer',
  name: 'Органайзер-конструктор для канцелярии',
  category: 'desk',
  level: 2,
  summary: 'Решётка из перегородок: ручки, кисти и краски по ячейкам',
  tags: ['4 детали', 'без клея', 'конструктор'],
  info: {
    about: 'Одна длинная и три поперечные перегородки соединяются в решётку без клея. В ячейки ставятся ручки, кисти, тюбики и баночки с краской.',
    steps: [
      'Соберите решётку: три поперечные перегородки вставьте в пазы длинной.',
      'Поставьте органайзер на стол и разложите канцелярию по ячейкам.',
      'Для красок поставьте баночки в глубокие ячейки, кисти — в узкие.',
    ],
    tips: ['Для тяжёлых баночек уменьшите высоту или добавьте дно.', 'Покройте маслом, чтобы краска не впитывалась.'],
  },
  params: [
    num('width', 'Ширина', 160, 190, 5, 190),
    num('depth', 'Глубина', 100, 140, 5, 120),
    num('height', 'Высота', 80, 140, 5, 120),
  ],
  build({ t, fit, p }) {
    const W = p.width;
    const D = p.depth;
    const H = p.height;
    const xs = [1, 2, 3].map((i) => (W * i) / 4);
    const ys = [D / 2];
    const long = longPanel(W, H, xs, t, fit);
    const cross = crossPanel(D, H, ys, t, fit);
    return {
      parts: [
        makePart('long', 'Длинная перегородка', long.outline, { qty: 1, note: 'Три паза сверху' }),
        makePart('cross', 'Поперечная перегородка', cross.outline, { qty: 3, note: 'Один паз снизу' }),
      ],
    };
  },
};

export default [constructorOrganizer];
