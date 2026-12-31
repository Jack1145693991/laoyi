// 万象时册 · UI 组件、图片处理、天气与 AI 接口
import { icon } from './icons.js';
import { $, clamp, esc, rgbToHex, colorNameFromHex, loadImage } from './util.js';

/* ============================================================
   轻提示 Toast
   ============================================================ */
export function toast(msg, opts = {}) {
  const root = typeof document !== 'undefined' ? $('#toast-root') : null;
  if (!root) return;
  const { iconName = '', tone = '', duration = 0 } = opts;
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.innerHTML = `${iconName ? icon(iconName, 16) : ''}<span>${esc(msg)}</span>`;
  root.appendChild(el);
  while (root.children.length > 3) root.firstElementChild.remove();
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  const ttl = duration || Math.max(1600, Math.min(5200, 1400 + String(msg).length * 55));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 320);
  }, ttl);
}

/* ============================================================
   底部抽屉 Sheet
   ============================================================ */
let sheetOnClose = null;
let sheetBound = false;

function bindSheet() {
  if (sheetBound) return;
  sheetBound = true;
  const root = $('#overlay-root');
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-sheet-close]')) closeSheet();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('open')) closeSheet();
  });
}

export function openSheet({ title = '', sub = '', body = '', foot = '', size = '', onClose = null } = {}) {
  bindSheet();
  const root = $('#overlay-root');
  sheetOnClose = onClose;
  root.innerHTML = `<div class="sheet-backdrop" data-sheet-close></div>
    <section class="sheet ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grip" aria-hidden="true"></div>
      <header class="sheet-head">
        <div class="sheet-titles"><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
        <button class="icon-btn" type="button" data-sheet-close aria-label="关闭">${icon('x', 18)}</button>
      </header>
      <div class="sheet-body" id="sheet-body">${body}</div>
      ${foot ? `<footer class="sheet-foot" id="sheet-foot">${foot}</footer>` : ''}
    </section>`;
  root.classList.add('open');
  document.body.classList.add('sheet-open');
  return root;
}

export function setSheetBody(html, footHtml) {
  const body = $('#sheet-body');
  if (body) body.innerHTML = html;
  if (typeof footHtml === 'string') {
    const foot = $('#sheet-foot');
    if (foot) foot.innerHTML = footHtml;
  }
}

export function setSheetTitle(title, sub = '') {
  const t = $('#overlay-root .sheet-titles');
  if (t) t.innerHTML = `<h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}`;
}

export function closeSheet(silent = false) {
  const root = $('#overlay-root');
  if (!root || !root.classList.contains('open')) return;
  root.classList.remove('open');
  root.innerHTML = '';
  document.body.classList.remove('sheet-open');
  const cb = sheetOnClose;
  sheetOnClose = null;
  if (!silent && cb) { try { cb(); } catch (e) { console.error(e); } }
}

export function isSheetOpen() {
  const root = $('#overlay-root');
  return !!root && root.classList.contains('open');
}

export function confirmDialog({ title = '请确认', text = '', okText = '确定', cancelText = '取消', danger = false } = {}) {
  return new Promise((resolve) => {
    let answered = false;
    openSheet({
      title,
      size: 'sheet-sm',
      body: `<p class="confirm-text">${esc(text)}</p>`,
      foot: `<button type="button" class="btn btn-line" data-cf="0">${esc(cancelText)}</button>
             <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-cf="1">${esc(okText)}</button>`,
      onClose: () => { if (!answered) resolve(false); }
    });
    const foot = $('#sheet-foot');
    foot.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cf]');
      if (!b) return;
      answered = true;
      resolve(b.dataset.cf === '1');
      closeSheet(true);
    });
  });
}

/* ============================================================
   天气（Open-Meteo 免费接口，失败时保留手动/示例天气）
   ============================================================ */
export const CITIES = [
  { id: 'beijing', name: '北京', lat: 39.9042, lon: 116.4074 },
  { id: 'shanghai', name: '上海', lat: 31.2304, lon: 121.4737 },
  { id: 'guangzhou', name: '广州', lat: 23.1291, lon: 113.2644 },
  { id: 'shenzhen', name: '深圳', lat: 22.5431, lon: 114.0579 },
  { id: 'chengdu', name: '成都', lat: 30.5728, lon: 104.0668 },
  { id: 'hangzhou', name: '杭州', lat: 30.2741, lon: 120.1551 },
  { id: 'wuhan', name: '武汉', lat: 30.5928, lon: 114.3055 },
  { id: 'xian', name: '西安', lat: 34.3416, lon: 108.9398 },
  { id: 'nanjing', name: '南京', lat: 32.0603, lon: 118.7969 },
  { id: 'chongqing', name: '重庆', lat: 29.563, lon: 106.5516 },
  { id: 'tianjin', name: '天津', lat: 39.3434, lon: 117.3616 },
  { id: 'suzhou', name: '苏州', lat: 31.2989, lon: 120.5853 },
  { id: 'changsha', name: '长沙', lat: 28.2282, lon: 112.9388 },
  { id: 'shenyang', name: '沈阳', lat: 41.8057, lon: 123.4315 },
  { id: 'qingdao', name: '青岛', lat: 36.0671, lon: 120.3826 },
  { id: 'kunming', name: '昆明', lat: 25.0389, lon: 102.7183 },
  { id: 'xiamen', name: '厦门', lat: 24.4798, lon: 118.0894 },
  { id: 'harbin', name: '哈尔滨', lat: 45.8038, lon: 126.5349 },
  { id: 'zhengzhou', name: '郑州', lat: 34.7466, lon: 113.6254 },
  { id: 'fuzhou', name: '福州', lat: 26.0745, lon: 119.2965 },
  { id: 'jinan', name: '济南', lat: 36.6512, lon: 117.1201 },
  { id: 'dalian', name: '大连', lat: 38.914, lon: 121.6147 },
  { id: 'guiyang', name: '贵阳', lat: 26.647, lon: 106.6302 },
  { id: 'nanning', name: '南宁', lat: 22.817, lon: 108.3665 },
  { id: 'haikou', name: '海口', lat: 20.044, lon: 110.1999 },
  { id: 'urumqi', name: '乌鲁木齐', lat: 43.8256, lon: 87.6168 },
  { id: 'lhasa', name: '拉萨', lat: 29.65, lon: 91.14 },
  { id: 'lanzhou', name: '兰州', lat: 36.0611, lon: 103.8343 },
  { id: 'yinchuan', name: '银川', lat: 38.4872, lon: 106.2309 },
  { id: 'xining', name: '西宁', lat: 36.6171, lon: 101.7782 },
  { id: 'hohhot', name: '呼和浩特', lat: 40.8424, lon: 111.749 },
  { id: 'shijiazhuang', name: '石家庄', lat: 38.0428, lon: 114.5149 },
  { id: 'taiyuan', name: '太原', lat: 37.8706, lon: 112.5489 },
  { id: 'hefei', name: '合肥', lat: 31.8206, lon: 117.2272 },
  { id: 'nanchang', name: '南昌', lat: 28.682, lon: 115.8579 },
  { id: 'changchun', name: '长春', lat: 43.8171, lon: 125.3235 }
];

export const CONDITIONS = [
  { code: 0, text: '晴' }, { code: 1, text: '晴间多云' }, { code: 2, text: '多云' }, { code: 3, text: '阴' },
  { code: 45, text: '雾' }, { code: 48, text: '雾凇' }, { code: 51, text: '毛毛雨' }, { code: 53, text: '毛毛雨' },
  { code: 55, text: '毛毛雨' }, { code: 61, text: '小雨' }, { code: 63, text: '中雨' }, { code: 65, text: '大雨' },
  { code: 66, text: '冻雨' }, { code: 67, text: '冻雨' }, { code: 71, text: '小雪' }, { code: 73, text: '中雪' },
  { code: 75, text: '大雪' }, { code: 77, text: '雪粒' }, { code: 80, text: '阵雨' }, { code: 81, text: '阵雨' },
  { code: 82, text: '强阵雨' }, { code: 85, text: '阵雪' }, { code: 86, text: '阵雪' }, { code: 95, text: '雷阵雨' },
  { code: 96, text: '雷阵雨' }, { code: 99, text: '雷暴冰雹' }
];

export function codeFromText(text) {
  const t = String(text || '');
  if (/雷/.test(t)) return 95;
  if (/暴雨|大雨/.test(t)) return 65;
  if (/阵雨/.test(t)) return 80;
  if (/中雨/.test(t)) return 63;
  if (/雨/.test(t)) return 61;
  if (/暴雪|大雪/.test(t)) return 75;
  if (/阵雪/.test(t)) return 85;
  if (/雪/.test(t)) return 71;
  if (/雾/.test(t)) return 45;
  if (/阴/.test(t)) return 3;
  if (/多云/.test(t)) return 2;
  if (/晴间多云/.test(t)) return 1;
  if (/晴/.test(t)) return 0;
  return Number.isFinite(Number(text)) ? Number(text) : 3;
}

export function weatherText(code, fallback = '') {
  const hit = CONDITIONS.find((c) => c.code === Number(code));
  if (hit) return hit.text;
  return fallback || '多云';
}

export function weatherIcon(code, text = '') {
  const t = String(text || '');
  const c = Number(code);
  if ((c >= 71 && c <= 77) || c === 85 || c === 86 || /雪/.test(t)) return 'snow';
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 || /雨/.test(t)) return 'rain';
  if (c === 45 || c === 48 || /雾/.test(t)) return 'fog';
  if (c === 0) return 'sun';
  if (c === 1 || c === 2) return 'cloudSun';
  return 'cloud';
}

function joinEndpoint(endpoint, path) {
  return `${String(endpoint || '').trim().replace(/\/+$/, '')}/${String(path).replace(/^\/+/, '')}`;
}

export function humanizeFetchError(err) {
  if (!err) return '请求失败';
  if (err.name === 'AbortError') return '请求超时，请检查网络或稍后再试';
  const m = String(err.message || err);
  if (/Failed to fetch|NetworkError|Load failed|fetch failed/i.test(m)) {
    return '网络请求失败：可能是跨域（CORS）限制、网络不可达或接口地址有误';
  }
  return m;
}

export async function fetchWeather(city, { timeoutSec = 8 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutSec * 1000);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}`
    + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4';
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`天气服务返回 HTTP ${res.status}`);
    const j = await res.json();
    const cur = j.current || {};
    const d = j.daily || {};
    const daily = (d.time || []).map((date, i) => ({
      date,
      code: d.weather_code?.[i],
      text: weatherText(d.weather_code?.[i]),
      max: Math.round(d.temperature_2m_max?.[i]),
      min: Math.round(d.temperature_2m_min?.[i])
    }));
    const code = Number(cur.weather_code ?? 3);
    return {
      cityId: city.id, city: city.name,
      temp: Math.round(Number(cur.temperature_2m ?? 18)),
      feels: Math.round(Number(cur.apparent_temperature ?? cur.temperature_2m ?? 18)),
      humidity: Math.round(Number(cur.relative_humidity_2m ?? 50)),
      wind: Math.round(Number(cur.wind_speed_10m ?? 0) / 3.6 * 10) / 10,
      code, text: weatherText(code), daily,
      source: 'open-meteo', updatedAt: new Date().toISOString()
    };
  } catch (err) {
    throw new Error(humanizeFetchError(err));
  } finally {
    clearTimeout(timer);
  }
}

/* ============================================================
   图片处理：压缩、本地抠图去背、自动取色
   ============================================================ */
export function dataURLToBlob(dataURL) {
  const [head, body] = String(dataURL).split(',');
  const mime = (head.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
  const bin = atob(body || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function resizeDataURL(src, maxSide = 720, opts = {}) {
  const { type = 'image/jpeg', quality = 0.85 } = opts;
  const img = await loadImage(src);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (type !== 'image/png') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(img, 0, 0, w, h);
  return cv.toDataURL(type, type === 'image/png' ? undefined : quality);
}

export async function compressImageSource(src, maxSide = 900, quality = 0.86) {
  if (!/^(data:|blob:)/i.test(String(src))) return src;
  try { return await resizeDataURL(src, maxSide, { type: 'image/jpeg', quality }); } catch { return src; }
}

function pickDominant(data, w, h, mask) {
  const buckets = new Map();
  const step = Math.max(1, Math.round(Math.sqrt((w * h) / 16000)));
  for (let y = Math.floor(h * 0.04); y < h * 0.96; y += step) {
    for (let x = Math.floor(w * 0.04); x < w * 0.96; x += step) {
      const p = y * w + x;
      if (mask && mask[p]) continue;
      const i = p * 4;
      if (data[i + 3] < 160) continue;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const cx = Math.abs(x / w - 0.5), cy = Math.abs(y / h - 0.5);
      const wt = 1 + (1 - Math.min(1, cx * 2)) * (1 - Math.min(1, cy * 2)) * 2.4;
      const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
      let bkt = buckets.get(key);
      if (!bkt) { bkt = { n: 0, r: 0, g: 0, b: 0 }; buckets.set(key, bkt); }
      bkt.n += wt; bkt.r += r * wt; bkt.g += g * wt; bkt.b += b * wt;
    }
  }
  let best = null;
  for (const b of buckets.values()) if (!best || b.n > best.n) best = b;
  if (!best) return { hex: '#C9B8A6', name: '米灰' };
  const hex = rgbToHex(Math.round(best.r / best.n), Math.round(best.g / best.n), Math.round(best.b / best.n));
  return { hex, name: colorNameFromHex(hex) };
}

/**
 * 本地抠图去背：从四边采样背景色 → 漫水填充背景 → 边缘羽化 → 自动取主体主色
 * 全程在浏览器 Canvas 完成，图片不上传。
 */
export async function cutoutImage(src, opts = {}) {
  const { tolerance = 32, feather = 1, maxSide = 680, enabled = true } = opts;
  const img = await loadImage(src);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  if (!enabled) {
    const color = pickDominant(d, w, h, null);
    return {
      ok: true, cut: false, ratio: 0, colorHex: color.hex, colorName: color.name,
      dataURL: await resizeDataURL(cv.toDataURL('image/png'), 560, { type: 'image/jpeg', quality: 0.88 }),
      width: w, height: h
    };
  }

  // 1) 四边采样背景色，合并相近的采样
  const seeds = [];
  const addSeed = (x, y) => {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 40) return;
    seeds.push([d[i], d[i + 1], d[i + 2]]);
  };
  const sx = Math.max(1, Math.round(w / 14)), sy = Math.max(1, Math.round(h / 14));
  for (let x = 0; x < w; x += sx) { addSeed(x, 0); addSeed(x, h - 1); }
  for (let y = 0; y < h; y += sy) { addSeed(0, y); addSeed(w - 1, y); }
  addSeed(0, 0); addSeed(w - 1, 0); addSeed(0, h - 1); addSeed(w - 1, h - 1);
  const uniq = [];
  for (const s of seeds) {
    if (!uniq.some((u) => Math.abs(u[0] - s[0]) + Math.abs(u[1] - s[1]) + Math.abs(u[2] - s[2]) < 28)) uniq.push(s);
  }
  const thr = Math.max(10, Number(tolerance) * 1.9);
  const thr2 = thr * thr;
  const isBg = (p) => {
    const i = p * 4;
    const a = d[i + 3];
    if (a < 40) return true;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    for (let k = 0; k < uniq.length; k++) {
      const u = uniq[k];
      const dr = r - u[0], dg = g - u[1], db = b - u[2];
      if (dr * dr + dg * dg + db * db < thr2) return true;
    }
    return false;
  };

  // 2) 从边界漫水填充
  const mask = new Uint8Array(w * h);
  const stack = [];
  const pushIf = (x, y) => {
    const p = y * w + x;
    if (mask[p]) return;
    if (!isBg(p)) return;
    mask[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < w; x++) { pushIf(x, 0); pushIf(x, h - 1); }
  for (let y = 0; y < h; y++) { pushIf(0, y); pushIf(w - 1, y); }
  let bgCount = 0;
  while (stack.length) {
    const p = stack.pop();
    bgCount++;
    const x = p % w, y = (p - x) / w;
    if (x > 0) pushIf(x - 1, y);
    if (x < w - 1) pushIf(x + 1, y);
    if (y > 0) pushIf(x, y - 1);
    if (y < h - 1) pushIf(x, y + 1);
  }
  const ratio = bgCount / (w * h);

  // 背景几乎全被去掉（主体与背景过于接近或图片本身就是纯背景）→ 回退原图
  if (ratio > 0.9) {
    const color = pickDominant(d, w, h, null);
    return {
      ok: false, cut: false, ratio, colorHex: color.hex, colorName: color.name,
      dataURL: await resizeDataURL(cv.toDataURL('image/png'), 560, { type: 'image/jpeg', quality: 0.88 }),
      width: w, height: h
    };
  }

  // 3) 边缘羽化 + 透明化
  const alpha = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) alpha[p] = mask[p] ? 0 : 255;
  const f = clamp(Number(feather) || 0, 0, 1);
  if (f > 0) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        if (mask[p]) continue;
        let n = 0;
        if (mask[p - 1]) n++;
        if (mask[p + 1]) n++;
        if (mask[p - w]) n++;
        if (mask[p + w]) n++;
        if (n) alpha[p] = Math.round(255 - Math.min(1, n / 2) * f * 150);
      }
    }
  }
  for (let p = 0; p < w * h; p++) d[p * 4 + 3] = alpha[p];
  ctx.putImageData(imageData, 0, 0);
  const color = pickDominant(d, w, h, mask);
  return {
    ok: true, cut: true, ratio, colorHex: color.hex, colorName: color.name,
    dataURL: cv.toDataURL('image/png'), width: w, height: h
  };
}

/** 从整张图片（不抠图）取主色：适合没有去背的照片，中心区域加权 */
export async function pickDominantColor(src) {
  const img = await loadImage(src);
  const w = 72;
  const h = Math.max(1, Math.round(72 * ((img.naturalHeight || img.height) / Math.max(1, img.naturalWidth || img.width))));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  return pickDominant(d, w, h, null);
}

/* ============================================================
   AI 试穿（OpenAI 兼容生图接口）与文本点评
   ============================================================ */
export async function testAIConnection(ai, { timeoutSec = 20 } = {}) {
  const endpoint = String(ai.endpoint || '').trim();
  if (!/^https?:\/\//i.test(endpoint)) return { ok: false, message: '接口地址需要以 http:// 或 https:// 开头' };
  if (!ai.apiKey) return { ok: false, message: '还没有填写 API Key' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutSec * 1000);
  try {
    const res = await fetch(joinEndpoint(endpoint, 'models'), { headers: { Authorization: `Bearer ${ai.apiKey}` }, signal: ctrl.signal });
    if (res.ok) {
      let extra = '';
      try {
        const j = await res.json();
        const ids = (j.data || []).map((m) => m.id).filter(Boolean);
        const hit = ids.find((id) => id === ai.model) || ids.find((id) => /image/i.test(id));
        if (ids.length) extra = `，可用模型 ${ids.length} 个${hit ? `（含 ${hit}）` : ''}`;
      } catch { /* 忽略非 JSON 响应 */ }
      return { ok: true, message: `连接成功${extra}` };
    }
    const text = await res.text().catch(() => '');
    let msg = text.slice(0, 160);
    try { const j = JSON.parse(text); msg = j.error?.message || j.message || msg; } catch { /* ignore */ }
    return {
      ok: false,
      message: `接口返回 HTTP ${res.status}${msg ? `：${msg}` : ''}${res.status === 404 ? '（部分兼容服务不提供 /models，可直接保存后试一次生成）' : ''}`
    };
  } catch (err) {
    return { ok: false, message: humanizeFetchError(err) };
  } finally {
    clearTimeout(timer);
  }
}

export async function requestAIImage(ai, prompt) {
  const endpoint = String(ai.endpoint || '').trim();
  const model = String(ai.model || 'gpt-image-1').trim();
  const body = { model, prompt, n: 1 };
  if (ai.size && ai.size !== 'auto') body.size = ai.size;
  if (/^dall-e/i.test(model)) body.response_format = 'b64_json';
  const timeoutSec = Math.max(15, Number(ai.timeout) || 120);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutSec * 1000);
  try {
    const res = await fetch(joinEndpoint(endpoint, 'images/generations'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ai.apiKey}` },
      body: JSON.stringify(body),
      signal: ctrl.signal
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let msg = text.slice(0, 300);
      try { const j = JSON.parse(text); msg = j.error?.message || j.message || msg; } catch { /* ignore */ }
      throw new Error(`接口返回 HTTP ${res.status}${msg ? `：${msg}` : ''}`);
    }
    const json = await res.json();
    const d = json.data?.[0] || json.images?.[0] || json.output?.[0] || {};
    let src = '';
    if (d.b64_json) src = `data:image/png;base64,${d.b64_json}`;
    else if (d.url) src = d.url;
    else if (d.image_url) src = typeof d.image_url === 'string' ? d.image_url : d.image_url.url;
    else if (json.url) src = json.url;
    if (!src) throw new Error('接口没有返回图片数据（需要 b64_json 或 url）');
    return { src, revisedPrompt: d.revised_prompt || '', model };
  } catch (err) {
    throw new Error(humanizeFetchError(err));
  } finally {
    clearTimeout(timer);
  }
}

export async function requestAIText(ai, system, user) {
  const endpoint = String(ai.textEndpoint || ai.endpoint || '').trim();
  const model = String(ai.textModel || '').trim();
  if (!endpoint || !model) throw new Error('请先填写文本模型地址与模型名');
  const timeoutSec = Math.max(10, Number(ai.timeout) || 120);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutSec * 1000);
  try {
    const res = await fetch(joinEndpoint(endpoint, 'chat/completions'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ai.apiKey}` },
      body: JSON.stringify({ model, temperature: 0.7, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
      signal: ctrl.signal
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      let msg = text.slice(0, 260);
      try { const j = JSON.parse(text); msg = j.error?.message || j.message || msg; } catch { /* ignore */ }
      throw new Error(`接口返回 HTTP ${res.status}${msg ? `：${msg}` : ''}`);
    }
    const json = await res.json();
    const text = json.choices?.[0]?.message?.content;
    if (!text) throw new Error('模型没有返回文本内容');
    return String(text).trim();
  } catch (err) {
    throw new Error(humanizeFetchError(err));
  } finally {
    clearTimeout(timer);
  }
}
