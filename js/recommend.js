// 万象时册 · 可解释的规则穿搭引擎（无网络、可单测）
import { SCENES, SCENE_MAP, CAT_MAP, SLOT_BY_CAT, SLOT_ORDER, SHAPE_LABEL } from './seed.js';
import { clamp, rng, hexToHsl, isNeutral, hueFamily, daysBetween, toDateStr, round } from './util.js';

/* ---------------- 洗护状态 ---------------- */
export function washThreshold(item) {
  const slot = SLOT_BY_CAT[item.cat] || 'top';
  if (slot === 'top' || slot === 'dress') return 2;
  if (slot === 'bottom') return 3;
  if (slot === 'outer') return 6;
  if (slot === 'shoes') return 12;
  return 20;
}
export function isDirty(item) {
  return (item.unwashedCount || 0) >= washThreshold(item);
}
export function washLabel(item) {
  if (item.unwashedCount <= 0) return '干净';
  return isDirty(item) ? '待洗' : `已穿 ${item.unwashedCount} 次`;
}

/* ---------------- 温度与天气 ---------------- */
export function isRainy(weather) {
  const code = Number(weather?.code ?? 0);
  const text = String(weather?.text || '');
  return (code >= 51 && code <= 82) || (code >= 95 && code <= 99) || /雨|阵雨|雷/.test(text);
}

export function getTempBand(feelsLike = 18, rain = false) {
  const f = Number(feelsLike);
  let band;
  if (f >= 28) {
    band = { key: 'hot', label: '炎热', top: [1, 2], bottom: [1, 2], outer: [0, 1], dress: [1, 2], outerMode: 'skip', note: '轻薄透气，注意防晒' };
  } else if (f >= 24) {
    band = { key: 'warm', label: '温暖', top: [1, 2], bottom: [1, 2], outer: [1, 2], dress: [1, 2], outerMode: rain ? 'optional' : 'skip', note: '短袖单穿或备一件薄外层' };
  } else if (f >= 20) {
    band = { key: 'mild', label: '舒适', top: [1, 3], bottom: [2, 3], outer: [1, 3], dress: [1, 3], outerMode: 'optional', note: '长袖或薄外套都合适' };
  } else if (f >= 14) {
    band = { key: 'cool', label: '微凉', top: [2, 3], bottom: [2, 4], outer: [2, 4], dress: [2, 4], outerMode: 'optional', note: '针织 + 长裤，早晚备一件外套' };
  } else if (f >= 8) {
    band = { key: 'cold', label: '偏冷', top: [3, 4], bottom: [3, 5], outer: [3, 5], dress: [3, 5], outerMode: 'required', note: '外套 + 针织叠穿更稳妥' };
  } else {
    band = { key: 'freezing', label: '寒冷', top: [4, 5], bottom: [4, 5], outer: [4, 5], dress: [4, 5], outerMode: 'required', note: '保暖优先，围巾帽子都用上' };
  }
  if (rain && band.outerMode === 'skip') band.outerMode = 'optional';
  return band;
}

/* ---------------- 场景规则 ---------------- */
const SCENE_RULES = {
  date: { formal: [2, 4], vibes: ['soft', 'romantic', 'smart', 'vintage'], blockCats: [], blockShapes: [] },
  work: { formal: [3, 5], vibes: ['smart', 'minimal', 'classic', 'formal'], blockCats: [], blockShapes: [] },
  interview: { formal: [4, 5], vibes: ['smart', 'formal', 'minimal', 'classic'], blockCats: ['hat', 'hair'], blockShapes: ['denimJacket', 'leatherJacket', 'puffer', 'cargo', 'shorts', 'sneakers'] },
  friends: { formal: [2, 4], vibes: ['casual', 'vintage', 'smart', 'soft', 'romantic', 'comfort'], blockCats: [], blockShapes: [] },
  hike: { formal: [1, 2], vibes: ['outdoor', 'casual', 'sport', 'comfort'], blockCats: ['dress', 'skirt', 'jewelry', 'hair'], blockShapes: ['blazer', 'trench', 'woolCoat', 'leatherJacket', 'heels', 'loafers', 'flats', 'clutch'] },
  sport: { formal: [1, 2], vibes: ['sport', 'casual', 'comfort'], blockCats: ['dress', 'skirt', 'jewelry', 'hair', 'scarf', 'belt'], blockShapes: ['blazer', 'trench', 'woolCoat', 'leatherJacket', 'denimJacket', 'heels', 'loafers', 'flats', 'clutch', 'shirt', 'blouse', 'boots'] }
};

const SCENE_ACCESSORIES = {
  date: ['bag', 'hat', 'jewelry', 'belt', 'scarf', 'glasses', 'watch', 'hair', 'socks', 'umbrella'],
  work: ['bag', 'jewelry', 'belt', 'watch', 'glasses', 'scarf', 'socks', 'umbrella'],
  interview: ['bag', 'belt', 'watch', 'socks', 'umbrella', 'glasses'],
  friends: ['bag', 'hat', 'jewelry', 'belt', 'glasses', 'watch', 'hair', 'socks', 'scarf', 'umbrella'],
  hike: ['bag', 'hat', 'watch', 'glasses', 'scarf', 'socks', 'umbrella'],
  sport: ['bag', 'hat', 'watch', 'socks', 'umbrella']
};

const SHAPE_SCENE_BLOCK = {
  sport: ['shirt', 'blouse', 'blazer', 'trench', 'woolCoat', 'leatherJacket', 'denimJacket', 'heels', 'loafers', 'flats', 'clutch', 'boots'],
  hike: ['heels', 'loafers', 'flats', 'clutch', 'blazer', 'trench', 'woolCoat', 'leatherJacket', 'dress', 'skirt']
};

export function allowsModel(item, model) {
  if (!model) return true;
  if (model.gender === 'male') return item.gender !== 'f';
  return true;
}

export function sceneFit(item, sceneId) {
  const rule = SCENE_RULES[sceneId] || SCENE_RULES.work;
  const scene = SCENE_MAP[sceneId] || SCENE_MAP.work;
  let s = 0;
  if ((item.scenes || []).includes(scene.name)) s += 2.4;
  else if ((item.scenes || []).includes('日常')) s += 0.2;
  else s -= 0.8;
  const [fmin, fmax] = rule.formal;
  if (item.formal < fmin) s -= (fmin - item.formal) * 2.6;
  if (item.formal > fmax) s -= (item.formal - fmax) * 1.4;
  const overlap = (item.vibes || []).filter((v) => rule.vibes.includes(v)).length;
  s += Math.min(2.2, overlap * 0.75);
  if (rule.blockCats.includes(item.cat)) s -= 7;
  if (rule.blockShapes.includes(item.shape)) s -= 8;
  const shapeBlock = SHAPE_SCENE_BLOCK[sceneId];
  if (shapeBlock && shapeBlock.includes(item.shape)) s -= 7;
  return s;
}

function warmthFit(item, range) {
  if (!range) return 0;
  const w = Number(item.warmth || 2);
  if (w < range[0]) return -(range[0] - w) * 2.4;
  if (w > range[1]) return -(w - range[1]) * 2.5;
  const mid = (range[0] + range[1]) / 2;
  return 2.0 - Math.abs(w - mid) * 0.35;
}

/* ---------------- 颜色关系 ---------------- */
function hueDistance(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
export function colorPairScore(hexA, hexB) {
  const aN = isNeutral(hexA), bN = isNeutral(hexB);
  if (aN && bN) return 2.1;
  if (aN || bN) return 2.0;
  const A = hexToHsl(hexA), B = hexToHsl(hexB);
  const d = hueDistance(A.h, B.h);
  if (d <= 28) return 1.6;
  if (d <= 65) return 1.9;
  if (d >= 150) return 0.2;
  return -0.9;
}
function bestColorWith(item, others) {
  if (!others.length) return 0.8;
  let best = -2;
  for (const o of others) best = Math.max(best, colorPairScore(item.colorHex, o.colorHex));
  return best;
}
function vividCount(items) {
  return items.filter((it) => {
    const { s, l } = hexToHsl(it.colorHex);
    return s > 0.38 && l > 0.22 && l < 0.82 && !['neutral'].includes(hueFamily(it.colorHex));
  }).length;
}

/* ---------------- 轮换与收藏 ---------------- */
function rotationScore(item, now = new Date()) {
  let s = 0;
  if (item.favorite) s += 0.6;
  if ((item.wearCount || 0) <= 3) s += 1.1;
  else if ((item.wearCount || 0) >= 10) s -= 0.8;
  if (item.lastWornAt) {
    const days = daysBetween(toDateStr(new Date(item.lastWornAt)), toDateStr(now));
    if (days <= 2) s -= 1.1;
    else if (days >= 14) s += 0.5;
  }
  if (isDirty(item)) s -= 14;
  return s;
}

/* ---------------- 工具 ---------------- */
function jaccard(a, b) {
  const A = new Set(a), B = new Set(b);
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter || 1);
}
function uniqBy(arr, fn) {
  const seen = new Set();
  return arr.filter((x) => { const k = fn(x); if (seen.has(k)) return false; seen.add(k); return true; });
}
function groupBySlot(items) {
  const out = {};
  for (const it of items) {
    const slot = SLOT_BY_CAT[it.cat] || 'accessory';
    if (!out[slot]) out[slot] = [];
    out[slot].push(it);
  }
  return out;
}
function itemMap(items) {
  return new Map(items.map((i) => [i.id, i]));
}
function seasonFit(item, feels) {
  const ss = item.seasons || [];
  if (!ss.length) return 0;
  const winterOnly = ss.every((x) => x === '冬');
  const summerOnly = ss.every((x) => x === '夏');
  if (winterOnly && feels > 15) return -4.0;
  if (summerOnly && feels < 12) return -3.0;
  if (summerOnly && feels < 18) return -1.4;
  return 0;
}
function baseSlotScore(item, slot, sceneId, band, weather, rain, feels) {
  let s = sceneFit(item, sceneId) + rotationScore(item) + seasonFit(item, feels);
  if (slot === 'outer') {
    s += warmthFit(item, band.outer) + item.formal * 0.25;
    if (band.outerMode === 'required') s += 2.0;
  } else if (slot === 'top') {
    s += warmthFit(item, band.top);
  } else if (slot === 'bottom') {
    s += warmthFit(item, band.bottom);
  } else if (slot === 'dress') {
    s += warmthFit(item, band.dress);
  } else if (slot === 'shoes') {
    s += warmthFit(item, band.key === 'cold' || band.key === 'freezing' ? [3, 4] : [1, 3]) * 0.7;
    if (sceneId === 'work' && item.shape === 'heels') s -= 2.6;
    if (sceneId === 'work' && item.shape === 'loafers') s += 1.5;
    if (rain) {
      if (item.tags.includes('防水') || item.name.includes('雨靴')) s += 3.2;
      if (item.shape === 'sandals') s -= 3.0;
      if (item.shape === 'heels') s -= 2.0;
    }
  }
  return s;
}

/* ---------------- 推荐主函数 ---------------- */
export function generateRecommendations({ items = [], model = null, weather = {}, sceneId = 'work', count = 3, seed = Date.now() } = {}) {
  const scene = SCENE_MAP[sceneId] || SCENE_MAP.work;
  const feels = Number(weather?.feels ?? weather?.temp ?? 18);
  const rain = isRainy(weather);
  const band = getTempBand(feels, rain);
  const allowed = items.filter((i) => allowsModel(i, model));
  const clean = allowed.filter((i) => !isDirty(i));
  const pool = clean.length >= 6 ? clean : allowed;
  const by = groupBySlot(pool);
  const now = new Date();
  const rand = rng(seed);

  const tops = (by.top || []).slice();
  const bottoms = (by.bottom || []).slice();
  const dresses = (by.dress || []).slice();
  const outers = (by.outer || []).slice();
  const shoes = (by.shoes || []).slice();
  if (!shoes.length || (!tops.length && !bottoms.length && !dresses.length)) return [];

  // 温暖天气不把厚羽绒、厚大衣放进候选，避免「18°C 穿羽绒服」
  const outerPool = outers.filter((o) => {
    if (band.key === 'cold' || band.key === 'freezing') return true;
    return Number(o.warmth || 2) <= band.outer[1] + (band.key === 'cool' ? 0 : 0);
  });
  const usableOuters = outerPool.length ? outerPool : outers;
  const outerChoices = [];
  const forceOuter = sceneId === 'interview' && band.key !== 'hot';
  if (band.outerMode === 'skip' && !forceOuter) outerChoices.push(null);
  else if (band.outerMode === 'required' || forceOuter) {
    if (usableOuters.length) outerChoices.push(...usableOuters);
    else outerChoices.push(null);
  } else {
    outerChoices.push(null, ...usableOuters);
  }

  const candidates = [];
  const pushCandidate = (coreItems, extraScore = 0) => {
    const ids = coreItems.map((i) => i.id);
    const raw = extraScore + (rand() - 0.5) * 1.5;
    candidates.push({ ids, items: coreItems, raw });
  };

  for (const top of tops) {
    for (const bottom of bottoms) {
      const innerScore = baseSlotScore(top, 'top', scene.id, band, weather, rain, feels) + baseSlotScore(bottom, 'bottom', scene.id, band, weather, rain, feels) + colorPairScore(top.colorHex, bottom.colorHex) * 2.1;
      for (const outer of outerChoices) {
        let outScore = 0;
        if (outer) {
          let color = Math.max(colorPairScore(outer.colorHex, top.colorHex), colorPairScore(outer.colorHex, bottom.colorHex));
          outScore = baseSlotScore(outer, 'outer', scene.id, band, weather, rain, feels) + color * 1.5 + 1.4 + (sceneId === 'interview' ? 2.0 : sceneId === 'work' ? 1.2 : 0.6);
          if (band.outerMode === 'skip') outScore -= 4.5;
          if (band.outerMode === 'optional' && feels >= 21) outScore -= 1.0;
        } else if (band.outerMode === 'required') {
          outScore -= 7.0;
        } else if (forceOuter) {
          outScore -= 5.0;
        }
        for (const shoe of shoes) {
          const shoeScore = baseSlotScore(shoe, 'shoes', scene.id, band, weather, rain, feels) + Math.max(colorPairScore(shoe.colorHex, bottom.colorHex), colorPairScore(shoe.colorHex, outer?.colorHex || bottom.colorHex)) * 1.5 + 1.2;
          const core = [top, bottom, ...(outer ? [outer] : []), shoe];
          pushCandidate(core, innerScore + outScore + shoeScore);
        }
      }
    }
  }
  for (const dress of dresses) {
    for (const outer of outerChoices) {
      let outScore = 0;
      if (outer) {
        outScore = baseSlotScore(outer, 'outer', scene.id, band, weather, rain, feels) + colorPairScore(outer.colorHex, dress.colorHex) * 1.5 + 1.4;
        if (band.outerMode === 'skip') outScore -= 4.5;
      } else if (band.outerMode === 'required') outScore -= 7.0;
      for (const shoe of shoes) {
        const shoeScore = baseSlotScore(shoe, 'shoes', scene.id, band, weather, rain, feels) + colorPairScore(shoe.colorHex, dress.colorHex) * 1.5 + 1.2;
        const inner = baseSlotScore(dress, 'dress', scene.id, band, weather, rain, feels) * 1.85 + 1.6 + (sceneId === 'date' ? 0.9 : 0);
        pushCandidate([dress, ...(outer ? [outer] : []), shoe], inner + outScore + shoeScore);
      }
    }
  }
  if (!candidates.length) return [];

  candidates.sort((a, b) => b.raw - a.raw);

  // 先挑选风格差异足够大的核心组合
  const picked = [];
  const want = Math.max(count, 3);
  for (const cand of candidates) {
    if (picked.length >= want) break;
    if (picked.every((p) => jaccard(p.ids, cand.ids) <= 0.56)) picked.push(cand);
  }
  for (const cand of candidates) {
    if (picked.length >= want) break;
    if (!picked.includes(cand)) picked.push(cand);
  }

  const results = [];
  const usedTitles = new Set();
  const extraCap = { date: 2, work: 2, interview: 1, friends: 2, hike: 2, sport: 1 }[scene.id] ?? 2;
  const usedAcc = new Set();
  for (let idx = 0; idx < picked.length && results.length < count; idx++) {
    const cand = picked[idx];
    // 当核心组合高度相似时主动跳过，保证三套看起来真的不一样
    if (idx > 0 && results.length > 0) {
      const prevCore = new Set(results[results.length - 1].itemIds);
      const overlap = cand.ids.filter((id) => prevCore.has(id)).length / Math.max(cand.ids.length, 1);
      if (overlap >= 0.7 && picked.length > idx + 1) continue;
    }
    const selected = cand.items.slice();
    const hasDress = selected.some((i) => SLOT_BY_CAT[i.cat] === 'dress');
    const top = selected.find((i) => SLOT_BY_CAT[i.cat] === 'top');
    const bottom = selected.find((i) => SLOT_BY_CAT[i.cat] === 'bottom');
    const dress = selected.find((i) => SLOT_BY_CAT[i.cat] === 'dress');
    const outer = selected.find((i) => SLOT_BY_CAT[i.cat] === 'outer');
    const shoe = selected.find((i) => SLOT_BY_CAT[i.cat] === 'shoes');
    const allowedAcc = SCENE_ACCESSORIES[scene.id] || SCENE_ACCESSORIES.work;
    const coreColors = [dress || top, hasDress ? null : bottom, outer, shoe].filter(Boolean);
    let score = cand.raw;
    const chosenSlots = new Set();

    const pickBest = (slot) => {
      const arr = by[slot] || [];
      if (!arr.length) return null;
      let best = null, bestScore = -Infinity;
      for (const a of arr) {
        if (slot === 'belt') {
          if (hasDress || !top || !['shirt', 'blouse', 'knit', 'turtleneck'].includes(top.shape)) continue;
          if (outer && ['trench', 'puffer'].includes(outer.shape)) continue;
        }
        if (slot === 'glasses' && scene.id !== 'hike' && rand() > 0.6) continue;
        if (slot === 'hair' && (model?.gender === 'male' || rand() > 0.5)) continue;
        const fit = sceneFit(a, scene.id);
        const color = bestColorWith(a, coreColors);
        const rot = rotationScore(a, now);
        const s = fit * 1.25 + color * 1.0 + rot + seasonFit(a, feels) + (slot === 'umbrella' ? 4 : 0)
          - (usedAcc.has(a.id) ? 1.8 : 0) + rand() * 0.9;
        if (s > bestScore) { bestScore = s; best = a; }
      }
      return best ? { slot, item: best, score: bestScore } : null;
    };
    const addAcc = (entry, weight = 0.4) => {
      if (!entry || selected.some((x) => x.id === entry.item.id)) return false;
      selected.push(entry.item);
      usedAcc.add(entry.item.id);
      chosenSlots.add(entry.slot);
      coreColors.push(entry.item);
      score += entry.score * weight;
      return true;
    };

    // 1) 包：完整度的基础
    const bag = pickBest('bag');
    if (bag && bag.score >= 1.2) addAcc(bag, 0.35);

    // 2) 袜子：只在需要时出现
    const needSocks = shoe && ['sneakers', 'boots', 'loafers'].includes(shoe.shape) && (feels <= 20 || ['sport', 'hike'].includes(scene.id));
    if (needSocks) {
      const socks = pickBest('socks');
      if (socks) addAcc(socks, 0.2);
    }

    // 3) 雨伞：下雨才带
    if (rain) {
      const umb = pickBest('umbrella');
      if (umb) addAcc(umb, 0.3);
    }

    // 4) 可选的提气配饰：按得分取前 N 个，总数不超过 8 件
    const optional = [];
    for (const slot of allowedAcc) {
      if (['bag', 'socks', 'umbrella'].includes(slot) || chosenSlots.has(slot)) continue;
      if (slot === 'scarf') {
        if (scene.id === 'sport') continue;
        if (feels > 15.5 && band.key !== 'cold' && band.key !== 'freezing') continue;
      }
      const entry = pickBest(slot);
      if (!entry) continue;
      const threshold = slot === 'belt' ? 1.0 : slot === 'watch' ? 1.8 : 2.0;
      if (entry.score >= threshold) optional.push(entry);
    }
    optional.sort((a, b) => b.score - a.score);
    let extras = 0;
    for (const entry of optional) {
      if (extras >= extraCap || selected.length >= 8) break;
      if (chosenSlots.has(entry.slot)) continue;
      if (addAcc(entry, 0.38)) extras++;
    }

    // 亮色不超过两个
    const vivid = vividCount(selected);
    if (vivid > 2) score -= (vivid - 2) * 1.6;

    const sorted = orderItemsByLayer(selected);
    const ids = sorted.map((i) => i.id);
    const meta = makeOutfitMeta({ items: sorted, scene, weather, feels, band, rain, raw: score, seed: `${seed}-${idx}`, model });
    let title = meta.title;
    if (usedTitles.has(title)) {
      const bank = TITLE_BANK[scene.id] || TITLE_BANK.friends;
      const baseShort = title.split(' · ')[1] || '';
      const start = Math.max(0, bank.indexOf(baseShort));
      for (let k = 1; k <= bank.length; k++) {
        const alt = `${scene.name} · ${bank[(start + k + idx) % bank.length]}`;
        if (!usedTitles.has(alt)) { title = alt; break; }
      }
    }
    usedTitles.add(title);
    results.push({
      id: `rec-${seed}-${idx}`, scene: scene.id, title, itemIds: ids, slots: slotMap(sorted),
      score: 90, rawScore: score, palette: meta.palette, reasons: meta.reasons, temp: feels
    });
  }
  // 相对排序分：体验上更接近「首推 94~97，其余 88~93」
  if (results.length) {
    const topRaw = Math.max(...results.map((r) => r.rawScore));
    for (const r of results) {
      r.score = clamp(Math.round(96 - (topRaw - r.rawScore) * 0.55), 76, 97);
      delete r.rawScore;
    }
  }
  // 去重（极少数情况下可能产生完全相同的 ids）
  return uniqBy(results, (r) => r.itemIds.slice().sort().join('|'));
}

function orderItemsByLayer(items) {
  return items.slice().sort((a, b) => {
    const sa = SLOT_BY_CAT[a.cat] || 'zzz', sb = SLOT_BY_CAT[b.cat] || 'zzz';
    return SLOT_ORDER.indexOf(sa) - SLOT_ORDER.indexOf(sb);
  });
}
export function slotMap(items) {
  const out = {};
  for (const it of items) {
    const slot = SLOT_BY_CAT[it.cat] || 'misc';
    if (!out[slot]) out[slot] = it;
    // 首饰可同时有项链与耳饰，额外保留列表
  }
  return out;
}

const TITLE_BANK = {
  date: ['粉调温柔', '奶油微甜', '焦糖约会', '雾蓝浪漫', '柔光约会'],
  work: ['白衬衫通勤', '大地色通勤', '利落通勤', '静奢通勤', '松弛通勤'],
  interview: ['利落正式', '干练第一面', '沉稳面试', '清爽面试'],
  friends: ['松弛有度', '周末漫游', '复古小聚', '轻快聚会', '随性小聚'],
  hike: ['山系轻装', '晴日徒步', '轻户外', '林间漫游'],
  sport: ['清爽活力', '晨间运动', '轻快开练', '自在呼吸']
};

function hashPick(str, arr) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return arr[h % arr.length];
}

export function suggestTitle(items, sceneId) {
  const scene = SCENE_MAP[sceneId] || SCENE_MAP.work;
  const bySlot = slotMap(items);
  const top = bySlot.dress || bySlot.top;
  const outer = bySlot.outer;
  let short;
  if (sceneId === 'date') {
    const fam = top ? hueFamily(top.colorHex) : 'neutral';
    if (fam === 'pink' || fam === 'red') short = '粉调温柔';
    else if (fam === 'neutral') short = '奶油微甜';
    else if (fam === 'orange' || fam === 'yellow') short = '焦糖约会';
    else if (fam === 'blue') short = '雾蓝浪漫';
    else short = '柔光约会';
  } else if (sceneId === 'work') {
    if (top && ['shirt', 'blouse'].includes(top.shape) && isNeutral(top.colorHex) && hexToHsl(top.colorHex).l > 0.75) short = '白衬衫通勤';
    else if (outer && isNeutral(outer.colorHex)) short = '静奢通勤';
    else if (top && ['knit', 'cardigan'].includes(top.shape)) short = '大地色通勤';
    else short = hashPick(String(top?.id || 'w') + (outer?.id || ''), TITLE_BANK.work);
  } else if (sceneId === 'interview') {
    short = outer ? '利落正式' : '清爽面试';
  } else {
    short = hashPick((top?.id || '') + (outer?.id || '') + sceneId, TITLE_BANK[sceneId] || TITLE_BANK.friends);
  }
  return `${scene.name} · ${short}`;
}

function makeOutfitMeta({ items, scene, weather, feels, band, rain, raw, seed, model }) {
  const by = slotMap(items);
  const top = by.dress || by.top;
  const bottom = by.bottom;
  const outer = by.outer;
  const shoe = by.shoes;
  const title = suggestTitle(items, scene.id);
  const palette = uniqBy(items.map((i) => i.colorHex), (x) => x).slice(0, 5);
  const score = clamp(Math.round(78 + raw * 0.52 + (rng(seed)() - 0.5) * 2), 74, 97);

  // 理由 1：温度与层次
  let layer = '';
  if (by.dress) layer = `一条${by.dress.name}就撑起整套`;
  else if (outer && top) layer = `${outer.name}叠穿${top.name}`;
  else if (top) layer = `${top.name}单穿刚刚好`;
  const tempReason = `${Math.round(feels)}°C ${band.label}，${layer}${rain ? '，雨天备好伞和防滑鞋' : ''}。`;

  // 理由 2：色彩关系
  const mainA = top, mainB = bottom || outer || shoe;
  let colorReason = '整体以中性色为主，靠材质和层次提气。';
  if (mainA && mainB) {
    const famA = hueFamily(mainA.colorHex), famB = hueFamily(mainB.colorHex);
    const nA = isNeutral(mainA.colorHex), nB = isNeutral(mainB.colorHex);
    if (nA && nB) colorReason = `${mainA.colorName}与${mainB.colorName}都是柔和中性色，干净耐看，再用${shoe?.colorName || '小面积亮色'}收尾。`;
    else if (nA || nB) colorReason = `${mainA.colorName}和${mainB.colorName}一静一亮，主次清楚，不挑肤色。`;
    else if (colorPairScore(mainA.colorHex, mainB.colorHex) >= 1.5) colorReason = `${mainA.colorName}与${mainB.colorName}是柔和邻近色，整体统一又有层次。`;
    else colorReason = `${mainA.colorName}和${mainB.colorName}做了冷暖对比，重点放在上半身，其他单品保持克制。`;
    if (famA === famB && !nA) colorReason = `同色系的${mainA.colorName}与${mainB.colorName}深浅呼应，显高级也显比例。`;
  }

  // 理由 3：场景与轮换
  const accNames = items.filter((i) => ['hat', 'jewelry', 'bag', 'scarf', 'glasses', 'hair'].includes(SLOT_BY_CAT[i.cat] || '')).map((i) => i.name);
  const lowWear = items.filter((i) => (i.wearCount || 0) <= 4).length;
  let sceneReason = `${scene.name}场景优先选了你衣橱里更贴合的单品`;
  if (accNames.length) sceneReason += `，用${accNames.slice(0, 2).join('、')}加一点记忆点`;
  sceneReason += lowWear ? `；其中 ${lowWear} 件本月穿着不多，正好提高利用率。` : '。';

  return { title, palette, score, reasons: [tempReason, colorReason, sceneReason] };
}

/* ---------------- 穿搭点评（规则版） ---------------- */
export function reviewOutfit({ items = [], model = null, weather = {}, sceneId = 'work' } = {}) {
  const scene = SCENE_MAP[sceneId] || SCENE_MAP.work;
  const feels = Number(weather?.feels ?? weather?.temp ?? 18);
  const rain = isRainy(weather);
  const band = getTempBand(feels, rain);
  const by = slotMap(items);
  const hasDress = !!by.dress;
  const top = hasDress ? by.dress : by.top;
  const bottom = hasDress ? null : by.bottom;
  const outer = by.outer;
  const shoes = by.shoes;
  const core = [top, bottom, outer, shoes].filter(Boolean);
  const strengths = [];
  const tips = [];

  /* 温度 */
  let temp = 96;
  if (band.outerMode === 'required' && !outer) {
    temp -= hasDress && top.warmth >= band.top[0] ? 8 : 22;
    tips.push(`体感 ${Math.round(feels)}°C ${band.label}，加一件外套会更稳妥。`);
  } else if (outer && band.outerMode === 'skip' && outer.warmth >= 4 && feels >= 24) {
    temp -= 22;
    tips.push('温度不低，这件厚外套会有些闷，可以换成轻薄外层或直接单穿。');
  } else if (outer) {
    temp += 3;
    strengths.push(`${outer.name}把早晚温差照顾到了。`);
  }
  if (top) {
    const range = hasDress ? band.dress : band.top;
    if (top.warmth < range[0]) { temp -= (range[0] - top.warmth) * 11; tips.push(`${top.name}偏薄，${Math.round(feels)}°C 单穿可能会凉。`); }
    if (top.warmth > range[1] + 1) { temp -= (top.warmth - range[1] - 1) * 10; tips.push(`${top.name}偏厚，今天可能会有点热。`); }
  }
  if (bottom) {
    if (bottom.warmth < band.bottom[0]) { temp -= (band.bottom[0] - bottom.warmth) * 8; }
    if (bottom.warmth > band.bottom[1] + 1) { temp -= (bottom.warmth - band.bottom[1] - 1) * 7; }
  }
  if (rain) {
    if (!by.umbrella) { temp -= 7; tips.push('有雨，包里放一把折叠伞更安心。'); }
    else { temp += 4; strengths.push('雨天带了伞，鞋子的选择也兼顾了路面。'); }
    if (shoes && ['sandals', 'heels'].includes(shoes.shape)) { temp -= 7; tips.push('雨天不太适合凉鞋或细高跟，换成短靴或运动鞋会更方便。'); }
  }
  temp = clamp(Math.round(temp), 20, 100);

  /* 色彩 */
  const pairs = [];
  if (top && bottom) pairs.push(colorPairScore(top.colorHex, bottom.colorHex));
  if (top && outer) pairs.push(colorPairScore(top.colorHex, outer.colorHex));
  if (bottom && outer) pairs.push(colorPairScore(bottom.colorHex, outer.colorHex));
  if (shoes) {
    const ref = [bottom || top, outer].filter(Boolean);
    if (ref.length) pairs.push(Math.max(...ref.map((r) => colorPairScore(shoes.colorHex, r.colorHex))));
  }
  if (by.bag) {
    const ref = [top, bottom, shoes, outer].filter(Boolean);
    if (ref.length) pairs.push(Math.max(...ref.map((r) => colorPairScore(by.bag.colorHex, r.colorHex))));
  }
  let color = 70;
  if (pairs.length) {
    const avg = pairs.reduce((a, b) => a + b, 0) / pairs.length;
    color = clamp(Math.round(((avg + 1.2) / 3.3) * 100), 25, 100);
  }
  const vivid = vividCount(items);
  if (vivid > 2) { color -= (vivid - 2) * 10; tips.push('全身亮色超过两个，保留一个重点色会更耐看。'); }
  if (color >= 82) strengths.push('配色主次清楚，中性色和重点色比例舒服。');
  color = clamp(color, 15, 100);

  /* 场景 */
  let sceneScore = 68;
  if (core.length) {
    const fits = core.map((i) => sceneFit(i, scene.id));
    const avg = fits.reduce((a, b) => a + b, 0) / fits.length;
    sceneScore = clamp(Math.round(58 + avg * 5.2), 20, 100);
    if (sceneScore >= 80) strengths.push(`整体正式度和${scene.name}的场合感很 match。`);
    else if (sceneScore < 62) tips.push(`这套去${scene.name}稍显随意或过于正式，换一件场景感更强的核心单品会更稳。`);
  }
  sceneScore = clamp(sceneScore, 15, 100);

  /* 完整度与新鲜度 */
  let complete = 0;
  if (top) complete += 25;
  if (bottom || hasDress) complete += 22;
  if (shoes) complete += 24;
  if (by.bag) complete += 10;
  if (['hat', 'jewelry', 'scarf', 'glasses', 'watch', 'hair', 'belt'].some((s) => by[s])) complete += 9;
  if (outer) complete += 6;
  if (band.outerMode === 'required' && !outer) complete -= 6;
  const dirty = items.filter((i) => isDirty(i));
  const recent = items.filter((i) => i.lastWornAt && daysBetween(toDateStr(new Date(i.lastWornAt)), toDateStr(new Date())) <= 1);
  complete -= dirty.length * 16;
  if (shoes && shoes.shape === 'sneakers' && ['interview'].includes(scene.id)) { tips.push('面试场景如果换成乐福鞋或低跟鞋，会更显精神。'); complete -= 4; }
  if (!by.bag && ['work', 'date', 'friends'].includes(scene.id)) tips.push('再加一只小包，完整度会更高，也更方便出门。');
  if (['date', 'friends'].includes(scene.id) && !['hat', 'jewelry', 'hair', 'scarf', 'glasses'].some((s) => by[s])) tips.push('约会或聚会可以加一点耳饰、帽子或发饰，让造型更有记忆点。');
  if (dirty.length) tips.push(`${dirty.map((i) => i.name).slice(0, 2).join('、')}已经到了该洗的次数，换下来清洗后再穿更好。`);
  if (!tips.length && recent.length) tips.push('这套的单品最近刚穿过，想换换心情可以换一双鞋或一只包。');
  if (!tips.length) tips.push('整体没有明显短板，可以放心记入今天的穿搭日历。');
  complete = clamp(Math.round(complete), 10, 100);

  const total = clamp(Math.round(temp * 0.3 + color * 0.25 + sceneScore * 0.25 + complete * 0.2), 20, 99);
  const grade = total >= 90 ? '可以直接出门' : total >= 82 ? '状态很不错' : total >= 72 ? '稍作调整更好' : '建议再搭一下';
  const gradeTitle = total >= 90 ? '今日最佳状态' : total >= 82 ? '很稳的一套' : total >= 72 ? '再调一下就更好' : '还可以更完整';

  return {
    score: total, grade, gradeTitle,
    dims: { temperature: temp, color, scene: sceneScore, complete },
    strengths: uniqBy(strengths, (x) => x).slice(0, 3),
    tips: uniqBy(tips, (x) => x).slice(0, 3),
    palette: uniqBy(items.map((i) => i.colorHex), (x) => x).slice(0, 6),
    summary: `${items.length} 件单品 · ${scene.name} · ${Math.round(feels)}°C ${band.label}`
  };
}

/* ---------------- 物品名摘要 ---------------- */
export function outfitSummary(items) {
  return items.map((i) => i.name).join(' · ');
}
export function paletteOf(items) {
  return uniqBy(items.map((i) => i.colorHex), (x) => x).slice(0, 6);
}
