// 万象时册 · 规则引擎与示例数据测试
import test from 'node:test';
import assert from 'node:assert/strict';

import { buildSeed, defaultWeather, SCENES, CAT_MAP, SLOT_BY_CAT } from '../js/seed.js';
import {
  generateRecommendations, reviewOutfit, getTempBand, isRainy, isDirty, washLabel, washThreshold,
  allowsModel, slotMap, paletteOf, suggestTitle, outfitSummary
} from '../js/recommend.js';

const seed = buildSeed();
const wardrobe = seed.wardrobe;
const model = seed.models[0];
const find = (id) => wardrobe.find((it) => it.id === id);

test('示例数据：衣橱、模特、搭配、日历、社区齐备', () => {
  assert.ok(wardrobe.length >= 80, `示例单品应不少于 80 件，实际 ${wardrobe.length}`);
  assert.ok(seed.models.length >= 3);
  assert.ok(seed.outfits.length >= 5);
  assert.ok(Object.keys(seed.calendar).length >= 5);
  assert.ok(seed.community.posts.length >= 5);
  assert.ok(seed.community.pkBattles.length >= 2);
  assert.ok(seed.community.bounties.length >= 3);
  // 每件单品都有可用类目与色值
  for (const it of wardrobe) {
    assert.ok(CAT_MAP[it.cat], `未知类目：${it.cat}`);
    assert.match(it.colorHex, /^#[0-9A-Fa-f]{6}$/, `${it.name} 色值非法`);
    assert.ok(Array.isArray(it.seasons) && Array.isArray(it.scenes) && Array.isArray(it.tags));
    assert.ok(SLOT_BY_CAT[it.cat], `${it.name} 缺少衣位`);
  }
  // 每个示例搭配引用的单品都存在，且柜内单品 id 唯一
  const ids = new Set(wardrobe.map((i) => i.id));
  assert.equal(ids.size, wardrobe.length, '单品 id 应唯一');
  for (const o of seed.outfits) for (const id of o.itemIds) assert.ok(ids.has(id), `搭配「${o.title}」引用了不存在的单品 ${id}`);
});

test('温度分档与雨天判定', () => {
  assert.equal(getTempBand(30).key, 'hot');
  assert.equal(getTempBand(30).outerMode, 'skip');
  assert.equal(getTempBand(25).key, 'warm');
  assert.equal(getTempBand(26, true).outerMode, 'optional', '温暖天气下雨应允许薄外层');
  assert.equal(getTempBand(18).key, 'cool');
  assert.equal(getTempBand(10).key, 'cold');
  assert.equal(getTempBand(10).outerMode, 'required');
  assert.equal(getTempBand(2).key, 'freezing');
  assert.equal(getTempBand(2).outerMode, 'required');

  assert.equal(isRainy({ code: 3, text: '阴' }), false);
  assert.equal(isRainy({ code: 61, text: '小雨' }), true);
  assert.equal(isRainy({ code: 3, text: '雷阵雨' }), true);
  assert.equal(isRainy({ code: 95, text: '雷暴' }), true);
});

test('洗护规则：阈值、待洗与文案', () => {
  assert.equal(washThreshold({ cat: 'top' }), 2);
  assert.equal(washThreshold({ cat: 'dress' }), 2);
  assert.equal(washThreshold({ cat: 'pants' }), 3);
  assert.equal(washThreshold({ cat: 'outer' }), 6);
  assert.equal(washThreshold({ cat: 'shoes' }), 12);
  assert.equal(washThreshold({ cat: 'bag' }), 20);

  assert.equal(isDirty({ cat: 'shirt', unwashedCount: 1 }), false);
  assert.equal(isDirty({ cat: 'shirt', unwashedCount: 2 }), true);
  assert.equal(isDirty({ cat: 'shoes', unwashedCount: 2 }), false);
  assert.equal(washLabel({ cat: 'shirt', unwashedCount: 0 }), '干净');
  assert.equal(washLabel({ cat: 'shirt', unwashedCount: 1 }), '已穿 1 次');
  assert.equal(washLabel({ cat: 'shirt', unwashedCount: 2 }), '待洗');
});

test('模特适配：男士模特过滤女款单品', () => {
  const male = { id: 'm', gender: 'male' };
  const female = { id: 'f', gender: 'female' };
  const fOnly = wardrobe.find((i) => i.gender === 'f');
  const unisex = wardrobe.find((i) => i.gender === 'u');
  assert.ok(fOnly, '示例数据里应有女款单品');
  assert.ok(unisex, '示例数据里应有男女通用单品');
  assert.equal(allowsModel(fOnly, male), false);
  assert.equal(allowsModel(fOnly, null), true);
  assert.equal(allowsModel(fOnly, female), true);
  assert.equal(allowsModel(unisex, male), true);
});

test('六个场景各 3 套：数量、件数、槽位合法且不重复', () => {
  const weather = defaultWeather();
  for (const scene of SCENES) {
    const recs = generateRecommendations({ items: wardrobe, model, weather, sceneId: scene.id, count: 3, seed: 20260101 });
    assert.equal(recs.length, 3, `${scene.name} 应返回 3 套`);
    const ids = new Set(recs.map((r) => r.id));
    assert.equal(ids.size, 3, `${scene.name} 的推荐 id 应互不相同`);
    const titles = new Set(recs.map((r) => r.title));
    assert.ok(titles.size >= 2, `${scene.name} 的标题不应完全一样`);
    for (const r of recs) {
      assert.equal(r.scene, scene.id);
      assert.ok(r.itemIds.length >= 3 && r.itemIds.length <= 8, `${scene.name} 件数越界：${r.itemIds.length}`);
      assert.equal(new Set(r.itemIds).size, r.itemIds.length, '同一套内单品不应重复');
      assert.ok(r.score >= 0 && r.score <= 100, `分数越界：${r.score}`);
      assert.equal(r.reasons.length, 3);
      assert.ok(r.reasons.every((x) => typeof x === 'string' && x.length > 4));
      assert.ok(r.palette.length >= 1);
      const items = r.itemIds.map(find);
      assert.ok(items.every(Boolean), '推荐只能引用衣橱内已有单品');
      assert.ok(items.every((it) => allowsModel(it, model)), '推荐不应包含该模特不能穿的单品');
      // 每个衣位只出现一件；有上装或连衣裙，也一定有下装或连衣裙 + 鞋
      const itemSlots = items.map((it) => SLOT_BY_CAT[it.cat]);
      assert.equal(new Set(itemSlots).size, itemSlots.length, '同一套里衣位不应重复');
      assert.deepEqual(Object.keys(r.slots).sort(), [...new Set(itemSlots)].sort(), 'slots 应与单品衣位一一对应');
      assert.ok('shoes' in r.slots, '每套都应有鞋');
      assert.ok('top' in r.slots || 'dress' in r.slots, '每套都应有上装或连衣裙');
      assert.ok('bottom' in r.slots || 'dress' in r.slots, '每套都应有下装或连衣裙');
      assert.ok(!('dress' in r.slots && ('top' in r.slots || 'bottom' in r.slots)), '连衣裙不能和上下装同穿');
      // 17°C 体感：不应推荐需要保暖的厚外套（若含外套则 warmth 应不过厚）
      if ('outer' in r.slots) {
        const outer = items.find((it) => SLOT_BY_CAT[it.cat] === 'outer');
        assert.ok(outer.warmth <= 4, `17°C 不应推荐 warmth=${outer.warmth} 的外套：${outer.name}`);
      }
    }
  }
});

test('推荐可复现：同 seed 结果一致，不同 seed 有变化', () => {
  const weather = defaultWeather();
  const a = generateRecommendations({ items: wardrobe, model, weather, sceneId: 'work', count: 3, seed: 7 });
  const b = generateRecommendations({ items: wardrobe, model, weather, sceneId: 'work', count: 3, seed: 7 });
  assert.deepEqual(a.map((r) => r.itemIds), b.map((r) => r.itemIds));
  assert.deepEqual(a.map((r) => r.title), b.map((r) => r.title));
  const c = generateRecommendations({ items: wardrobe, model, weather, sceneId: 'work', count: 3, seed: 8 });
  assert.notDeepEqual(a.map((r) => r.itemIds), c.map((r) => r.itemIds));
});

test('雨天推荐带伞，且凉鞋/细高跟被冷落', () => {
  const rain = { temp: 16, feels: 15, code: 61, text: '小雨', humidity: 88, wind: 12 };
  const recs = generateRecommendations({ items: wardrobe, model, weather: rain, sceneId: 'work', count: 3, seed: 99 });
  assert.equal(recs.length, 3);
  for (const r of recs) {
    const items = r.itemIds.map(find);
    assert.ok(items.some((it) => it.cat === 'umbrella'), '雨天推荐里应有一把伞');
    const shoes = items.find((it) => SLOT_BY_CAT[it.cat] === 'shoes');
    assert.ok(!['sandals', 'heels'].includes(shoes.shape), `雨天不应推荐 ${shoes.name}`);
    assert.match(r.reasons[0], /雨/, '温度/天气理由应提到雨天');
  }
});

test('酷暑不推厚外套；严寒必须带外套', () => {
  const summer = { temp: 32, feels: 34, code: 0, text: '晴' };
  const hot = generateRecommendations({ items: wardrobe, model, weather: summer, sceneId: 'friends', count: 3, seed: 5 });
  assert.equal(hot.length, 3);
  for (const r of hot) {
    const items = r.itemIds.map(find);
    const outer = items.find((it) => SLOT_BY_CAT[it.cat] === 'outer');
    if (outer) assert.ok(outer.warmth <= 1, `34°C 不应推荐厚外套：${outer.name}`);
  }
  const winter = { temp: 1, feels: -2, code: 0, text: '晴' };
  const cold = generateRecommendations({ items: wardrobe, model, weather: winter, sceneId: 'work', count: 3, seed: 5 });
  assert.equal(cold.length, 3);
  for (const r of cold) {
    const items = r.itemIds.map(find);
    assert.ok(items.some((it) => SLOT_BY_CAT[it.cat] === 'outer'), '严寒天气每套都应有外套');
    assert.ok(!items.some((it) => it.seasons && it.seasons.length === 1 && it.seasons[0] === '夏'), '严寒不应推荐纯夏款');
  }
});

test('衣橱缺件或为空时安全返回', () => {
  assert.deepEqual(generateRecommendations({ items: [], sceneId: 'work' }), []);
  assert.deepEqual(generateRecommendations({ items: wardrobe.filter((i) => i.cat === 'bag'), sceneId: 'work' }), []);
  // 只有一双鞋、没有上下装 → 空
  const shoesOnly = wardrobe.filter((i) => ['shoes', 'bag', 'hat'].includes(i.cat));
  assert.deepEqual(generateRecommendations({ items: shoesOnly, weather: defaultWeather(), sceneId: 'work' }), []);
  // 缺配饰但核心在 → 应能给出至少 1 套
  const core = wardrobe.filter((i) => ['top', 'bottom', 'shoes', 'outer', 'shirt', 'knit', 'pants'].includes(i.cat));
  const recs = generateRecommendations({ items: core, model, weather: defaultWeather(), sceneId: 'friends', count: 3, seed: 3 });
  assert.ok(recs.length >= 1);
});

test('搭配点评：四维分数、等级与建议', () => {
  const weather = defaultWeather();
  const rec = generateRecommendations({ items: wardrobe, model, weather, sceneId: 'work', count: 1, seed: 11 })[0];
  const items = rec.itemIds.map(find);
  const rv = reviewOutfit({ items, model, weather, sceneId: 'work' });
  assert.ok(rv.score >= 20 && rv.score <= 99, `总分越界 ${rv.score}`);
  for (const k of ['temperature', 'color', 'scene', 'complete']) {
    assert.ok(typeof rv.dims[k] === 'number' && rv.dims[k] >= 0 && rv.dims[k] <= 100, `${k} 维度越界：${rv.dims[k]}`);
  }
  assert.ok(['可以直接出门', '状态很不错', '稍作调整更好', '建议再搭一下'].includes(rv.grade));
  assert.ok(rv.gradeTitle.length > 0);
  assert.ok(Array.isArray(rv.strengths) && rv.strengths.length <= 3);
  assert.ok(rv.tips.length >= 1 && rv.tips.length <= 3);
  assert.ok(rv.palette.length >= 1);
  assert.ok(rv.summary.includes('上班'));
  // 推荐引擎排第一的整套，点评应高于空搭配
  const empty = reviewOutfit({ items: [], model, weather, sceneId: 'work' });
  assert.ok(rv.score > empty.score, `整套(${rv.score}) 应高于空搭配(${empty.score})`);
  assert.equal(empty.dims.complete <= 30, true);
  assert.ok(empty.tips.length >= 1);
});

test('搭配点评：厚外套在酷暑、凉鞋在雨天会被扣分并提示', () => {
  const coat = find('o5'), top = find('t1'), bottom = find('p4'), shoes = find('so2');
  const base = [top, bottom, shoes].filter(Boolean);
  assert.ok(coat && top && bottom && shoes);
  const hot = { temp: 31, feels: 33, code: 0, text: '晴' };
  const withCoat = reviewOutfit({ items: [...base, coat], model, weather: hot, sceneId: 'friends' });
  const noCoat = reviewOutfit({ items: base, model, weather: hot, sceneId: 'friends' });
  assert.ok(withCoat.dims.temperature < noCoat.dims.temperature, '酷暑穿羽绒服温度分应更低');
  assert.ok(withCoat.tips.some((t) => /厚|闷|轻薄/.test(t)));

  const rain = { temp: 16, feels: 15, code: 61, text: '小雨' };
  const sandals = wardrobe.find((i) => i.shape === 'sandals');
  if (sandals) {
    const r = reviewOutfit({ items: [...base, sandals], model, weather: rain, sceneId: 'friends' });
    assert.ok(r.tips.some((t) => /伞|凉鞋|短靴/.test(t)), '雨天应提示带伞或换鞋');
  }
});

test('槽位映射与配饰摘要', () => {
  const top1 = find('t1'), top2 = find('t2'), shoes = find('so1');
  const sm = slotMap([top1, top2, shoes]);
  assert.equal(sm.top.id, top1.id, '同槽位保留第一件');
  assert.equal(sm.shoes.id, shoes.id);
  assert.equal(paletteOf([top1, top2, shoes]).length, new Set([top1, top2, shoes].map((i) => i.colorHex)).size);
  assert.equal(typeof outfitSummary([top1, shoes]), 'string');
  assert.ok(outfitSummary([top1, shoes]).includes(top1.name));
  const title = suggestTitle([top1, find('p1'), shoes], 'friends');
  assert.ok(typeof title === 'string' && title.length >= 2);
});
