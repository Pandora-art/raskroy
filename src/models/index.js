// Каталог моделей «Раскроя».
import desk from './desk.js';
import kitchen from './kitchen.js';
import storage from './storage.js';
import decor from './decor.js';
import toys from './toys.js';
import extra from './extra.js';
import flat from './flat.js';
import practical from './practical.js';
import collection100 from './collection100.js';

export const MODELS = [...desk, ...kitchen, ...storage, ...decor, ...toys, ...extra, ...flat, ...practical, ...collection100];

export const CATEGORIES = [
  { id: 'all', name: 'Все модели' },
  { id: 'desk', name: 'Для стола' },
  { id: 'kitchen', name: 'Кухня' },
  { id: 'storage', name: 'Хранение' },
  { id: 'decor', name: 'Декор' },
  { id: 'toys', name: 'Игрушки' },
  { id: 'holiday', name: 'Праздник' },
  { id: 'stationery', name: 'Канцелярия' },
  { id: 'garden', name: 'Сад' },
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
