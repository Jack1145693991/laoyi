// 万象时册 · 通用工具（无 DOM 依赖的纯函数优先，便于 Node 测试）
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const round = (n, digits = 1) => {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
};
export const uid = (prefix = 'x') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

/* ---------------- 日期 ---------------- */
export function toDateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function dateFromStr(str) {
  const [y, m, d] = String(str).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function addDays(date, n) {
  const d = date instanceof Date ? new Date(date.getTime()) : dateFromStr(date);
  d.setDate(d.getDate() + n);
  return d;
}
export function addDaysStr(str, n) {
  return toDateStr(addDays(str, n));
}
export function isoDaysAgo(days, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 20, 0, 0);
  return d.toISOString();
}
export function isoHoursAgo(hours) {
  const d = new Date(Date.now() - hours * 3600 * 1000);
  return d.toISOString();
}
export function daysBetween(a, b) {
  const da = dateFromStr(typeof a === 'string' ? a : toDateStr(a));
  const db = dateFromStr(typeof b === 'string' ? b : toDateStr(b));
  return Math.round((db - da) / 86400000);
}
export const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export function fmtMD(str) {
  const d = dateFromStr(str);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
export function fmtCN(str) {
  const d = dateFromStr(str);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}
export function weekdayCN(str) {
  return WEEKDAYS[dateFromStr(str).getDay()];
}
export function fmtDateDot(str) {
  return String(str).replaceAll('-', '/');
}
export function monthTitle(year, month) {
  return `${year} 年 ${month + 1} 月`;
}
export function monthCells(year, month) {
  // 周一为一周第一天
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  const today = toDateStr();
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const ds = toDateStr(d);
    return { dateStr: ds, day: d.getDate(), inMonth: d.getMonth() === month, isToday: ds === today };
  });
}
export function timeAgo(iso) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const diff = Math.max(0, Date.now() - t);
  const mins = Math.max(1, Math.floor(diff / 60000));
  if (mins < 60) return `${mins} 分钟前`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return fmtMD(toDateStr(new Date(iso)));
}

/* ---------------- 随机与 Hash ---------------- */
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function rng(seed) {
  let a = (typeof seed === 'string' ? hashString(seed) : seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = (arr, r = Math.random) => arr[Math.floor(r() * arr.length)];

/* ---------------- 颜色 ---------------- */
export function normalizeHex(hex) {
  let h = String(hex || '').trim();
  if (!h.startsWith('#')) h = `#${h}`;
  if (h.length === 4) h = `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
  return /^#[0-9a-fA-F]{6}$/.test(h) ? h.toLowerCase() : '#cccccc';
}
export function hexToRgb(hex) {
  const h = normalizeHex(hex).slice(1);
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}
export function rgbToHex(r, g, b) {
  const c = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      default: h = (r - g) / d + 4;
    }
    h *= 60;
  }
  return { h, s, l };
}
export function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}
export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
export function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t);
}
export function shade(hex, amount) {
  return amount >= 0 ? mixHex(hex, '#ffffff', amount) : mixHex(hex, '#1c1612', -amount);
}
export function hexDistance(a, b) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return Math.sqrt((A.r - B.r) ** 2 + (A.g - B.g) ** 2 + (A.b - B.b) ** 2);
}
export function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}
export function isNeutral(hex) {
  const { s, l } = hexToHsl(hex);
  return s < 0.2 || l > 0.9 || l < 0.16;
}
export function hueFamily(hex) {
  const { h, s, l } = hexToHsl(hex);
  if (s < 0.2 || l > 0.9 || l < 0.16) return 'neutral';
  if (h < 18 || h >= 345) return 'red';
  if (h < 42) return 'orange';
  if (h < 68) return 'yellow';
  if (h < 165) return 'green';
  if (h < 200) return 'cyan';
  if (h < 255) return 'blue';
  if (h < 295) return 'purple';
  if (h < 345) return 'pink';
  return 'neutral';
}

export const COLOR_NAMES = [
  ['#f7f3ea', '奶油白'], ['#efe4d2', '米白'], ['#e4d4bd', '燕麦色'], ['#d8c3a5', '浅卡其'],
  ['#c9b79c', '燕麦'], ['#b7a17f', '卡其'], ['#a5744f', '焦糖'], ['#8b6b4f', '栗棕'],
  ['#6b4a38', '深棕'], ['#3a2f29', '深咖'], ['#2b2a29', '炭黑'], ['#575553', '深灰'],
  ['#8b8782', '暖灰'], ['#c9c6c0', '雾灰'], ['#e7d9c4', '香槟'], ['#d9be96', '香槟金'],
  ['#c8a25a', '金色'], ['#c7c9cc', '银色'], ['#a9bfd4', '雾蓝'], ['#7c93ae', '牛仔蓝'],
  ['#4e637c', '深蓝'], ['#2f3e55', '藏青'], ['#a8bfd2', '浅雾蓝'], ['#4f6657', '墨绿'],
  ['#8d9b84', '鼠尾草绿'], ['#b9c4a8', '豆绿'], ['#e7b7b4', '雾粉'], ['#e3b5b1', '豆沙粉'],
  ['#d99a9a', '玫瑰粉'], ['#b86c65', '砖红'], ['#8c3b3b', '酒红'], ['#d6b998', '米色'],
  ['#c78a5d', '奶茶'], ['#e9d6c2', '奶油杏'], ['#f1e8dc', '珍珠白'], ['#b0a4c4', '浅紫'],
  ['#e4cfA8', '草编'], ['#9cb3c5', '雾霾蓝'], ['#68788c', '灰蓝'], ['#4a4a4e', '深灰']
].map(([hex, name]) => ({ hex: normalizeHex(hex), name }));

export function colorNameFromHex(hex) {
  let best = COLOR_NAMES[0], min = Infinity;
  for (const c of COLOR_NAMES) {
    const d = hexDistance(hex, c.hex);
    if (d < min) { min = d; best = c; }
  }
  return best.name;
}

/* ---------------- 格式化 ---------------- */
export function fmtPrice(n) {
  const v = Number(n || 0);
  return `¥${v.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`;
}
export function fmtNum(n) {
  const v = Number(n || 0);
  if (v >= 10000) return `${(v / 10000).toFixed(1)}w`;
  return String(v);
}
export function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

/* ---------------- 下载 / 文件 ---------------- */
export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
export function downloadText(filename, text, mime = 'application/json') {
  downloadBlob(filename, new Blob([text], { type: `${mime};charset=utf-8` }));
}
export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error || new Error('读取文件失败'));
    fr.readAsDataURL(file);
  });
}
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = src;
  });
}
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  }
}
export function debounce(fn, ms = 200) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}
export function svgToPngBlob(svg, width = 720, height = 1120) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#efe6da';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        canvas.toBlob((b) => b ? resolve(b) : reject(new Error('导出失败')), 'image/png');
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('效果图渲染失败')); };
    img.src = url;
  });
}
