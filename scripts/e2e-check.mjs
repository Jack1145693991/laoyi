#!/usr/bin/env node
/* 万象时册 laoyi — 端到端冒烟检查（playwright-core + 本机 Edge/Chrome）
 * 用法：npm run test:e2e            （无头）
 *      HEADED=1 npm run test:e2e   （有头，便于观察）
 * 截图输出到 shots/（已在 .gitignore 中忽略）
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'shots');
const PORT = Number(process.env.E2E_PORT || 4179);
const BASE = `http://127.0.0.1:${PORT}/`;

const BROWSER_CANDIDATES = [
  process.env.BROWSER_PATH,
  process.env.EDGE_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge'
].filter(Boolean);

function findBrowser() {
  for (const p of BROWSER_CANDIDATES) {
    try { if (fs.existsSync(p)) return p; } catch {}
  }
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.ok) return true;
    } catch {}
    await sleep(100);
  }
  return false;
}

async function main() {
  fs.mkdirSync(SHOTS, { recursive: true });
  const exe = findBrowser();
  if (!exe) {
    console.error('未找到本机 Edge / Chrome，可通过 BROWSER_PATH 环境变量指定浏览器路径');
    process.exit(2);
  }

  const server = spawn(process.execPath, [path.join(__dirname, 'serve.mjs')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore'
  });
  const up = await waitForServer(BASE);
  if (!up) { server.kill(); console.error('本地服务器启动失败'); process.exit(2); }

  const browser = await chromium.launch({ executablePath: exe, headless: !process.env.HEADED, args: ['--disable-gpu'] });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    acceptDownloads: true
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const results = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err && err.stack || err)));

  let shotSeq = 0;
  const shot = async (name, fullPage = true) => {
    shotSeq += 1;
    const file = path.join(SHOTS, `${String(shotSeq).padStart(2, '0')}-${name}.png`);
    try { await page.screenshot({ path: file, fullPage }); } catch (e) { console.warn('截图失败', name, e.message); }
    return file;
  };
  const step = async (name, fn) => {
    const t0 = Date.now();
    try {
      await fn();
      results.push({ name, ok: true, ms: Date.now() - t0 });
      console.log(`  ✓ ${name} (${Date.now() - t0}ms)`);
    } catch (e) {
      results.push({ name, ok: false, err: e.message || String(e) });
      console.log(`  ✗ ${name}: ${e.message || e}`);
      try { await shot(`FAIL-${name.replace(/[^\w\u4e00-\u9fa5-]+/g, '_')}`); } catch {}
    }
  };
  const click = async (sel, opts = {}) => {
    const el = page.locator(sel).first();
    await el.waitFor({ state: 'visible', timeout: opts.timeout || 5000 });
    await el.click({ timeout: opts.timeout || 5000 });
    await sleep(opts.wait ?? 180);
  };
  const closeSheet = async () => {
    const btn = page.locator('.sheet-head [data-sheet-close]').first();
    if (await btn.isVisible().catch(() => false)) await btn.click();
    else await page.keyboard.press('Escape');
    await sleep(200);
  };
  const tab = async (id) => { await click(`.tabbar .tab[data-tab="${id}"]`, { wait: 220 }); };

  console.log(`浏览器：${exe}`);
  console.log(`目标：${BASE}`);

  await page.goto(BASE, { waitUntil: 'load' });
  await page.evaluate(() => { try { localStorage.clear(); } catch {} });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.tabbar', { timeout: 8000 });
  await sleep(400);

  await step('试衣间首屏渲染', async () => {
    await page.waitForSelector('.stage-card svg.model-svg', { timeout: 5000 });
    const tabs = await page.locator('.tabbar .tab').count();
    if (tabs !== 5) throw new Error(`底部导航应为 5 个，实际 ${tabs}`);
    const tray = await page.locator('.tray-scroll .icard').count();
    if (tray < 3) throw new Error(`单品托盘卡片过少：${tray}`);
    await shot('fitting-home');
  });

  await step('切场景 + 穿脱单品 + 托盘分组', async () => {
    await click('.scene-chip[data-id="date"]');
    await click('.tray-scroll .icard');
    await click('.tray-seg [data-id="shoesbags"]');
    await page.waitForSelector('.tray-scroll .icard');
    await click('.tray-scroll .icard');
    await click('.tray-seg [data-id="accessories"]');
    await page.waitForSelector('.tray-scroll .icard');
    await click('.tray-scroll .icard');
    await click('.tray-seg [data-id="clothing"]');
    await page.waitForSelector('.tray-scroll .icard');
    const worn = await page.locator('.wpill').count();
    if (worn < 1) throw new Error('穿上后衣位条没有出现');
    await shot('fitting-dressed');
  });

  await step('推荐整套：换一批 / 穿上这套', async () => {
    const before = await page.locator('.rec-card .rec-info h3').first().innerText();
    await click('[data-act="more-recs"]');
    await page.waitForSelector('.rec-card');
    await click('.rec-card [data-act="wear-rec"]');
    const on = await page.locator('.rec-card.on').count();
    if (on < 1) throw new Error('穿上整套后未出现当前选中态');
    console.log(`    推荐标题示例：${before}`);
    await shot('fitting-rec-worn');
  });

  await step('穿搭点评抽屉', async () => {
    await click('[data-act="open-review"]');
    await page.waitForSelector('.sheet .score-ring', { timeout: 5000 });
    await sleep(420);
    const dims = await page.locator('.sheet .dim').count();
    if (dims !== 4) throw new Error(`点评维度应为 4 个，实际 ${dims}`);
    await shot('review-sheet');
    await closeSheet();
  });

  await step('天气抽屉：修改温度并保存', async () => {
    await click('[data-act="open-weather"]');
    await page.waitForSelector('#w-temp');
    await sleep(360);
    await page.fill('#w-temp', '9');
    await shot('weather-sheet');
    await click('[data-act="save-weather"]');
    await page.waitForSelector('.sheet', { state: 'detached', timeout: 3000 }).catch(() => {});
    const pill = await page.locator('.weather-pill').innerText();
    if (!/9/.test(pill)) throw new Error(`天气胶囊未更新为 9°：${pill}`);
  });

  await step('记入日历 + 存搭配', async () => {
    await click('[data-act="record-today"]');
    await click('[data-act="open-save"]');
    await page.waitForSelector('#save-title');
    await sleep(360);
    await page.fill('#save-title', '冒烟测试搭配');
    await shot('save-sheet');
    await click('[data-act="do-save-outfit"]');
    await sleep(300);
  });

  await step('衣橱：四种视图切换', async () => {
    await tab('wardrobe');
    await page.waitForSelector('.cat-row .icard, .wcard', { timeout: 5000 });
    await shot('wardrobe-category');
    await click('.seg-4 [data-v="all"]');
    await page.waitForSelector('.wgrid .wcard');
    await shot('wardrobe-all');
    await click('.seg-4 [data-v="grid"]');
    await page.waitForSelector('.cat-grid .cat-tile');
    await shot('wardrobe-grid');
    await click('.seg-4 [data-v="sets"]');
    await shot('wardrobe-sets');
    await click('.seg-4 [data-v="category"]');
  });

  await step('衣橱：搜索与清空', async () => {
    await page.fill('#wardrobe-search', '外套');
    await sleep(350);
    const n = await page.locator('#wardrobe-results .wcard, #wardrobe-results .icard').count();
    if (n < 1) throw new Error('搜索「外套」没有结果');
    await shot('wardrobe-search');
    await click('#search-clear');
    await sleep(250);
  });

  await step('衣橱：排序模式 + 单品菜单', async () => {
    await click('[data-act="toggle-sort"]');
    await sleep(250);
    const bars = await page.locator('.sort-bar').count();
    if (bars < 1) throw new Error('排序模式未显示排序条');
    await shot('wardrobe-sort');
    await click('[data-act="toggle-sort"]');
    await sleep(250);
    await click('.seg-4 [data-v="all"]');
    await page.waitForSelector('.wcard');
    await click('.wcard-more');
    await page.waitForSelector('.sheet .sheet-item');
    await sleep(360);
    await shot('item-menu');
    await closeSheet();
  });

  await step('搭配册与穿搭日历', async () => {
    await tab('looks');
    await page.waitForSelector('.look-card, .cal-card');
    await shot('looks');
    const segs = await page.locator('[data-act="looks-seg"]').count();
    if (segs >= 2) {
      await page.locator('[data-act="looks-seg"]').nth(1).click();
      await sleep(250);
    }
    await page.waitForSelector('.cal-grid');
    const has = await page.locator('.cal-cell.has').count();
    if (has < 1) throw new Error('日历里没有已记录日期');
    await click('.cal-cell.has');
    await page.waitForSelector('.entry-cover');
    await shot('calendar-detail');
  });

  await step('社区：动态 / 图片 PK / 悬赏榜', async () => {
    await tab('community');
    await page.waitForSelector('.post-card');
    await shot('community-feed');
    await page.locator('[data-act="comm-seg"][data-v="pk"]').click();
    await page.waitForSelector('.pk-card');
    await shot('community-pk');
    await page.locator('[data-act="comm-seg"][data-v="bounty"]').click();
    await page.waitForSelector('.bounty-card');
    await shot('community-bounty');
    await page.locator('[data-act="comm-seg"][data-v="feed"]').click();
    await page.waitForSelector('.post-card');
    await page.locator('.post-card [data-act="like-post"]').first().click();
    await sleep(200);
  });

  await step('我的：模特 / AI 配置 / 数据', async () => {
    await tab('me');
    await page.waitForSelector('.me-card');
    await shot('me');
    await page.fill('#ai-endpoint', 'https://api.example.com/v1');
    await page.fill('#ai-key', 'sk-test-smoke');
    await page.fill('#ai-model', 'gpt-image-1');
    await click('[data-act="save-ai"]');
    await sleep(350);
    const ok = await page.locator('.ai-status.ok').count();
    if (ok < 1) throw new Error('保存 AI 配置后未显示已配置状态');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('laoyi.state.v1') || '{}').settings?.ai?.apiKey);
    if (saved !== 'sk-test-smoke') throw new Error('AI 配置未写入 localStorage');
  });

  await step('我的：打开添加模特表单', async () => {
    await click('[data-act="open-model-form"]');
    await page.waitForSelector('#mf-name');
    await sleep(360);
    await shot('model-form');
    await closeSheet();
  });

  await step('调整模式：拖动舞台并复制布局参数', async () => {
    await tab('fitting');
    await click('.quickbar [data-act="toggle-adjust"]');
    await page.waitForSelector('.adjusting .adj-handle.adj-move', { timeout: 3000 });
    const h = page.locator('.adj-block[data-adj="stage"] .adj-move').first();
    await h.scrollIntoViewIfNeeded();
    const box = await h.boundingBox();
    if (!box) throw new Error('未找到舞台移动手柄');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 14, box.y + box.height / 2 + 10, { steps: 6 });
    await page.mouse.up();
    await sleep(420);
    await shot('adjust-mode');
    await click('.adj-bar [data-act="layout-copy"]');
    await sleep(300);
    const layout = await page.evaluate(() => JSON.parse(localStorage.getItem('laoyi.state.v1') || '{}').settings?.layout);
    const keys = Object.keys((layout && layout.blocks) || {});
    if (!keys.length) throw new Error('拖动后布局参数未保存');
    console.log(`    已保存布局块：${keys.join(', ')}`);
    await click('.quickbar [data-act="toggle-adjust"]');
    await sleep(250);
  });

  await step('拍照入库抽屉（无图状态）', async () => {
    await tab('wardrobe');
    await click('[data-act="open-add-item"]');
    await page.waitForSelector('.intake-drop, #intake-file');
    await sleep(360);
    await shot('intake-pick');
    await closeSheet();
  });

  await step('刷新后状态保持', async () => {
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.tabbar', { timeout: 8000 });
    await sleep(400);
    const st = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('laoyi.state.v1') || '{}');
      return { outfits: (s.outfits || []).length, cal: Object.keys(s.calendar || {}).length, temp: s.weather?.temp, ai: !!s.settings?.ai?.apiKey };
    });
    if (st.outfits < 1) throw new Error('刷新后搭配未保留');
    if (st.cal < 1) throw new Error('刷新后日历记录未保留');
    if (st.temp !== 9) throw new Error(`刷新后天气未保留：${st.temp}`);
    if (!st.ai) throw new Error('刷新后 AI 配置未保留');
    await shot('after-reload');
  });

  await browser.close();
  server.kill();

  const failed = results.filter((r) => !r.ok);
  console.log('\n──────── 汇总 ────────');
  console.log(`步骤：${results.length - failed.length}/${results.length} 通过`);
  console.log(`控制台 error：${consoleErrors.length}，页面异常：${pageErrors.length}`);
  if (consoleErrors.length) console.log('console.error:\n  ' + [...new Set(consoleErrors)].slice(0, 12).join('\n  '));
  if (pageErrors.length) console.log('pageerror:\n  ' + pageErrors.slice(0, 6).join('\n  '));
  console.log(`截图目录：${SHOTS}`);

  if (failed.length || pageErrors.length || consoleErrors.length) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
