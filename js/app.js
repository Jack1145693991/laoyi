// 万象时册 laoyi · 应用主逻辑（本地优先 · 无运行时依赖）
import {
  buildSeed, SCENES, SCENE_MAP, GROUPS, CATEGORIES, CAT_MAP, SLOT_BY_CAT, SLOT_LABEL, SHAPE_LABEL,
  SLOT_ORDER, inferItemMeta
} from './seed.js';
import {
  generateRecommendations, reviewOutfit, isDirty, washLabel, washThreshold, isRainy, getTempBand,
  allowsModel, paletteOf, slotMap, outfitSummary, suggestTitle
} from './recommend.js';
import { modelSVG, modelAvatarSVG, flatLaySVG, itemArtSVG, itemVisual } from './art.js';
import {
  toast, openSheet, setSheetBody, closeSheet, isSheetOpen, confirmDialog, CITIES, CONDITIONS, codeFromText,
  weatherIcon, fetchWeather, cutoutImage, resizeDataURL, compressImageSource, requestAIImage, requestAIText,
  testAIConnection, dataURLToBlob, pickDominantColor
} from './kit.js';
import { icon } from './icons.js';
import {
  $, $$, esc, clamp, uid, toDateStr, dateFromStr, addDaysStr, daysBetween, fmtMD, fmtCN, weekdayCN,
  monthTitle, monthCells, timeAgo, normalizeHex, rgbToHex, mixHex, colorNameFromHex, fmtPrice,
  downloadBlob, downloadText, readFileAsDataURL, copyText, svgToPngBlob
} from './util.js';

/* ============================================================
   常量
   ============================================================ */
const STORE_KEY = 'laoyi.state.v1';
const VIEW_KEY = 'laoyi.wardrobeView';
const WELCOME_KEY = 'laoyi.welcomed.v1';
const APP_VERSION = '1.0.0';
const REPO_URL = 'https://github.com/Jack1145693991/laoyi';

const TABS = [
  { id: 'fitting', name: '试衣间', icon: 'hanger' },
  { id: 'wardrobe', name: '衣橱', icon: 'closet' },
  { id: 'looks', name: '搭配册', icon: 'book' },
  { id: 'community', name: '社区', icon: 'chat' },
  { id: 'me', name: '我的', icon: 'smile' }
];
const TAB_IDS = TABS.map((t) => t.id);
const TAB_FALLBACK_ICON = 'dot';

const PATTERNS = [['solid', '纯色'], ['stripes', '条纹'], ['plaid', '格纹'], ['floral', '碎花'], ['dots', '波点'], ['denim', '牛仔']];
const PATTERN_LABEL = Object.fromEntries(PATTERNS);
const MATERIALS = ['棉', '棉质', '羊毛', '羊毛混纺', '羊绒混纺', '真丝', '雪纺', '针织', '牛仔', '皮革', '聚酯纤维', '尼龙', '亚麻', '灯芯绒', '丝绒', '帆布', '缎面', '莫代尔', '醋酸', '羽绒', '草编'];
const SKINS = ['#F4D9C4', '#EECDB2', '#E9C6AA', '#D9B08C', '#C99A72', '#B4825C', '#8E6144'];
const HAIRS = [['long', '长直发'], ['bob', '齐肩短发'], ['short', '利落短发'], ['bun', '丸子头'], ['ponytail', '马尾']];
const HAIR_COLORS = ['#1E1A18', '#30251F', '#3A2A22', '#5A3A28', '#7A5236', '#A8764B', '#C9A86A'];
const BODY_TYPES = ['梨形', '沙漏', '苹果', '倒三角', '矩形'];
const ITEM_SCENES = ['日常', '上班', '面试', '约会', '朋友聚会', '徒步', '运动'];
const SEASON_OPTIONS = ['春', '夏', '秋', '冬'];
const AI_MODELS = ['gpt-image-1', 'gpt-image-1-mini', 'dall-e-3', 'flux-1.1-pro', 'seedream-3.0'];
const AI_SIZES = [['1024x1536', '竖图 1024×1536'], ['1024x1024', '方图 1024×1024'], ['1536x1024', '横图 1536×1024'], ['auto', '自动']];
const ADJ_LABELS = { hero: '顶部问候', stage: '试穿舞台', scenes: '场景标签', recs: '推荐整套', quickbar: '快捷功能条', tray: '单品托盘' };

/* ============================================================
   状态：加载 / 归一化 / 保存
   ============================================================ */
function normalizeState(raw) {
  const base = buildSeed();
  if (!raw || typeof raw !== 'object') return base;
  const s = { ...base, ...raw };
  s.profile = { ...base.profile, ...(raw.profile || {}) };
  if (!Array.isArray(s.profile.ledger)) s.profile.ledger = [];
  s.settings = { ...base.settings, ...(raw.settings || {}) };
  s.settings.ai = { ...base.settings.ai, ...((raw.settings && raw.settings.ai) || {}) };
  const layout = (raw.settings && raw.settings.layout) || {};
  s.settings.layout = { ...layout, blocks: { ...(layout.blocks || {}) } };
  if (typeof s.settings.adjustMode !== 'boolean') s.settings.adjustMode = false;
  s.current = { ...base.current, ...(raw.current || {}) };
  if (!Array.isArray(s.current.itemIds)) s.current.itemIds = [];
  if (!SCENE_MAP[s.current.scene]) s.current.scene = 'date';
  s.weather = { ...base.weather, ...(raw.weather || {}) };
  if (!Array.isArray(s.weather.daily)) s.weather.daily = [];
  s.community = { ...base.community, ...(raw.community || {}) };
  s.community.posts = Array.isArray(s.community.posts) ? s.community.posts : [];
  s.community.pkBattles = Array.isArray(s.community.pkBattles) ? s.community.pkBattles : [];
  s.community.bounties = Array.isArray(s.community.bounties) ? s.community.bounties : [];
  s.models = Array.isArray(raw.models) && raw.models.length ? raw.models : base.models;
  s.wardrobe = Array.isArray(raw.wardrobe) ? raw.wardrobe : base.wardrobe;
  s.outfits = Array.isArray(raw.outfits) ? raw.outfits : base.outfits;
  s.calendar = raw.calendar && typeof raw.calendar === 'object' ? raw.calendar : base.calendar;
  s.categoryOrder = Array.isArray(raw.categoryOrder) && raw.categoryOrder.length ? raw.categoryOrder.filter((id) => CAT_MAP[id]) : base.categoryOrder.slice();
  for (const c of CATEGORIES) if (!s.categoryOrder.includes(c.id)) s.categoryOrder.push(c.id);
  s.pinnedCats = Array.isArray(raw.pinnedCats) ? raw.pinnedCats.filter((id) => CAT_MAP[id]) : [];
  if (!s.current.modelId || !s.models.some((m) => m.id === s.current.modelId)) s.current.modelId = s.models[0].id;
  return s;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return normalizeState(null);
    return normalizeState(JSON.parse(raw));
  } catch (err) {
    console.warn('读取本地数据失败，使用示例数据', err);
    return normalizeState(null);
  }
}

let state = loadState();
let saveTimer = null;

function save(immediate = false) {
  const write = () => {
    try {
      state.updatedAt = new Date().toISOString();
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (err) {
      if (!save._warned) {
        save._warned = true;
        toast('本地存储空间不足：图片较多时建议在「我的」导出备份，再删除部分图片或记录', { iconName: 'info', tone: 'warn', duration: 4500 });
      }
    }
  };
  if (immediate) { clearTimeout(saveTimer); saveTimer = null; write(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 260);
}

const ui = {
  tab: TAB_IDS.includes(state.settings.lastTab) ? state.settings.lastTab : 'fitting',
  trayGroup: 'clothing',
  stageMode: 'model',            // model | flat
  wardrobeView: ['all', 'category', 'grid', 'sets'].includes(safeGet(VIEW_KEY)) ? safeGet(VIEW_KEY) : 'category',
  search: '',
  sortMode: false,
  looksSeg: 'looks',             // looks | calendar
  commSeg: 'feed',               // feed | pk | bounty
  calY: new Date().getFullYear(),
  calM: new Date().getMonth(),
  selDate: toDateStr(),
  recs: [],
  recScene: null,
  recIndex: 0,
  aiBusy: false,
  aiShow: false,
  aiError: '',
  revealKey: false,
  sheetKind: null,
  openPost: null,
  openLook: null,
  armedKey: null,
  bountyOpen: {},
  review: null,
  intake: null,
  modelDraft: null,
  deleteModelArmed: null,
  publishDraft: null,
  rollback: null
};

function safeGet(key) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}

/* ============================================================
   基础查询与派生数据
   ============================================================ */
function findItem(id) { return state.wardrobe.find((it) => it.id === id) || null; }
function findOutfit(id) { return state.outfits.find((o) => o.id === id) || null; }
function modelById(id) { return state.models.find((m) => m.id === id) || state.models[0] || { id: 'm-default', name: '模特', gender: 'female', height: 165, weight: 52, bodyType: '矩形', skin: '#EAC8AC', hair: 'long', hairColor: '#30251F' }; }
function currentModel() { return modelById(state.current.modelId); }
function currentItems() { return state.current.itemIds.map(findItem).filter(Boolean); }
function slotOf(item) { return SLOT_BY_CAT[item.cat] || 'misc'; }
function slotRank(item) { const i = SLOT_ORDER.indexOf(slotOf(item)); return i < 0 ? 99 : i; }
function sortBySlot(items) { return items.slice().sort((a, b) => slotRank(a) - slotRank(b)); }
function sameSet(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const sa = a.slice().sort().join('|'), sb = b.slice().sort().join('|');
  return sa === sb;
}
function aiValid() {
  const ai = state.current.aiImage;
  if (!ai || !ai.url) return false;
  return sameSet(ai.items || [], state.current.itemIds) && (ai.modelId || state.current.modelId) === state.current.modelId;
}
function aiConfigured() {
  const ai = state.settings.ai || {};
  return /^https?:\/\//i.test(String(ai.endpoint || '').trim()) && !!String(ai.apiKey || '').trim();
}
function tintFor(it) { return mixHex(it.colorHex || '#D8C7B0', '#FBF5EC', 0.84); }
function orderedCats() {
  const order = state.categoryOrder.filter((id) => CAT_MAP[id]);
  const pinned = order.filter((id) => state.pinnedCats.includes(id));
  const rest = order.filter((id) => !state.pinnedCats.includes(id));
  return [...pinned, ...rest].map((id) => CAT_MAP[id]);
}
function cmpItem(a, b) {
  return (Number(!!b.pinned) - Number(!!a.pinned)) || ((a.order ?? 0) - (b.order ?? 0)) || String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
}
function searchMatched(it) {
  const q = ui.search.trim().toLowerCase();
  if (!q) return true;
  const hay = [it.name, it.colorName, it.material, SHAPE_LABEL[it.shape], CAT_MAP[it.cat] && CAT_MAP[it.cat].name, ...(it.tags || []), ...(it.scenes || []), ...(it.seasons || [])]
    .filter(Boolean).join(' ').toLowerCase();
  return q.split(/\s+/).filter(Boolean).every((t) => hay.includes(t));
}
function itemsOfCat(catId) {
  return state.wardrobe.filter((it) => it.cat === catId && searchMatched(it)).sort(cmpItem);
}
function orderedWardrobe() {
  const out = [];
  for (const c of orderedCats()) out.push(...itemsOfCat(c.id));
  const known = new Set(CATEGORIES.map((c) => c.id));
  const orphan = state.wardrobe.filter((it) => !known.has(it.cat) && searchMatched(it));
  return out.concat(orphan);
}
function dirtyCount() { return state.wardrobe.filter(isDirty).length; }
function bandNow() { return getTempBand(Number(state.weather.feels ?? state.weather.temp ?? 18), isRainy(state.weather)); }
function todayScene() {
  const day = new Date().getDay();
  const w = state.weather;
  if (day === 6) return 'friends';
  if (day === 0) return (!isRainy(w) && w.feels >= 10 && w.feels <= 26) ? 'hike' : 'friends';
  return 'work';
}
function addPoints(delta, title) {
  state.profile.points = Math.max(0, (state.profile.points || 0) + delta);
  state.profile.ledger = state.profile.ledger || [];
  state.profile.ledger.unshift({ id: uid('pl'), title, delta, date: toDateStr() });
  state.profile.ledger = state.profile.ledger.slice(0, 40);
}
function recordsStreak() {
  let streak = 0;
  let cur = toDateStr();
  if (!state.calendar[cur]) cur = addDaysStr(cur, -1);
  let guard = 0;
  while (state.calendar[cur] && guard < 3650) { streak++; cur = addDaysStr(cur, -1); guard++; }
  return streak;
}

/* ============================================================
   穿衣 / 记录 / 积分 等核心操作
   ============================================================ */
function markAiStale() {
  // 单品变化后不删除 AI 图，仅停止展示；保存搭配时只附带仍然匹配的成图
  if (state.current.aiImage && !aiValid()) ui.aiShow = false;
}
function toggleWear(id) {
  const it = findItem(id);
  if (!it) return;
  const slot = slotOf(it);
  let ids = state.current.itemIds.slice();
  if (ids.includes(id)) {
    ids = ids.filter((x) => x !== id);
    state.current.itemIds = ids; markAiStale();
    save(); render();
    return;
  }
  const cur = ids.map(findItem).filter(Boolean);
  const clash = cur.filter((c) => {
    const s = slotOf(c);
    if (s === slot) return true;
    if (slot === 'dress' && (s === 'top' || s === 'bottom')) return true;
    if ((slot === 'top' || slot === 'bottom') && s === 'dress') return true;
    return false;
  });
  let replaced = false;
  if (clash.length) {
    ids = ids.filter((x) => !clash.some((c) => c.id === x));
    replaced = clash.some((c) => slotOf(c) === slot);
  }
  ids.push(id);
  state.current.itemIds = ids;
  markAiStale();
  save(); render();
  if (replaced) toast(`已换成「${it.name}」`, { iconName: 'hanger' });
}
function removeWear(id) {
  state.current.itemIds = state.current.itemIds.filter((x) => x !== id);
  markAiStale(); save(); render();
}
function clearOutfit(silent = false) {
  if (!state.current.itemIds.length) { if (!silent) toast('舞台上还没有单品'); return; }
  state.current.itemIds = [];
  ui.aiShow = false; ui.recIndex = 0;
  save(); render();
  if (!silent) toast('已清空舞台，重新搭一套吧', { iconName: 'hanger' });
}
function setStageMode(v) {
  ui.stageMode = v === 'flat' ? 'flat' : 'model';
  ui.aiShow = false;
  render();
}
function setModel(id) {
  const m = modelById(id);
  state.current.modelId = m.id;
  const before = state.current.itemIds.length;
  state.current.itemIds = state.current.itemIds.filter((iid) => { const it = findItem(iid); return it && allowsModel(it, m); });
  ui.recs = []; ui.recScene = null; ui.recIndex = 0; ui.aiShow = false;
  markAiStale();
  save(); render();
  const dropped = before - state.current.itemIds.length;
  toast(`已切换模特：${m.name}${dropped ? `（移除了 ${dropped} 件不适用单品）` : ''}`, { iconName: 'user' });
}

function makeRecs(sceneId) {
  const model = currentModel();
  try {
    return generateRecommendations({ items: state.wardrobe, model, weather: state.weather, sceneId, count: 3, seed: Date.now() });
  } catch (err) {
    console.error(err);
    return [];
  }
}
function playScene(sceneId, opts = {}) {
  const scene = SCENE_MAP[sceneId];
  if (!scene) return;
  state.current.scene = sceneId;
  const recs = makeRecs(sceneId);
  ui.recs = recs; ui.recScene = sceneId; ui.recIndex = 0;
  save(); render();
  if (!recs.length) {
    toast('衣橱里还凑不出一整套，先添加几件核心单品吧', { iconName: 'info', tone: 'warn' });
  } else if (opts.today) {
    toast(`今日推荐 · ${scene.name}：为你搭了 ${recs.length} 套`, { iconName: 'sparkles', tone: 'good' });
  } else if (opts.announce) {
    toast(`已按「${scene.name}」重新推荐 ${recs.length} 套`, { iconName: 'sparkles' });
  }
}
function wearRec(recId, opts = {}) {
  const idx = ui.recs.findIndex((r) => r.id === recId);
  if (idx < 0) return;
  const rec = ui.recs[idx];
  const valid = rec.itemIds.filter((iid) => findItem(iid));
  state.current.itemIds = valid;
  state.current.scene = rec.scene;
  ui.recIndex = idx;
  ui.aiShow = false;
  markAiStale();
  save(); render();
  if (!opts.silent) toast(`已换上「${rec.title}」`, { iconName: 'sparkles', tone: 'good' });
}
function quickSwap() {
  if (!ui.recs.length) { playScene(state.current.scene, { announce: true }); return; }
  const next = ui.recs[(ui.recIndex + 1) % ui.recs.length];
  wearRec(next.id);
}
function moreRecs() {
  const scene = ui.recScene || state.current.scene;
  const recs = makeRecs(scene);
  if (!recs.length) { toast('暂时没有更多方案，检查一下衣橱里的核心单品是否齐全', { iconName: 'info', tone: 'warn' }); return; }
  ui.recs = recs; ui.recIndex = 0;
  render();
  toast(`又换了 ${recs.length} 套新方案`, { iconName: 'refresh' });
}

function recordDay(dateStr, { itemIds, modelId, scene, note = '' }) {
  const ids = Array.from(new Set(itemIds || [])).filter((iid) => findItem(iid));
  if (!ids.length) return false;
  const prev = state.calendar[dateStr];
  if (prev) {
    for (const pid of prev.itemIds || []) {
      const old = findItem(pid);
      if (old) {
        old.wearCount = Math.max(0, (old.wearCount || 0) - 1);
        old.unwashedCount = Math.max(0, (old.unwashedCount || 0) - 1);
      }
    }
  }
  const when = dateFromStr(dateStr);
  when.setHours(12, 0, 0, 0);
  const iso = when.toISOString();
  for (const iid of ids) {
    const it = findItem(iid);
    if (!it) continue;
    it.wearCount = (it.wearCount || 0) + 1;
    it.unwashedCount = (it.unwashedCount || 0) + 1;
    it.lastWornAt = iso;
    it.updatedAt = new Date().toISOString();
  }
  state.calendar[dateStr] = { date: dateStr, itemIds: ids, modelId: modelId || state.current.modelId, scene: scene || state.current.scene, note: note || '', createdAt: new Date().toISOString() };
  const isFirstToday = dateStr === toDateStr() && !prev;
  if (isFirstToday) addPoints(10, '每日首次记录穿搭');
  return true;
}
function undoDay(dateStr) {
  const e = state.calendar[dateStr];
  if (!e) return false;
  for (const pid of e.itemIds || []) {
    const old = findItem(pid);
    if (old) {
      old.wearCount = Math.max(0, (old.wearCount || 0) - 1);
      old.unwashedCount = Math.max(0, (old.unwashedCount || 0) - 1);
    }
  }
  delete state.calendar[dateStr];
  return true;
}
function recordTodayFromStage() {
  const items = currentItems();
  if (!items.length) { toast('先在舞台上穿几件单品，再记入日历', { iconName: 'info' }); return; }
  const today = toDateStr();
  const prevNote = state.calendar[today] ? state.calendar[today].note : '';
  recordDay(today, { itemIds: state.current.itemIds, modelId: state.current.modelId, scene: state.current.scene, note: prevNote });
  save(); render();
  toast(`已记入 ${fmtCN(today)} 的穿搭日历`, { iconName: 'calendar', tone: 'good' });
}
function replayEntry(dateStr) {
  const e = state.calendar[dateStr];
  if (!e) return;
  const m = modelById(e.modelId);
  state.current.modelId = m.id;
  state.current.itemIds = (e.itemIds || []).filter((id) => { const it = findItem(id); return it && allowsModel(it, m); });
  state.current.scene = e.scene || state.current.scene;
  ui.recs = []; ui.recScene = null; ui.aiShow = false;
  markAiStale();
  if (ui.tab !== 'fitting') switchTab('fitting');
  save(); render({ scrollTop: true });
  toast('已把这套放回试衣间，可继续调整或记入今天', { iconName: 'refresh', tone: 'good' });
}
function markWashed(id) {
  const it = findItem(id);
  if (!it) return;
  it.unwashedCount = 0; it.updatedAt = new Date().toISOString();
  save(); render();
  toast(`「${it.name}」已洗净，可以放心再穿`, { iconName: 'laundry', tone: 'good' });
}
function washAllDirty() {
  const list = state.wardrobe.filter(isDirty);
  if (!list.length) return;
  list.forEach((it) => { it.unwashedCount = 0; it.updatedAt = new Date().toISOString(); });
  save(); render();
  toast(`已把 ${list.length} 件待洗单品标记为已洗`, { iconName: 'laundry', tone: 'good' });
}
function toggleFavorite(id) {
  const it = findItem(id);
  if (!it) return;
  it.favorite = !it.favorite; it.updatedAt = new Date().toISOString();
  save(); render();
  toast(it.favorite ? `已喜欢「${it.name}」` : `已取消「${it.name}」的喜欢`, { iconName: it.favorite ? 'heartFill' : 'heart' });
}

/* ============================================================
   试衣间视图
   ============================================================ */
function adjHandles() {
  return `<span class="adj-handle adj-move" data-adj-handle="move" title="拖拽移动" aria-hidden="true">${icon('grip', 14)}</span><span class="adj-handle adj-resize" data-adj-handle="resize" title="拖拽缩放" aria-hidden="true"></span>`;
}
function stageVisualHTML() {
  const items = currentItems();
  const model = currentModel();
  const showAI = ui.aiShow && aiValid();
  if (showAI) return `<img class="stage-ai-img" src="${state.current.aiImage.url}" alt="AI 试穿效果图" referrerpolicy="no-referrer">`;
  if (ui.stageMode === 'flat') {
    const d = new Date();
    return flatLaySVG(items, { dateLabel: `${d.getMonth() + 1}月${d.getDate()}日` });
  }
  return modelSVG(model, items, { className: 'model-svg' });
}
function wornPillsHTML(items) {
  if (!items.length) return '<span class="worn-empty">还没选单品，点下方卡片开始试穿</span>';
  return sortBySlot(items).map((it) => `<button type="button" class="wpill" data-act="remove-wear" data-id="${it.id}" title="脱下 ${esc(it.name)}"><i style="background:${esc(it.colorHex)}"></i><span>${esc(it.name)}</span>${icon('x', 11)}</button>`).join('');
}
function recCardHTML(rec, i) {
  const items = rec.itemIds.map(findItem).filter(Boolean);
  const active = sameSet(rec.itemIds, state.current.itemIds);
  const names = sortBySlot(items).map((it) => it.name).join('、');
  return `<article class="rec-card ${active ? 'on' : ''}">
    <div class="rec-cover">${modelSVG(currentModel(), items)}<span class="rec-score">${rec.score}<small>分</small></span></div>
    <div class="rec-info">
      <h3>${esc(rec.title)}</h3>
      <p class="rec-items">${esc(names)}</p>
      <p class="rec-reason">${esc((rec.reasons && rec.reasons[0]) || '')}</p>
      <div class="rec-actions">
        <button type="button" class="btn btn-primary btn-xs" data-act="wear-rec" data-id="${rec.id}">${active ? '已穿上' : '穿上这套'}</button>
        <button type="button" class="btn btn-line btn-xs" data-act="review-rec" data-id="${rec.id}">点评</button>
      </div>
    </div>
  </article>`;
}
function trayCardHTML(it) {
  const worn = state.current.itemIds.includes(it.id);
  return `<button type="button" class="icard ${worn ? 'worn' : ''}" data-act="toggle-wear" data-id="${it.id}" aria-pressed="${worn}">
    <div class="icard-thumb" style="--tint:${tintFor(it)}">${itemVisual(it)}${worn ? `<span class="icard-check">${icon('check', 12)}</span>` : ''}</div>
    <p class="icard-name">${esc(it.name)}</p>
    <p class="icard-meta"><i style="background:${esc(it.colorHex)}"></i>${esc(it.colorName)} · ${esc(SHAPE_LABEL[it.shape] || '')}</p>
  </button>`;
}
function viewFitting() {
  const model = currentModel();
  const items = currentItems();
  const scene = SCENE_MAP[state.current.scene] || SCENES[0];
  const w = state.weather;
  const band = bandNow();
  const adj = !!state.settings.adjustMode;
  const hour = new Date().getHours();
  const greet = hour < 5 ? '夜深了' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';
  const d = new Date();
  const handle = adj ? adjHandles() : '';
  const pal = paletteOf(items);
  const showAI = ui.aiShow && aiValid();
  const tag = showAI ? 'AI 成图' : ui.stageMode === 'flat' ? '实拍平铺' : '图层试穿';
  const group = GROUPS.find((g) => g.id === ui.trayGroup) || GROUPS[0];
  const groupCatIds = CATEGORIES.filter((c) => c.group === group.id).map((c) => c.id);
  const trayItems = orderedWardrobe().filter((it) => groupCatIds.includes(it.cat) && allowsModel(it, model));

  return `<div class="view view-fitting ${adj ? 'adjusting' : ''}" data-view="fitting">
    <header class="hero adj-block" data-adj="hero">
      ${handle}
      <div class="hero-top">
        <div class="brand">
          <div class="brand-mark">时</div>
          <div>
            <h1 class="brand-name">万象时册</h1>
            <p class="brand-date">${d.getMonth() + 1}月${d.getDate()}日 · ${weekdayCN(toDateStr())}</p>
          </div>
        </div>
        <div class="hero-actions">
          <button type="button" class="weather-pill" data-act="open-weather" aria-label="查看与设置天气">
            ${icon(weatherIcon(w.code, w.text), 19)}
            <span><b>${Math.round(w.temp)}°</b><small>${esc(w.city)} · ${esc(w.text)}</small></span>
          </button>
          <button type="button" class="avatar-btn" data-act="open-models" aria-label="切换模特">
            ${model.photo ? `<img src="${model.photo}" alt="${esc(model.name)}">` : modelAvatarSVG(model, 42)}
          </button>
        </div>
      </div>
      <p class="hero-greet">${greet}，${esc(state.profile.name)} · 今天体感 ${Math.round(w.feels)}° <b>${band.label}</b>，${esc(band.note)}${isRainy(w) ? '，出门记得带伞。' : '。'}</p>
    </header>

    ${ui.aiError ? `<div class="ai-error">${icon('info', 16)}<p>${esc(ui.aiError)}</p><button type="button" class="icon-btn sm plain" data-act="dismiss-ai-error" aria-label="关闭提示">${icon('x', 14)}</button></div>` : ''}

    <section class="card stage-card adj-block" data-adj="stage">
      ${handle}
      <div class="stage-main">
        <div class="stage-canvas" id="stage-canvas">
          ${stageVisualHTML()}
          <span class="stage-tag">${tag}</span>
          ${aiValid() ? `<button type="button" class="stage-chip" data-act="toggle-ai-view">${showAI ? '看图层' : '看 AI 图'}</button>` : ''}
          ${pal.length ? `<div class="stage-palette">${pal.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</div>` : ''}
          ${ui.aiBusy ? `<div class="stage-loading"><span class="spinner"></span><b>AI 正在为你试穿…</b><small>通常需要 10–60 秒，可继续浏览其他页面</small></div>` : ''}
        </div>
        <div class="stage-rail">
          <div class="rail-seg" role="group" aria-label="展示方式">
            <button type="button" class="${ui.stageMode !== 'flat' ? 'on' : ''}" data-act="stage-mode" data-v="model">${icon('user', 15)}<span>模特图</span></button>
            <button type="button" class="${ui.stageMode === 'flat' ? 'on' : ''}" data-act="stage-mode" data-v="flat">${icon('image', 15)}<span>实拍图</span></button>
          </div>
          <button type="button" class="rail-ai" data-act="run-ai" ${ui.aiBusy ? 'disabled' : ''}>
            ${ui.aiBusy ? `<span class="spinner" style="width:22px;height:22px"></span><span>生成中</span>` : `${icon('wandStar', 20)}<span>AI 试穿</span><small>${aiConfigured() ? '已配置接口' : '去配置'}</small>`}
          </button>
          <button type="button" class="rail-btn" data-act="open-save">${icon('bookmark', 17)}<span>存搭配</span></button>
        </div>
      </div>
      <div class="stage-foot">
        <div class="worn-strip">${wornPillsHTML(items)}</div>
        <button type="button" class="foot-clear" data-act="clear-outfit">${icon('trash', 14)}清空</button>
      </div>
    </section>

    <section class="adj-block scenes-wrap" data-adj="scenes">
      ${handle}
      <div class="scene-row">
        <button type="button" class="scene-chip today" data-act="today-rec">${icon('sparkles', 15)}<span>今日推荐</span></button>
        ${SCENES.map((s) => `<button type="button" class="scene-chip ${state.current.scene === s.id ? 'on' : ''}" data-act="pick-scene" data-id="${s.id}" style="--sc:${s.accent}">${icon(s.icon, 15)}<span>${s.name}</span></button>`).join('')}
      </div>
      <p class="scene-note"><b>${scene.name}</b> · ${esc(scene.subtitle)} <span>｜体感 ${Math.round(w.feels)}° ${band.label}，${esc(band.note)}</span></p>
    </section>

    ${ui.recs.length ? `<section class="adj-block" data-adj="recs">
      ${handle}
      <div class="sec-head"><h2>${icon('sparkles', 15)}${esc((SCENE_MAP[ui.recScene] || scene).name)} · 推荐整套</h2><button type="button" class="link-btn" data-act="more-recs">${icon('refresh', 13)}换一批</button></div>
      <div class="rec-row">${ui.recs.map(recCardHTML).join('')}</div>
    </section>` : ''}

    <div class="card quickbar adj-block" data-adj="quickbar">
      ${handle}
      <button type="button" class="qbtn" data-act="record-today">${icon('calendar', 20)}<span>记入日历</span></button>
      <button type="button" class="qbtn" data-act="open-review">${icon('sparkles', 20)}<span>穿搭点评</span></button>
      <button type="button" class="qbtn" data-act="quick-swap">${icon('refresh', 20)}<span>换一套</span></button>
      <button type="button" class="qbtn ${adj ? 'on' : ''}" data-act="toggle-adjust">${icon('sliders', 20)}<span>${adj ? '退出调整' : '调整模式'}</span></button>
    </div>

    <section class="card tray-card adj-block" data-adj="tray">
      ${handle}
      <div class="tray-head">
        <div class="seg tray-seg" role="tablist">
          ${GROUPS.map((g) => {
            const n = orderedWardrobe().filter((it) => CATEGORIES.some((c) => c.group === g.id && c.id === it.cat)).length;
            return `<button type="button" class="${ui.trayGroup === g.id ? 'on' : ''}" data-act="tray-group" data-id="${g.id}">${g.name}<small>${n}</small></button>`;
          }).join('')}
        </div>
      </div>
      ${trayItems.length
        ? `<div class="tray-scroll">${trayItems.map(trayCardHTML).join('')}</div>`
        : `<div class="tray-empty">这一组还没有可用的单品${state.wardrobe.length ? '' : '，先去衣橱入库吧'}<br><button type="button" class="btn btn-line btn-sm" style="margin-top:8px" data-act="go-tab" data-tab="wardrobe">去衣橱添加</button></div>`}
      <p class="tray-hint">${icon('info', 13)} 点卡片即穿脱；同一衣位再点一件会直接替换；连衣裙与上装、下装互斥</p>
    </section>
  </div>`;
}

/* ============================================================
   衣橱视图
   ============================================================ */
function emptyHTML({ ico = 'hanger', title = '', text = '', btn = '' }) {
  return `<div class="card empty"><div class="empty-ico">${icon(ico, 28)}</div><p class="empty-title">${esc(title)}</p><p class="empty-text">${esc(text)}</p>${btn}</div>`;
}
function wcardHTML(it, inSheet = false) {
  const dirty = isDirty(it);
  const sorting = ui.sortMode && !inSheet;
  return `<article class="wcard ${it.pinned ? 'pinned' : ''}" data-id="${it.id}">
    <div class="wcard-thumb" style="--tint:${tintFor(it)}">
      ${itemVisual(it)}
      ${it.pinned && !sorting ? `<span class="wcard-pin">${icon('pin', 11)}</span>` : ''}
      ${dirty ? '<span class="wcard-dirty">待洗</span>' : ''}
      ${sorting
        ? `<div class="sort-bar">
            <button type="button" data-act="item-top" data-id="${it.id}" aria-label="置顶" title="置顶">${icon('pin', 12)}</button>
            <button type="button" data-act="item-up" data-id="${it.id}" aria-label="上移" title="上移">↑</button>
            <button type="button" data-act="item-down" data-id="${it.id}" aria-label="下移" title="下移">↓</button>
          </div>`
        : `<button type="button" class="wcard-more" data-act="open-item-menu" data-id="${it.id}" aria-label="更多操作">${icon('more', 15)}</button>`}
    </div>
    <div class="wcard-body">
      <p class="wcard-name">${esc(it.name)}</p>
      <p class="wcard-meta"><i style="background:${esc(it.colorHex)}"></i>${esc(it.colorName)} · ${esc(SHAPE_LABEL[it.shape] || (CAT_MAP[it.cat] && CAT_MAP[it.cat].name) || '')}</p>
      <p class="wcard-wear">${it.wearCount ? `穿过 ${it.wearCount} 次` : '还没穿过'}${it.favorite ? ' · 喜欢' : ''}</p>
    </div>
  </article>`;
}
function catSectionHTML(c, items, index, total) {
  const pin = state.pinnedCats.includes(c.id);
  return `<section class="cat-sec" data-cat="${c.id}">
    <div class="cat-head">
      <h3 class="cat-title">${esc(c.name)}</h3><span class="cat-count">${items.length}</span>
      ${pin && !ui.sortMode ? `<span class="cat-pin-flag" title="已置顶">${icon('pin', 12)}</span>` : ''}
      <span class="spacer"></span>
      ${ui.sortMode
        ? `<div class="sort-tools">
            <button type="button" data-act="cat-pin" data-id="${c.id}">${icon('pin', 12)}${pin ? '取消' : '置顶'}</button>
            <button type="button" data-act="cat-front" data-id="${c.id}">置前</button>
            <button type="button" data-act="cat-up" data-id="${c.id}" ${index === 0 ? 'disabled' : ''} aria-label="上移类目">${icon('arrowUp', 13)}</button>
            <button type="button" data-act="cat-down" data-id="${c.id}" ${index >= total - 1 ? 'disabled' : ''} aria-label="下移类目">${icon('arrowDown', 13)}</button>
          </div>`
        : `<button type="button" class="cat-more" data-act="open-cat-menu" data-id="${c.id}" aria-label="${esc(c.name)}更多操作">${icon('more', 16)}</button>`}
    </div>
    <div class="cat-row">${items.map(wcardHTML).join('')}</div>
  </section>`;
}
function catTileHTML(c, items) {
  const pin = state.pinnedCats.includes(c.id);
  const first = items[0];
  const tint = mixHex(first.colorHex || '#D8C7B0', '#F8F1E7', 0.7);
  const shapes = Array.from(new Set(items.map((it) => SHAPE_LABEL[it.shape]).filter(Boolean))).slice(0, 2).join(' / ');
  return `<button type="button" class="cat-tile ${pin ? 'pinned' : ''}" data-act="open-cat" data-id="${c.id}" style="--tile:${tint}">
    <span class="tile-count">${items.length} 件</span>
    <span class="tile-name">${esc(c.name)}</span>
    <span class="tile-sub">${esc(shapes || c.name)}</span>
    <span class="tile-visual">${itemVisual(first)}</span>
    ${items[1] ? `<span class="tile-visual tile-visual-2">${itemVisual(items[1])}</span>` : ''}
    ${pin ? `<span class="tile-pin">${icon('pin', 13)}</span>` : ''}
  </button>`;
}

function wardrobeResultsHTML() {
  const q = ui.search.trim();
  const view = ui.wardrobeView;
  if (view === 'all') {
    const list = orderedWardrobe();
    if (!list.length) {
      return q
        ? emptyHTML({ ico: 'search', title: `没有找到「${q}」`, text: '换个关键词试试，比如“白衬衫”“针织”“牛仔”，或清空搜索查看全部单品。' })
        : emptyHTML({ ico: 'hanger', title: '衣橱还是空的', text: '点右上角「拍照入库」，把第一件衣服收进来；也可以导入 JSON 备份。', btn: `<button type="button" class="btn btn-primary btn-sm" data-act="open-add-item">${icon('camera', 15)}拍照入库</button>` });
    }
    return `<div class="result-meta"><span>${q ? `“${esc(q)}” 找到 <b>${list.length}</b> 件` : `全部单品 <b>${list.length}</b> 件`}</span><span>${icon(ui.sortMode ? 'sort' : 'pin', 12)} ${ui.sortMode ? '用卡片右上角按钮排序' : '已置顶与类目顺序优先'}</span></div>
      <div class="wgrid">${list.map(wcardHTML).join('')}</div>`;
  }
  if (view === 'category') {
    const cats = orderedCats().map((c) => ({ c, items: itemsOfCat(c.id) })).filter((x) => x.items.length);
    if (!cats.length) {
      return q
        ? emptyHTML({ ico: 'search', title: `没有找到「${q}」`, text: '换个关键词试试，或切换到「全部」查看所有单品。' })
        : emptyHTML({ ico: 'closet', title: '衣橱还是空的', text: '点右上角「拍照入库」，把第一件衣服收进来。', btn: `<button type="button" class="btn btn-primary btn-sm" data-act="open-add-item">${icon('camera', 15)}拍照入库</button>` });
    }
    const total = cats.reduce((n, x) => n + x.items.length, 0);
    return `<div class="result-meta"><span>${q ? `“${esc(q)}” 找到 <b>${total}</b> 件` : `${cats.length} 个类目 · ${total} 件单品`}</span><span>横向滑动查看</span></div>
      ${cats.map(({ c, items }, i) => catSectionHTML(c, items, i, cats.length)).join('')}
      ${ui.sortMode ? `<button type="button" class="btn btn-line btn-block btn-sm" data-act="open-cat-manager">${icon('sort', 15)}管理类目顺序与置顶</button>` : ''}`;
  }
  if (view === 'grid') {
    const cats = orderedCats().map((c) => ({ c, items: itemsOfCat(c.id) })).filter((x) => x.items.length);
    if (!cats.length) {
      return q
        ? emptyHTML({ ico: 'search', title: `没有找到「${q}」`, text: '换个关键词试试，或切换到「全部」查看所有单品。' })
        : emptyHTML({ ico: 'closet', title: '衣橱还是空的', text: '点右上角「拍照入库」，把第一件衣服收进来。', btn: `<button type="button" class="btn btn-primary btn-sm" data-act="open-add-item">${icon('camera', 15)}拍照入库</button>` });
    }
    return `<div class="result-meta"><span>${cats.length} 个类目${q ? ` · 匹配 ${cats.reduce((n, x) => n + x.items.length, 0)} 件` : ''}</span><span>点类目查看全部单品</span></div>
      <div class="cat-grid">${cats.map(({ c, items }) => catTileHTML(c, items)).join('')}</div>
      <button type="button" class="btn btn-line btn-block btn-sm" style="margin-top:12px" data-act="open-cat-manager">${icon('sort', 15)}管理类目顺序与置顶</button>`;
  }
  // 按套装
  const outfits = state.outfits;
  const used = new Set(outfits.flatMap((o) => o.itemIds || []));
  const rest = orderedWardrobe().filter((it) => !used.has(it.id));
  const setsHtml = outfits.length
    ? outfits.map((o) => {
      const its = (o.itemIds || []).map(findItem).filter(Boolean);
      const m = modelById(o.modelId);
      return `<button type="button" class="set-card" data-act="open-look" data-id="${o.id}">
        <div class="set-cover">${o.aiImage ? `<img src="${o.aiImage}" alt="" style="width:100%;height:100%;object-fit:cover" referrerpolicy="no-referrer">` : modelSVG(m, its)}</div>
        <div class="set-info"><h3>${esc(o.title)}</h3><p class="set-items">${its.map((it) => esc(it.name)).join(' · ') || '单品已删除'}</p><p>${its.length} 件 · ${esc((SCENE_MAP[o.scene] || {}).name || '日常')} · ${o.privacy === 'public' ? '公开' : '私密'}</p></div>
      </button>`;
    }).join('')
    : '<p class="set-empty">还没有保存过整套搭配，去试衣间搭一套并点「存搭配」吧。</p>';
  return `<div class="result-meta"><span>按搭配册里的套装归组${q ? ` · 仅匹配“${esc(q)}”` : ''}</span><span>${outfits.length} 套</span></div>
    <div class="sets-list">${setsHtml}</div>
    ${rest.length ? `<div class="cat-head"><h3 class="cat-title">未成组的单品</h3><span class="cat-count">${rest.length}</span><span class="spacer"></span></div><div class="wgrid">${rest.map(wcardHTML).join('')}</div>` : ''}`;
}

function viewWardrobe() {
  return `<div class="view view-wardrobe" data-view="wardrobe">
    <header class="page-head">
      <div>
        <h1 class="page-title">衣橱</h1>
        <p class="page-sub">${state.wardrobe.length} 件单品 · ${orderedCats().filter((c) => state.wardrobe.some((it) => it.cat === c.id)).length} 个类目${dirtyCount() ? ` · ${dirtyCount()} 件待洗` : ''}</p>
      </div>
      <div class="head-actions">
        <button type="button" class="icon-btn ${ui.sortMode ? 'on' : ''}" data-act="toggle-sort" aria-label="编辑排序" title="编辑排序">${icon('sort', 18)}</button>
        <button type="button" class="btn btn-primary btn-sm" data-act="open-add-item">${icon('camera', 15)}拍照入库</button>
      </div>
    </header>
    <div class="search-bar">
      ${icon('search', 17)}
      <input id="wardrobe-search" type="search" placeholder="搜索名称 / 颜色 / 材质 / 标签" value="${esc(ui.search)}" data-input="search" autocomplete="off" enterkeyhint="search">
      <button type="button" class="icon-btn sm plain ${ui.search ? '' : 'hidden'}" id="search-clear" data-act="clear-search" aria-label="清空搜索">${icon('x', 15)}</button>
    </div>
    <div class="seg seg-4 seg-wrap" role="tablist">
      ${[['all', '全部', 'layers'], ['category', '按类目', 'hanger'], ['grid', '类目宫格', 'grid'], ['sets', '按套装', 'bookcase']].map(([id, name, ic]) => `<button type="button" class="${ui.wardrobeView === id ? 'on' : ''}" data-act="wardrobe-view" data-v="${id}">${icon(ic, 14)}${name}</button>`).join('')}
    </div>
    ${ui.sortMode ? `<div class="sort-banner"><span>排序模式：类目用「置顶 / 置前 / ↑↓」，单品用卡片右上角按钮调整顺序</span><button type="button" class="btn btn-primary btn-xs" data-act="toggle-sort">完成</button></div>` : ''}
    <div id="wardrobe-results">${wardrobeResultsHTML()}</div>
  </div>`;
}

/* ============================================================
   搭配册 + 穿搭日历视图
   ============================================================ */
function looksGridHTML() {
  if (!state.outfits.length) {
    return emptyHTML({
      ico: 'book', title: '还没有保存的搭配',
      text: '在试衣间搭好一套后点「存搭配」，效果图、单品清单与可见范围都会保存在这里。',
      btn: `<button type="button" class="btn btn-primary btn-sm" data-act="go-tab" data-tab="fitting">${icon('hanger', 15)}去试衣间搭一套</button>`
    });
  }
  return `<div class="looks-grid">${state.outfits.map((o) => {
    const its = (o.itemIds || []).map(findItem).filter(Boolean);
    const m = modelById(o.modelId);
    const sc = SCENE_MAP[o.scene] || SCENES[0];
    const cover = o.aiImage
      ? `<img src="${o.aiImage}" alt="${esc(o.title)}" referrerpolicy="no-referrer">`
      : modelSVG(m, its, { className: 'model-svg' });
    return `<article class="look-card" role="button" tabindex="0" data-act="open-look" data-id="${o.id}">
      <div class="look-cover">${cover}
        <span class="look-badge ${o.aiImage ? 'ai' : ''}">${o.aiImage ? `${icon('wandStar', 11)}AI 效果图` : `${icon(sc.icon, 11)}${sc.name}`}</span>
      </div>
      <div class="look-body">
        <p class="look-title">${esc(o.title)}</p>
        <p class="look-meta">
          <span>${icon(o.privacy === 'public' ? 'globe' : 'lock', 11)}${o.privacy === 'public' ? '公开' : '私密'}</span>
          <span>${its.length} 件</span>
          <span>${icon('heart', 11)}${o.likes || 0}</span>
        </p>
      </div>
    </article>`;
  }).join('')}</div>`;
}
function calendarDetailHTML() {
  const ds = ui.selDate;
  const e = state.calendar[ds];
  const y = Number(ds.slice(0, 4)), mon = Number(ds.slice(5, 7)) - 1, dnum = Number(ds.slice(8, 10));
  const isToday = ds === toDateStr();
  const label = `${mon + 1}月${dnum}日 ${weekdayCN(ds)}`;
  if (!e) {
    return `<section class="card cal-detail">
      <div class="empty" style="padding:16px 8px 14px">
        <div class="empty-ico">${icon('calendar', 26)}</div>
        <p class="empty-title">${label}${isToday ? ' · 今天' : ''} 还没有记录</p>
        <p class="empty-text">可以把当前试衣间的搭配记到这一天，或者回试衣间重新挑一套。</p>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" data-act="record-selected">把当前搭配记在这天</button>
          <button type="button" class="btn btn-line btn-sm" data-act="go-tab" data-tab="fitting">去试衣间</button>
        </div>
      </div>
    </section>`;
  }
  const its = (e.itemIds || []).map(findItem).filter(Boolean);
  const m = modelById(e.modelId);
  const sc = SCENE_MAP[e.scene] || SCENES[0];
  return `<section class="card cal-detail">
    <div class="entry-top">
      <div class="entry-cover">${modelSVG(m, its)}</div>
      <div class="entry-info">
        <p class="entry-date">${mon + 1}月${dnum}日 · ${weekdayCN(ds)}${isToday ? ' · 今天' : ''} · ${esc(m.name)}</p>
        <h3 class="entry-title">${sc.name} · ${its.length} 件${its.some(isDirty) ? ' · 含待洗' : ''}</h3>
        <p class="entry-items">${its.map((it) => esc(it.name)).join(' · ') || '单品已删除'}</p>
        ${e.note ? `<p class="entry-note">${esc(e.note)}</p>` : ''}
      </div>
    </div>
    <div class="entry-actions">
      <button type="button" class="btn btn-primary btn-sm" data-act="replay-entry" data-date="${ds}">${icon('refresh', 15)}再穿一次</button>
      <button type="button" class="btn btn-line btn-sm" data-act="download-entry" data-date="${ds}">${icon('download', 15)}存效果图</button>
      <button type="button" class="icon-btn sm" data-act="delete-entry" data-date="${ds}" aria-label="删除这天的记录" title="删除这天的记录">${icon('trash', 15)}</button>
    </div>
  </section>`;
}
function calendarStatsHTML() {
  const dates = Object.keys(state.calendar).sort();
  const total = dates.length;
  const streak = recordsStreak();
  let longest = 0, run = 0, prev = null;
  for (const ds of dates) {
    if (prev && daysBetween(prev, ds) === 1) run++; else run = 1;
    longest = Math.max(longest, run);
    prev = ds;
  }
  const top = state.wardrobe.slice().sort((a, b) => (b.wearCount || 0) - (a.wearCount || 0)).slice(0, 3).filter((it) => (it.wearCount || 0) > 0);
  const maxWear = Math.max(1, top[0] ? top[0].wearCount : 1);
  const dirtyAll = state.wardrobe.filter(isDirty).sort((a, b) => (b.unwashedCount || 0) - (a.unwashedCount || 0));
  return `<section class="card cal-stats">
    <div class="sec-head" style="padding-bottom:9px"><h2>${icon('flame', 15)}穿着统计与洗护</h2>${dirtyAll.length ? `<button type="button" class="link-btn" data-act="wash-all">${icon('laundry', 13)}全部标为已洗</button>` : ''}</div>
    <div class="stat-grid">
      <div class="stat"><div class="stat-num">${total}<small>天</small></div><div class="stat-label">累计记录</div></div>
      <div class="stat"><div class="stat-num">${streak}<small>天</small></div><div class="stat-label">当前连续</div></div>
      <div class="stat"><div class="stat-num">${longest}<small>天</small></div><div class="stat-label">最长连续</div></div>
    </div>
    ${top.length ? `<div class="wash-title">最常穿的单品<small>累计穿着次数</small></div>
      ${top.map((it) => `<div class="wash-item">
        <div class="wash-vis">${itemVisual(it)}</div>
        <div class="wash-info"><b>${esc(it.name)}</b><small>穿过 ${it.wearCount} 次${it.lastWornAt ? ` · 上次 ${timeAgo(it.lastWornAt)}` : ''}</small><div class="wash-bar"><i style="width:${Math.round((it.wearCount / maxWear) * 100)}%"></i></div></div>
      </div>`).join('')}` : ''}
    <div class="wash-title">该洗了<small>${dirtyAll.length ? `${dirtyAll.length} 件待洗` : '都很干净'}</small></div>
    ${dirtyAll.length ? dirtyAll.slice(0, 6).map((it) => `<div class="wash-item">
      <div class="wash-vis">${itemVisual(it)}</div>
      <div class="wash-info"><b>${esc(it.name)}</b><small>${washLabel(it)} · 穿过 ${it.wearCount || 0} 次 · 上限 ${washThreshold(it)} 次</small><div class="wash-bar hot"><i style="width:${Math.min(100, Math.round(((it.unwashedCount || 0) / washThreshold(it)) * 100))}%"></i></div></div>
      <button type="button" class="btn btn-line btn-xs wash-act" data-act="mark-washed" data-id="${it.id}">${icon('laundry', 13)}已洗</button>
    </div>`).join('') : `<p class="hint-line">目前没有达到清洗上限的单品。薄上衣连穿 2 次、下装 3 次、外套 6 次后会提醒你清洗。</p>`}
    ${dirtyAll.length > 6 ? `<p class="hint-line" style="margin-top:6px">还有 ${dirtyAll.length - 6} 件待洗单品，可在衣橱中查看（带「待洗」标记）。</p>` : ''}
  </section>`;
}
function calendarHTML() {
  const y = ui.calY, m = ui.calM;
  const cells = monthCells(y, m);
  const entries = state.calendar;
  const monthCount = Object.keys(entries).filter((ds) => { const d = dateFromStr(ds); return d.getFullYear() === y && d.getMonth() === m; }).length;
  return `<section class="card cal-card">
    <div class="cal-head">
      <button type="button" class="icon-btn" data-act="cal-prev" aria-label="上个月">${icon('chevronLeft', 18)}</button>
      <h3 class="cal-month">${monthTitle(y, m)}</h3>
      <button type="button" class="icon-btn" data-act="cal-next" aria-label="下个月">${icon('chevronRight', 18)}</button>
    </div>
    <div class="cal-week">${['一', '二', '三', '四', '五', '六', '日'].map((w) => `<span>${w}</span>`).join('')}</div>
    <div class="cal-grid">${cells.map((c) => {
      const e = entries[c.dateStr];
      const acc = e ? ((SCENE_MAP[e.scene] || {}).accent || '#B4754C') : '';
      return `<button type="button" class="cal-cell ${c.inMonth ? '' : 'out'} ${e ? 'has' : ''} ${c.isToday ? 'today' : ''} ${c.dateStr === ui.selDate ? 'sel' : ''}" data-act="cal-pick" data-date="${c.dateStr}" aria-label="${c.dateStr}${e ? ' 有记录' : ''}">
        <span>${c.day}</span>${e ? `<i class="cal-dot" style="background:${acc}"></i>` : ''}
      </button>`;
    }).join('')}</div>
    <p class="hint-line" style="text-align:center;margin-top:8px">${monthCount ? `本月已记录 ${monthCount} 天，点带色点的日期查看详情` : '本月还没有记录，把今天穿什么记下来吧'}</p>
  </section>
  ${calendarDetailHTML()}
  ${calendarStatsHTML()}`;
}
function viewLooks() {
  return `<div class="view view-looks" data-view="looks">
    <header class="page-head">
      <div>
        <h1 class="page-title">搭配册</h1>
        <p class="page-sub">${state.outfits.length} 套搭配 · ${Object.keys(state.calendar).length} 天穿搭记录</p>
      </div>
      <div class="head-actions">
        ${ui.looksSeg === 'looks'
          ? `<button type="button" class="btn btn-primary btn-sm" data-act="open-save">${icon('plus', 15)}存当前搭配</button>`
          : `<button type="button" class="btn btn-primary btn-sm" data-act="record-today">${icon('plus', 15)}记今天</button>`}
      </div>
    </header>
    <div class="seg seg-2 seg-wrap" role="tablist">
      <button type="button" class="${ui.looksSeg === 'looks' ? 'on' : ''}" data-act="looks-seg" data-v="looks">${icon('book', 15)}搭配收藏</button>
      <button type="button" class="${ui.looksSeg === 'calendar' ? 'on' : ''}" data-act="looks-seg" data-v="calendar">${icon('calendar', 15)}穿搭日历</button>
    </div>
    ${ui.looksSeg === 'looks' ? looksGridHTML() : calendarHTML()}
  </div>`;
}

/* ============================================================
   社区视图（演示逻辑）
   ============================================================ */
function postById(id) { return state.community.posts.find((p) => p.id === id) || null; }
function sortedPosts() {
  return state.community.posts.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
function postCoverSVG(post) {
  const c = post.cover || {};
  const items = (c.itemIds || []).map(findItem).filter(Boolean);
  return modelSVG(modelById(c.modelId), items);
}
function daysLeftText(dateStr) {
  const n = daysBetween(toDateStr(), dateStr);
  if (n < 0) return '已截止';
  if (n === 0) return '今天截止';
  return `剩 ${n} 天`;
}
function feedHTML() {
  const posts = sortedPosts();
  if (!posts.length) return emptyHTML({ ico: 'chat', title: '社区还很安静', text: '发布第一套穿搭，让演示社区热闹起来。', btn: `<button type="button" class="btn btn-primary btn-sm" data-act="open-publish">${icon('plus', 15)}发布穿搭</button>` });
  return `<p class="result-meta"><span>穿搭圈 · ${posts.length} 条动态</span><span>演示数据 · 本地交互</span></p>
  ${posts.map((p) => {
    const items = ((p.cover && p.cover.itemIds) || []).map(findItem).filter(Boolean);
    const sc = SCENE_MAP[p.scene];
    return `<article class="post-card card" data-id="${p.id}">
      <div class="post-head">
        <span class="ava" style="background:${esc(p.authorColor || '#C8A788')}">${esc(p.initial || String(p.author || '友').slice(0, 1))}</span>
        <div class="post-who"><b>${esc(p.author)}</b><small>${timeAgo(p.createdAt)}${sc ? ` · ${sc.name}` : ''}</small></div>
        ${sc ? `<span class="tag-soft">${icon(sc.icon, 11)}${sc.name}</span>` : ''}
      </div>
      <div class="post-main">
        <button type="button" class="post-cover" data-act="open-post" data-id="${p.id}" aria-label="查看 ${esc(p.author)} 的穿搭">${postCoverSVG(p)}<span class="post-cover-tag">${items.length} 件</span></button>
        <div class="post-side">
          <p class="post-text" role="button" tabindex="0" data-act="open-post" data-id="${p.id}">${esc(p.text)}</p>
          <div class="post-tags">${(p.tags || []).map((t) => `<span>#${esc(t)}</span>`).join('')}</div>
          <div class="post-actions">
            <button type="button" class="pa ${p.liked ? 'on' : ''}" data-act="like-post" data-id="${p.id}" aria-label="点赞">${icon(p.liked ? 'heartFill' : 'heart', 16)}<span>${p.likes || 0}</span></button>
            <button type="button" class="pa fav ${p.favorited ? 'on' : ''}" data-act="fav-post" data-id="${p.id}" aria-label="收藏">${icon(p.favorited ? 'bookmarkFill' : 'bookmark', 16)}<span>${p.favorites || 0}</span></button>
            <button type="button" class="pa" data-act="open-post" data-id="${p.id}" aria-label="评论">${icon('comment', 16)}<span>${(p.comments || []).length}</span></button>
          </div>
        </div>
      </div>
    </article>`;
  }).join('')}`;
}
function pkHTML() {
  const battles = state.community.pkBattles || [];
  if (!battles.length) return emptyHTML({ ico: 'trophy', title: '暂时没有 PK', text: '发布两套风格不同的穿搭，就能发起一场图片 PK。' });
  return `<p class="result-meta"><span>图片 PK · 每人每场 1 票</span><span>演示投票</span></p>
  ${battles.map((pk) => {
    const pa = postById(pk.postA), pb = postById(pk.postB);
    if (!pa || !pb) return '';
    const a = pa.likes || 0, b = pb.likes || 0;
    const total = (pk.votesA || 0) + (pk.votesB || 0);
    const paPct = total ? Math.round(((pk.votesA || 0) / total) * 100) : 50;
    const pbPct = total ? 100 - paPct : 50;
    const voted = pk.voted;
    const voteBtn = (side, post, votes, p) => `<button type="button" class="btn ${voted === side ? 'btn-primary' : 'btn-line'} btn-sm pk-vote" data-act="vote-pk" data-id="${pk.id}" data-side="${side}" ${voted !== null && voted !== undefined ? 'disabled' : ''}>${voted === side ? `${icon('check', 13)}你投的 · ${p}%` : voted !== null && voted !== undefined ? `${p}%` : `投它`}</button>`;
    return `<section class="card pk-card" data-id="${pk.id}">
      <div class="pk-head"><h3>${esc(pk.title)}</h3><span class="tag-soft plain">${daysLeftText(pk.endsAt)}</span></div>
      <div class="pk-arena">
        <div class="pk-side ${voted === 0 ? 'voted' : ''}">
          <div class="pk-cover">${postCoverSVG(pa)}<span class="pk-label">A</span></div>
          ${voteBtn(0, pa, pk.votesA || 0, paPct)}
        </div>
        <span class="pk-vs">VS</span>
        <div class="pk-side ${voted === 1 ? 'voted' : ''}">
          <div class="pk-cover">${postCoverSVG(pb)}<span class="pk-label">B</span></div>
          ${voteBtn(1, pb, pk.votesB || 0, pbPct)}
        </div>
      </div>
      <div class="pk-bar"><i style="width:${voted === null || voted === undefined ? 50 : paPct}%"></i><em></em></div>
      <div class="pk-legend"><span>A · ${esc(pa.author)} <b>${pk.votesA || 0} 票</b></span><span>B · ${esc(pb.author)} <b>${pk.votesB || 0} 票</b></span></div>
      <p class="pk-foot">${voted === null || voted === undefined ? '点上方按钮支持你更喜欢的那一套' : `共 ${total} 人投票 · 你投给了 ${voted === 0 ? 'A' : 'B'}${voted === 0 ? ' · ' + esc(pa.author) : ' · ' + esc(pb.author)}`}</p>
    </section>`;
  }).join('')}`;
}
function bountyHTML() {
  const list = state.community.bounties || [];
  const rules = [
    '投稿被采纳为最佳方案：获得该悬赏 70% 的积分奖励，并公开署名展示。',
    '投稿获赞数进入前 3：依次额外获得 10% / 6% / 4% 的悬赏积分。',
    '其余有效投稿每篇获得 5 积分参与奖，同一悬赏每人最多投稿 3 次。',
    '悬赏到期后 24 小时内结算，积分自动进入「我的」账户与积分流水。',
    '本页为产品演示逻辑：积分与悬赏均为虚拟数值，不涉及真实资金交易。'
  ];
  return `<p class="result-meta"><span>悬赏榜 · ${list.length} 个进行中</span><span>投稿可得积分</span></p>
  ${list.map((b) => {
    const subs = b.submissions || [];
    const open = !!ui.bountyOpen[b.id];
    const shown = open ? subs : subs.slice(0, 2);
    return `<section class="card bounty-card" data-id="${b.id}">
      <div class="bounty-top">
        <span class="reward">${icon('coin', 15)}<b>${b.reward || 0}</b> 积分</span>
        <span class="tag-soft plain">${daysLeftText(b.deadline)}</span>
      </div>
      <h3 class="bounty-title">${esc(b.title)}</h3>
      <p class="bounty-desc">${esc(b.desc || '')}</p>
      <div class="bounty-tags">${(() => { const scName = (SCENE_MAP[b.scene] || {}).name || '不限场景'; const seen = new Set([scName]); const extra = (b.tags || []).filter((t) => { if (!t || seen.has(t)) return false; seen.add(t); return true; }); return [`<span>${esc(scName)}</span>`, ...extra.map((t) => `<span>#${esc(t)}</span>`)].join(''); })()}</div>
      ${subs.length ? `<div class="bounty-subs">${shown.map((sub) => {
        const items = (sub.itemIds || []).map(findItem).filter(Boolean);
        return `<div class="sub-item">
          <div class="sub-cover">${modelSVG(modelById(sub.modelId || 'm-lin'), items)}</div>
          <div class="sub-body">
            <b>${esc(sub.name)}${sub.mine ? '<span class="mine">我的投稿</span>' : ''}</b>
            <p>${esc(sub.text || '')}</p>
          </div>
          <button type="button" class="sub-like ${sub.liked ? 'on' : ''}" data-act="like-submission" data-bounty="${b.id}" data-sub="${sub.id}" aria-label="给投稿点赞">${icon(sub.liked ? 'heartFill' : 'heart', 15)}<span>${sub.likes || 0}</span></button>
        </div>`;
      }).join('')}</div>` : '<p class="hint-line" style="margin-top:9px">还没有人投稿，来做第一个吃螃蟹的人。</p>'}
      ${subs.length > 2 ? `<button type="button" class="link-btn" style="margin-top:8px" data-act="toggle-bounty" data-id="${b.id}">${open ? '收起投稿' : `展开全部 ${subs.length} 条投稿`}</button>` : ''}
      <div class="bounty-foot">
        <span>${b.entries || subs.length} 人投稿 · 已展示 ${subs.length} 条</span>
        <button type="button" class="btn btn-primary btn-sm" data-act="open-bounty-submit" data-id="${b.id}">${icon('send', 14)}我要投稿</button>
      </div>
    </section>`;
  }).join('')}
  <section class="card rules-card">
    <h3>${icon('trophy', 16)}投稿结算规则</h3>
    <ol class="rule-list">${rules.map((r, i) => `<li><i>${i + 1}</i><span>${r}</span></li>`).join('')}</ol>
  </section>`;
}
function viewCommunity() {
  const seg = ui.commSeg;
  return `<div class="view view-community" data-view="community">
    <header class="page-head">
      <div>
        <h1 class="page-title">社区</h1>
        <p class="page-sub">演示社区 · 发布、点赞、PK 与悬赏均在本机模拟</p>
      </div>
      <div class="head-actions">
        <button type="button" class="btn btn-primary btn-sm" data-act="open-publish">${icon('plus', 15)}发布穿搭</button>
      </div>
    </header>
    <div class="seg seg-wrap" role="tablist">
      ${[['feed', '穿搭圈', 'chat'], ['pk', '图片 PK', 'trophy'], ['bounty', '悬赏榜', 'coin']].map(([id, name, ic]) => `<button type="button" class="${seg === id ? 'on' : ''}" data-act="comm-seg" data-v="${id}">${icon(ic, 15)}${name}</button>`).join('')}
    </div>
    ${seg === 'feed' ? feedHTML() : seg === 'pk' ? pkHTML() : bountyHTML()}
  </div>`;
}

/* ============================================================
   我的视图
   ============================================================ */
function modelCardHTML(m) {
  const on = m.id === state.current.modelId;
  const gender = m.gender === 'male' ? '男生' : '女生';
  return `<div class="model-card ${on ? 'on' : ''}" role="button" tabindex="0" data-act="pick-model" data-id="${m.id}" aria-pressed="${on}">
    ${on ? '<span class="model-now">当前</span>' : ''}
    <div class="model-ava">${m.photo ? `<img src="${m.photo}" alt="${esc(m.name)}">` : modelAvatarSVG(m, 58)}</div>
    <p class="model-nm">${esc(m.name)}</p>
    <p class="model-meta">${gender} · ${m.height}cm / ${m.weight}kg<br>${esc(m.bodyType || '矩形')}体型${m.photo ? ' · 有本人照片' : ''}</p>
    <button type="button" class="model-edit" data-act="edit-model" data-id="${m.id}">${icon('edit', 11)}编辑</button>
  </div>`;
}
function aiFormHTML() {
  const ai = state.settings.ai || {};
  const on = aiConfigured();
  return `<section class="card me-sec" id="ai-section">
    <div class="sec-title-row">
      <h2 class="sec-title">${icon('robot', 17)}AI 试穿 · 生图接口</h2>
      <span class="ai-status ${on ? 'ok' : ''}"><i></i>${on ? '已配置' : '未配置'}</span>
    </div>
    <p class="sec-desc">配置 <b>OpenAI 兼容</b>的图片接口后，可在试衣间把当前图层搭配生成为真实上身图（换模特、换衣饰）。未配置时，图层试穿、实拍平铺、衣橱与搭配功能完整可用；接口地址与 Key <b>只保存在本机浏览器</b>。</p>
    <form class="form" id="ai-form" autocomplete="off" onsubmit="return false">
      <label class="field"><span>接口地址 Endpoint <em>OpenAI 兼容 /v1 根地址</em></span><input id="ai-endpoint" type="url" value="${esc(ai.endpoint || '')}" placeholder="https://api.openai.com/v1" spellcheck="false"></label>
      <label class="field"><span>API Key <em>仅存本机</em></span>
        <div class="input-eye">
          <input id="ai-key" type="${ui.revealKey ? 'text' : 'password'}" value="${esc(ai.apiKey || '')}" placeholder="sk-..." spellcheck="false" autocomplete="off">
          <button type="button" class="icon-btn" data-act="toggle-key" aria-label="显示或隐藏 Key">${icon(ui.revealKey ? 'eyeOff' : 'eye', 16)}</button>
        </div>
      </label>
      <div class="field-row">
        <label class="field" style="flex:1"><span>模型</span><input id="ai-model" type="text" list="ai-models" value="${esc(ai.model || 'gpt-image-1')}" spellcheck="false"><datalist id="ai-models">${AI_MODELS.map((m) => `<option value="${m}"></option>`).join('')}</datalist></label>
        <label class="field" style="flex:1.25"><span>尺寸</span><select id="ai-size">${AI_SIZES.map(([v, n]) => `<option value="${v}" ${v === ai.size ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <label class="field"><span>提示词模板 <em>会与模特、天气、单品信息拼接</em></span><textarea id="ai-prompt" rows="3" spellcheck="false">${esc(ai.prompt || '')}</textarea></label>
      <div class="field-row">
        <label class="field" style="flex:0 0 120px"><span>超时 <em>秒</em></span><input id="ai-timeout" type="number" min="20" max="600" step="5" value="${Number(ai.timeout) || 120}"></label>
        <p class="hint-line" style="flex:1;align-self:flex-end;padding-bottom:8px">未配置时点「AI 试穿」会停留在提示；配置后每次生成会消耗你的接口额度。</p>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" data-act="save-ai">${icon('check', 16)}保存配置</button>
        <button type="button" class="btn btn-line" data-act="test-ai">${icon('refresh', 15)}测试连接</button>
      </div>
    </form>
    <div class="ai-text-block">
      <label class="switch-row">
        <span><b>大模型点评（可选）</b><small>预留的文本模型入口：为规则点评做自然语言润色，不影响规则点评本身</small></span>
        <input type="checkbox" id="ai-text-on" ${ai.textEnabled ? 'checked' : ''} data-change="ai-text-toggle"><i class="switch"></i>
      </label>
      <div class="field-row ${ai.textEnabled ? '' : 'hidden'}" id="ai-text-fields">
        <label class="field"><span>Chat 接口地址 <em>可留空沿用左侧</em></span><input id="ai-text-endpoint" type="url" value="${esc(ai.textEndpoint || '')}" placeholder="https://api.openai.com/v1" spellcheck="false"></label>
        <label class="field" style="flex:0 0 132px"><span>文本模型</span><input id="ai-text-model" type="text" value="${esc(ai.textModel || '')}" placeholder="gpt-4o-mini" spellcheck="false"></label>
      </div>
    </div>
  </section>`;
}
function viewMe() {
  const p = state.profile;
  const ai = state.settings.ai || {};
  const calDays = Object.keys(state.calendar).length;
  const layoutCount = Object.keys(layoutBlocks()).filter((id) => !isDefaultLayout(layoutBlocks()[id])).length;
  const adj = !!state.settings.adjustMode;
  return `<div class="view view-me" data-view="me">
    <header class="page-head">
      <div><h1 class="page-title">我的</h1><p class="page-sub">模特形象、AI 接口与本地数据都在这里</p></div>
    </header>

    <section class="me-card card">
      <div class="me-top">
        <span class="me-ava">${esc(String(p.name || '我').slice(0, 1))}</span>
        <div>
          <div class="me-name">${esc(p.name || '我')}<button type="button" class="icon-btn" data-act="edit-name" aria-label="修改昵称">${icon('edit', 14)}</button></div>
          <p class="me-sub">已记录 ${calDays} 天穿搭 · 连续 ${recordsStreak()} 天 · 待洗 ${dirtyCount()} 件</p>
        </div>
        <div class="me-points"><b>${p.points || 0}</b><small>积分</small></div>
      </div>
      <div class="me-stats">
        <div class="ms"><b>${state.wardrobe.length}</b><small>衣橱单品</small></div>
        <div class="ms"><b>${state.outfits.length}</b><small>保存搭配</small></div>
        <div class="ms"><b>${calDays}</b><small>日历记录</small></div>
        <div class="ms"><b>${state.models.length}</b><small>模特形象</small></div>
      </div>
    </section>

    <section class="me-sec card">
      <div class="sec-title-row">
        <h2 class="sec-title">${icon('users', 17)}模特形象</h2>
        <button type="button" class="link-btn" data-act="open-model-form">${icon('plus', 13)}新增模特</button>
      </div>
      <p class="sec-desc">每位模特都有自己的身高、体重、体型、肤色与发型，图层试穿会按参数生成身形，同一件衣服在不同模特身上效果不同。</p>
      <div class="model-row">
        ${state.models.map(modelCardHTML).join('')}
        <button type="button" class="model-card add-card" data-act="open-model-form">
          <span class="add-ico">${icon('plus', 22)}</span>
          <p class="model-nm">新增模特</p>
          <p class="model-meta">家人 / 朋友<br>或你自己的另一套形象</p>
        </button>
      </div>
    </section>

    ${aiFormHTML()}

    <section class="me-sec card">
      <div class="sec-title-row"><h2 class="sec-title">${icon('sliders', 17)}界面与调整模式</h2></div>
      <label class="switch-row" style="margin-top:8px">
        <span><b>调整模式</b><small>在试衣间拖拽 / 缩放顶部问候、舞台、场景标签、推荐卡、快捷条与托盘，并导出布局参数</small></span>
        <input type="checkbox" id="adjust-toggle" ${adj ? 'checked' : ''} data-change="adjust-toggle"><i class="switch"></i>
      </label>
    </section>

    <section class="me-sec card">
      <div class="sec-title-row"><h2 class="sec-title">${icon('layers', 17)}数据与备份</h2></div>
      <p class="sec-desc">所有数据默认只保存在这台设备的浏览器（localStorage）里，不上传服务器。换设备或清理浏览器前，建议导出 JSON 备份；照片以 DataURL 一并保存，备份文件也包含 AI 配置，请妥善保管。</p>
      <div class="data-grid">
        <button type="button" class="data-btn" data-act="export-json">${icon('download', 18)}<span>导出 JSON 备份</span><small>${state.wardrobe.length} 件单品 · ${state.outfits.length} 套搭配</small></button>
        <button type="button" class="data-btn" data-act="import-json">${icon('upload', 18)}<span>导入备份</span><small>覆盖当前数据，导入前会确认</small></button>
        <button type="button" class="data-btn" data-act="export-layout">${icon('sliders', 18)}<span>导出布局参数</span><small>${layoutCount ? `${layoutCount} 个模块已调整` : '当前为默认布局'}</small></button>
        <button type="button" class="data-btn" data-act="reset-layout">${icon('rotate', 18)}<span>重置布局</span><small>恢复舞台等模块的默认位置</small></button>
        <button type="button" class="data-btn danger" data-act="restore-seed">${icon('refresh', 18)}<span>恢复示例数据</span><small>重新载入示例衣橱、搭配与社区</small></button>
        <button type="button" class="data-btn danger" data-act="clear-all">${icon('trash', 18)}<span>清空衣橱与记录</span><small>保留模特、AI 配置与社区演示</small></button>
      </div>
      <input type="file" id="import-file" accept="application/json,.json" hidden>
    </section>

    <p class="about"><b>万象时册 laoyi</b> v${APP_VERSION} · 本地优先 · 数据只存在你的浏览器<br>开源地址：<a href="${REPO_URL}" target="_blank" rel="noopener">github.com/Jack1145693991/laoyi</a><br>AI 试穿是可选扩展：未配置接口时，图层试穿与全部衣橱功能保持可用</p>
  </div>`;
}

/* ============================================================
   底部导航 / 调整工具条 / 渲染
   ============================================================ */
function tabbarHTML(active) {
  return `<nav class="tabbar" aria-label="主导航">
    ${TABS.map((t) => `<button type="button" class="tab ${t.id === active ? 'on' : ''}" data-act="go-tab" data-tab="${t.id}" ${t.id === active ? 'aria-current="page"' : ''}>
      <span class="tab-ico">${icon(t.icon, 20, 1.9)}</span><span>${t.name}</span>
    </button>`).join('')}
  </nav>`;
}
function adjBarHTML() {
  return `<div class="adj-bar" role="region" aria-label="调整模式工具条">
    <div class="adj-tip">${icon('grip', 15)}<span>拖左上角手柄移动 · 拖右下角手柄缩放</span></div>
    <div class="adj-actions">
      <button type="button" data-act="layout-export">导出</button>
      <button type="button" data-act="layout-copy">复制</button>
      <button type="button" data-act="layout-reset">重置</button>
      <button type="button" class="primary" data-act="toggle-adjust">完成</button>
    </div>
  </div>`;
}
function viewHTML() {
  switch (ui.tab) {
    case 'wardrobe': return viewWardrobe();
    case 'looks': return viewLooks();
    case 'community': return viewCommunity();
    case 'me': return viewMe();
    case 'fitting':
    default: return viewFitting();
  }
}
function ensureRecs() {
  if (ui.recs.length) return;
  const sc = (todayScene() || {}).id || state.current.scene || 'work';
  const recs = makeRecs(sc);
  if (recs.length) { ui.recs = recs; ui.recScene = sc; ui.recIndex = 0; }
}
function render(opts = {}) {
  const { scrollTop = false, keepScroll = true } = opts;
  const app = $('#app');
  if (!app) return;
  if (ui.tab === 'fitting') ensureRecs();
  const y = window.scrollY;
  state.settings.lastTab = ui.tab;
  app.innerHTML = viewHTML() + tabbarHTML(ui.tab) + ((state.settings.adjustMode && ui.tab === 'fitting') ? adjBarHTML() : '');
  if (ui.tab === 'fitting') applyAllLayout();
  if (scrollTop) window.scrollTo(0, 0);
  else if (keepScroll) window.scrollTo(0, y);
}
function switchTab(tab, opts = {}) {
  if (!TAB_IDS.includes(tab)) return;
  if (isSheetOpen()) closeSheet(true);
  ui.tab = tab;
  ui.armedKey = null;
  render({ scrollTop: true });
  if (tab === 'me' && opts.anchor === 'ai') {
    setTimeout(() => {
      const el = $('#ai-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('flash');
        setTimeout(() => el.classList.remove('flash'), 1800);
      }
    }, 180);
  }
  save();
}

/* ============================================================
   调整模式：布局参数读写 / 应用 / 导出
   ============================================================ */
const ADJ_IDS = ['hero', 'stage', 'scenes', 'recs', 'quickbar', 'tray'];
function layoutBlocks() {
  if (!state.settings.layout || typeof state.settings.layout !== 'object') state.settings.layout = {};
  if (!state.settings.layout.blocks || typeof state.settings.layout.blocks !== 'object') state.settings.layout.blocks = {};
  return state.settings.layout.blocks;
}
function getBlockLayout(id) {
  const L = layoutBlocks()[id] || {};
  return { dx: Number(L.dx) || 0, dy: Number(L.dy) || 0, s: L.s === undefined || L.s === null ? 1 : Number(L.s) };
}
function isDefaultLayout(L) {
  if (!L) return true;
  return !Number(L.dx) && !Number(L.dy) && Math.abs((L.s === undefined || L.s === null ? 1 : Number(L.s)) - 1) < 0.001;
}
function applyBlockLayout(el, L) {
  el.style.transform = `translate(${L.dx || 0}px, ${L.dy || 0}px) scale(${L.s === undefined || L.s === null ? 1 : L.s})`;
  el.style.transformOrigin = 'top left';
  el.style.zIndex = isDefaultLayout(L) ? '' : '3';
}
function applyAllLayout() {
  $$('#app .adj-block[data-adj]').forEach((el) => applyBlockLayout(el, getBlockLayout(el.dataset.adj)));
}
function layoutExportObject() {
  const blocks = {};
  for (const id of ADJ_IDS) {
    const L = getBlockLayout(id);
    blocks[id] = { label: ADJ_LABELS[id] || id, dx: L.dx, dy: L.dy, scale: Number(L.s.toFixed(3)), adjusted: !isDefaultLayout(L) };
  }
  return {
    app: 'laoyi', kind: 'layout', version: 1, exportedAt: new Date().toISOString(),
    viewport: { width: window.innerWidth, height: window.innerHeight, appWidth: Math.min(window.innerWidth, 480) },
    blocks
  };
}
function exportLayout() {
  const obj = layoutExportObject();
  downloadText(`laoyi-layout-${toDateStr()}.json`, JSON.stringify(obj, null, 2));
  toast('布局参数已导出为 JSON', { iconName: 'download', tone: 'good' });
}

/* ============================================================
   抽屉通用
   ============================================================ */
function showSheet(kind, opts) {
  ui.sheetKind = kind;
  ui.openPost = kind === 'post' ? (opts.postId || null) : null;
  ui.openLook = kind === 'look' ? (opts.lookId || null) : null;
  ui.catMenuId = kind === 'cat-menu' ? opts.catId : null;
  ui.armedKey = null;
  openSheet({
    ...opts,
    onClose: () => {
      ui.sheetKind = null; ui.openPost = null; ui.openLook = null; ui.catMenuId = null; ui.armedKey = null;
      if (typeof opts.onClose === 'function') opts.onClose();
    }
  });
}
function refreshSheetBody(body, foot) {
  const sb = $('#sheet-body');
  const st = sb ? sb.scrollTop : 0;
  setSheetBody(body, foot);
  const sb2 = $('#sheet-body');
  if (sb2) sb2.scrollTop = st;
}
function sheetAction({ act, id = '', iconName = 'dot', title, sub = '', right = '', danger = false, disabled = false, extra = '' }) {
  return `<button type="button" class="sheet-item ${danger ? 'danger' : ''}" data-act="${act}" ${id ? `data-id="${esc(id)}"` : ''} ${extra} ${disabled ? 'disabled' : ''}>
    <span class="si-ico">${icon(iconName, 17)}</span>
    <span class="si-txt"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>
    ${right ? `<span class="si-right">${right}</span>` : ''}
  </button>`;
}

/* ============================================================
   天气抽屉
   ============================================================ */
function weatherSourceText(w) {
  if (w.source === 'open-meteo') return `Open-Meteo 实时天气${w.updatedAt ? ` · ${timeAgo(w.updatedAt)}更新` : ''}`;
  if (w.source === 'manual' && w.updatedAt) return `手动设置 · ${timeAgo(w.updatedAt)}更新`;
  return '示例天气（未联网）';
}
function weatherSheetBody() {
  const w = state.weather;
  const city = CITIES.find((c) => c.id === w.cityId) || CITIES[0];
  const conds = CONDITIONS.filter((c, i, arr) => arr.findIndex((x) => x.text === c.text) === i);
  const selCode = conds.some((c) => c.text === w.text) ? conds.find((c) => c.text === w.text).code : codeFromText(w.text);
  return `<p class="sheet-lead">天气会直接影响推荐：温度带决定厚薄，降雨会提醒带伞并避开凉鞋与细高跟。示例天气可以手动修改，也可以联网更新（Open-Meteo，免费且无需 Key）。</p>
  <div class="field-row">
    <label class="field"><span>城市</span><select id="w-city">${CITIES.map((c) => `<option value="${c.id}" ${c.id === city.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
    <label class="field"><span>天气现象</span><select id="w-cond">${conds.map((c) => `<option value="${c.code}" ${c.code === selCode ? 'selected' : ''}>${c.text}</option>`).join('')}</select></label>
  </div>
  <p class="hint-line" style="margin-top:7px">当前来源：${weatherSourceText(w)}${w.humidity != null ? ` · 湿度 ${w.humidity}%` : ''}${w.wind != null ? ` · 风速 ${w.wind} m/s` : ''}</p>
  <div class="sheet-sec">
    <h4>手动微调</h4>
    <div class="field-row">
      <label class="field"><span>气温 <em>°C</em></span><input id="w-temp" type="number" min="-30" max="45" step="1" value="${Math.round(w.temp)}"></label>
      <label class="field"><span>体感 <em>°C</em></span><input id="w-feels" type="number" min="-30" max="50" step="1" value="${Math.round(w.feels)}"></label>
      <label class="field"><span>湿度 <em>%</em></span><input id="w-hum" type="number" min="0" max="100" step="1" value="${Math.round(w.humidity != null ? w.humidity : 50)}"></label>
    </div>
  </div>
  ${Array.isArray(w.daily) && w.daily.length ? `<div class="sheet-sec"><h4>未来几天</h4><div class="day-row">${w.daily.map((d) => `<div class="day-cell"><small>${fmtMD(d.date)}</small>${icon(weatherIcon(d.code, d.text), 16)}<b>${d.max}°</b><em>${d.min}°</em></div>`).join('')}</div></div>` : ''}
  <div class="btn-row" style="margin-top:12px"><button type="button" class="btn btn-line" data-act="weather-refresh">${icon('refresh', 15)}更新为实时天气</button></div>`;
}
function openWeatherSheet() {
  showSheet('weather', {
    title: '天气与城市', sub: '点顶部天气胶囊随时修改',
    body: weatherSheetBody(),
    foot: `<button type="button" class="btn btn-line" data-sheet-close>取消</button><button type="button" class="btn btn-primary" data-act="save-weather">${icon('check', 15)}保存天气</button>`
  });
}
async function refreshWeather(btn) {
  const sel = $('#w-city');
  const city = CITIES.find((c) => c.id === (sel ? sel.value : state.weather.cityId)) || CITIES[0];
  const old = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px"></span>正在更新…`; }
  try {
    const w = await fetchWeather(city);
    if (sel && sel.value !== city.id) w.cityId = city.id;
    state.weather = { ...state.weather, ...w };
    if (ui.recs.length) ui.recs = makeRecs(state.current.scene);
    save(); render({ keepScroll: true });
    refreshSheetBody(weatherSheetBody(), `<button type="button" class="btn btn-line" data-sheet-close>取消</button><button type="button" class="btn btn-primary" data-act="save-weather">${icon('check', 15)}保存天气</button>`);
    toast(`已更新 ${city.name} 实时天气：${w.text} ${w.temp}°C`, { iconName: weatherIcon(w.code, w.text), tone: 'good' });
  } catch (err) {
    if (btn) { btn.disabled = false; btn.innerHTML = old || `${icon('refresh', 15)}更新为实时天气`; }
    toast(`联网更新失败：${err.message}。可以继续手动设置天气。`, { iconName: 'info', tone: 'warn', duration: 4200 });
  }
}

/* ============================================================
   模特切换 / 编辑 / 新增
   ============================================================ */
function modelsSheetBody() {
  const cur = state.current.modelId;
  return `<p class="sheet-lead">切换模特后，不适用于新模特的单品会自动退下舞台（例如男模特不会穿连衣裙和高跟鞋）。身形参数不同，同一套衣服的层次感也会不一样。</p>
  <div class="sheet-list">${state.models.map((m) => `<button type="button" class="sheet-item ${m.id === cur ? 'on' : ''}" data-act="pick-model" data-id="${m.id}">
    <span class="si-ico" style="padding:0;overflow:hidden;background:var(--tint)">${m.photo ? `<img src="${m.photo}" alt="" style="width:100%;height:100%;object-fit:cover">` : modelAvatarSVG(m, 34)}</span>
    <span class="si-txt"><b>${esc(m.name)}${m.id === cur ? ' · 当前' : ''}</b><small>${m.gender === 'male' ? '男生' : '女生'} · ${m.height}cm / ${m.weight}kg · ${esc(m.bodyType || '矩形')}体型${m.note ? ` · ${esc(m.note)}` : ''}</small></span>
    ${m.id === cur ? `<span class="si-right" style="color:var(--accent-deep)">${icon('check', 16)}</span>` : ''}
  </button>`).join('')}</div>`;
}
function openModelsSheet() {
  showSheet('models', {
    title: '切换模特', sub: '每位模特都有独立的身形参数',
    body: modelsSheetBody(),
    foot: `<button type="button" class="btn btn-line" data-sheet-close>关闭</button><button type="button" class="btn btn-primary" data-act="go-tab" data-tab="me">${icon('users', 15)}管理模特</button>`
  });
}
function modelFormHTML() {
  const d = ui.modelDraft || {};
  return `<div class="form" id="model-form">
    <label class="field"><span>称呼</span><input id="mf-name" type="text" maxlength="12" value="${esc(d.name || '')}" placeholder="例如：林小满 / 先生 / 妈妈"></label>
    <div class="field"><span>性别 <em>决定可试穿的单品范围</em></span><div class="chip-wrap">
      <button type="button" class="tgl ${d.gender !== 'male' ? 'on' : ''}" data-act="mf-set" data-k="gender" data-v="female">女生</button>
      <button type="button" class="tgl ${d.gender === 'male' ? 'on' : ''}" data-act="mf-set" data-k="gender" data-v="male">男生</button>
    </div></div>
    <div class="field-row">
      <label class="field"><span>身高 <em>cm</em></span><input id="mf-height" type="number" min="120" max="220" step="1" value="${Number(d.height) || 165}"></label>
      <label class="field"><span>体重 <em>kg</em></span><input id="mf-weight" type="number" min="30" max="200" step="1" value="${Number(d.weight) || 55}"></label>
    </div>
    <div class="field"><span>体型 <em>影响肩宽、腰线与臀线</em></span><div class="bodytype-row">
      ${BODY_TYPES.map((t) => `<button type="button" class="tgl ${d.bodyType === t ? 'on' : ''}" data-act="mf-set" data-k="bodyType" data-v="${t}">${t}</button>`).join('')}
    </div></div>
    <div class="field"><span>肤色</span><div class="swatches">
      ${SKINS.map((c) => `<button type="button" class="swatch ${String(d.skin || '').toLowerCase() === c.toLowerCase() ? 'on' : ''}" style="background:${c}" data-act="mf-set" data-k="skin" data-v="${c}" aria-label="肤色 ${c}"></button>`).join('')}
    </div></div>
    <div class="field"><span>发型</span><div class="chip-wrap">
      ${HAIRS.map(([v, n]) => `<button type="button" class="tgl sm ${d.hair === v ? 'on' : ''}" data-act="mf-set" data-k="hair" data-v="${v}">${n}</button>`).join('')}
    </div></div>
    <div class="field"><span>发色</span><div class="swatches">
      ${HAIR_COLORS.map((c) => `<button type="button" class="swatch ${String(d.hairColor || '').toLowerCase() === c.toLowerCase() ? 'on' : ''}" style="background:${c}" data-act="mf-set" data-k="hairColor" data-v="${c}" aria-label="发色 ${c}"></button>`).join('')}
    </div></div>
    <div class="field"><span>本人照片 <em>可选 · 仅保存在本机</em></span>
      <div class="photo-line">
        <div class="photo-thumb">${d.photo ? `<img src="${d.photo}" alt="本人照片">` : icon('user', 20)}</div>
        <div class="btn-row" style="flex:1">
          <label class="btn btn-line btn-sm" for="mf-photo">${icon('upload', 14)}${d.photo ? '更换照片' : '上传照片'}</label>
          ${d.photo ? `<button type="button" class="btn btn-line btn-sm" data-act="mf-photo-clear">移除</button>` : ''}
        </div>
        <input id="mf-photo" type="file" accept="image/*" class="intake-file">
      </div>
      <p class="hint-line">照片会用作头像与「我的形象」展示；图层试穿仍使用上面的参数生成插画模特。当前 AI 接口按文字描述模特特征，不上传参考图。</p>
    </div>
    <label class="field"><span>备注 <em>可选</em></span><input id="mf-note" type="text" maxlength="30" value="${esc(d.note || '')}" placeholder="例如：日常试穿主模特"></label>
  </div>`;
}
function modelFormFoot() {
  const d = ui.modelDraft || {};
  const isNew = !d.id;
  const canDelete = !!d.id && state.models.length > 1;
  return `<button type="button" class="btn btn-line" data-sheet-close>取消</button>
    ${canDelete ? `<button type="button" class="btn ${ui.deleteModelArmed === d.id ? 'btn-danger' : 'btn-line'}" data-act="delete-model" data-id="${d.id}">${icon('trash', 14)}${ui.deleteModelArmed === d.id ? '确认删除' : '删除'}</button>` : ''}
    <button type="button" class="btn btn-primary" data-act="save-model">${isNew ? '创建模特' : '保存修改'}</button>`;
}
function openModelForm(id) {
  const m = id ? state.models.find((x) => x.id === id) : null;
  ui.modelDraft = m
    ? { id: m.id, name: m.name, gender: m.gender || 'female', height: m.height || 165, weight: m.weight || 55, bodyType: m.bodyType || '矩形', skin: m.skin || SKINS[2], hair: m.hair || 'long', hairColor: m.hairColor || HAIR_COLORS[1], note: m.note || '', photo: m.photo || null, builtin: !!m.builtin }
    : { id: null, name: '', gender: 'female', height: 165, weight: 52, bodyType: '沙漏', skin: SKINS[2], hair: 'long', hairColor: HAIR_COLORS[1], note: '', photo: null, builtin: false };
  ui.deleteModelArmed = null;
  showSheet('model-form', {
    title: m ? '编辑模特形象' : '新增模特',
    sub: m ? '保存后，所有使用这位模特的搭配会按新身形重绘' : '为家人或自己建一个专属模特',
    body: modelFormHTML(), foot: modelFormFoot()
  });
}
function syncModelDraft() {
  const d = ui.modelDraft; if (!d || !$('#model-form')) return;
  if ($('#mf-name')) d.name = $('#mf-name').value;
  if ($('#mf-height')) d.height = Number($('#mf-height').value) || d.height;
  if ($('#mf-weight')) d.weight = Number($('#mf-weight').value) || d.weight;
  if ($('#mf-note')) d.note = $('#mf-note').value;
}
function refreshModelSheet() {
  if (ui.sheetKind !== 'model-form') return;
  refreshSheetBody(modelFormHTML(), modelFormFoot());
}
async function handleModelPhoto(file) {
  if (!/^image\//i.test(file.type || '')) { toast('请选择图片文件', { iconName: 'info', tone: 'warn' }); return; }
  syncModelDraft();
  try {
    const raw = await readFileAsDataURL(file);
    ui.modelDraft.photo = await resizeDataURL(raw, 320, { type: 'image/jpeg', quality: 0.86 });
    refreshModelSheet();
    toast('照片已添加（仅保存在本机）', { iconName: 'check', tone: 'good' });
  } catch (err) {
    toast(`读取照片失败：${err.message || '请换一张图片'}`, { iconName: 'info', tone: 'warn' });
  }
}
function saveModelFromForm() {
  const d = ui.modelDraft; if (!d) return;
  syncModelDraft();
  const name = String(d.name || '').trim();
  if (!name) { toast('给这位模特起个称呼吧', { iconName: 'edit', tone: 'warn' }); const el = $('#mf-name'); if (el) el.focus(); return; }
  const height = clamp(Math.round(Number(d.height) || 165), 120, 220);
  const weight = clamp(Math.round(Number(d.weight) || 55), 30, 200);
  const payload = { name, gender: d.gender === 'male' ? 'male' : 'female', height, weight, bodyType: BODY_TYPES.includes(d.bodyType) ? d.bodyType : '矩形', skin: d.skin || SKINS[2], hair: d.hair || 'long', hairColor: d.hairColor || HAIR_COLORS[1], note: String(d.note || '').trim(), photo: d.photo || null };
  if (d.id) {
    const m = state.models.find((x) => x.id === d.id); if (!m) return;
    Object.assign(m, payload);
    if (state.current.modelId === m.id) {
      state.current.itemIds = state.current.itemIds.filter((iid) => { const it = findItem(iid); return it && allowsModel(it, m); });
      markAiStale();
    }
    ui.recs = [];
    closeSheet(true); save(); render({ keepScroll: true });
    toast(`模特「${name}」已更新`, { iconName: 'check', tone: 'good' });
    return;
  }
  const m = { id: uid('m'), builtin: false, ...payload };
  state.models.push(m);
  state.current.modelId = m.id;
  state.current.itemIds = state.current.itemIds.filter((iid) => { const it = findItem(iid); return it && allowsModel(it, m); });
  ui.recs = []; markAiStale();
  closeSheet(true); save(); render({ keepScroll: true });
  toast(`模特「${name}」已创建并设为当前模特`, { iconName: 'users', tone: 'good' });
}
async function deleteModel(id) {
  if (state.models.length <= 1) { toast('至少保留一位模特', { iconName: 'info' }); return; }
  if (ui.deleteModelArmed !== id) {
    ui.deleteModelArmed = id; syncModelDraft(); refreshModelSheet();
    toast('再点一次「确认删除」移除这位模特', { iconName: 'trash', tone: 'warn' });
    return;
  }
  const m = state.models.find((x) => x.id === id); if (!m) return;
  state.models = state.models.filter((x) => x.id !== id);
  if (state.current.modelId === id) {
    state.current.modelId = state.models[0].id;
    const cur = currentModel();
    state.current.itemIds = state.current.itemIds.filter((iid) => { const it = findItem(iid); return it && allowsModel(it, cur); });
  }
  ui.recs = []; ui.deleteModelArmed = null; markAiStale();
  closeSheet(true); save(); render({ keepScroll: true });
  toast(`模特「${m.name}」已删除`, { iconName: 'trash' });
}

/* ============================================================
   穿搭点评抽屉（规则版 + 可选大模型润色）
   ============================================================ */
function aiTextReady() {
  const ai = state.settings.ai || {};
  return !!(ai.textEnabled && String(ai.textModel || '').trim() && String(ai.textEndpoint || ai.endpoint || '').trim());
}
function reviewBodyHTML() {
  const rv = ui.review; if (!rv) return '';
  const items = rv.items.map(findItem).filter(Boolean);
  const res = reviewOutfit({ items, model: currentModel(), weather: state.weather, sceneId: rv.sceneId });
  const R = 36, C = 2 * Math.PI * R;
  const off = C * (1 - clamp(res.score, 0, 100) / 100);
  const dims = [['温度', res.dims.temperature, '30%'], ['配色', res.dims.color, '25%'], ['场景', res.dims.scene, '25%'], ['完整度', res.dims.complete, '20%']];
  return `<div class="review-top">
      <div class="score-ring">
        <svg viewBox="0 0 86 86"><defs><linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D9A274"/><stop offset="1" stop-color="#A9643D"/></linearGradient></defs>
          <circle class="ring-bg" cx="43" cy="43" r="${R}" fill="none" stroke-width="7"/>
          <circle class="ring-fg" cx="43" cy="43" r="${R}" fill="none" stroke-width="7" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
        </svg>
        <div class="score-num"><b>${res.score}</b><small>分</small></div>
      </div>
      <div class="review-grade"><h3>${esc(res.gradeTitle)}</h3><p>${esc(res.grade)} · ${esc(res.summary)}</p></div>
    </div>
    <div class="dims">${dims.map(([n, v, w]) => `<div class="dim"><div class="dim-top"><span>${n} <small style="color:var(--faint);font-weight:500">${w}</small></span><b>${v}</b></div><div class="dim-bar"><i style="width:${clamp(v, 0, 100)}%"></i></div></div>`).join('')}</div>
    ${res.strengths.length ? `<div class="review-block"><h4>${icon('check', 15)}做得好的地方</h4>${res.strengths.map((s) => `<p class="review-li">${icon('check', 14)}<span>${esc(s)}</span></p>`).join('')}</div>` : ''}
    <div class="review-block tips"><h4>${icon('sparkles', 15)}可以更好的地方</h4>${res.tips.map((s) => `<p class="review-li">${icon('sparkles', 14)}<span>${esc(s)}</span></p>`).join('')}</div>
    ${res.palette.length ? `<div class="review-block"><h4>${icon('palette', 15)}本套色板</h4><div class="palette-row">${res.palette.map((c) => `<span class="palette-dot" style="background:${esc(c)}" title="${esc(c)}"></span>`).join('')}</div></div>` : ''}
    <div class="ai-review-box">
      <h4>${icon('robot', 15)}大模型点评（可选）</h4>
      ${rv.aiBusy ? `<p class="hint-line">正在请大模型润色点评，请稍候…</p>` : ''}
      ${rv.aiError ? `<p class="hint-line" style="color:var(--danger)">生成失败：${esc(rv.aiError)}</p>` : ''}
      ${rv.ai ? `<p>${esc(rv.ai)}</p>` : ''}
      ${!rv.aiBusy ? `<div class="btn-row" style="margin-top:8px">
        ${aiTextReady()
          ? `<button type="button" class="btn btn-primary btn-sm" data-act="ai-review">${icon('wandStar', 14)}${rv.ai ? '重新润色' : '用大模型润色点评'}</button>`
          : `<button type="button" class="btn btn-line btn-sm" data-act="go-tab" data-tab="me" data-anchor="ai">${icon('settings', 14)}去配置文本模型</button>`}
      </div>` : ''}
      ${!aiTextReady() ? '<p class="hint-line" style="margin-top:6px">规则点评不依赖网络；配置文本模型后，可把规则结论润色成更自然的顾问式点评。</p>' : ''}
    </div>`;
}
function refreshReviewSheet() {
  if (ui.sheetKind !== 'review') return;
  refreshSheetBody(reviewBodyHTML());
}
function openReviewSheet(scope = 'current', recId = null) {
  let items, sceneId;
  if (scope === 'rec') {
    const rec = ui.recs.find((r) => r.id === recId);
    if (!rec) return;
    items = rec.itemIds.map(findItem).filter(Boolean);
    sceneId = rec.scene;
  } else {
    items = currentItems();
    sceneId = state.current.scene;
  }
  if (!items.length) { toast('先穿几件单品，再来看点评', { iconName: 'sparkles' }); return; }
  ui.review = { items: items.map((i) => i.id), sceneId, ai: '', aiBusy: false, aiError: '' };
  showSheet('review', { title: '穿搭点评', sub: '规则引擎四维评分 · 可选用大模型润色', body: reviewBodyHTML() });
}
async function doAIReview() {
  const rv = ui.review; if (!rv || rv.aiBusy) return;
  if (!aiTextReady()) { toast('先在「我的 → AI 试穿」开启大模型点评并填写文本模型', { iconName: 'info' }); return; }
  rv.aiBusy = true; rv.aiError = '';
  refreshReviewSheet();
  const items = rv.items.map(findItem).filter(Boolean);
  const model = currentModel();
  const sc = SCENE_MAP[rv.sceneId] || SCENES[0];
  const w = state.weather;
  const rule = reviewOutfit({ items, model, weather: w, sceneId: rv.sceneId });
  const sys = '你是一位温和、专业、具体的穿搭顾问。请用中文点评，语气像朋友：先肯定做得好的地方，再给出 1-2 条可以马上执行的建议；不超过 140 字，不要使用列表符号和表情符号。';
  const user = `场景：${sc.name}；天气：${w.city} ${Math.round(w.temp)}°C ${w.text}（体感 ${Math.round(w.feels)}°C）；模特：${model.name}，${model.gender === 'male' ? '男生' : '女生'}，${model.height}cm / ${model.weight}kg，${model.bodyType || '矩形'}体型；\n穿着：${sortBySlot(items).map((i) => `${SLOT_LABEL[slotOf(i)] || '单品'} ${i.name}（${i.colorName}，${i.material || '面料'}）`).join('；')}；\n规则点评：${rule.score} 分（温度 ${rule.dims.temperature}、配色 ${rule.dims.color}、场景 ${rule.dims.scene}、完整度 ${rule.dims.complete}）；建议：${rule.tips.join('；')}。请给出你的点评。`;
  try { rv.ai = await requestAIText(state.settings.ai, sys, user); }
  catch (err) { rv.aiError = err.message || '生成失败'; }
  finally { rv.aiBusy = false; refreshReviewSheet(); }
}

/* ============================================================
   保存搭配抽屉
   ============================================================ */
function openSaveSheet() {
  const items = currentItems();
  if (!items.length) { toast('舞台上还没有单品，先搭一套再保存', { iconName: 'hanger' }); return; }
  const scene = SCENE_MAP[state.current.scene] || SCENES[0];
  const title = suggestTitle(items, state.current.scene);
  const body = `<p class="sheet-lead">把当前这套保存到「搭配册」，之后可以一键再穿、下载效果图，或设为公开分享到演示社区。${aiValid() ? '<b>检测到当前有 AI 试穿成图，会一并保存为效果图。</b>' : ''}</p>
  <div class="form">
    <label class="field"><span>搭配标题</span><input id="save-title" type="text" maxlength="24" value="${esc(title)}"></label>
    <div class="field-row">
      <label class="field"><span>场景</span><select id="save-scene">${SCENES.map((s) => `<option value="${s.id}" ${s.id === scene.id ? 'selected' : ''}>${s.name}</option>`).join('')}</select></label>
      <label class="field"><span>可见范围</span><select id="save-privacy"><option value="private">私密（仅自己可见）</option><option value="public">公开（可分享到社区）</option></select></label>
    </div>
    <label class="field"><span>搭配笔记 <em>可选</em></span><textarea id="save-note" rows="2" maxlength="120" placeholder="这套的配色、场合或小心思…"></textarea></label>
  </div>
  <label class="switch-row" style="margin-top:12px">
    <span><b>同时记入今日穿搭日历</b><small>会累计这套单品的穿着次数与未洗次数</small></span>
    <input type="checkbox" id="save-cal"><i class="switch"></i>
  </label>`;
  showSheet('save', {
    title: '保存这套搭配', sub: `${items.length} 件单品 · ${scene.name} · ${Math.round(state.weather.feels)}°C`,
    body,
    foot: `<button type="button" class="btn btn-line" data-sheet-close>取消</button><button type="button" class="btn btn-primary" data-act="do-save-outfit">${icon('bookmark', 15)}保存搭配</button>`
  });
}
function doSaveOutfit() {
  const items = currentItems();
  if (!items.length) { closeSheet(true); return; }
  const titleInput = $('#save-title');
  const sceneId = ($('#save-scene') && $('#save-scene').value) || state.current.scene;
  const scene = SCENE_MAP[sceneId] || SCENES[0];
  const title = (titleInput && titleInput.value.trim()) || suggestTitle(items, sceneId);
  const privacy = ($('#save-privacy') && $('#save-privacy').value) === 'public' ? 'public' : 'private';
  const note = ($('#save-note') && $('#save-note').value.trim()) || '';
  const withCal = !!($('#save-cal') && $('#save-cal').checked);
  const coverAi = aiValid() ? state.current.aiImage.url : null;
  const outfit = {
    id: uid('o'), title, scene: sceneId, itemIds: sortBySlot(items).map((i) => i.id), modelId: state.current.modelId,
    privacy, note, tags: [scene.name], likes: 0, favorites: 0, createdAt: new Date().toISOString(),
    aiImage: coverAi, source: 'user', sharedPostId: null
  };
  state.outfits.unshift(outfit);
  addPoints(5, '保存一套搭配');
  let calMsg = '';
  if (withCal) {
    const ok = recordDay(toDateStr(), { itemIds: outfit.itemIds, modelId: outfit.modelId, scene: sceneId, note });
    if (ok) calMsg = '，并已记入今日日历';
  }
  save(); closeSheet(true); render({ keepScroll: true });
  toast(`已保存到搭配册${calMsg}`, { iconName: 'bookmark', tone: 'good' });
}

/* ============================================================
   单品操作：置顶 / 置前 / 上移 / 下移 / 删除
   ============================================================ */
function minOrderInCat(catId) {
  return state.wardrobe.filter((i) => i.cat === catId).reduce((m, i) => Math.min(m, Number(i.order) || 0), 0);
}
function itemTogglePin(id) {
  const it = findItem(id); if (!it) return;
  it.pinned = !it.pinned;
  if (it.pinned) it.order = minOrderInCat(it.cat) - 1;
  it.updatedAt = new Date().toISOString();
  save(); render({ keepScroll: true });
  toast(it.pinned ? `「${it.name}」已置顶` : `「${it.name}」已取消置顶`, { iconName: 'pin' });
}
function itemFront(id) {
  const it = findItem(id); if (!it) return;
  it.order = minOrderInCat(it.cat) - 1;
  it.updatedAt = new Date().toISOString();
  save(); render({ keepScroll: true });
  toast(`「${it.name}」已置前`, { iconName: 'toTop' });
}
function itemMove(id, dir) {
  const it = findItem(id); if (!it) return;
  const list = state.wardrobe.filter((x) => x.cat === it.cat).sort(cmpItem);
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) { toast(dir < 0 ? '已经是该类目第一件了' : '已经是该类目最后一件了', { iconName: 'info' }); return; }
  const a = list[i], b = list[j];
  const ap = !!a.pinned, ao = a.order; a.pinned = !!b.pinned; a.order = b.order; b.pinned = ap; b.order = ao;
  a.updatedAt = b.updatedAt = new Date().toISOString();
  save(); render({ keepScroll: true });
  toast(dir < 0 ? '已上移' : '已下移', { iconName: dir < 0 ? 'arrowUp' : 'arrowDown' });
}
function itemDelete(id) {
  const it = findItem(id); if (!it) return;
  state.wardrobe = state.wardrobe.filter((x) => x.id !== id);
  state.current.itemIds = state.current.itemIds.filter((x) => x !== id);
  state.outfits.forEach((o) => { o.itemIds = (o.itemIds || []).filter((x) => x !== id); });
  Object.keys(state.calendar).forEach((ds) => {
    const e = state.calendar[ds];
    e.itemIds = (e.itemIds || []).filter((x) => x !== id);
    if (!e.itemIds.length) delete state.calendar[ds];
  });
  markAiStale();
  save(); closeSheet(true); render({ keepScroll: true });
  toast(`「${it.name}」已从衣橱删除`, { iconName: 'trash' });
}
function itemMenuBody(id) {
  const it = findItem(id); if (!it) return '';
  const c = CAT_MAP[it.cat] || { name: it.cat };
  const armed = ui.armedKey === 'del-item:' + id;
  return `<div class="sheet-item" style="pointer-events:none;background:var(--card-2)">
      <span class="si-ico" style="background:${tintFor(it)};padding:3px">${itemArtSVG(it)}</span>
      <span class="si-txt"><b>${esc(it.name)}</b><small>${esc(c.name)} · ${esc(it.colorName)} · 穿过 ${it.wearCount || 0} 次${it.unwashedCount ? ` · 未洗 ${it.unwashedCount} 次` : ''}${it.source === 'user' ? ' · 自建' : ''}</small></span>
    </div>
    <div class="sheet-list" style="margin-top:10px">
      ${sheetAction({ act: 'edit-item', id, iconName: 'edit', title: '编辑单品信息', sub: '名称、类目、颜色、材质或更换照片' })}
      ${sheetAction({ act: 'item-toggle-pin', id, iconName: 'pin', title: it.pinned ? '取消置顶' : '置顶', sub: it.pinned ? '取消后在类目内按顺序排列' : '固定在这个类目最前面，并带图钉标记' })}
      ${sheetAction({ act: 'item-front', id, iconName: 'toTop', title: '置前', sub: '移到同类目未置顶单品的最前面' })}
      ${sheetAction({ act: 'item-up', id, iconName: 'arrowUp', title: '上移', sub: '与前面一件单品交换位置' })}
      ${sheetAction({ act: 'item-down', id, iconName: 'arrowDown', title: '下移', sub: '与后面一件单品交换位置' })}
      ${(it.unwashedCount || 0) > 0 ? sheetAction({ act: 'mark-washed', id, iconName: 'laundry', title: '标记已洗', sub: `把未洗次数清零（当前未洗 ${it.unwashedCount} 次）` }) : ''}
      ${sheetAction({ act: 'item-toggle-fav', id, iconName: it.favorite ? 'heartFill' : 'heart', title: it.favorite ? '取消「喜欢」标记' : '标记为喜欢', sub: '推荐时会优先考虑喜欢、常穿的单品' })}
      ${sheetAction({ act: 'delete-item', id, iconName: 'trash', title: armed ? '再点一次确认删除' : '删除单品', sub: '同时从当前试穿、搭配册与日历引用中移除，无法恢复', danger: true })}
    </div>`;
}
function openItemMenu(id) {
  const it = findItem(id); if (!it) return;
  const c = CAT_MAP[it.cat];
  showSheet('item-menu', { title: '单品操作', sub: `${c ? c.name : ''} · ${it.name}`, body: itemMenuBody(id) });
}
function refreshItemMenu(id) {
  if (ui.sheetKind !== 'item-menu') return;
  refreshSheetBody(itemMenuBody(id));
}

/* ============================================================
   类目操作：置顶 / 置前 / 上移 / 下移
   ============================================================ */
function catPinToggle(id) {
  if (!CAT_MAP[id]) return;
  const pin = state.pinnedCats.includes(id);
  if (pin) state.pinnedCats = state.pinnedCats.filter((x) => x !== id);
  else {
    state.pinnedCats.push(id);
    state.categoryOrder = [id, ...state.categoryOrder.filter((x) => x !== id)];
  }
  afterCatSort();
  toast(pin ? `类目「${CAT_MAP[id].name}」已取消置顶` : `类目「${CAT_MAP[id].name}」已置顶`, { iconName: 'pin' });
}
function catFront(id) {
  state.categoryOrder = [id, ...state.categoryOrder.filter((x) => x !== id)];
  afterCatSort();
  toast(`类目「${CAT_MAP[id].name}」已置前`, { iconName: 'toTop' });
}
function catMove(id, dir) {
  const list = orderedCats().map((c) => c.id);
  const i = list.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) { toast(dir < 0 ? '已经是第一个类目了' : '已经是最后一个类目了', { iconName: 'info' }); return; }
  const order = state.categoryOrder.slice();
  const a = order.indexOf(list[i]), b = order.indexOf(list[j]);
  order[a] = list[j]; order[b] = list[i];
  state.categoryOrder = order;
  afterCatSort();
  toast(dir < 0 ? '类目已上移' : '类目已下移', { iconName: dir < 0 ? 'arrowUp' : 'arrowDown' });
}
function afterCatSort() {
  save();
  render({ keepScroll: true });
  if (ui.sheetKind === 'cat-manager') refreshSheetBody(catManagerBody(), `<button type="button" class="btn btn-primary" data-sheet-close>完成</button>`);
  else if (ui.sheetKind === 'cat-menu' && ui.catMenuId) refreshSheetBody(catMenuBody(ui.catMenuId));
}
function catMenuBody(catId) {
  const c = CAT_MAP[catId]; if (!c) return '';
  const pin = state.pinnedCats.includes(catId);
  const list = orderedCats().map((x) => x.id);
  const i = list.indexOf(catId);
  return `<p class="sheet-lead">「${esc(c.name)}」共有 ${state.wardrobe.filter((it) => it.cat === catId).length} 件单品。类目顺序会同步到衣橱的「按类目」与「类目宫格」视图。</p>
  <div class="sheet-list">
    ${sheetAction({ act: 'cat-pin', id: catId, iconName: 'pin', title: pin ? '取消置顶' : '置顶类目', sub: pin ? '取消后按当前顺序回到未置顶分组' : '固定在最前面，并带图钉标记' })}
    ${sheetAction({ act: 'cat-front', id: catId, iconName: 'toTop', title: '置前', sub: '移到未置顶类目的最前面' })}
    ${sheetAction({ act: 'cat-up', id: catId, iconName: 'arrowUp', title: '上移', sub: '与上一个类目交换位置', disabled: i <= 0 })}
    ${sheetAction({ act: 'cat-down', id: catId, iconName: 'arrowDown', title: '下移', sub: '与下一个类目交换位置', disabled: i < 0 || i >= list.length - 1 })}
    ${sheetAction({ act: 'open-cat-manager', iconName: 'sort', title: '管理全部类目排序', sub: '一屏调整所有类目的顺序与置顶' })}
  </div>`;
}
function catManagerBody() {
  const cats = orderedCats();
  const total = cats.length;
  return `<p class="sheet-lead">置顶的类目始终排在最前（带图钉）；「置前」会把类目移到未置顶分组的最前面。调整会即时同步到衣橱视图。</p>
  <div class="sheet-list">${cats.map((c, i) => {
    const pin = state.pinnedCats.includes(c.id);
    const n = state.wardrobe.filter((it) => it.cat === c.id).length;
    return `<div class="sheet-item" style="cursor:default">
      <span class="si-ico" style="${pin ? 'background:var(--ink);color:#FFF6EA' : ''}">${icon(pin ? 'pin' : 'hanger', 16)}</span>
      <span class="si-txt"><b>${esc(c.name)}${pin ? ' · 置顶' : ''}</b><small>${n} 件单品</small></span>
      <span class="sort-tools" style="flex:none">
        <button type="button" data-act="cat-pin" data-id="${c.id}" title="${pin ? '取消置顶' : '置顶'}">${icon('pin', 12)}</button>
        <button type="button" data-act="cat-front" data-id="${c.id}" title="置前">置前</button>
        <button type="button" data-act="cat-up" data-id="${c.id}" title="上移" ${i === 0 ? 'disabled' : ''}>${icon('arrowUp', 12)}</button>
        <button type="button" data-act="cat-down" data-id="${c.id}" title="下移" ${i >= total - 1 ? 'disabled' : ''}>${icon('arrowDown', 12)}</button>
      </span>
    </div>`;
  }).join('')}</div>`;
}
function openCatMenu(catId) {
  const c = CAT_MAP[catId]; if (!c) return;
  showSheet('cat-menu', { catId, title: c.name, sub: '类目排序与置顶', body: catMenuBody(catId), foot: `<button type="button" class="btn btn-line" data-sheet-close>关闭</button>` });
}
function openCatManager() {
  showSheet('cat-manager', { title: '管理类目排序', sub: `${orderedCats().length} 个类目`, body: catManagerBody(), foot: `<button type="button" class="btn btn-primary" data-sheet-close>完成</button>` });
}
function openCatItems(catId) {
  const c = CAT_MAP[catId]; if (!c) return;
  const items = itemsOfCat(catId);
  const grp = GROUPS.find((g) => g.id === c.group);
  showSheet('cat-items', {
    catId, title: c.name, sub: `${items.length} 件 ${grp ? grp.name : ''} · 点单品右上角可编辑或排序`,
    body: `<div class="wgrid">${items.map((it) => wcardHTML(it, true)).join('')}</div>`,
    foot: `<button type="button" class="btn btn-line" data-sheet-close>关闭</button><button type="button" class="btn btn-primary" data-act="go-cat-fitting" data-id="${catId}">${icon('hanger', 15)}去试衣间搭配</button>`
  });
}

/* ============================================================
   搭配详情 / 下载 / 分享
   ============================================================ */
function looksSourcesForOutfit() { return collectLookSources(); }
function createPost({ text, scene, cover, tags = [], outfitId = null, aiImage = null }) {
  const name = state.profile.name || '我';
  const post = {
    id: uid('p'), author: name, authorColor: '#C8A788', initial: String(name).slice(0, 1),
    createdAt: new Date().toISOString(), text: String(text || '').trim(), tags, scene,
    cover: { modelId: cover.modelId, itemIds: (cover.itemIds || []).slice() },
    views: 1, likes: 0, favorites: 0, dislikes: 0, pkWins: 0, pkRate: 0, comments: [],
    liked: false, favorited: false, source: 'user', outfitId, aiImage: aiImage || null
  };
  state.community.posts.unshift(post);
  return post;
}
function lookSheetBody(id) {
  const o = findOutfit(id); if (!o) return '';
  const its = (o.itemIds || []).map(findItem).filter(Boolean);
  const m = modelById(o.modelId);
  const sc = SCENE_MAP[o.scene] || SCENES[0];
  const cover = o.aiImage ? `<img src="${o.aiImage}" alt="${esc(o.title)}" referrerpolicy="no-referrer">` : modelSVG(m, its, { className: 'model-svg' });
  const armed = ui.armedKey === 'del-look:' + o.id;
  return `<div class="detail-cover">${cover}</div>
    <div class="chip-wrap" style="justify-content:center;margin-bottom:10px">
      <span class="tag-soft">${icon(sc.icon, 12)}${sc.name}</span>
      <span class="tag-soft plain">${icon(o.privacy === 'public' ? 'globe' : 'lock', 12)}${o.privacy === 'public' ? '公开' : '私密'}</span>
      <span class="tag-soft plain">${icon('user', 12)}${esc(m.name)}</span>
      <span class="tag-soft plain">${its.length} 件</span>
    </div>
    <h2 style="font-size:18px;font-weight:700;line-height:1.35">${esc(o.title)}</h2>
    <p class="entry-date" style="margin-top:3px">${fmtCN(toDateStr(new Date(o.createdAt)))} 保存${o.aiImage ? ' · 含 AI 效果图' : ' · 图层效果图'}${o.sharedPostId ? ' · 已分享到社区' : ''}</p>
    ${o.note ? `<p class="entry-note" style="margin-top:9px">${esc(o.note)}</p>` : ''}
    <div class="sheet-sec"><h4>搭配单品 <small>${its.length} 件</small></h4>
      <div class="oitem-row">${its.map((it) => `<button type="button" class="oitem" data-act="open-item-menu" data-id="${it.id}"><div class="oitem-vis" style="background:${tintFor(it)}">${itemArtSVG(it)}</div><b>${esc(it.name)}</b></button>`).join('') || '<span class="hint-line">单品已删除</span>'}</div>
    </div>
    <div class="sheet-sec"><h4>操作</h4>
      <div class="btn-row" style="margin-bottom:8px">
        <button type="button" class="btn btn-primary btn-sm" data-act="wear-look" data-id="${o.id}">${icon('hanger', 15)}穿上这套</button>
        <button type="button" class="btn btn-line btn-sm" data-act="record-look" data-id="${o.id}">${icon('calendar', 15)}记入今日</button>
      </div>
      <div class="btn-row" style="margin-bottom:8px">
        <button type="button" class="btn btn-line btn-sm" data-act="download-look" data-id="${o.id}">${icon('download', 15)}下载效果图</button>
        <button type="button" class="btn btn-line btn-sm" data-act="toggle-look-privacy" data-id="${o.id}">${icon(o.privacy === 'public' ? 'lock' : 'globe', 15)}设为${o.privacy === 'public' ? '私密' : '公开'}</button>
      </div>
      <div class="btn-row">
        <button type="button" class="btn btn-line btn-sm" data-act="share-look" data-id="${o.id}">${icon('share', 15)}${o.sharedPostId ? '再次分享到社区' : '分享到社区'}</button>
        <button type="button" class="btn btn-line btn-sm" style="${armed ? 'background:var(--danger);color:#FFF7F4;border-color:var(--danger)' : 'color:var(--danger)'}" data-act="delete-look" data-id="${o.id}">${icon('trash', 15)}${armed ? '再点一次确认删除' : '删除'}</button>
      </div>
    </div>`;
}
function openLookSheet(id) {
  const o = findOutfit(id); if (!o) return;
  showSheet('look', {
    lookId: id, title: '搭配详情', sub: o.title,
    body: lookSheetBody(id),
    foot: `<button type="button" class="btn btn-line" data-sheet-close>关闭</button><button type="button" class="btn btn-primary" data-act="wear-look" data-id="${o.id}">${icon('hanger', 15)}穿上这套</button>`
  });
}
function refreshLookSheet(id) {
  if (ui.sheetKind !== 'look') return;
  refreshSheetBody(lookSheetBody(id));
}
async function downloadLook(o) {
  if (!o) return;
  try {
    const its = (o.itemIds || []).map(findItem).filter(Boolean);
    const m = modelById(o.modelId);
    const safeTitle = String(o.title || '搭配').replace(/[\\/:*?"<>|\s·]+/g, '-').slice(0, 24);
    const filename = `laoyi-${safeTitle}.png`;
    if (o.aiImage) {
      if (/^data:/i.test(o.aiImage)) downloadBlob(filename, dataURLToBlob(o.aiImage));
      else {
        const res = await fetch(o.aiImage);
        if (!res.ok) throw new Error('图片下载失败');
        downloadBlob(filename, await res.blob());
      }
    } else {
      const blob = await svgToPngBlob(modelSVG(m, its), 720, 1120);
      downloadBlob(filename, blob);
    }
    toast('效果图已开始下载', { iconName: 'download', tone: 'good' });
  } catch (err) {
    toast(`导出失败：${err.message || '图片可能受跨域限制，可长按图片保存'}`, { iconName: 'info', tone: 'warn' });
  }
}
function shareLookToCommunity(id) {
  const o = findOutfit(id); if (!o) return;
  const its = (o.itemIds || []).map(findItem).filter(Boolean);
  const sc = SCENE_MAP[o.scene] || SCENES[0];
  const post = createPost({
    text: o.note || `分享「${o.title}」：${its.slice(0, 3).map((i) => i.name).join('、')}${its.length > 3 ? ' 等' : ''}，整身搭配很协调。`,
    scene: o.scene, cover: { modelId: o.modelId, itemIds: o.itemIds }, tags: [sc.name, '我的搭配'], outfitId: o.id, aiImage: o.aiImage || null
  });
  o.sharedPostId = post.id;
  save(); render({ keepScroll: true }); refreshLookSheet(id);
  toast('已分享到社区「穿搭圈」', { iconName: 'share', tone: 'good' });
}

/* ============================================================
   社区：帖子详情 / 发布 / 投稿
   ============================================================ */
function postSheetHTML(p) {
  const items = ((p.cover && p.cover.itemIds) || []).map(findItem).filter(Boolean);
  const m = modelById(p.cover && p.cover.modelId);
  const sc = SCENE_MAP[p.scene];
  const cover = p.aiImage ? `<img src="${p.aiImage}" alt="" referrerpolicy="no-referrer">` : modelSVG(m, items, { className: 'model-svg' });
  return `<div class="post-detail-cover">${cover}</div>
    <div class="chip-wrap" style="justify-content:center;margin-bottom:10px">
      <span class="tag-soft">${icon('user', 12)}${esc(p.author)}</span>
      ${sc ? `<span class="tag-soft">${icon(sc.icon, 12)}${sc.name}</span>` : ''}
      <span class="tag-soft plain">${icon('eye', 12)}${p.views || 1} 浏览</span>
    </div>
    <p class="post-detail-text">${esc(p.text)}</p>
    <div class="post-tags" style="margin-top:8px">${(p.tags || []).map((t) => `<span>#${esc(t)}</span>`).join('')}</div>
    <div class="btn-row" style="margin-top:12px">
      <button type="button" class="btn ${p.liked ? 'btn-soft' : 'btn-line'} btn-sm" data-act="like-post" data-id="${p.id}">${icon(p.liked ? 'heartFill' : 'heart', 15)}${p.liked ? '已赞' : '点赞'} ${p.likes || 0}</button>
      <button type="button" class="btn ${p.favorited ? 'btn-soft' : 'btn-line'} btn-sm" data-act="fav-post" data-id="${p.id}">${icon(p.favorited ? 'bookmarkFill' : 'bookmark', 15)}${p.favorited ? '已收藏' : '收藏'} ${p.favorites || 0}</button>
      <button type="button" class="btn btn-line btn-sm" data-act="copy-post" data-id="${p.id}">${icon('copy', 15)}复制</button>
    </div>
    <div class="sheet-sec"><h4>这套单品 <small>${items.length} 件${sc ? ` · ${sc.name}` : ''}</small></h4>
      <div class="oitem-row">${items.map((it) => `<button type="button" class="oitem" data-act="open-item-menu" data-id="${it.id}"><div class="oitem-vis" style="background:${tintFor(it)}">${itemArtSVG(it)}</div><b>${esc(it.name)}</b></button>`).join('') || '<span class="hint-line">单品已删除</span>'}</div>
    </div>
    <div class="sheet-sec" style="margin-top:4px">
      <h4>评论 <small>${(p.comments || []).length} 条</small></h4>
      <div class="comment-list">${(p.comments || []).length
        ? p.comments.map((c) => `<div class="cmt"><span class="ava" style="background:${esc(c.color || '#C8A788')}">${esc(c.initial || String(c.author || '友').slice(0, 1))}</span><div class="cmt-body"><b>${esc(c.author)}</b><p>${esc(c.text)}</p><small>${timeAgo(c.createdAt)}</small></div></div>`).join('')
        : '<p class="cmt-empty">还没有评论，来说第一句吧。</p>'}</div>
      <div class="cmt-box">
        <input id="cmt-input" type="text" maxlength="80" placeholder="友善评论，分享你的搭配想法…" data-enter="send-comment" data-id="${p.id}" autocomplete="off">
        <button type="button" class="icon-btn on" data-act="send-comment" data-id="${p.id}" aria-label="发送评论">${icon('send', 16)}</button>
      </div>
    </div>`;
}
function openPostSheet(id) {
  const p = postById(id); if (!p) return;
  showSheet('post', { postId: id, title: '穿搭详情', sub: `${p.author} · ${timeAgo(p.createdAt)}`, body: postSheetHTML(p) });
}
function refreshPostSheet(id) {
  if (ui.sheetKind !== 'post') return;
  const p = postById(id); if (!p) { closeSheet(true); return; }
  refreshSheetBody(postSheetHTML(p));
}
function collectLookSources() {
  const out = [];
  const cur = currentItems();
  if (cur.length) out.push({ key: 'current', title: `当前试穿 · ${cur.length} 件`, itemIds: cur.map((i) => i.id), modelId: state.current.modelId, scene: state.current.scene, outfitId: null, aiImage: null });
  state.outfits.forEach((o) => {
    const ids = (o.itemIds || []).filter((iid) => findItem(iid));
    if (ids.length) out.push({ key: o.id, title: o.title, itemIds: ids, modelId: o.modelId, scene: o.scene, outfitId: o.id, aiImage: o.aiImage || null });
  });
  return out;
}
function openPublishSheet() {
  const sources = collectLookSources();
  if (!sources.length) { toast('还没有可以发布的搭配，先去试衣间搭一套吧', { iconName: 'info' }); return; }
  const body = `<p class="sheet-lead">发布后会出现在「穿搭圈」顶部（演示社区，仅保存在本机），首次发布 +20 积分。</p>
  <div class="form">
    <label class="field"><span>选择一套搭配</span><select id="publish-source">${sources.map((s) => `<option value="${esc(s.key)}">${esc(s.title)}（${s.itemIds.length} 件）</option>`).join('')}</select></label>
    <label class="field"><span>说点什么 <em>最多 120 字</em></span><textarea id="publish-text" rows="3" maxlength="120" placeholder="今天为什么这样穿？配色、场合或心情都可以。"></textarea></label>
    <div class="field-row">
      <label class="field"><span>场景</span><select id="publish-scene">${SCENES.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}</select></label>
      <label class="field"><span>推荐标签</span><select id="publish-age"><option>适合 18-25</option><option>适合 20-28</option><option>适合 25-35</option><option>适合 30-45</option><option>不限年龄</option></select></label>
    </div>
  </div>`;
  showSheet('publish', {
    title: '发布穿搭', sub: '把喜欢的搭配分享到演示社区', body,
    foot: `<button type="button" class="btn btn-line" data-sheet-close>取消</button><button type="button" class="btn btn-primary" data-act="do-publish">${icon('send', 15)}发布</button>`
  });
}
function doPublish() {
  const key = $('#publish-source') ? $('#publish-source').value : '';
  const sources = collectLookSources();
  const src = sources.find((s) => s.key === key) || sources[0];
  if (!src) { closeSheet(true); return; }
  const sceneSel = $('#publish-scene');
  const sceneId = (sceneSel && sceneSel.value) || src.scene;
  const age = ($('#publish-age') && $('#publish-age').value) || '不限年龄';
  const typed = ($('#publish-text') && $('#publish-text').value.trim()) || '';
  const its = src.itemIds.map(findItem).filter(Boolean);
  const sc = SCENE_MAP[sceneId] || SCENES[0];
  const text = typed || `分享「${src.title}」：${its.slice(0, 3).map((i) => i.name).join('、')}${its.length > 3 ? ' 等' : ''}，${sc.subtitle}。`;
  const post = createPost({ text: text.slice(0, 140), scene: sceneId, cover: { modelId: src.modelId, itemIds: src.itemIds }, tags: [age, sc.name], outfitId: src.outfitId, aiImage: src.aiImage || null });
  if (src.outfitId) { const o = findOutfit(src.outfitId); if (o) o.sharedPostId = post.id; }
  addPoints(20, '发布穿搭到社区');
  ui.commSeg = 'feed';
  closeSheet(true);
  if (ui.tab !== 'community') { ui.tab = 'community'; render({ scrollTop: true }); } else render({ scrollTop: true });
  save();
  toast('已发布到穿搭圈，+20 积分', { iconName: 'send', tone: 'good' });
}
function openBountySubmitSheet(id) {
  const b = (state.community.bounties || []).find((x) => x.id === id); if (!b) return;
  const sources = collectLookSources();
  if (!sources.length) { toast('还没有可以投稿的搭配，先去试衣间搭一套吧', { iconName: 'info' }); return; }
  const mineCount = (b.submissions || []).filter((s) => s.mine).length;
  if (mineCount >= 3) { toast('这个悬赏你已经投稿 3 次，达到上限了', { iconName: 'info', tone: 'warn' }); return; }
  const body = `<p class="sheet-lead"><b>${esc(b.title)}</b> · 悬赏 ${b.reward} 积分，${daysLeftText(b.deadline)}。被采纳可获 70% 悬赏积分，点赞前 3 另有加成（详见悬赏榜底部规则）。</p>
  <div class="form">
    <label class="field"><span>选择投稿的搭配</span><select id="bounty-source">${sources.map((s) => `<option value="${esc(s.key)}">${esc(s.title)}（${s.itemIds.length} 件）</option>`).join('')}</select></label>
    <label class="field"><span>投稿说明 <em>最多 100 字</em></span><textarea id="bounty-text" rows="3" maxlength="100" placeholder="为什么这套适合这个悬赏？说说你的搭配思路。"></textarea></label>
    <p class="hint-line">这是你的第 ${mineCount + 1} 次投稿（上限 3 次），提交后 +5 积分参与奖。</p>
  </div>`;
  showSheet('bounty', {
    title: '我要投稿', sub: `${b.title} · 悬赏 ${b.reward} 积分`, body,
    foot: `<button type="button" class="btn btn-line" data-sheet-close>取消</button><button type="button" class="btn btn-primary" data-act="do-bounty-submit" data-id="${b.id}">${icon('send', 15)}提交投稿</button>`
  });
}
function doBountySubmit(id) {
  const b = (state.community.bounties || []).find((x) => x.id === id); if (!b) return;
  const key = $('#bounty-source') ? $('#bounty-source').value : '';
  const sources = collectLookSources();
  const src = sources.find((s) => s.key === key) || sources[0];
  if (!src) { closeSheet(true); return; }
  if ((b.submissions || []).filter((s) => s.mine).length >= 3) { toast('这个悬赏你已经投稿 3 次，达到上限了', { iconName: 'info', tone: 'warn' }); closeSheet(true); return; }
  const typed = ($('#bounty-text') && $('#bounty-text').value.trim()) || '';
  const its = src.itemIds.map(findItem).filter(Boolean);
  const text = typed || `推荐「${src.title}」：${its.slice(0, 3).map((i) => i.name).join('、')}${its.length > 3 ? ' 等' : ''}，颜色和材质都贴合这个主题。`;
  const name = state.profile.name || '我';
  b.submissions = b.submissions || [];
  b.submissions.unshift({ id: uid('sub'), name, initial: String(name).slice(0, 1), color: '#C8A788', modelId: src.modelId, itemIds: src.itemIds.slice(), text: text.slice(0, 120), likes: 0, favorites: 0, liked: false, mine: true, createdAt: new Date().toISOString() });
  b.entries = (b.entries || 0) + 1;
  addPoints(5, '悬赏投稿参与奖');
  ui.bountyOpen[b.id] = true;
  save(); closeSheet(true); render({ keepScroll: true });
  toast('投稿成功！采纳与点赞结算规则见悬赏榜底部', { iconName: 'send', tone: 'good' });
}

/* ============================================================
   昵称修改
   ============================================================ */
function openNameSheet() {
  showSheet('name', {
    title: '修改昵称', sub: '用于「我的」、社区发布与投稿署名',
    body: `<div class="form"><label class="field"><span>怎么称呼你</span><input id="name-input" type="text" maxlength="10" value="${esc(state.profile.name || '')}" placeholder="例如：小满"></label></div>`,
    foot: `<button type="button" class="btn btn-line" data-sheet-close>取消</button><button type="button" class="btn btn-primary" data-act="save-name">保存</button>`
  });
  setTimeout(() => { const el = $('#name-input'); if (el) { el.focus(); el.select(); } }, 140);
}

/* ============================================================
   拍照入库 / 编辑单品
   ============================================================ */
function defaultIntakeForm() {
  return { name: '', cat: 'top', shape: 'tee', colorName: '米灰', colorHex: '#C9B8A6', pattern: 'solid', material: '', gender: 'u', seasons: ['春', '秋'], scenes: ['日常'], price: '', tags: '', notes: '', image: null };
}
function openIntakeAdd() {
  ui.intake = { mode: 'add', editId: null, step: 'pick', src: null, cut: null, cutout: true, tolerance: 36, colorTouched: false, cutInfo: null, busy: false, error: '', formEntered: false, form: defaultIntakeForm() };
  showSheet('item-form', { title: '拍照入库', sub: '本地抠图去背 · 自动取色 · 图片不上传', body: intakeBodyHTML(), foot: intakeFootHTML() });
}
function openIntakeEdit(id) {
  const it = findItem(id); if (!it) return;
  ui.intake = {
    mode: 'edit', editId: id, step: 'edit', src: null, cut: it.image || null, cutout: true, tolerance: 36, colorTouched: true,
    cutInfo: null, busy: false, error: '', formEntered: true,
    form: {
      name: it.name, cat: it.cat, shape: it.shape, colorName: it.colorName, colorHex: it.colorHex, pattern: it.pattern || 'solid',
      material: it.material || '', gender: it.gender === 'f' ? 'f' : 'u', seasons: [...(it.seasons || [])], scenes: [...(it.scenes || [])],
      price: it.price ?? '', tags: (it.tags || []).join(', '), notes: it.notes || '', image: it.image || null
    }
  };
  showSheet('item-form', { title: '编辑单品', sub: `${CAT_MAP[it.cat] ? CAT_MAP[it.cat].name : ''} · 穿过 ${it.wearCount || 0} 次`, body: intakeBodyHTML(), foot: intakeFootHTML() });
}
function intakeBodyHTML() {
  const it = ui.intake; if (!it) return '';
  return it.step === 'pick' ? intakePickHTML(it) : intakeEditHTML(it);
}
function intakePickHTML(it) {
  let hint = '选好照片后会自动去背并取色，不满意可以调去背强度或关闭去背。';
  const info = it.cutInfo;
  if (it.error) hint = it.error;
  else if (!it.cut) hint = '支持 JPG / PNG / WebP 等常见图片；建议纯色或浅色背景，衣服平铺或挂拍都可以。';
  else if (info && !info.ok) hint = '背景和主体颜色太接近，去背效果不理想：可以调高去背强度、关掉去背，或换一张背景更干净的照片。';
  else if (info && info.ratio < 0.03) hint = '几乎没有识别到背景：可以调高去背强度，或者直接关闭去背保留原图。';
  else if (info) hint = `已去掉约 ${Math.round(info.ratio * 100)}% 的背景，自动取色为「${esc(it.form.colorName)}」${it.colorTouched ? '（已手动改过颜色）' : ''}。`;
  return `<div class="intake">
    <div class="intake-stage">
      <div class="intake-preview">
        ${it.cut ? `<img src="${it.cut}" alt="单品预览">` : ''}
        ${it.cut ? `<span class="ip-tag">${it.cutout ? '已去背' : '原图'}</span>` : ''}
        ${it.busy ? `<div class="stage-loading"><span class="spinner"></span><b>正在本地抠图取色…</b><small>不上传图片，几秒就好</small></div>` : ''}
        ${!it.cut && !it.busy ? `<span class="hint-line" style="text-align:center;padding:10px">${icon('camera', 26)}<br><br>还没有照片</span>` : ''}
      </div>
      <div class="intake-side">
        <label class="intake-drop" for="intake-file"><b>${it.cut ? '换一张照片' : '拍照 / 选择照片'}</b>点这里调用相机或相册<br>图片只在本机处理</label>
        <input id="intake-file" class="intake-file" type="file" accept="image/*" capture="environment">
        ${it.cut ? `<div class="intake-ctl"><label>去背强度 <b id="tol-val">${it.tolerance}</b></label><input id="intake-tol" type="range" min="10" max="80" step="2" value="${it.tolerance}"></div>
        <div class="img-tools">
          <button type="button" class="tgl sm ${it.cutout ? 'on' : ''}" data-act="intake-toggle-cut">${icon('scissors', 13)}去背：${it.cutout ? '开' : '关'}</button>
          <button type="button" class="tgl sm" data-act="intake-recut">${icon('rotate', 13)}重新处理</button>
        </div>` : ''}
      </div>
    </div>
    <p class="hint-line" style="margin-top:9px">${hint}</p>
  </div>`;
}
function intakeEditHTML(it) {
  const f = it.form;
  const preview = f.image
    ? `<img src="${f.image}" alt="单品照片">`
    : itemArtSVG({ id: 'preview', cat: f.cat, shape: f.shape, colorHex: f.colorHex, colorName: f.colorName, pattern: f.pattern, accent: null, variant: null });
  return `<div class="intake">
    <div class="intake-stage">
      <div class="intake-preview">${preview}<span class="ip-tag">${f.image ? '实拍图' : '矢量示意'}</span></div>
      <div class="intake-side">
        <label class="intake-drop" for="intake-file"><b>${f.image ? '更换照片' : '添加实拍照片'}</b>拍照 / 从相册选择<br>只在本机处理，不上传</label>
        <input id="intake-file" class="intake-file" type="file" accept="image/*" capture="environment">
        ${it.cut && it.cutInfo ? `<div class="img-tools"><button type="button" class="tgl sm" data-act="intake-repick">${icon('rotate', 13)}返回去背调整</button></div>` : ''}
        <p class="hint-line">${it.busy ? '正在本地处理图片…' : (f.image ? '照片会随单品一起保存在本机（已压缩）。' : '没有照片时用矢量插画作缩略图，不影响试穿。')}</p>
      </div>
    </div>
    <div class="form" id="item-form" style="margin-top:12px">${itemFormFieldsHTML()}</div>
  </div>`;
}
function intakeFootHTML() {
  const it = ui.intake; if (!it) return '';
  if (it.step === 'pick') {
    const back = it.mode === 'edit' || it.formEntered;
    return `<button type="button" class="btn btn-line" data-sheet-close>取消</button>
      ${back ? `<button type="button" class="btn btn-line" data-act="intake-back">返回填写</button>` : ''}
      <button type="button" class="btn btn-primary" data-act="intake-next" ${(!it.cut || it.busy) ? 'disabled' : ''}>${it.mode === 'edit' ? '用这张照片' : (it.formEntered ? '用这张照片' : '下一步：填写信息')}</button>`;
  }
  return `<button type="button" class="btn btn-line" data-sheet-close>取消</button>
    ${it.cut && it.cutInfo ? `<button type="button" class="btn btn-line" data-act="intake-repick">返回抠图</button>` : ''}
    <button type="button" class="btn btn-primary" data-act="save-item">${it.mode === 'edit' ? '保存修改' : '保存入库'}</button>`;
}
function itemFormFieldsHTML() {
  const f = ui.intake.form;
  const cat = CAT_MAP[f.cat] || CAT_MAP.top;
  return `<label class="field"><span>名称 <em>必填</em></span><input id="if-name" type="text" maxlength="20" value="${esc(f.name)}" placeholder="例如：燕麦色针织开衫"></label>
  <div class="field-row" style="margin-top:10px">
    <label class="field"><span>类目</span><select id="if-cat">${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === f.cat ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
    <label class="field"><span>款式</span><select id="if-shape">${(cat.shapes || []).map((s) => `<option value="${s}" ${s === f.shape ? 'selected' : ''}>${SHAPE_LABEL[s] || s}</option>`).join('')}</select></label>
  </div>
  <div class="field-row" style="margin-top:10px">
    <label class="field"><span>颜色名称</span><input id="if-color-name" type="text" maxlength="10" value="${esc(f.colorName)}" placeholder="自动取色"></label>
    <div class="field" style="flex:0 0 98px"><span>色值</span>
      <div class="color-row"><input id="if-color-hex" type="color" value="${normalizeHex(f.colorHex || '#C9B8A6')}"><button type="button" class="icon-btn sm plain" data-act="if-autocolor" title="从照片重新取色" aria-label="从照片重新取色">${icon('palette', 19)}</button></div>
    </div>
  </div>
  <div class="field" style="margin-top:10px"><span>图案</span><div class="chip-wrap">${PATTERNS.map(([v, n]) => `<button type="button" class="tgl sm ${f.pattern === v ? 'on' : ''}" data-act="if-chip" data-k="pattern" data-v="${v}">${n}</button>`).join('')}</div></div>
  <div class="field-row" style="margin-top:10px">
    <label class="field"><span>材质 <em>可留空自动识别</em></span><input id="if-material" type="text" maxlength="12" value="${esc(f.material || '')}" placeholder="棉 / 羊毛 / 牛仔…" list="mat-list"><datalist id="mat-list">${MATERIALS.map((m) => `<option value="${m}"></option>`).join('')}</datalist></label>
    <label class="field" style="flex:0 0 118px"><span>适用模特</span><select id="if-gender"><option value="u" ${f.gender !== 'f' ? 'selected' : ''}>通用</option><option value="f" ${f.gender === 'f' ? 'selected' : ''}>仅女模特</option></select></label>
  </div>
  <div class="field" style="margin-top:10px"><span>季节 <em>可多选</em></span><div class="chip-wrap">${SEASON_OPTIONS.map((s) => `<button type="button" class="tgl sm ${f.seasons.includes(s) ? 'on' : ''}" data-act="if-chip" data-k="seasons" data-v="${s}">${s}</button>`).join('')}</div></div>
  <div class="field" style="margin-top:10px"><span>常穿场景 <em>可多选</em></span><div class="chip-wrap">${ITEM_SCENES.map((s) => `<button type="button" class="tgl sm ${f.scenes.includes(s) ? 'on' : ''}" data-act="if-chip" data-k="scenes" data-v="${s}">${s}</button>`).join('')}</div></div>
  <div class="field-row" style="margin-top:10px">
    <label class="field"><span>价格 <em>元</em></span><input id="if-price" type="number" min="0" step="1" value="${f.price === '' || f.price == null ? '' : Number(f.price)}" placeholder="0"></label>
    <label class="field"><span>标签 <em>逗号分隔</em></span><input id="if-tags" type="text" maxlength="40" value="${esc(f.tags || '')}" placeholder="通勤, 显瘦"></label>
  </div>
  <label class="field" style="margin-top:10px"><span>备注 <em>可选</em></span><textarea id="if-notes" rows="2" maxlength="80" placeholder="购买渠道、尺码、搭配灵感…">${esc(f.notes || '')}</textarea></label>`;
}
function syncItemForm() {
  const it = ui.intake; if (!it || !$('#item-form')) return;
  const f = it.form;
  if ($('#if-name')) f.name = $('#if-name').value;
  if ($('#if-cat')) f.cat = $('#if-cat').value;
  if ($('#if-shape')) f.shape = $('#if-shape').value;
  if ($('#if-color-name')) f.colorName = $('#if-color-name').value;
  if ($('#if-color-hex')) f.colorHex = normalizeHex($('#if-color-hex').value);
  if ($('#if-material')) f.material = $('#if-material').value;
  if ($('#if-gender')) f.gender = $('#if-gender').value;
  if ($('#if-price')) f.price = $('#if-price').value;
  if ($('#if-tags')) f.tags = $('#if-tags').value;
  if ($('#if-notes')) f.notes = $('#if-notes').value;
}
function refreshIntake() {
  if (ui.sheetKind !== 'item-form') return;
  refreshSheetBody(intakeBodyHTML(), intakeFootHTML());
}
function refreshItemFormRegion() {
  const el = $('#item-form');
  if (el) el.innerHTML = itemFormFieldsHTML();
}
async function intakeProcess() {
  const it = ui.intake; if (!it || !it.src) return;
  if (it.step !== 'pick') { it.step = 'pick'; it.formEntered = true; }
  it.busy = true; it.error = '';
  refreshIntake();
  try {
    const res = await cutoutImage(it.src, { tolerance: it.tolerance, feather: 1, enabled: it.cutout, maxSide: 680 });
    it.cut = res.dataURL;
    it.cutInfo = { ok: res.ok, ratio: res.ratio };
    if (!it.colorTouched) { it.form.colorHex = res.colorHex; it.form.colorName = res.colorName; }
  } catch (err) {
    it.error = `图片处理失败：${err.message || '请换一张 JPG / PNG 图片再试'}`;
  } finally {
    it.busy = false;
    refreshIntake();
  }
}
async function handleIntakeFile(file) {
  const it = ui.intake; if (!it || !file) return;
  if (!/^image\//i.test(file.type || '')) { toast('请选择图片文件（JPG / PNG / WebP 等）', { iconName: 'info', tone: 'warn' }); return; }
  if (file.size > 15 * 1024 * 1024) { toast('图片太大了（超过 15MB），换一张小一点的吧', { iconName: 'info', tone: 'warn' }); return; }
  if (it.step === 'edit') syncItemForm();
  it.step = 'pick'; it.formEntered = true; it.busy = true; it.error = ''; it.colorTouched = false; it.cutInfo = null;
  refreshIntake();
  try {
    const raw = await readFileAsDataURL(file);
    it.src = await resizeDataURL(raw, 900, { type: 'image/jpeg', quality: 0.92 });
    it.busy = false;
    await intakeProcess();
  } catch (err) {
    it.busy = false;
    it.error = `读取图片失败：${err.message || '请换一张图片再试'}`;
    refreshIntake();
  }
}
function intakeApply() {
  const it = ui.intake; if (!it || !it.cut) return;
  if (it.mode === 'edit') { it.form.image = it.cut; it.step = 'edit'; refreshIntake(); return; }
  if (it.formEntered) {
    it.form.image = it.cut; it.step = 'edit'; refreshIntake(); return;
  }
  it.form.image = it.cut;
  it.form.gender = ['dress', 'skirt', 'heels'].includes(it.form.shape) ? 'f' : 'u';
  it.formEntered = true; it.step = 'edit';
  refreshIntake();
}
function intakeBack() {
  const it = ui.intake; if (!it) return;
  if (it.cut) it.form.image = it.cut;
  it.step = 'edit'; refreshIntake();
}
function onItemCatChange() {
  const it = ui.intake; if (!it) return;
  syncItemForm();
  const f = it.form;
  const meta = CAT_MAP[f.cat] || CAT_MAP.top;
  if (!(meta.shapes || []).includes(f.shape)) f.shape = meta.defaultShape;
  f.gender = ['dress', 'skirt', 'heels'].includes(f.shape) ? 'f' : 'u';
  refreshItemFormRegion();
}
function onItemShapeChange() {
  const it = ui.intake; if (!it) return;
  syncItemForm();
  it.form.gender = ['dress', 'skirt', 'heels'].includes(it.form.shape) ? 'f' : 'u';
  refreshItemFormRegion();
}
function onItemColorChange(hex) {
  const it = ui.intake; if (!it) return;
  const h = normalizeHex(hex);
  it.form.colorHex = h; it.colorTouched = true;
  const name = colorNameFromHex(h);
  it.form.colorName = name;
  const cn = $('#if-color-name'); if (cn) cn.value = name;
}
async function autoColorFromPhoto() {
  const it = ui.intake; if (!it) return;
  const src = it.cut || it.src || it.form.image;
  if (!src) { toast('先添加一张照片，才能从照片取色', { iconName: 'palette' }); return; }
  try {
    const res = await pickDominantColor(src);
    it.form.colorHex = res.hex; it.form.colorName = res.name; it.colorTouched = false;
    const cn = $('#if-color-name'); const ch = $('#if-color-hex');
    if (cn) cn.value = res.name;
    if (ch) ch.value = normalizeHex(res.hex);
    toast(`已从照片取色：${res.name}`, { iconName: 'palette', tone: 'good' });
  } catch (err) {
    toast('取色失败，请手动选择颜色', { iconName: 'palette', tone: 'warn' });
  }
}
function saveItemFromForm() {
  const it = ui.intake; if (!it) return;
  syncItemForm();
  const f = it.form;
  const name = String(f.name || '').trim();
  if (!name) { toast('先给这件单品起个名字', { iconName: 'edit', tone: 'warn' }); const el = $('#if-name'); if (el) el.focus(); return; }
  const catMeta = CAT_MAP[f.cat] || CAT_MAP.top;
  const shape = (catMeta.shapes || []).includes(f.shape) ? f.shape : catMeta.defaultShape;
  const colorHex = normalizeHex(f.colorHex || '#C9B8A6');
  const colorName = String(f.colorName || '').trim() || colorNameFromHex(colorHex);
  const seasons = (f.seasons || []).length ? f.seasons.slice() : ['春', '秋'];
  const scenes = (f.scenes || []).length ? f.scenes.slice() : ['日常'];
  const meta = inferItemMeta({ cat: f.cat, shape, colorHex, material: f.material || undefined, seasons, gender: f.gender === 'f' ? 'f' : 'u' });
  const now = new Date().toISOString();
  const tags = String(f.tags || '').split(/[,，、\s]+/).map((s) => s.trim()).filter(Boolean).slice(0, 6);
  const price = Math.max(0, Math.round(Number(f.price) || 0));
  const notes = String(f.notes || '').trim();
  if (it.mode === 'edit' && it.editId) {
    const old = findItem(it.editId);
    if (!old) { toast('单品已不存在'); closeSheet(true); return; }
    Object.assign(old, { name, cat: f.cat, shape, colorName, colorHex, pattern: f.pattern || 'solid', material: meta.material, seasons, scenes, warmth: meta.warmth, formal: meta.formal, gender: meta.gender, vibes: meta.vibes, tags, price, notes, image: f.image || null, updatedAt: now });
    if (state.current.modelId) {
      const m = currentModel();
      state.current.itemIds = state.current.itemIds.filter((iid) => { const x = findItem(iid); return x && allowsModel(x, m); });
    }
    save(); closeSheet(true); render({ keepScroll: true });
    toast(`「${name}」已更新`, { iconName: 'check', tone: 'good' });
    return;
  }
  const maxOrder = state.wardrobe.filter((i) => i.cat === f.cat).reduce((m, i) => Math.max(m, Number(i.order) || 0), -1);
  const item = {
    id: uid('it'), name, cat: f.cat, shape, colorName, colorHex, accent: null, pattern: f.pattern || 'solid', variant: null, material: meta.material,
    seasons, scenes, warmth: meta.warmth, formal: meta.formal, gender: meta.gender, vibes: meta.vibes, tags, price, notes,
    image: f.image || null, source: 'user', pinned: false, order: maxOrder + 1,
    wearCount: 0, unwashedCount: 0, lastWornAt: null, createdAt: now, updatedAt: now, favorite: false
  };
  state.wardrobe.push(item);
  addPoints(5, '拍照入库一件单品');
  save(); closeSheet(true); render({ keepScroll: true });
  toast(`「${name}」已收进衣橱`, { iconName: 'check', tone: 'good' });
}

/* ============================================================
   AI 配置表单
   ============================================================ */
function collectAIForm() {
  const g = (id) => ($(id) ? $(id).value : '');
  return {
    endpoint: String(g('#ai-endpoint')).trim().replace(/\/+$/, ''),
    apiKey: String(g('#ai-key')).trim(),
    model: String(g('#ai-model')).trim() || 'gpt-image-1',
    size: g('#ai-size') || '1024x1536',
    prompt: String(g('#ai-prompt')).trim(),
    timeout: clamp(Math.round(Number(g('#ai-timeout')) || 120), 20, 600),
    textEnabled: !!($('#ai-text-on') && $('#ai-text-on').checked),
    textEndpoint: String(g('#ai-text-endpoint')).trim().replace(/\/+$/, ''),
    textModel: String(g('#ai-text-model')).trim()
  };
}
function saveAIConfig() {
  const form = collectAIForm();
  if (form.endpoint && !/^https?:\/\//i.test(form.endpoint)) { toast('接口地址需要以 http:// 或 https:// 开头', { iconName: 'info', tone: 'warn' }); const el = $('#ai-endpoint'); if (el) el.focus(); return false; }
  if (form.textEndpoint && !/^https?:\/\//i.test(form.textEndpoint)) { toast('文本接口地址需要以 http:// 或 https:// 开头', { iconName: 'info', tone: 'warn' }); return false; }
  state.settings.ai = { ...state.settings.ai, ...form };
  save(); render({ keepScroll: true });
  toast(form.endpoint && form.apiKey ? 'AI 配置已保存（仅存于本机浏览器）' : '配置已保存；填写接口地址与 Key 后即可使用 AI 试穿', { iconName: 'check', tone: 'good' });
  return true;
}
async function testAIConfig(btn) {
  const form = collectAIForm();
  const old = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px"></span>测试中…`; }
  const res = await testAIConnection(form);
  if (btn) { btn.disabled = false; btn.innerHTML = old || `${icon('refresh', 15)}测试连接`; }
  toast(res.message, { iconName: res.ok ? 'check' : 'info', tone: res.ok ? 'good' : 'warn', duration: res.ok ? 2600 : 4800 });
}
function buildImagePrompt(items) {
  const ai = state.settings.ai || {};
  const m = currentModel();
  const sc = SCENE_MAP[state.current.scene] || SCENES[0];
  const w = state.weather;
  const gender = m.gender === 'male' ? '男生' : '女生';
  const hairN = ({ long: '长直发', bob: '齐肩短发', short: '利落短发', bun: '丸子头', ponytail: '马尾' })[m.hair] || '自然发型';
  const list = sortBySlot(items).map((it) => `- ${SLOT_LABEL[slotOf(it)] || '单品'}：${it.name}（${it.colorName}${it.pattern && it.pattern !== 'solid' ? `，${PATTERN_LABEL[it.pattern] || it.pattern}` : ''}，${it.material || '面料'}）`).join('\n');
  return `${String(ai.prompt || '').trim()}\n\n【模特】${m.name}，${gender}，身高 ${m.height}cm，体重 ${m.weight}kg，${m.bodyType || '矩形'}体型，自然肤色，${hairN}。\n【场景】${sc.name}（${sc.subtitle}）；天气 ${w.city} ${Math.round(w.temp)}°C ${w.text}，体感 ${Math.round(w.feels)}°C。\n【穿着单品】\n${list}\n【画面要求】全身正面、自然站姿、柔和自然光、真实面料质感与垂坠感、比例协调；严格保留每件单品的颜色、图案与款式特征；画面中不要出现文字、水印、logo，不要出现多余的手指或肢体。`;
}
async function runAITryOn() {
  if (ui.aiBusy) return;
  const ai = state.settings.ai || {};
  if (!aiConfigured()) {
    toast('先在「我的 → AI 试穿」配置接口地址与 API Key', { iconName: 'robot' });
    switchTab('me', { anchor: 'ai' });
    return;
  }
  const items = currentItems();
  if (items.length < 2) { toast('先在舞台上穿几件单品，再生成 AI 试穿图', { iconName: 'info' }); return; }
  const started = Date.now();
  ui.aiBusy = true; ui.aiShow = false; ui.aiError = '';
  render({ keepScroll: true });
  try {
    const prompt = buildImagePrompt(items);
    const { src } = await requestAIImage(ai, prompt);
    const url = await compressImageSource(src, 900, 0.86);
    state.current.aiImage = { url, items: items.map((i) => i.id), modelId: state.current.modelId, scene: state.current.scene, prompt, createdAt: new Date().toISOString() };
    ui.aiShow = true;
    save();
    toast(`AI 试穿图已生成（用时 ${Math.max(1, Math.round((Date.now() - started) / 1000))} 秒）`, { iconName: 'sparkles', tone: 'good' });
  } catch (err) {
    ui.aiError = `AI 试穿失败：${err.message || '未知错误'}`;
    toast('AI 试穿失败，可展开舞台下方的提示查看原因', { iconName: 'info', tone: 'warn' });
  } finally {
    ui.aiBusy = false;
    render({ keepScroll: true });
  }
}

/* ============================================================
   数据备份 / 导入 / 重置
   ============================================================ */
function exportBackup() {
  const backup = { app: 'laoyi', kind: 'backup', version: state.version || 1, exportedAt: new Date().toISOString(), data: state };
  const text = JSON.stringify(backup, null, 2);
  downloadText(`laoyi-backup-${toDateStr()}.json`, text);
  toast(`备份已导出（${(text.length / 1024).toFixed(0)} KB）`, { iconName: 'download', tone: 'good' });
}
async function handleImportFile(file) {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const data = parsed && parsed.kind === 'backup' ? parsed.data : parsed;
    if (!data || typeof data !== 'object' || !Array.isArray(data.wardrobe) || !Array.isArray(data.models)) {
      toast('这个文件不是有效的万象时册备份', { iconName: 'info', tone: 'warn' });
      return;
    }
    const wb = data.wardrobe.length;
    const of = Array.isArray(data.outfits) ? data.outfits.length : 0;
    const cal = data.calendar && typeof data.calendar === 'object' ? Object.keys(data.calendar).length : 0;
    const ok = await confirmDialog({
      title: '导入备份', okText: '覆盖并导入', danger: true,
      text: `备份包含 ${wb} 件单品、${of} 套搭配、${cal} 天日历记录。\n导入会覆盖当前设备上的全部数据（衣橱、搭配、日历、社区演示与 AI 配置），且无法撤销。\n\n确定继续吗？`
    });
    if (!ok) return;
    state = normalizeState(data);
    ui.recs = []; ui.recScene = null; ui.recIndex = 0; ui.aiShow = false; ui.aiError = '';
    ui.search = ''; ui.sortMode = false;
    ui.selDate = toDateStr(); ui.calY = new Date().getFullYear(); ui.calM = new Date().getMonth();
    save(true);
    render({ scrollTop: true });
    toast(`备份已导入：${wb} 件单品、${of} 套搭配`, { iconName: 'check', tone: 'good' });
  } catch (err) {
    toast('读取备份失败：文件不是有效的 JSON', { iconName: 'info', tone: 'warn' });
  }
}
async function restoreSeedData() {
  const ok = await confirmDialog({
    title: '恢复示例数据', okText: '恢复示例数据', danger: true,
    text: '会用初始示例覆盖当前全部数据：86 件示例单品、示例搭配、日历、模特、社区演示与 AI 配置都会被重置，无法撤销。\n\n建议先导出 JSON 备份。确定继续吗？'
  });
  if (!ok) return;
  state = normalizeState(buildSeed());
  ui.recs = []; ui.recScene = null; ui.recIndex = 0; ui.aiShow = false; ui.aiError = ''; ui.search = ''; ui.sortMode = false;
  ui.selDate = toDateStr(); ui.calY = new Date().getFullYear(); ui.calM = new Date().getMonth(); ui.tab = 'fitting';
  save(true);
  render({ scrollTop: true });
  toast('已恢复示例数据', { iconName: 'refresh', tone: 'good' });
}
async function clearWardrobeAndRecords() {
  const ok = await confirmDialog({
    title: '清空衣橱与记录', okText: '清空', danger: true,
    text: '会清空全部衣橱单品、搭配册、穿搭日历与当前试穿（模特、AI 配置、社区演示与积分保留），且无法撤销。\n\n建议先导出 JSON 备份。确定继续吗？'
  });
  if (!ok) return;
  state.wardrobe = []; state.outfits = []; state.calendar = {};
  state.current.itemIds = []; state.current.aiImage = null;
  ui.recs = []; ui.recScene = null; ui.aiShow = false; ui.aiError = ''; ui.search = '';
  save(true);
  render({ scrollTop: true });
  toast('衣橱与记录已清空，可以从第一件单品开始', { iconName: 'trash' });
}
function resetLayout(silent = false) {
  const has = Object.keys(layoutBlocks()).some((id) => !isDefaultLayout(layoutBlocks()[id]));
  if (!has) { if (!silent) toast('当前就是默认布局', { iconName: 'info' }); return; }
  state.settings.layout = { blocks: {} };
  if (ui.tab === 'fitting' && state.settings.adjustMode) ui.tab = 'fitting';
  save(); render({ keepScroll: true });
  if (!silent) toast('布局已恢复默认', { iconName: 'rotate' });
}
function toggleAdjustMode(force) {
  const next = typeof force === 'boolean' ? force : !state.settings.adjustMode;
  state.settings.adjustMode = next;
  if (next && ui.tab !== 'fitting') { ui.tab = 'fitting'; save(); render({ scrollTop: true }); }
  else if (next) { save(); render({ scrollTop: true }); }
  else { save(); render({ keepScroll: true }); }
  toast(next ? '调整模式已开启：拖拽模块左上角手柄移动，右下角手柄缩放' : '已退出调整模式，布局修改已保留', { iconName: 'sliders', tone: next ? 'good' : '' });
}

/* ============================================================
   调整模式拖拽 / 缩放
   ============================================================ */
let dragState = null;
function onPointerDown(e) {
  if (!state.settings.adjustMode) return;
  const handle = e.target.closest ? e.target.closest('[data-adj-handle]') : null;
  if (!handle) return;
  const block = handle.closest('[data-adj]');
  if (!block) return;
  e.preventDefault();
  const id = block.dataset.adj;
  const L = getBlockLayout(id);
  dragState = { id, block, handle, mode: handle.dataset.adjHandle, x0: e.clientX, y0: e.clientY, base: { dx: L.dx, dy: L.dy, s: L.s } };
  block.classList.add('dragging');
  try { handle.setPointerCapture(e.pointerId); } catch { /* ignore */ }
}
function onPointerMove(e) {
  if (!dragState) return;
  e.preventDefault();
  const dx = e.clientX - dragState.x0, dy = e.clientY - dragState.y0;
  const base = dragState.base;
  let L;
  if (dragState.mode === 'move') L = { dx: Math.round(base.dx + dx), dy: Math.round(base.dy + dy), s: base.s };
  else L = { dx: base.dx, dy: base.dy, s: Math.round(clamp(base.s + (dx + dy) / 260, 0.5, 1.8) * 100) / 100 };
  layoutBlocks()[dragState.id] = L;
  applyBlockLayout(dragState.block, L);
}
function onPointerUp() {
  if (!dragState) return;
  const { id, block, mode, base } = dragState;
  dragState = null;
  block.classList.remove('dragging');
  const L = layoutBlocks()[id];
  if (!L || isDefaultLayout(L)) { delete layoutBlocks()[id]; if (L) applyBlockLayout(block, { dx: 0, dy: 0, s: 1 }); }
  save();
  if (mode === 'resize' && L) toast(`已缩放至 ${Math.round((L.s || 1) * 100)}%`, { iconName: 'sliders' });
}

/* ============================================================
   操作注册表
   ============================================================ */
const ACT = {
  /* 导航 */
  'go-tab': (d) => { const anchor = d.anchor; closeSheet(true); switchTab(d.tab, { anchor }); },
  'dismiss-ai-error': () => { ui.aiError = ''; render({ keepScroll: true }); },
  'toggle-adjust': () => toggleAdjustMode(),

  /* 试衣间 */
  'open-weather': () => openWeatherSheet(),
  'weather-refresh': (d, el) => refreshWeather(el),
  'save-weather': () => {
    const city = CITIES.find((c) => c.id === ($('#w-city') ? $('#w-city').value : state.weather.cityId)) || CITIES[0];
    const temp = clamp(Math.round(Number($('#w-temp') ? $('#w-temp').value : state.weather.temp) || 0), -30, 45);
    const feelsRaw = $('#w-feels') ? Number($('#w-feels').value) : temp;
    const feels = clamp(Math.round(Number.isFinite(feelsRaw) ? feelsRaw : temp), -30, 50);
    const humidity = clamp(Math.round(Number($('#w-hum') ? $('#w-hum').value : 50) || 0), 0, 100);
    const condSel = $('#w-cond');
    const code = condSel ? Number(condSel.value) : (state.weather.code ?? 3);
    const cond = CONDITIONS.find((c) => c.code === code) || { code: 3, text: '阴' };
    const cityChanged = city.id !== state.weather.cityId;
    state.weather = {
      ...state.weather, cityId: city.id, city: city.name, temp, feels, humidity, code: cond.code, text: cond.text,
      source: state.weather.source === 'open-meteo' && !cityChanged ? 'open-meteo' : 'manual',
      daily: cityChanged ? [] : (state.weather.daily || []),
      updatedAt: new Date().toISOString()
    };
    if (ui.recs.length) ui.recs = makeRecs(state.current.scene);
    save(); closeSheet(true); render({ keepScroll: true });
    toast(`天气已更新：${city.name} ${cond.text} ${temp}°C`, { iconName: weatherIcon(cond.code, cond.text), tone: 'good' });
  },
  'open-models': () => openModelsSheet(),
  'pick-model': (d) => {
    if (ui.sheetKind === 'models') { setModel(d.id); closeSheet(true); } else setModel(d.id);
  },
  'edit-model': (d) => openModelForm(d.id),
  'open-model-form': () => openModelForm(null),
  'mf-set': (d) => {
    syncModelDraft();
    const draft = ui.modelDraft; if (!draft) return;
    draft[d.k] = d.v;
    if (d.k === 'gender' && d.v === 'male' && ['long', 'bob', 'ponytail'].includes(draft.hair)) draft.hair = 'short';
    ui.deleteModelArmed = null;
    refreshModelSheet();
  },
  'mf-photo-clear': () => { syncModelDraft(); if (ui.modelDraft) ui.modelDraft.photo = null; refreshModelSheet(); },
  'save-model': () => saveModelFromForm(),
  'delete-model': (d) => deleteModel(d.id),
  'toggle-wear': (d) => toggleWear(d.id),
  'remove-wear': (d) => removeWear(d.id),
  'clear-outfit': () => clearOutfit(),
  'stage-mode': (d) => setStageMode(d.v),
  'toggle-ai-view': () => { if (!aiValid()) return; ui.aiShow = !ui.aiShow; render({ keepScroll: true }); },
  'run-ai': () => runAITryOn(),
  'today-rec': () => { const sid = todayScene(); playScene(sid, { today: true }); },
  'pick-scene': (d) => { if (d.id === state.current.scene && ui.recs.length) { state.current.scene = d.id; render({ keepScroll: true }); return; } playScene(d.id); },
  'more-recs': () => moreRecs(),
  'wear-rec': (d) => wearRec(d.id),
  'review-rec': (d) => openReviewSheet('rec', d.id),
  'record-today': () => recordTodayFromStage(),
  'open-review': () => openReviewSheet('current'),
  'quick-swap': () => quickSwap(),
  'tray-group': (d) => { ui.trayGroup = d.id; render({ keepScroll: true }); },
  'open-save': () => openSaveSheet(),
  'do-save-outfit': () => doSaveOutfit(),

  /* 穿搭点评 */
  'ai-review': () => doAIReview(),

  /* 衣橱 */
  'toggle-sort': () => {
    ui.sortMode = !ui.sortMode;
    if (ui.sortMode && !['all', 'category'].includes(ui.wardrobeView)) { ui.wardrobeView = 'category'; try { localStorage.setItem(VIEW_KEY, 'category'); } catch { /* ignore */ } }
    render({ keepScroll: true });
    toast(ui.sortMode ? '排序模式：可调整类目与单品的顺序、置顶与置前' : '已退出排序模式', { iconName: 'sort' });
  },
  'open-add-item': () => openIntakeAdd(),
  'clear-search': () => { ui.search = ''; render({ keepScroll: true }); },
  'wardrobe-view': (d) => { ui.wardrobeView = d.v; try { localStorage.setItem(VIEW_KEY, d.v); } catch { /* ignore */ } render({ keepScroll: true }); },
  'open-item-menu': (d) => openItemMenu(d.id),
  'edit-item': (d) => openIntakeEdit(d.id),
  'item-toggle-pin': (d) => { const fromMenu = ui.sheetKind === 'item-menu'; if (fromMenu) closeSheet(true); itemTogglePin(d.id); },
  'item-front': (d) => { const fromMenu = ui.sheetKind === 'item-menu'; if (fromMenu) closeSheet(true); itemFront(d.id); },
  'item-up': (d) => { const fromMenu = ui.sheetKind === 'item-menu'; if (fromMenu) closeSheet(true); itemMove(d.id, -1); },
  'item-down': (d) => { const fromMenu = ui.sheetKind === 'item-menu'; if (fromMenu) closeSheet(true); itemMove(d.id, 1); },
  'item-top': (d) => itemTogglePin(d.id),
  'item-toggle-fav': (d) => { const fromMenu = ui.sheetKind === 'item-menu'; if (fromMenu) closeSheet(true); toggleFavorite(d.id); },
  'delete-item': (d) => {
    if (ui.armedKey !== 'del-item:' + d.id) {
      ui.armedKey = 'del-item:' + d.id; refreshItemMenu(d.id);
      toast('再点一次「确认删除」移除这件单品', { iconName: 'trash', tone: 'warn' });
      return;
    }
    itemDelete(d.id);
  },
  'mark-washed': (d) => {
    if (ui.sheetKind === 'item-menu') closeSheet(true);
    if (ui.sheetKind === 'cat-items') closeSheet(true);
    markWashed(d.id);
  },
  'wash-all': () => washAllDirty(),
  'open-cat-menu': (d) => openCatMenu(d.id),
  'open-cat-manager': () => openCatManager(),
  'open-cat': (d) => openCatItems(d.id),
  'cat-pin': (d) => catPinToggle(d.id),
  'cat-front': (d) => catFront(d.id),
  'cat-up': (d) => catMove(d.id, -1),
  'cat-down': (d) => catMove(d.id, 1),
  'go-cat-fitting': (d) => {
    const c = CAT_MAP[d.id]; if (!c) return;
    ui.trayGroup = c.group; closeSheet(true); switchTab('fitting');
    setTimeout(() => { const el = $('#app [data-adj="tray"]'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 160);
  },

  /* 入库 */
  'intake-toggle-cut': () => {
    const it = ui.intake; if (!it) return;
    it.cutout = !it.cutout;
    if (it.src) intakeProcess();
  },
  'intake-recut': () => { if (ui.intake && ui.intake.src) intakeProcess(); },
  'intake-next': () => intakeApply(),
  'intake-back': () => intakeBack(),
  'intake-repick': () => { const it = ui.intake; if (!it || !it.cut) return; it.step = 'pick'; it.formEntered = true; refreshIntake(); },
  'if-chip': (d) => {
    const it = ui.intake; if (!it) return;
    syncItemForm();
    const f = it.form;
    if (d.k === 'pattern') f.pattern = d.v;
    else {
      const arr = Array.isArray(f[d.k]) ? f[d.k].slice() : [];
      f[d.k] = arr.includes(d.v) ? arr.filter((x) => x !== d.v) : [...arr, d.v];
    }
    refreshItemFormRegion();
  },
  'if-autocolor': () => autoColorFromPhoto(),
  'save-item': () => saveItemFromForm(),

  /* 日历 */
  'cal-prev': () => { ui.calM -= 1; if (ui.calM < 0) { ui.calM = 11; ui.calY -= 1; } render({ keepScroll: false }); },
  'cal-next': () => { ui.calM += 1; if (ui.calM > 11) { ui.calM = 0; ui.calY += 1; } render({ keepScroll: false }); },
  'cal-pick': (d) => {
    ui.selDate = d.date;
    const dt = dateFromStr(d.date);
    if (dt.getFullYear() !== ui.calY || dt.getMonth() !== ui.calM) { ui.calY = dt.getFullYear(); ui.calM = dt.getMonth(); }
    render({ keepScroll: true });
  },
  'record-selected': () => {
    const items = currentItems();
    if (!items.length) { toast('当前舞台上没有单品，先去试衣间搭一套吧', { iconName: 'info' }); return; }
    recordDay(ui.selDate, { itemIds: state.current.itemIds, modelId: state.current.modelId, scene: state.current.scene, note: '' });
    save(); render({ keepScroll: true });
    toast(`已记入 ${fmtCN(ui.selDate)} 的穿搭日历`, { iconName: 'calendar', tone: 'good' });
  },
  'replay-entry': (d) => replayEntry(d.date),
  'download-entry': async (d) => {
    const e = state.calendar[d.date]; if (!e) return;
    try {
      const its = (e.itemIds || []).map(findItem).filter(Boolean);
      const blob = await svgToPngBlob(modelSVG(modelById(e.modelId), its), 720, 1120);
      downloadBlob(`laoyi-${e.date}.png`, blob);
      toast('效果图已开始下载', { iconName: 'download', tone: 'good' });
    } catch (err) { toast(`导出失败：${err.message || '请稍后再试'}`, { iconName: 'info', tone: 'warn' }); }
  },
  'delete-entry': async (d) => {
    const e = state.calendar[d.date]; if (!e) return;
    const ok = await confirmDialog({ title: '删除这天的记录', text: `将移除 ${fmtCN(d.date)} 的穿搭记录，并把相关单品的穿着次数与未洗次数各减 1。`, okText: '删除记录', danger: true });
    if (!ok) return;
    undoDay(d.date);
    save(); render({ keepScroll: true });
    toast('已删除这天的穿搭记录', { iconName: 'trash' });
  },

  /* 搭配册 */
  'looks-seg': (d) => { ui.looksSeg = d.v === 'calendar' ? 'calendar' : 'looks'; render({ keepScroll: true }); },
  'open-look': (d) => openLookSheet(d.id),
  'wear-look': (d) => {
    const o = findOutfit(d.id); if (!o) return;
    const m = modelById(o.modelId);
    state.current.modelId = m.id;
    state.current.itemIds = (o.itemIds || []).filter((iid) => { const it = findItem(iid); return it && allowsModel(it, m); });
    state.current.scene = o.scene || state.current.scene;
    state.current.aiImage = o.aiImage ? { url: o.aiImage, items: state.current.itemIds.slice(), modelId: m.id, scene: state.current.scene, createdAt: o.createdAt } : null;
    ui.recs = []; ui.recScene = null; ui.aiShow = !!o.aiImage; ui.stageMode = 'model'; ui.aiError = '';
    save(); closeSheet(true);
    switchTab('fitting');
    toast(`已穿上「${o.title}」`, { iconName: 'hanger', tone: 'good' });
  },
  'record-look': (d) => {
    const o = findOutfit(d.id); if (!o) return;
    const ids = (o.itemIds || []).filter((iid) => findItem(iid));
    if (!ids.length) { toast('这套搭配的单品已不存在', { iconName: 'info', tone: 'warn' }); return; }
    recordDay(toDateStr(), { itemIds: ids, modelId: o.modelId, scene: o.scene, note: o.note || o.title });
    save(); render({ keepScroll: true });
    const body = lookSheetBody(d.id);
    if (ui.sheetKind === 'look') refreshSheetBody(body);
    toast(`已记入 ${fmtCN(toDateStr())} 的穿搭日历`, { iconName: 'calendar', tone: 'good' });
  },
  'download-look': (d) => downloadLook(findOutfit(d.id)),
  'toggle-look-privacy': (d) => {
    const o = findOutfit(d.id); if (!o) return;
    o.privacy = o.privacy === 'public' ? 'private' : 'public';
    ui.armedKey = null;
    save(); render({ keepScroll: true }); refreshLookSheet(d.id);
    toast(o.privacy === 'public' ? '已设为公开：可分享到社区' : '已设为私密：仅自己可见', { iconName: o.privacy === 'public' ? 'globe' : 'lock' });
  },
  'share-look': (d) => shareLookToCommunity(d.id),
  'delete-look': (d) => {
    const o = findOutfit(d.id); if (!o) return;
    if (ui.armedKey !== 'del-look:' + d.id) {
      ui.armedKey = 'del-look:' + d.id; refreshLookSheet(d.id);
      toast('再点一次「确认删除」移除这套搭配', { iconName: 'trash', tone: 'warn' });
      return;
    }
    state.outfits = state.outfits.filter((x) => x.id !== d.id);
    save(); closeSheet(true); render({ keepScroll: true });
    toast(`「${o.title}」已删除`, { iconName: 'trash' });
  },

  /* 社区 */
  'comm-seg': (d) => { ui.commSeg = ['feed', 'pk', 'bounty'].includes(d.v) ? d.v : 'feed'; render({ keepScroll: true }); },
  'open-publish': () => openPublishSheet(),
  'do-publish': () => doPublish(),
  'open-post': (d) => openPostSheet(d.id),
  'toggle-bounty': (d) => { ui.bountyOpen[d.id] = !ui.bountyOpen[d.id]; render({ keepScroll: true }); },
  'like-post': (d) => {
    const p = postById(d.id); if (!p) return;
    p.liked = !p.liked; p.likes = Math.max(0, (p.likes || 0) + (p.liked ? 1 : -1));
    save();
    if (ui.sheetKind === 'post' && ui.openPost === d.id) refreshPostSheet(d.id); else render({ keepScroll: true });
  },
  'fav-post': (d) => {
    const p = postById(d.id); if (!p) return;
    p.favorited = !p.favorited; p.favorites = Math.max(0, (p.favorites || 0) + (p.favorited ? 1 : -1));
    save();
    if (ui.sheetKind === 'post' && ui.openPost === d.id) refreshPostSheet(d.id); else render({ keepScroll: true });
  },
  'copy-post': async (d) => {
    const p = postById(d.id); if (!p) return;
    const ok = await copyText(`${p.author} 的穿搭：${p.text}\n${(p.tags || []).map((t) => `#${t}`).join(' ')}（来自万象时册社区）`);
    toast(ok ? '文案已复制' : '复制失败，请手动选择文本', { iconName: ok ? 'copy' : 'info' });
  },
  'send-comment': (d) => {
    const p = postById(d.id); const inp = $('#cmt-input');
    if (!p) return;
    const text = (inp ? inp.value : '').trim();
    if (!text) { toast('写点什么再发送吧', { iconName: 'comment' }); if (inp) inp.focus(); return; }
    const name = state.profile.name || '我';
    p.comments = p.comments || [];
    p.comments.push({ id: uid('cm'), author: name, initial: String(name).slice(0, 1), color: '#C8A788', text: text.slice(0, 100), createdAt: new Date().toISOString() });
    save(); refreshPostSheet(p.id);
    toast('评论已发布', { iconName: 'comment', tone: 'good' });
  },
  'vote-pk': (d) => {
    const pk = (state.community.pkBattles || []).find((b) => b.id === d.id); if (!pk) return;
    if (pk.voted !== null && pk.voted !== undefined) { toast('每场 PK 每人只能投 1 票', { iconName: 'trophy' }); return; }
    const side = Number(d.side) === 1 ? 1 : 0;
    pk.voted = side;
    if (side === 0) pk.votesA = (pk.votesA || 0) + 1; else pk.votesB = (pk.votesB || 0) + 1;
    save(); render({ keepScroll: true });
    toast(`已投给 ${side === 0 ? 'A' : 'B'} 套，投票结果已更新`, { iconName: 'trophy', tone: 'good' });
  },
  'like-submission': (d) => {
    const b = (state.community.bounties || []).find((x) => x.id === d.bounty); if (!b) return;
    const sub = (b.submissions || []).find((s) => s.id === d.sub); if (!sub) return;
    sub.liked = !sub.liked; sub.likes = Math.max(0, (sub.likes || 0) + (sub.liked ? 1 : -1));
    save(); render({ keepScroll: true });
  },
  'open-bounty-submit': (d) => openBountySubmitSheet(d.id),
  'do-bounty-submit': (d) => doBountySubmit(d.id),

  /* 我的 */
  'edit-name': () => openNameSheet(),
  'save-name': () => {
    const el = $('#name-input'); const v = el ? el.value.trim() : '';
    if (!v) { toast('昵称不能为空', { iconName: 'edit', tone: 'warn' }); if (el) el.focus(); return; }
    state.profile.name = v.slice(0, 10);
    save(); closeSheet(true); render({ keepScroll: true });
    toast('昵称已更新', { iconName: 'check', tone: 'good' });
  },
  'toggle-key': (d, el) => {
    const inp = $('#ai-key'); if (!inp) return;
    ui.revealKey = !ui.revealKey;
    inp.type = ui.revealKey ? 'text' : 'password';
    el.innerHTML = icon(ui.revealKey ? 'eyeOff' : 'eye', 16);
  },
  'save-ai': () => saveAIConfig(),
  'test-ai': (d, el) => testAIConfig(el),
  'export-json': () => exportBackup(),
  'import-json': () => { const el = $('#import-file'); if (el) { el.value = ''; el.click(); } },
  'export-layout': () => exportLayout(),
  'layout-export': () => exportLayout(),
  'layout-copy': async () => {
    const ok = await copyText(JSON.stringify(layoutExportObject(), null, 2));
    toast(ok ? '布局参数已复制到剪贴板' : '复制失败，请改用「导出」下载 JSON', { iconName: ok ? 'copy' : 'info', tone: ok ? 'good' : 'warn' });
  },
  'reset-layout': () => resetLayout(),
  'layout-reset': () => resetLayout(),
  'restore-seed': () => restoreSeedData(),
  'clear-all': () => clearWardrobeAndRecords()
};

/* ============================================================
   输入 / 变更 / 键盘 事件委托
   ============================================================ */
const CHANGE = {
  'ai-text-toggle': (checked) => {
    const box = $('#ai-text-fields');
    if (box) box.classList.toggle('hidden', !checked);
    state.settings.ai = { ...state.settings.ai, textEnabled: !!checked };
    save();
  },
  'adjust-toggle': (checked) => toggleAdjustMode(!!checked)
};
const INPUT = {
  search: (value) => {
    ui.search = value;
    const box = $('#wardrobe-results');
    if (box) box.innerHTML = wardrobeResultsHTML();
    const clearBtn = $('#search-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !value);
  }
};

function onDocClick(e) {
  const el = e.target.closest ? e.target.closest('[data-act]') : null;
  if (!el) return;
  if (el.disabled) return;
  const fn = ACT[el.dataset.act];
  if (!fn) { console.warn('未注册的操作：', el.dataset.act); return; }
  fn(el.dataset, el, e);
}
function onDocChange(e) {
  const t = e.target;
  if (!t || !t.matches) return;
  if (t.matches('[data-change]')) { const fn = CHANGE[t.dataset.change]; if (fn) fn(t.checked, t); return; }
  if (t.id === 'import-file') { const f = t.files && t.files[0]; t.value = ''; if (f) handleImportFile(f); return; }
  if (t.id === 'intake-file') { const f = t.files && t.files[0]; t.value = ''; if (f) handleIntakeFile(f); return; }
  if (t.id === 'mf-photo') { const f = t.files && t.files[0]; t.value = ''; if (f) handleModelPhoto(f); return; }
  if (t.id === 'intake-tol') {
    const it = ui.intake; if (!it) return;
    it.tolerance = clamp(Number(t.value) || 36, 10, 80);
    if (it.src) intakeProcess();
    return;
  }
  if (t.id === 'if-cat') { onItemCatChange(); return; }
  if (t.id === 'if-shape') { onItemShapeChange(); return; }
  if (t.id === 'if-color-hex') { onItemColorChange(t.value); return; }
}
function onDocInput(e) {
  const t = e.target;
  if (!t || !t.matches) return;
  if (t.matches('[data-input]')) { const fn = INPUT[t.dataset.input]; if (fn) fn(t.value, t, e); return; }
  if (t.id === 'intake-tol') { const b = $('#tol-val'); if (b) b.textContent = t.value; return; }
  if (t.id === 'if-color-hex') { onItemColorChange(t.value); return; }
  if (t.id === 'if-color-name') { const it = ui.intake; if (it) { it.form.colorName = t.value; it.colorTouched = true; } return; }
}
function onDocKeydown(e) {
  if (e.key !== 'Enter') return;
  const t = e.target;
  if (!t || !t.matches) return;
  if (t.matches('[data-enter]')) {
    e.preventDefault();
    const fn = ACT[t.dataset.enter];
    if (fn) fn(t.dataset, t, e);
    return;
  }
  if (t.matches('[data-act][role="button"]')) { e.preventDefault(); t.click(); }
}

/* ============================================================
   启动
   ============================================================ */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  const reg = () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* 离线缓存为渐进增强 */ }); };
  if (document.readyState === 'complete') reg();
  else window.addEventListener('load', reg);
}

function init() {
  document.addEventListener('click', onDocClick);
  document.addEventListener('change', onDocChange);
  document.addEventListener('input', onDocInput);
  document.addEventListener('keydown', onDocKeydown);
  const app = $('#app');
  if (app) app.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  registerSW();
  render({ scrollTop: false });
  try {
    if (!localStorage.getItem(WELCOME_KEY)) {
      localStorage.setItem(WELCOME_KEY, '1');
      setTimeout(() => toast('欢迎来到万象时册：点下方单品卡即可试穿，试试「今日推荐」', { iconName: 'sparkles', duration: 4200 }), 700);
    }
  } catch { /* ignore */ }
}

init();

