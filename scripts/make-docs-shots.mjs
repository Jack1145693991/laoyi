#!/usr/bin/env node
/* 生成文档展示图（docs/shots/*.jpg）——需要本机 Edge / Chrome
 * 用法：node scripts/make-docs-shots.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'shots');
const PORT = Number(process.env.SHOT_PORT || 4185);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CANDIDATES = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean);
const exe = CANDIDATES.find((p) => { try { return fs.existsSync(p); } catch { return false; } });
if (!exe) { console.error('未找到本机浏览器，可用 BROWSER_PATH 指定'); process.exit(2); }

fs.mkdirSync(OUT, { recursive: true });
const server = spawn(process.execPath, [path.join(__dirname, 'serve.mjs')], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await sleep(700);

const browser = await chromium.launch({ executablePath: exe, headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('laoyi.welcomed.v1', '1'); });
await page.reload({ waitUntil: 'load' });
await page.waitForSelector('.tabbar');
await sleep(500);

const shot = async (name) => {
  await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 84, fullPage: false });
  console.log('  ✓', `docs/shots/${name}.jpg`);
};
const tab = async (id) => { await page.locator(`.tabbar .tab[data-tab="${id}"]`).click(); await sleep(400); };
const scroll = async (y) => { await page.evaluate((v) => window.scrollTo(0, v), y); await sleep(300); };

// 1) 试衣间：穿上今日推荐第一套
await page.locator('.rec-card [data-act="wear-rec"]').first().click();
await sleep(3400); // 等 toast 消失
await scroll(0);
await shot('fitting-home');
await scroll(520);
await shot('fitting-recs');
await scroll(0);

// 2) 试衣间实拍平铺
await page.locator('[data-act="stage-mode"][data-v="flat"]').first().click();
await sleep(3200);
await shot('fitting-flat');
await page.locator('[data-act="stage-mode"][data-v="model"]').first().click();
await sleep(300);

// 3) 衣橱：按类目 / 类目宫格 / 全部
await tab('wardrobe');
await sleep(300);
await shot('wardrobe-category');
await page.locator('.seg-4 [data-v="grid"]').click();
await sleep(500);
await shot('wardrobe-grid');
await page.locator('.seg-4 [data-v="all"]').click();
await sleep(400);
await shot('wardrobe-all');

// 4) 搭配册 · 搭配收藏 / 穿搭日历
await tab('looks');
await sleep(300);
await shot('looks');
await page.locator('[data-act="looks-seg"][data-v="calendar"]').click();
await sleep(400);
await shot('calendar');

// 5) 社区 · 图片 PK
await tab('community');
await page.locator('[data-act="comm-seg"][data-v="pk"]').click();
await sleep(400);
await shot('community-pk');
await page.locator('[data-act="comm-seg"][data-v="feed"]').click();
await sleep(400);
await shot('community-feed');

// 6) 我的
await tab('me');
await sleep(300);
await shot('me');

// 7) 点评抽屉
await tab('fitting');
await sleep(300);
await page.locator('.quickbar [data-act="open-review"]').click();
await page.waitForSelector('.sheet .score-ring');
await sleep(500);
await page.screenshot({ path: path.join(OUT, 'review-sheet.jpg'), type: 'jpeg', quality: 84 });
console.log('  ✓', 'docs/shots/review-sheet.jpg');
await page.locator('.sheet-head [data-sheet-close]').click();
await sleep(300);

// 8) 调整模式
await scroll(0);
await page.locator('.quickbar [data-act="toggle-adjust"]').click();
await page.waitForSelector('.adjusting .adj-move');
await sleep(3200);
await shot('adjust-mode');

await browser.close();
server.kill();
console.log('完成，输出目录：', OUT);
