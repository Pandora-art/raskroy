// «Раскрой» — интерфейс: каталог, конструктор раскладки, конвертер SVG/DXF.
import { MODELS, CATEGORIES, LEVELS, DEFAULT_CONFIG, getModel, defaultParams, prepareModel } from '../registry.js';
import { compactPreviewSvg, sheetPreviewSvg, sheetCutSvg } from '../cut/svg.js';
import { sheetDxf } from '../cut/dxf.js';
import { modelExport, importExport } from '../cut/export.js';
import { parseFiles, prepareImport } from '../convert/index.js';
import { bbox } from '../core/geom.js';

const LS = { config: 'raskroy.config.v1', fav: 'raskroy.favorites.v1' };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const numFmt = (v, d = 1) => Number(v || 0).toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const trimNum = (v) => String(Math.round(Number(v) * 1000) / 1000).replace('.', ',');
const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* localStorage может быть недоступен */
  }
}

const storedConfig = loadJson(LS.config, {});
let config = { ...DEFAULT_CONFIG, ...storedConfig };
config.sheetW = Number(config.sheetW) || 210;
config.sheetH = Number(config.sheetH) || 297;
const favorites = new Set(loadJson(LS.fav, []));
const paramCache = new Map();
const catalog = new Map();

const state = {
  screen: 'models',
  modelId: null,
  prepared: null,
  params: {},
  tab: 'layout',
  sheet: 0,
  zoom: 1,
  filter: { cat: 'all', q: '', sort: 'popular', fav: false },
};

const conv = {
  files: [],
  parsedPaths: [],
  prepared: null,
  sheet: 0,
  warnings: [],
  settings: { unit: 'auto', fit: 'auto', scale: 100, kerf: config.kerf, frame: true, rotate: true },
  busy: false,
};

/* ───────────────────────── каталог ───────────────────────── */
function rebuildCatalog() {
  catalog.clear();
  for (const model of MODELS) {
    const params = { ...defaultParams(model), ...(paramCache.get(model.id) || {}) };
    const prepared = prepareModel(model.id, { ...config, params });
    catalog.set(model.id, { prepared, thumb: compactPreviewSvg(prepared.parts) });
  }
}

function categoryName(id) {
  return (CATEGORIES.find((c) => c.id === id) || { name: id }).name;
}

function metaOf(id) {
  const entry = catalog.get(id);
  const m = getModel(id);
  return {
    parts: entry?.prepared.stats.partCount || 0,
    sheets: entry?.prepared.stats.sheets || 1,
    minutes: entry?.prepared.stats.minutes || 1,
    level: m.level,
    thumb: entry?.thumb || '',
  };
}

function visibleModels() {
  const { cat, q, sort, fav } = state.filter;
  let list = MODELS.filter((m) => {
    if (cat !== 'all' && m.category !== cat) return false;
    if (fav && !favorites.has(m.id)) return false;
    if (q) {
      const hay = `${m.name} ${m.summary} ${(m.tags || []).join(' ')} ${categoryName(m.category)}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });
  const meta = (id) => metaOf(id);
  if (sort === 'name') list = list.slice().sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  else if (sort === 'parts') list = list.slice().sort((a, b) => meta(a.id).parts - meta(b.id).parts);
  else if (sort === 'time') list = list.slice().sort((a, b) => meta(a.id).minutes - meta(b.id).minutes);
  else if (sort === 'level') list = list.slice().sort((a, b) => a.level - b.level || meta(a.id).minutes - meta(b.id).minutes);
  else if (sort === 'sheets') list = list.slice().sort((a, b) => meta(a.id).sheets - meta(b.id).sheets || meta(a.id).minutes - meta(b.id).minutes);
  return list;
}

function renderChips() {
  const box = document.getElementById('cat-chips');
  const counts = new Map();
  for (const m of MODELS) counts.set(m.category, (counts.get(m.category) || 0) + 1);
  box.innerHTML = CATEGORIES.map((c) => {
    const n = c.id === 'all' ? MODELS.length : counts.get(c.id) || 0;
    return `<button type="button" class="chip ${state.filter.cat === c.id ? 'active' : ''}" data-cat="${c.id}" role="tab">${esc(c.name)}<span class="count">${n}</span></button>`;
  }).join('');
}

function renderCatalog() {
  renderChips();
  const grid = document.getElementById('model-grid');
  const list = visibleModels();
  grid.innerHTML = list.map((m) => {
    const meta = metaOf(m.id);
    const fav = favorites.has(m.id);
    return `<article class="card" data-id="${m.id}" tabindex="0" role="button" aria-label="${esc(m.name)}">
      <div class="card-thumb">
        <span class="level-badge level-${m.level}">${esc(LEVELS[m.level])}</span>
        <button type="button" class="card-fav ${fav ? 'on' : ''}" data-fav="${m.id}" aria-label="${fav ? 'Убрать из избранного' : 'В избранное'}">★</button>
        ${meta.thumb}
      </div>
      <div class="card-body">
        <h3>${esc(m.name)}</h3>
        <p>${esc(m.summary)}</p>
        <div class="card-meta">
          <span><b>${meta.parts}</b> ${plural(meta.parts, 'деталь', 'детали', 'деталей')}</span>
          <span><b>${meta.sheets}</b> ${plural(meta.sheets, 'лист', 'листа', 'листов')} A4</span>
          <span>~<b>${meta.minutes}</b> мин</span>
        </div>
      </div>
      <div class="card-cta"><span>Открыть раскладку</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m0 0-4-4m4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    </article>`;
  }).join('');
  const empty = document.getElementById('grid-empty');
  empty.hidden = list.length > 0;
  grid.hidden = list.length === 0;
  document.getElementById('sort').value = state.filter.sort;
  const favBtn = document.getElementById('fav-toggle');
  favBtn.setAttribute('aria-pressed', state.filter.fav ? 'true' : 'false');
  favBtn.classList.toggle('on', state.filter.fav);
  document.getElementById('search').value = state.filter.q;
  updateSpecs();
}

function updateSpecs() {
  const isA4 = Math.abs(config.sheetW - 210) < 0.5 && Math.abs(config.sheetH - 297) < 0.5;
  document.getElementById('spec-mat').textContent = `Фанера ${trimNum(config.thickness)} мм`;
  document.getElementById('spec-sheet').textContent = `${trimNum(config.sheetW)} × ${trimNum(config.sheetH)} мм`;
  document.getElementById('spec-kerf').textContent = `${trimNum(config.kerf)} мм`;
  document.getElementById('spec-fit').textContent = `${trimNum(config.fit)} мм`;
  document.getElementById('machine-text').textContent = `Фанера ${trimNum(config.thickness)} мм · ${isA4 ? 'A4' : 'лист'}`;
}

/* ───────────────────────── экраны ───────────────────────── */
function show(screen) {
  state.screen = screen;
  document.getElementById('screen-models').hidden = screen !== 'models';
  document.getElementById('screen-model').hidden = screen !== 'model';
  document.getElementById('screen-converter').hidden = screen !== 'converter';
  document.querySelectorAll('.mainnav button').forEach((b) => b.classList.toggle('active', b.dataset.nav === (screen === 'converter' ? 'converter' : 'models')));
  window.scrollTo({ top: 0 });
}

function showModels() {
  show('models');
  state.modelId = null;
  document.title = 'Раскрой — макеты для лазерной резки фанеры';
  renderCatalog();
}

function showConverter() {
  show('converter');
  document.title = 'Конвертер SVG/DXF — Раскрой';
  renderConverter();
}

function openModel(id, pushHash = true) {
  const model = getModel(id);
  if (!model) return showModels();
  const entry = catalog.get(id);
  state.modelId = id;
  state.prepared = entry.prepared;
  state.params = { ...entry.prepared.params };
  state.tab = 'layout';
  state.sheet = 0;
  state.zoom = 1;
  show('model');
  document.title = `${model.name} — Раскрой`;
  if (pushHash && location.hash !== `#model/${id}`) history.pushState(null, '', `#model/${id}`);
  renderModel();
}

/* ───────────────────────── страница модели ───────────────────────── */
function renderModel() {
  const p = state.prepared;
  if (!p) return;
  const model = p.model;
  document.getElementById('model-eyebrow').textContent = `${categoryName(model.category)} · ${LEVELS[model.level]}`;
  document.getElementById('model-name').textContent = model.name;
  document.getElementById('model-summary').textContent = model.summary;
  document.getElementById('model-badges').innerHTML = [
    `${p.stats.partCount} ${plural(p.stats.partCount, 'деталь', 'детали', 'деталей')}`,
    `${p.stats.sheets} ${plural(p.stats.sheets, 'лист', 'листа', 'листов')} A4`,
    `~${p.stats.minutes} мин`,
    `${(p.stats.cutLength / 1000).toFixed(1).replace('.', ',')} м реза`,
  ].map((t) => `<span>${esc(t)}</span>`).join('');
  const fav = favorites.has(model.id);
  const favBtn = document.getElementById('model-fav');
  favBtn.textContent = fav ? '★ В избранном' : '☆ В избранное';
  favBtn.classList.toggle('on', fav);
  document.getElementById('machine-desc').textContent = `Фанера ${trimNum(config.thickness)} мм, лист ${trimNum(config.sheetW)} × ${trimNum(config.sheetH)} мм, компенсация реза ${trimNum(config.kerf)} мм.`;
  document.getElementById('model-fav').dataset.id = model.id;
  renderParams();
  renderWarnings();
  renderTabs();
  renderStage();
  renderStats();
  renderDownloads();
  document.querySelectorAll('.stage-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
}

function renderParams() {
  const model = state.prepared.model;
  const box = document.getElementById('params');
  box.innerHTML = (model.params || []).map((spec) => {
    const value = state.params[spec.id] ?? spec.default;
    if (spec.type === 'number') {
      return `<label class="field" for="p-${spec.id}">
        <span>${esc(spec.label)} <small>${trimNum(spec.min)}–${trimNum(spec.max)} ${esc(spec.unit || '')}</small></span>
        <span class="input-unit"><input id="p-${spec.id}" data-param="${spec.id}" type="number" min="${spec.min}" max="${spec.max}" step="${spec.step || 1}" value="${value}" inputmode="decimal"><i>${esc(spec.unit || '')}</i></span>
        ${spec.help ? `<em>${esc(spec.help)}</em>` : ''}
      </label>`;
    }
    if (spec.type === 'select') {
      return `<label class="field" for="p-${spec.id}"><span>${esc(spec.label)}</span>
        <select id="p-${spec.id}" data-param="${spec.id}">${spec.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>
        ${spec.help ? `<em>${esc(spec.help)}</em>` : ''}</label>`;
    }
    return `<label class="check"><input id="p-${spec.id}" data-param="${spec.id}" type="checkbox" ${value ? 'checked' : ''}> ${esc(spec.label)}</label>`;
  }).join('');
}

let paramTimer = null;
function scheduleParamUpdate() {
  clearTimeout(paramTimer);
  paramTimer = setTimeout(updateModelFromParams, 180);
}

function updateModelFromParams() {
  if (!state.modelId) return;
  const params = {};
  for (const spec of state.prepared.model.params || []) {
    const el = document.getElementById(`p-${spec.id}`);
    if (!el) continue;
    if (spec.type === 'bool') params[spec.id] = !!el.checked;
    else if (spec.type === 'number') {
      let v = Number(String(el.value).replace(',', '.'));
      if (!Number.isFinite(v)) v = spec.default;
      v = Math.max(spec.min, Math.min(spec.max, v));
      if (String(v) !== el.value) el.value = v;
      params[spec.id] = v;
    } else params[spec.id] = el.value;
  }
  state.params = params;
  paramCache.set(state.modelId, params);
  const prepared = prepareModel(state.modelId, { ...config, params });
  state.prepared = prepared;
  const entry = catalog.get(state.modelId);
  if (entry) {
    entry.prepared = prepared;
    entry.thumb = compactPreviewSvg(prepared.parts);
  }
  if (state.sheet >= prepared.layout.sheets.length) state.sheet = 0;
  renderModel();
}

function renderWarnings() {
  const box = document.getElementById('warnings');
  const warnings = state.prepared.warnings || [];
  if (!warnings.length) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  box.innerHTML = `<b>Обратите внимание</b>${warnings.map((w) => esc(w)).join('<br>')}`;
}

function renderTabs() {
  const isLayout = state.tab === 'layout';
  document.querySelector('.stage-card').hidden = !isLayout;
  const parts = document.getElementById('tab-parts');
  const assembly = document.getElementById('tab-assembly');
  parts.hidden = state.tab !== 'parts';
  assembly.hidden = state.tab !== 'assembly';
  if (state.tab === 'parts') renderPartsTab();
  if (state.tab === 'assembly') renderAssemblyTab();
}

function renderPartsTab() {
  const p = state.prepared;
  const rows = p.parts.map((part) => {
    const b = bbox(part.outline);
    return `<div class="part-row">
      <b>${esc(part.name)}</b>
      <span class="qty">${part.qty > 1 ? `× ${part.qty}` : '1 шт.'}</span>
      <span class="dims">${numFmt(b.w, 1)} × ${numFmt(b.h, 1)} мм</span>
      ${part.note ? `<span class="note">${esc(part.note)}</span>` : ''}
    </div>`;
  });
  document.getElementById('tab-parts').innerHTML = `<div class="parts-table">${rows.join('')}</div>`;
}

function renderAssemblyTab() {
  const model = state.prepared.model;
  const info = model.info || {};
  const steps = (info.steps || []).map((s) => `<div class="step"><span>${esc(s)}</span></div>`).join('');
  const tips = (info.tips || []).map((t) => `<li>${esc(t)}</li>`).join('');
  document.getElementById('tab-assembly').innerHTML = `<div class="assembly">
    <p>${esc(info.about || model.summary)}</p>
    ${steps ? `<h3>Порядок сборки</h3><div class="steps">${steps}</div>` : ''}
    ${tips ? `<div class="tips"><b>Советы</b><ul>${tips}</ul></div>` : ''}
  </div>`;
}

function renderStage() {
  const p = state.prepared;
  const sheets = p.layout.sheets;
  const tabs = document.getElementById('sheet-tabs');
  tabs.innerHTML = sheets.map((s, i) => `<button type="button" class="${i === state.sheet ? 'active' : ''}" data-sheet="${i}">Лист ${i + 1}</button>`).join('');
  const stage = document.getElementById('stage');
  const sheet = sheets[state.sheet];
  if (!sheet) {
    stage.innerHTML = '';
    return;
  }
  stage.innerHTML = sheetPreviewSvg(sheet, { sheetW: config.sheetW, sheetH: config.sheetH, margin: config.margin });
  const maxH = Math.min(window.innerHeight * 0.56, 520);
  const fitW = Math.min(420, Math.max(240, maxH - 44) * (config.sheetW / config.sheetH));
  stage.style.maxWidth = `${Math.round(fitW * state.zoom)}px`;
}

function renderStats() {
  const s = state.prepared.stats;
  document.getElementById('stats').innerHTML = [
    [`${s.partCount}`, plural(s.partCount, 'деталь', 'детали', 'деталей')],
    [`${s.sheets}`, plural(s.sheets, 'лист A4', 'листа A4', 'листов A4')],
    [`${(s.cutLength / 1000).toFixed(2).replace('.', ',')} м`, 'линия реза'],
    [`~${s.minutes} мин`, 'при подаче ' + trimNum(config.speed)],
  ].map(([b, t]) => `<div class="stat"><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join('');
}

function renderDownloads() {
  const sum = document.getElementById('dl-summary');
  const p = state.prepared;
  sum.innerHTML = `<b>${esc(p.model.name)}</b>${p.stats.partCount} деталей · ${p.stats.sheets} ${plural(p.stats.sheets, 'лист', 'листа', 'листов')} A4 · SVG или DXF в миллиметрах`;
  document.getElementById('dl-svg').textContent = `SVG листа ${state.sheet + 1}`;
  document.getElementById('dl-dxf').textContent = `DXF листа ${state.sheet + 1}`;
}

/* ───────────────────────── файлы ───────────────────────── */
function toast(message, actionLabel, action) {
  const el = document.getElementById('toast');
  el.innerHTML = `<span>${esc(message)}</span>${actionLabel ? `<button type="button" class="t-action">${esc(actionLabel)}</button>` : ''}`;
  el.hidden = false;
  if (actionLabel) el.querySelector('.t-action').onclick = () => {
    Promise.resolve(action()).catch(() => {});
    el.hidden = true;
  };
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    el.hidden = true;
  }, 5200);
}

async function saveFile(name, data, mime) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data instanceof Uint8Array ? data : new Uint8Array(data);
  const bridge = window.raskroy;
  if (bridge && bridge.saveFile) {
    try {
      const res = await bridge.saveFile({ name, bytes, mime });
      if (!res || !res.saved) {
        if (res && res.error) toast(res.error);
        return null;
      }
      toast(`Сохранено: ${name.split('/').pop()}`, bridge.showInFolder && res.path ? 'Показать в папке' : null, () => bridge.showInFolder(res.path));
      return res.path;
    } catch (e) {
      toast(`Не удалось сохранить: ${e.message || e}`);
      return null;
    }
  }
  const blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
  toast(`Файл скачан: ${name}`);
  return null;
}

function sheetFileName(kind) {
  const p = state.prepared;
  const n = state.sheet + 1;
  return `raskroy-${p.model.id}-list-${n}.${kind}`;
}

async function downloadCurrentSheet(kind) {
  const p = state.prepared;
  const sheet = p.layout.sheets[state.sheet];
  if (!sheet) return;
  if (kind === 'svg') {
    const svg = sheetCutSvg(sheet, { kerf: config.kerf, sheetW: config.sheetW, sheetH: config.sheetH, title: `${p.model.name}, лист ${state.sheet + 1}` });
    await saveFile(sheetFileName('svg'), svg, 'image/svg+xml');
  } else {
    const dxf = sheetDxf(sheet, { kerf: config.kerf, sheetW: config.sheetW, sheetH: config.sheetH, title: `${p.model.name}, лист ${state.sheet + 1}` });
    await saveFile(sheetFileName('dxf'), dxf, 'application/dxf');
  }
}

async function downloadZip() {
  const p = state.prepared;
  const { zip, files } = modelExport({ ...p, config });
  await saveFile(`raskroy-${p.model.id}.zip`, zip, 'application/zip');
}

/* ───────────────────────── настройки станка ───────────────────────── */
function openSettings() {
  const body = document.getElementById('modal-body');
  document.getElementById('modal-title').textContent = 'Станок и материал';
  body.innerHTML = `<p>Эти настройки применяются ко всем моделям и конвертеру. Для фанеры 3 мм на A4 значения уже выставлены.</p>
    <div class="params">
      <label class="field"><span>Толщина фанеры, мм</span><input id="s-thickness" type="number" min="2" max="8" step="0.5" value="${config.thickness}"></label>
      <label class="field"><span>Ширина реза (kerf), мм</span><input id="s-kerf" type="number" min="0" max="0.6" step="0.05" value="${config.kerf}"><em>Лазер выжигает полосу; компенсация вернёт размер.</em></label>
      <label class="field"><span>Зазор в соединениях, мм</span><input id="s-fit" type="number" min="0" max="0.6" step="0.05" value="${config.fit}"><em>0,1–0,2 мм — плотная посадка.</em></label>
      <label class="field"><span>Скорость резки, мм/мин</span><input id="s-speed" type="number" min="100" max="3000" step="50" value="${config.speed}"><em>Нужна для оценки времени.</em></label>
      <label class="field"><span>Лист: ширина, мм</span><input id="s-sheetw" type="number" min="100" max="400" step="1" value="${config.sheetW}"></label>
      <label class="field"><span>Лист: высота, мм</span><input id="s-sheeth" type="number" min="100" max="500" step="1" value="${config.sheetH}"></label>
      <label class="field"><span>Поля листа, мм</span><input id="s-margin" type="number" min="0" max="20" step="1" value="${config.margin}"></label>
      <label class="field"><span>Зазор между деталями, мм</span><input id="s-gap" type="number" min="1" max="20" step="1" value="${config.gap}"></label>
    </div>
    <div class="preset-row"><button type="button" data-preset="a4">Лист A4 — 210 × 297</button><button type="button" data-preset="default">Значения для 3 мм</button></div>
    <div class="modal-actions"><button type="button" class="ghost-btn" id="s-cancel">Отмена</button><button type="button" class="primary-btn" id="s-save">Применить</button></div>`;
  openModal();
  body.querySelector('[data-preset="a4"]').onclick = () => {
    document.getElementById('s-sheetw').value = 210;
    document.getElementById('s-sheeth').value = 297;
    document.getElementById('s-margin').value = 5;
  };
  body.querySelector('[data-preset="default"]').onclick = () => {
    document.getElementById('s-thickness').value = 3;
    document.getElementById('s-kerf').value = 0.15;
    document.getElementById('s-fit').value = 0.15;
    document.getElementById('s-speed').value = 500;
    document.getElementById('s-sheetw').value = 210;
    document.getElementById('s-sheeth').value = 297;
    document.getElementById('s-margin').value = 5;
    document.getElementById('s-gap').value = 4;
  };
  document.getElementById('s-cancel').onclick = closeModal;
  document.getElementById('s-save').onclick = () => {
    const val = (id, min, max, fallback) => {
      let v = Number(document.getElementById(id).value);
      if (!Number.isFinite(v)) v = fallback;
      return Math.max(min, Math.min(max, v));
    };
    config = {
      thickness: val('s-thickness', 2, 8, 3),
      kerf: val('s-kerf', 0, 0.6, 0.15),
      fit: val('s-fit', 0, 0.6, 0.15),
      speed: val('s-speed', 100, 3000, 500),
      sheetW: val('s-sheetw', 100, 400, 210),
      sheetH: val('s-sheeth', 100, 500, 297),
      margin: val('s-margin', 0, 20, 5),
      gap: val('s-gap', 1, 20, 4),
    };
    saveJson(LS.config, config);
    closeModal();
    rebuildCatalog();
    updateSpecs();
    if (state.modelId) {
      const prepared = prepareModel(state.modelId, { ...config, params: state.params });
      state.prepared = prepared;
      const entry = catalog.get(state.modelId);
      if (entry) {
        entry.prepared = prepared;
        entry.thumb = compactPreviewSvg(prepared.parts);
      }
      if (state.sheet >= prepared.layout.sheets.length) state.sheet = 0;
      renderModel();
    } else if (state.screen === 'converter') {
      runConvert();
    }
    toast('Настройки применены');
  };
}

function openAbout() {
  document.getElementById('modal-title').textContent = 'О программе «Раскрой»';
  document.getElementById('modal-body').innerHTML = `<p><b>Раскрой</b> — бесплатная офлайн-программа для лазерной резки фанеры. Внутри 190 готовых макетов: детали уже разложены на листы A4, шипы и пазы рассчитаны под фанеру 3 мм, рез компенсирован.</p>
    <h3>Что умеет</h3>
    <ul class="about-list">
      <li>190 моделей с параметрами и сортировкой: для стола, кухни, хранения, декора, игрушек, праздника, канцелярии и сада.</li>
      <li>Автоматическая раскладка на A4 и экспорт SVG/DXF в миллиметрах, 1:1.</li>
      <li>Конвертер чужих SVG и DXF: находит детали и отверстия, проверяет размер, масштабирует и раскладывает.</li>
      <li>Компенсация ширины реза и зазор для шиповых соединений.</li>
    </ul>
    <h3>Как резать</h3>
    <p>Откройте SVG или DXF в программе станка (LightBurn, RDWorks, LaserGRBL). Единицы — миллиметры, масштаб — 100 %. Сначала вырежьте тестовый паз и проверьте посадку шипа: если туго — увеличьте зазор в настройках на 0,05 мм и пересоберите файл.</p>
    <h3>Безопасность</h3>
    <p>Не оставляйте лазер без присмотра, работайте с вытяжкой и не используйте открытый огонь внутри бумажных и деревянных изделий.</p>
    <p class="muted">Версия 1.0 · MIT · работает без интернета. Все настройки и избранное хранятся только на этом компьютере.</p>`;
  openModal();
}

function openModal() {
  document.getElementById('modal').hidden = false;
}
function closeModal() {
  document.getElementById('modal').hidden = true;
}

/* ───────────────────────── конвертер ───────────────────────── */
function renderConverter() {
  const fileList = document.getElementById('file-list');
  fileList.innerHTML = conv.files.map((f, i) => `<div class="file-item"><span class="name">${esc(f.name)}</span><span class="meta">${Math.max(1, Math.round(f.size / 1024))} КБ</span><button type="button" class="del" data-del="${i}" aria-label="Удалить">✕</button></div>`).join('');
  const warnings = [...new Set(conv.warnings)];
  const warnBox = document.getElementById('conv-warnings');
  warnBox.hidden = !warnings.length;
  warnBox.innerHTML = `<b>Что важно знать</b>${warnings.map((w) => esc(w)).join('<br>')}`;
  const prepared = conv.prepared;
  const stage = document.getElementById('conv-stage');
  const tabs = document.getElementById('conv-sheet-tabs');
  if (!prepared || !prepared.layout || !prepared.layout.sheets.length) {
    tabs.innerHTML = '';
    stage.classList.add('is-empty');
    stage.style.maxWidth = '100%';
    stage.innerHTML = `<div class="conv-empty"><svg viewBox="0 0 120 90" aria-hidden="true"><rect x="8" y="8" width="44" height="30" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="62" y="20" width="36" height="52" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M20 70c14-18 36-24 56-26" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 4"/></svg><b>${conv.files.length ? 'Не удалось разложить' : 'Пока пусто'}</b><span>${conv.files.length ? 'Проверьте предупреждения слева или попробуйте другой файл.' : 'Добавьте SVG или DXF — здесь появится раскладка на листах A4.'}</span></div>`;
    document.getElementById('conv-stats').innerHTML = '';
    document.getElementById('conv-actions').hidden = true;
    document.getElementById('conv-scale-note').textContent = '';
    return;
  }
  const sheets = prepared.layout.sheets;
  stage.classList.remove('is-empty');
  if (conv.sheet >= sheets.length) conv.sheet = 0;
  tabs.innerHTML = sheets.map((s, i) => `<button type="button" class="${i === conv.sheet ? 'active' : ''}" data-conv-sheet="${i}">Лист ${i + 1}</button>`).join('');
  stage.innerHTML = sheetPreviewSvg(sheets[conv.sheet], { sheetW: config.sheetW, sheetH: config.sheetH, margin: config.margin });
  const maxH = Math.min(window.innerHeight * 0.56, 520);
  stage.style.maxWidth = `${Math.round(Math.min(420, Math.max(240, maxH - 44) * (config.sheetW / config.sheetH)))}px`;
  const s = prepared.layout.stats;
  document.getElementById('conv-stats').innerHTML = [
    [`${prepared.parts.length}`, plural(prepared.parts.length, 'деталь', 'детали', 'деталей')],
    [`${sheets.length}`, plural(sheets.length, 'лист A4', 'листа A4', 'листов A4')],
    [`${(s.cutLength / 1000).toFixed(2).replace('.', ',')} м`, 'линия реза'],
    [`~${s.minutes} мин`, 'оценка'],
  ].map(([b, t]) => `<div class="stat"><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join('');
  document.getElementById('conv-actions').hidden = false;
  document.getElementById('conv-scale-note').textContent = prepared.scale && Math.abs(prepared.scale - 1) > 0.001 ? `Масштаб ${Math.round(prepared.scale * 100)} %` : '';
  const fit = conv.settings.fit;
  const scaleNote = fit === 'auto' ? 'Автоматически вписывает слишком большие детали в A4.' : 'Все размеры остаются как в файле.';
  document.getElementById('conv-scale-note').title = scaleNote;
}

function readConvSettings() {
  conv.settings = {
    unit: document.getElementById('conv-unit').value,
    fit: document.getElementById('conv-fit').value,
    scale: Math.max(10, Math.min(300, Number(document.getElementById('conv-scale').value) || 100)),
    kerf: Math.max(0, Math.min(0.6, Number(document.getElementById('conv-kerf').value) || 0)),
    frame: document.getElementById('conv-frame').checked,
    rotate: document.getElementById('conv-rotate').checked,
  };
}

let convTimer = null;
function scheduleConvert() {
  clearTimeout(convTimer);
  convTimer = setTimeout(runConvert, 220);
}

function runConvert() {
  readConvSettings();
  if (!conv.files.length) {
    conv.prepared = null;
    conv.warnings = [];
    renderConverter();
    return;
  }
  const parsed = parseFiles(conv.files, { unit: conv.settings.unit });
  const warnings = [...parsed.warnings];
  if (!parsed.paths.length) {
    conv.prepared = null;
    conv.warnings = warnings;
    renderConverter();
    return;
  }
  const prepared = prepareImport(parsed.paths, {
    sheetW: config.sheetW,
    sheetH: config.sheetH,
    margin: config.margin,
    gap: config.gap,
    kerf: conv.settings.kerf,
    fit: conv.settings.fit === 'auto' ? 'auto' : 'none',
    scalePercent: conv.settings.scale,
    removePageFrame: conv.settings.frame,
    allowRotate: conv.settings.rotate,
  });
  conv.prepared = prepared;
  conv.warnings = [...warnings, ...(prepared.warnings || [])];
  if (prepared.layout) {
    for (const u of prepared.layout.unplaced || []) warnings.push(`Деталь ${u.partId} больше листа A4`);
  }
  renderConverter();
}

async function addFiles(files) {
  for (const f of files) {
    if (!/\.(svg|dxf)$/i.test(f.name)) {
      toast(`Пропущен ${f.name}: нужен SVG или DXF`);
      continue;
    }
    try {
      const text = await f.text();
      conv.files.push({ name: f.name, text, size: f.size || text.length });
    } catch (e) {
      toast(`Не удалось прочитать ${f.name}`);
    }
  }
  runConvert();
}

/* ───────────────────────── события ───────────────────────── */
function wire() {
  document.getElementById('brand').onclick = () => {
    location.hash = '#models';
  };
  document.querySelectorAll('.mainnav button').forEach((b) => {
    b.onclick = () => {
      location.hash = b.dataset.nav === 'converter' ? '#converter' : '#models';
    };
  });
  document.getElementById('machine-btn').onclick = openSettings;
  document.getElementById('about-btn').onclick = openAbout;
  document.getElementById('foot-about').onclick = openAbout;
  document.getElementById('open-settings').onclick = openSettings;
  document.getElementById('back-btn').onclick = () => {
    location.hash = '#models';
  };
  document.getElementById('modal-close').onclick = closeModal;
  document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  document.getElementById('search').addEventListener('input', (e) => {
    state.filter.q = e.target.value.trim();
    clearTimeout(wire._search);
    wire._search = setTimeout(renderCatalog, 120);
  });
  document.getElementById('sort').addEventListener('change', (e) => {
    state.filter.sort = e.target.value;
    renderCatalog();
  });
  document.getElementById('fav-toggle').onclick = () => {
    state.filter.fav = !state.filter.fav;
    renderCatalog();
  };
  document.getElementById('reset-filters').onclick = () => {
    state.filter = { cat: 'all', q: '', sort: 'popular', fav: false };
    document.getElementById('search').value = '';
    document.getElementById('sort').value = 'popular';
    renderCatalog();
  };
  document.getElementById('cat-chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    state.filter.cat = b.dataset.cat;
    renderCatalog();
  });
  document.getElementById('model-grid').addEventListener('click', (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) {
      e.stopPropagation();
      toggleFavorite(fav.dataset.fav);
      return;
    }
    const card = e.target.closest('.card');
    if (card) location.hash = `#model/${card.dataset.id}`;
  });
  document.getElementById('model-grid').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = e.target.closest('.card');
    if (card) {
      e.preventDefault();
      location.hash = `#model/${card.dataset.id}`;
    }
  });
  document.getElementById('model-fav').onclick = () => {
    if (state.modelId) toggleFavorite(state.modelId);
  };
  document.getElementById('reset-params').onclick = () => {
    const m = state.prepared.model;
    paramCache.set(m.id, defaultParams(m));
    const prepared = prepareModel(m.id, { ...config, params: defaultParams(m) });
    state.prepared = prepared;
    state.params = { ...prepared.params };
    const entry = catalog.get(m.id);
    if (entry) {
      entry.prepared = prepared;
      entry.thumb = compactPreviewSvg(prepared.parts);
    }
    state.sheet = 0;
    renderModel();
  };
  document.getElementById('params').addEventListener('input', (e) => {
    if (e.target.matches('[data-param]')) {
      e.target.dataset.dirty = '1';
      scheduleParamUpdate();
    }
  });
  document.getElementById('params').addEventListener('change', (e) => {
    if (e.target.matches('select[data-param]')) scheduleParamUpdate();
  });
  document.querySelector('.stage-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    state.tab = b.dataset.tab;
    renderTabs();
    document.querySelectorAll('.stage-tabs button').forEach((x) => x.classList.toggle('active', x.dataset.tab === state.tab));
  });
  document.getElementById('sheet-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sheet]');
    if (!b) return;
    state.sheet = Number(b.dataset.sheet);
    renderStage();
    renderDownloads();
  });
  document.getElementById('zoom-in').onclick = () => {
    state.zoom = Math.min(2, state.zoom + 0.2);
    renderStage();
  };
  document.getElementById('zoom-out').onclick = () => {
    state.zoom = Math.max(0.5, state.zoom - 0.2);
    renderStage();
  };
  document.getElementById('zoom-fit').onclick = () => {
    state.zoom = 1;
    renderStage();
  };
  document.getElementById('dl-svg').onclick = () => downloadCurrentSheet('svg').catch((e) => toast(String(e.message || e)));
  document.getElementById('dl-dxf').onclick = () => downloadCurrentSheet('dxf').catch((e) => toast(String(e.message || e)));
  document.getElementById('dl-zip').onclick = () => downloadZip().catch((e) => toast(String(e.message || e)));
  document.getElementById('top-zip').onclick = () => downloadZip().catch((e) => toast(String(e.message || e)));

  // конвертер
  document.getElementById('drop').onclick = () => document.getElementById('file-input').click();
  document.getElementById('file-input').addEventListener('change', (e) => {
    addFiles([...e.target.files]);
    e.target.value = '';
  });
  const drop = document.getElementById('drop');
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('drag');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('drag');
    addFiles([...e.dataTransfer.files]);
  });
  document.getElementById('file-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    conv.files.splice(Number(b.dataset.del), 1);
    runConvert();
  });
  for (const id of ['conv-unit', 'conv-fit', 'conv-scale', 'conv-kerf', 'conv-frame', 'conv-rotate']) {
    document.getElementById(id).addEventListener('change', scheduleConvert);
    document.getElementById(id).addEventListener('input', scheduleConvert);
  }
  document.getElementById('convert-btn').onclick = runConvert;
  document.getElementById('conv-reset').onclick = () => {
    conv.settings = { unit: 'auto', fit: 'auto', scale: 100, kerf: config.kerf, frame: true, rotate: true };
    applyConvSettingsToForm();
    runConvert();
  };
  document.getElementById('conv-sheet-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-conv-sheet]');
    if (!b) return;
    conv.sheet = Number(b.dataset.conv-sheet);
    renderConverter();
  });
  document.getElementById('conv-svg').onclick = async () => {
    const p = conv.prepared;
    if (!p?.layout) return;
    const sheet = p.layout.sheets[conv.sheet];
    if (!sheet) return;
    const svg = sheetCutSvg(sheet, { kerf: conv.settings.kerf, sheetW: config.sheetW, sheetH: config.sheetH, title: `Импорт, лист ${conv.sheet + 1}` });
    await saveFile(`raskroy-converter-list-${conv.sheet + 1}.svg`, svg, 'image/svg+xml');
  };
  document.getElementById('conv-dxf').onclick = async () => {
    const p = conv.prepared;
    if (!p?.layout) return;
    const sheet = p.layout.sheets[conv.sheet];
    if (!sheet) return;
    const dxf = sheetDxf(sheet, { kerf: conv.settings.kerf, sheetW: config.sheetW, sheetH: config.sheetH, title: `Импорт, лист ${conv.sheet + 1}` });
    await saveFile(`raskroy-converter-list-${conv.sheet + 1}.dxf`, dxf, 'application/dxf');
  };
  document.getElementById('conv-zip').onclick = async () => {
    if (!conv.prepared?.layout) return;
    const { zip } = importExport(conv.prepared, { ...config, kerf: conv.settings.kerf });
    await saveFile('raskroy-converter.zip', zip, 'application/zip');
  };
  window.addEventListener('resize', () => {
    if (state.screen === 'model' && state.prepared) renderStage();
  });
  window.addEventListener('hashchange', route);
}

function applyConvSettingsToForm() {
  document.getElementById('conv-unit').value = conv.settings.unit;
  document.getElementById('conv-fit').value = conv.settings.fit;
  document.getElementById('conv-scale').value = conv.settings.scale;
  document.getElementById('conv-kerf').value = conv.settings.kerf;
  document.getElementById('conv-frame').checked = conv.settings.frame;
  document.getElementById('conv-rotate').checked = conv.settings.rotate;
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  saveJson(LS.fav, [...favorites]);
  if (state.screen === 'models') renderCatalog();
  if (state.modelId === id) {
    const fav = favorites.has(id);
    const b = document.getElementById('model-fav');
    b.textContent = fav ? '★ В избранном' : '☆ В избранное';
    b.classList.toggle('on', fav);
  } else {
    const card = document.querySelector(`.card[data-id="${id}"] .card-fav`);
    if (card) {
      card.classList.toggle('on', favorites.has(id));
      card.setAttribute('aria-label', favorites.has(id) ? 'Убрать из избранного' : 'В избранное');
    }
  }
}

function route() {
  const hash = location.hash || '#models';
  if (hash.startsWith('#model/')) {
    const id = decodeURIComponent(hash.slice(7));
    if (getModel(id)) return openModel(id, false);
    return showModels();
  }
  if (hash === '#converter') return showConverter();
  showModels();
}

function boot() {
  rebuildCatalog();
  applyConvSettingsToForm();
  updateSpecs();
  wire();
  route();
}
boot();
