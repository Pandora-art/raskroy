// Каталог моделей «Раскроя».
import desk from './desk.js';
import kitchen from './kitchen.js';
import storage from './storage.js';
import decor from './decor.js';
import toys from './toys.js';
import extra from './extra.js';
import practical from './practical.js';
import { boxes100 } from './collection100.js';
import constructorOrganizer from './constructorOrganizer.js';
import families from './families.js';
import complex from './complex.js';
import extra150 from './extra150.js';

// Удаляем плоские модели, подставки под чашки и однотипные серии.
const REMOVE = new Set([
  'bookends', 'cutting-board', 'photo-frame', 'tree-puzzle', 'vase', 'star-lamp',
  'flower-panel', 'wall-clock', 'plant-labels', 'tangram', 'domino', 'tic-tac-toe',
  'blocks', 'fish-puzzle', 'counterbore-jig', 'tea-mayak',
]);
const KEEP_TEA = new Set(['tea-uyut', 'tea-skazka', 'tea-pryanichny']);
const KEEP_CARD = new Set(['card-recipes', 'card-seeds', 'card-notes']);
const KEEP_JEWEL = new Set(['jewel-classic', 'jewel-ring', 'jewel-box', 'jewel-tower']);
const KEEP_FEED = new Set(['feed-cottage', 'feed-tower', 'feed-window', 'feed-gable']);
const KEEP_CAL = new Set(['cal-classic', 'cal-arch', 'cal-big']);
const KEEP_BX = new Set(['bx-cable', 'bx-firstaid', 'bx-craft', 'bx-socks', 'bx-brush']);
const isFlat = (m) => m.id.startsWith('coaster-') || m.id.startsWith('cst-');
const trimSeries = (m) => {
  if (m.id.startsWith('tea-')) return !KEEP_TEA.has(m.id);
  if (m.id.startsWith('card-')) return !KEEP_CARD.has(m.id);
  if (m.id.startsWith('jewel-')) return !KEEP_JEWEL.has(m.id);
  if (m.id.startsWith('feed-')) return !KEEP_FEED.has(m.id);
  if (m.id.startsWith('cal-')) return !KEEP_CAL.has(m.id);
  if (m.id.startsWith('bx-')) return !KEEP_BX.has(m.id);
  return false;
};
const filteredModels = [...desk, ...kitchen, ...storage, ...decor, ...toys, ...extra, ...practical, ...boxes100, ...constructorOrganizer, ...complex, ...extra150, ...families]
  .filter((m) => !REMOVE.has(m.id) && !isFlat(m) && !trimSeries(m));

export const MODELS = filteredModels;

export const CATEGORIES = [
  { id: 'all', name: 'Все модели' },
  { id: 'desk', name: 'Для стола' },
  { id: 'kitchen', name: 'Кухня' },
  { id: 'storage', name: 'Хранение' },
  { id: 'decor', name: 'Декор' },
  { id: 'toys', name: 'Игрушки' },
  { id: 'garden', name: 'Сад' },
  { id: 'architecture', name: 'Архитектура' },
  { id: 'transport', name: 'Транспорт' },
  { id: 'mechanisms', name: 'Механизмы' },
  { id: 'games', name: 'Игры' },
];

export const LEVELS = { 1: 'Просто', 2: 'Средне', 3: 'Сложно' };

export const DEFAULT_CONFIG = {
  thickness: 3,
  kerf: 0.15,
  fit: 0.15,
  sheetW: 210,
  sheetH: 297,
  margin: 5,
  gap: 4,
  speed: 500,
  sheetPreset: 'A4',
  scaleMode: 'none',
  scalePercent: 100,
};

export function getModel(id) {
  return MODELS.find((m) => m.id === id) || null;
}

export function defaultParams(model) {
  const out = {};
  for (const spec of model.params || []) out[spec.id] = spec.default;
  return out;
}

export function buildModel(model, { thickness = 3, fit = 0.15, params = {} } = {}) {
  const p = { ...defaultParams(model), ...params };
  const res = model.build({ t: thickness, fit, kerf: 0.15, p });
  return { ...res, params: p };
}
