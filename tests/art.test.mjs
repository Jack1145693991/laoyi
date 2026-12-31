// 万象时册 · SVG 插画层冒烟测试（纯字符串生成，可在 Node 中直接运行）
import test from 'node:test';
import assert from 'node:assert/strict';

import { buildSeed } from '../js/seed.js';
import { itemArtSVG, itemVisual, flatLaySVG, modelSVG, modelAvatarSVG, computeGeo, thumbShapes, itemFill, accentOf } from '../js/art.js';

const seed = buildSeed();
const wardrobe = seed.wardrobe;

function assertCleanSVG(svg, label) {
  assert.equal(typeof svg, 'string');
  assert.ok(svg.startsWith('<svg'), `${label} 应以 <svg 开头`);
  assert.ok(svg.includes('</svg>'), `${label} 应闭合`);
  assert.ok(!/NaN/.test(svg), `${label} 含 NaN`);
  assert.ok(!/undefined/.test(svg), `${label} 含 undefined`);
  assert.ok(!/null/.test(svg), `${label} 含 null`);
}

test('每件示例单品的缩略插画都能生成且无非法数值', () => {
  for (const it of wardrobe) {
    const label = `${it.name}(${it.shape})`;
    assertCleanSVG(itemArtSVG(it), label);
    const vis = itemVisual(it);
    assert.ok(vis.startsWith('<div class="item-visual') && vis.includes('<svg') && vis.endsWith('</div>'), `${label} itemVisual 结构异常`);
    assert.ok(!/NaN|undefined|null/.test(vis), `${label} itemVisual 含非法数值`);
    assert.ok(typeof thumbShapes(it) === 'string' && thumbShapes(it).length > 10, `${label} 没有绘制形状`);
  }
});

test('带照片的单品渲染为 img 标签而非矢量图', () => {
  const withPhoto = { ...wardrobe[0], image: 'data:image/png;base64,AAAA' };
  const html = itemVisual(withPhoto);
  assert.ok(html.includes('<img'), '有照片时应输出 <img>');
  assert.ok(html.includes('data:image/png'), '应引用照片 dataURL');
  assert.ok(html.includes('item-img'), '应带 item-img 类名');
});

test('模特图层试穿：默认与全部示例搭配都能生成', () => {
  for (const model of seed.models) {
    for (const o of seed.outfits.filter((x) => x.modelId === model.id).slice(0, 2)) {
      const items = o.itemIds.map((id) => wardrobe.find((it) => it.id === id)).filter(Boolean);
      const svg = modelSVG(model, items);
      assertCleanSVG(svg, `${model.name} · ${o.title}`);
      assert.ok(svg.includes('viewBox="0 0 360 560"'), '舞台画布应为 360×560');
    }
  }
});

test('模特图层试穿：逐件叠加不抛错、不同衣位呈现差异', () => {
  const model = seed.models[0];
  const empty = modelSVG(model, []);
  assertCleanSVG(empty, '空搭配');
  const layers = [['outer', 'o1'], ['top', 't1'], ['bottom', 'p1'], ['dress', 'd1'], ['shoes', 'so1'], ['bag', 'b1'], ['hat', 'h1'], ['jewelry', 'j1']];
  let prev = empty;
  for (const [slot, id] of layers) {
    const it = wardrobe.find((x) => x.id === id);
    assert.ok(it, `缺少示例单品 ${id}`);
    const svg = modelSVG(model, [it]);
    assertCleanSVG(svg, `只穿 ${it.name}`);
    assert.notEqual(svg, prev, `穿上 ${slot} 后画面应发生变化`);
    prev = svg;
  }
  // 整套（含连衣裙与外套、饰品）同时穿
  const full = layers.map(([, id]) => wardrobe.find((x) => x.id === id));
  assertCleanSVG(modelSVG(model, full), '多层叠穿');
  // 不同体型 / 性别 / 肤色应产生不同人物底图
  const bottoms = seed.models.map((m) => modelSVG(m, []));
  assert.equal(new Set(bottoms).size, seed.models.length, '不同模特的底图应各不相同');
});

test('模特头像与几何参数', () => {
  for (const m of seed.models) {
    const av = modelAvatarSVG(m, 46, 'model-ava');
    assertCleanSVG(av, `${m.name} 头像`);
    assert.ok(av.includes('model-ava'));
    const geo = computeGeo(m);
    assert.equal(typeof geo, 'object');
    assert.ok(Object.keys(geo).length >= 5, '几何参数应包含多个关键尺寸');
    for (const v of Object.values(geo)) {
      if (typeof v === 'number') assert.ok(Number.isFinite(v), '几何参数应为有限数值');
    }
  }
  // 极端身高体重也不应产生非法数值
  for (const m of [{ height: 120, weight: 30, gender: 'female', bodyType: '梨形' }, { height: 220, weight: 200, gender: 'male', bodyType: '倒三角' }, {}]) {
    assertCleanSVG(modelSVG(m, wardrobe.slice(0, 6)), `极端模特 ${m.height || '默认'}`);
    assertCleanSVG(modelAvatarSVG(m, 40), '极端头像');
  }
});

test('实拍平铺图与图案 / 强调色辅助函数', () => {
  const items = ['o1', 't1', 'p1', 'so1', 'b1', 'h1'].map((id) => wardrobe.find((it) => it.id === id));
  const flat = flatLaySVG(items, { dateLabel: '12月31日' });
  assertCleanSVG(flat, '平铺图');
  assert.ok(flat.includes('12月31日'), '平铺图应带日期标签');
  assertCleanSVG(flatLaySVG([]), '空平铺图');
  for (const it of wardrobe) {
    assert.match(accentOf(it), /^#[0-9A-Fa-f]{6}$/);
    assert.match(itemFill(it), /^#[0-9A-Fa-f]{6}$|^url\(/);
  }
  // 图案单品（条纹 / 格纹 / 碎花 / 波点）均能生成
  for (const pattern of ['stripes', 'plaid', 'floral', 'dots']) {
    const it = { ...wardrobe[0], pattern, accent: '#D8C2A4' };
    assertCleanSVG(itemArtSVG(it), `图案 ${pattern}`);
    assertCleanSVG(modelSVG(seed.models[0], [it]), `图案 ${pattern} 上身`);
  }
});
