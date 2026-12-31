// 万象时册 · 通用工具函数测试
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clamp, round, esc, uid, toDateStr, dateFromStr, addDaysStr, daysBetween, fmtMD, fmtCN, weekdayCN,
  monthCells, monthTitle, timeAgo, hashString, rng, normalizeHex, hexToRgb, rgbToHex, hexToHsl, hslToHex,
  mixHex, shade, hexDistance, luminance, isNeutral, hueFamily, COLOR_NAMES, colorNameFromHex, fmtPrice,
  fmtNum, pct
} from '../js/util.js';

test('数值与文本基础工具', () => {
  assert.equal(clamp(5, 0, 3), 3);
  assert.equal(clamp(-1, 0, 3), 0);
  assert.equal(round(1.2345, 2), 1.23);
  assert.equal(round(2.56, 1), 2.6);
  assert.equal(round(2.5), 2.5);
  assert.equal(esc('<b a="1">&</b>'), '&lt;b a=&quot;1&quot;&gt;&amp;&lt;/b&gt;');
  assert.equal(esc(''), '');
  assert.notEqual(uid('rec'), uid('rec'));
  assert.ok(uid('rec').startsWith('rec_'));
  assert.equal(fmtPrice(399), '¥399');
  assert.equal(fmtPrice(99.4), '¥99');
  assert.equal(fmtNum(1280), '1280');
  assert.equal(pct(1, 4), 25);
  assert.equal(pct(1, 0), 0);
});

test('日期解析与格式化', () => {
  assert.equal(toDateStr(new Date(2026, 11, 31)), '2026-12-31');
  assert.equal(toDateStr(new Date(2026, 0, 5)), '2026-01-05');
  const d = dateFromStr('2026-12-31');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 31);
  // 跨月 / 跨年 / 闰年
  assert.equal(addDaysStr('2026-12-31', 1), '2027-01-01');
  assert.equal(addDaysStr('2026-03-01', -1), '2026-02-28');
  assert.equal(addDaysStr('2028-03-01', -1), '2028-02-29');
  assert.equal(addDaysStr('2026-01-31', 29), '2026-03-01');
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(daysBetween('2026-12-25', '2026-12-31'), 6);
  assert.equal(fmtMD('2026-12-31'), '12/31');
  assert.equal(fmtMD('2026-03-05'), '3/5');
  assert.equal(fmtCN('2026-12-31'), '12月31日');
  assert.equal(weekdayCN('2026-12-31'), '周四');
  assert.equal(weekdayCN('2026-12-28'), '周一');
  assert.equal(monthTitle(2026, 11), '2026 年 12 月');
});

test('月历生成：周一为首列、固定 42 格、标记今天', () => {
  // 2026-12：12 月 1 日是周二 → 首格应为 11-30（周一），上月补齐
  const cells = monthCells(2026, 11);
  assert.equal(cells.length, 42);
  assert.equal(cells[0].dateStr, '2026-11-30');
  assert.equal(cells[0].inMonth, false);
  assert.equal(cells[1].dateStr, '2026-12-01');
  assert.equal(cells[1].inMonth, true);
  assert.equal(cells[1].day, 1);
  const inMonth = cells.filter((c) => c.inMonth);
  assert.equal(inMonth.length, 31);
  assert.equal(inMonth[30].dateStr, '2026-12-31');
  // 每个日期恰好出现一次，且 7 天为一周
  assert.equal(new Set(cells.map((c) => c.dateStr)).size, 42);
  assert.equal(new Set(cells.map((c) => dateFromStr(c.dateStr).getDay())).size, 7);
  for (let i = 1; i < cells.length; i++) assert.equal(daysBetween(cells[i - 1].dateStr, cells[i].dateStr), 1);
  // 2026-02：2 月 1 日是周日 → 首格 1-26
  const feb = monthCells(2026, 1);
  assert.equal(feb[0].dateStr, '2026-01-26');
  assert.equal(feb.filter((c) => c.inMonth).length, 28);
  // today 标记只在今天所在月出现一次
  const now = new Date();
  const cur = monthCells(now.getFullYear(), now.getMonth());
  assert.equal(cur.filter((c) => c.isToday).length, 1);
  assert.equal(cur.find((c) => c.isToday).dateStr, toDateStr(now));
  assert.equal(monthCells(2026, 0).filter((c) => c.isToday).length, 0);
});

test('相对时间文案', () => {
  const iso = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
  assert.equal(timeAgo(iso(0.005)), '1 分钟前');
  assert.match(timeAgo(iso(0.1)), /^6 分钟前$/);
  assert.match(timeAgo(iso(3)), /^3 小时前$/);
  assert.match(timeAgo(iso(24 * 3 + 1)), /^3 天前$/);
  assert.match(timeAgo('2026-01-15T10:00:00.000Z'), /^\d+\/\d+$/);
  assert.equal(timeAgo(''), '');
  assert.equal(typeof timeAgo('2026-12-25T10:00:00.000Z'), 'string');
  assert.equal(timeAgo(''), '');
});

test('确定性随机：同种子同输出，且落在 [0,1)', () => {
  assert.equal(hashString('laoyi'), hashString('laoyi'));
  assert.notEqual(hashString('laoyi'), hashString('laoyii'));
  const r1 = rng(2026), r2 = rng(2026);
  const a = [r1(), r1(), r1(), r1()];
  const b = [r2(), r2(), r2(), r2()];
  assert.deepEqual(a, b);
  assert.ok(a.every((x) => x >= 0 && x < 1));
  assert.ok(new Set(a).size > 1);
});

test('颜色工具：HEX 归一化、RGB/HSL 往返、混色与明度', () => {
  assert.equal(normalizeHex('#abc'), '#aabbcc');
  assert.equal(normalizeHex('abc'), '#aabbcc');
  assert.equal(normalizeHex('#A1b2C3'), '#a1b2c3');
  assert.equal(normalizeHex('oops'), '#cccccc');
  assert.equal(normalizeHex(''), '#cccccc');
  assert.deepEqual(hexToRgb('#FF8000'), { r: 255, g: 128, b: 0 });
  assert.equal(rgbToHex(255, 128, 0), '#ff8000');
  assert.equal(rgbToHex(300, -5, 16), '#ff0010');
  for (const hex of ['#2A2420', '#B4754C', '#F5EFE7', '#D79B9B', '#6F8F79']) {
    const { h, s, l } = hexToHsl(hex);
    assert.ok(h >= 0 && h < 360 && s >= 0 && s <= 1 && l >= 0 && l <= 1, `${hex} HSL 越界`);
    const back = hslToHex(h, s, l);
    const a = hexToRgb(hex), b = hexToRgb(back);
    assert.ok(Math.abs(a.r - b.r) <= 2 && Math.abs(a.g - b.g) <= 2 && Math.abs(a.b - b.b) <= 2, `${hex} → ${back} 往返偏差过大`);
  }
  assert.equal(mixHex('#000000', '#FFFFFF', 0.5), '#808080');
  assert.equal(mixHex('#000000', '#FFFFFF', 0), '#000000');
  assert.equal(shade('#808080', 0), '#808080');
  assert.ok(luminance(shade('#808080', 0.3)) > luminance('#808080'), 'shade 正数应提亮');
  assert.ok(luminance(shade('#808080', -0.3)) < luminance('#808080'), 'shade 负数应压暗');
  assert.ok(luminance('#FFFFFF') > luminance('#808080'));
  assert.ok(luminance('#808080') > luminance('#000000'));
  assert.ok(hexDistance('#000000', '#FFFFFF') > hexDistance('#000000', '#111111'));
  assert.equal(isNeutral('#808080'), true);
  assert.equal(isNeutral('#F5EFE7'), true);
  assert.equal(isNeutral('#D0021B'), false);
  assert.equal(typeof hueFamily('#B4754C'), 'string');
  assert.equal(hueFamily('#808080'), hueFamily('#808080'));
});

test('颜色命名：总能给出合法中文名', () => {
  assert.ok(Array.isArray(COLOR_NAMES) && COLOR_NAMES.length >= 10);
  for (const hex of ['#FFFFFF', '#000000', '#F5EFE7', '#B4754C', '#7C93AE', '#D79B9B', '#2D2C2D', '#E7B7B4']) {
    const name = colorNameFromHex(hex);
    assert.ok(typeof name === 'string' && name.length >= 1 && name.length <= 4, `${hex} → ${name}`);
  }
  assert.equal(typeof colorNameFromHex('bad'), 'string');
});
