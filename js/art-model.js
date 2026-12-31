// 万象时册 · 图层试穿模特（参数化 SVG，随身高/体重/体型变化）
import { shade, clamp } from './util.js';
import { SLOT_BY_CAT, SLOT_ORDER } from './seed.js';
import { itemFill, patternDefsFor } from './art-thumb.js';

const lerp = (a, b, t) => ({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t });

export function computeGeo(model = {}) {
  const height = Number(model.height) || 165;
  const weight = Number(model.weight) || 52;
  const bmi = weight / ((height / 100) ** 2);
  const wf = clamp(bmi / 21.5, 0.82, 1.26);
  const sw = Math.sqrt(wf);
  const bt = model.bodyType || '标准';
  let sMul = 1, wMul = 1, hMul = 1;
  if (bt === '梨形') { wMul = 0.88; hMul = 1.08; }
  else if (bt === '沙漏') { wMul = 0.87; hMul = 1.05; sMul = 0.97; }
  else if (bt === '苹果') { wMul = 1.09; hMul = 1.01; }
  else if (bt === '倒三角') { sMul = 1.08; wMul = 0.96; hMul = 0.93; }
  else if (bt === '矩形') { wMul = 1.0; hMul = 0.99; }
  const male = model.gender === 'male';
  const S = clamp((male ? 53 : 47) * sw * sMul, 39, 64);
  const W = clamp((male ? 31.5 : 30) * sw * wMul, 23, 43);
  const H = clamp((male ? 42 : 43) * sw * hMul, 33, 57);
  const sy = clamp(height / 170, 0.92, 1.07);
  const armW = (male ? 16.5 : 14.5) * Math.pow(wf, 0.35);
  const legCxL = 180 - H * 0.43;
  const legCxR = 180 + H * 0.43;
  const ankleHalf = clamp(9 * Math.pow(sw, 0.5), 7.6, 11);
  const kneeHalf = clamp(13 * Math.pow(sw, 0.5), 11.4, 15.8);
  const thighHalf = H * 0.45;
  return {
    S, W, H, sy, sw, wf, male, armW, legCxL, legCxR, ankleHalf, kneeHalf, thighHalf,
    sl: 180 - S, sr: 180 + S, wl: 180 - W, wr: 180 + W, hl: 180 - H, hr: 180 + H,
    skin: model.skin || '#E9C6AA',
    hair: model.hair || (male ? 'short' : 'long'),
    hairColor: model.hairColor || '#30251F'
  };
}

/* ============================================================
   身体底稿
   ============================================================ */
function armPoints(geo, sgn) {
  return [
    [180 + sgn * (geo.S - 6), 137],
    [180 + sgn * (geo.S + 8), 226],
    [180 + sgn * (geo.S + 15), 318]
  ];
}

function sleeves(geo, item, style) {
  if (style === 'none') return '';
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.22);
  const L = shade(C, 0.28);
  const w = geo.armW + 5.5;
  let out = '';
  for (const sgn of [-1, 1]) {
    const p0 = armPoints(geo, sgn)[0], p1 = armPoints(geo, sgn)[1], p2 = armPoints(geo, sgn)[2];
    if (style === 'long') {
      out += `<path d="M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1] + 2}" fill="none" stroke="${F}" stroke-width="${w}" stroke-linecap="round"/>`;
      const c1 = lerp(p2, p1, 0.02), c2 = lerp(p2, p1, 0.13);
      out += `<path d="M ${c1.x} ${c1.y} L ${c2.x} ${c2.y}" stroke="${D}" stroke-width="${w + 1.5}" stroke-linecap="butt" opacity=".38"/>`;
      out += `<path d="M ${p0[0] + sgn * 2} ${p0[1] + 24} Q ${p1[0] + sgn * 1} ${p1[1] - 16} ${p2[0] + sgn * 1} ${p2[1] - 16}" fill="none" stroke="${L}" stroke-width="1.7" opacity=".5" stroke-linecap="round"/>`;
    } else if (style === 'short') {
      const e = lerp(p0, p1, 0.46);
      out += `<path d="M ${p0[0]} ${p0[1] - 1} L ${e.x} ${e.y}" fill="none" stroke="${F}" stroke-width="${w + 4.5}" stroke-linecap="round"/>`;
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
      const nx = -dy / len, ny = dx / len, hw = (w + 4.5) / 2 - 0.5;
      out += `<path d="M ${e.x + nx * hw} ${e.y + ny * hw} L ${e.x - nx * hw} ${e.y - ny * hw}" stroke="${D}" stroke-width="1.7" opacity=".5"/>`;
    } else if (style === 'puff') {
      const e = lerp(p0, p1, 0.62);
      const bigW = geo.armW + 15;
      out += `<path d="M ${p0[0]} ${p0[1] - 2} L ${e.x} ${e.y}" fill="none" stroke="${F}" stroke-width="${bigW}" stroke-linecap="round"/>`;
      const cx = p0[0] + sgn * 4, cy = p0[1] + 19;
      out += `<ellipse cx="${cx}" cy="${cy}" rx="${bigW * 0.62}" ry="${bigW * 0.78}" transform="rotate(${sgn * 8} ${cx} ${cy})" fill="${F}" stroke="${D}" stroke-width="1" opacity=".98"/>`;
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], len = Math.hypot(dx, dy);
      const nx = -dy / len, ny = dx / len, hw = bigW / 2;
      out += `<path d="M ${e.x + nx * hw} ${e.y + ny * hw} L ${e.x - nx * hw} ${e.y - ny * hw}" stroke="${D}" stroke-width="2.2" opacity=".45"/>`;
      out += `<path d="M ${cx - 2} ${cy - bigW * 0.4} Q ${cx + sgn * 4} ${cy} ${cx - 1} ${cy + bigW * 0.34}" fill="none" stroke="${L}" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>`;
    }
  }
  return out;
}

function bodyBase(geo) {
  const { S, W, H, skin, legCxL, legCxR, thighHalf, kneeHalf, ankleHalf, armW, sl, sr, wl, wr, hl, hr } = geo;
  const skinD = shade(skin, -0.13);
  const leg = (cx) => `<path d="M ${cx - thighHalf} 286 C ${cx - thighHalf - 1} 330 ${cx - kneeHalf - 2} 372 ${cx - kneeHalf} 405 C ${cx - kneeHalf + 1} 438 ${cx - ankleHalf - 1} 462 ${cx - ankleHalf} 486 L ${cx + ankleHalf} 486 C ${cx + ankleHalf + 1} 455 ${cx + kneeHalf} 436 ${cx + kneeHalf} 405 C ${cx + kneeHalf} 370 ${cx + thighHalf} 330 ${cx + thighHalf} 290 Z" fill="${skin}"/>`;
  const foot = (cx) => `<path d="M ${cx - ankleHalf} 478 L ${cx + ankleHalf} 478 C ${cx + ankleHalf + 4} 491 ${cx + ankleHalf + 3} 503 ${cx + 5} 506 L ${cx - 6} 506 C ${cx - ankleHalf - 3} 503 ${cx - ankleHalf - 3} 491 ${cx - ankleHalf} 478 Z" fill="${skin}"/>`;
  const legs = foot(legCxR) + foot(legCxL) + leg(legCxR) + leg(legCxL)
    + `<path d="M ${legCxL + thighHalf - 1} 300 Q ${legCxL + 2} 350 ${legCxL + kneeHalf - 1} 405" fill="none" stroke="${skinD}" stroke-width="1.4" opacity=".5"/>`
    + `<path d="M ${legCxR - thighHalf + 1} 300 Q ${legCxR - 2} 350 ${legCxR - kneeHalf + 1} 405" fill="none" stroke="${skinD}" stroke-width="1.4" opacity=".5"/>`;
  const arms = [-1, 1].map((sgn) => {
    const p0 = armPoints(geo, sgn)[0], p1 = armPoints(geo, sgn)[1], p2 = armPoints(geo, sgn)[2];
    return `<path d="M ${p0[0]} ${p0[1]} Q ${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}" fill="none" stroke="${skin}" stroke-width="${armW}" stroke-linecap="round"/><ellipse cx="${p2[0] + sgn * 3}" cy="${p2[1] + 10}" rx="${armW * 0.47}" ry="${armW * 0.68}" fill="${skin}" transform="rotate(${sgn * 12} ${p2[0] + sgn * 3} ${p2[1] + 10})"/>`;
  }).join('');
  const torso = `<path d="M 166 108 L ${sl + 3} 130 C ${sl - 2} 152 ${wl - 9} 192 ${wl} 230 C ${wl - 2} 256 ${hl + 2} 272 ${hl + 5} 294 C ${hl + 8} 318 174 330 180 334 C 186 330 ${hr - 8} 318 ${hr - 5} 294 C ${hr - 2} 272 ${wr + 2} 256 ${wr} 230 C ${wr + 9} 192 ${sr + 2} 152 ${sr - 3} 130 L 194 108 Z" fill="${skin}"/>`;
  const bandeau = `<path d="M ${sl + 10} 163 Q 180 171 ${sr - 10} 163 L ${wr + 2} 196 Q 180 204 ${wl - 2} 196 Z" fill="#F0E8DC" stroke="${shade('#F0E8DC', -0.12)}" stroke-width="1"/>`;
  const shorts = `<path d="M ${wl + 3} 238 L ${wr - 3} 238 C ${hr + 1} 260 ${hr + 2} 280 ${hr + 2} 296 L ${legCxR + thighHalf - 2} 320 L 183 318 L 180 302 L 177 318 L ${legCxL - thighHalf + 2} 320 L ${hl - 2} 296 C ${hl - 2} 280 ${hl - 1} 260 ${wl + 3} 238 Z" fill="#F0E8DC" stroke="${shade('#F0E8DC', -0.12)}" stroke-width="1"/>`;
  return legs + arms + torso + bandeau + shorts;
}

function headBack(geo) {
  const { hair, hairColor } = geo;
  const hl = shade(hairColor, 0.22);
  if (hair === 'long') {
    return `<path d="M 149 70 C 146 30 214 30 211 70 L 217 136 C 208 147 201 128 199 104 L 161 104 C 159 128 152 147 143 136 Z" fill="${hairColor}"/><path d="M 156 58 Q 180 36 204 58" fill="none" stroke="${hl}" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
  }
  if (hair === 'bob') {
    return `<path d="M 150 74 C 146 32 214 32 210 74 L 214 98 C 212 112 200 116 193 106 L 167 106 C 160 116 148 112 146 98 Z" fill="${hairColor}"/><path d="M 157 58 Q 180 38 203 58" fill="none" stroke="${hl}" stroke-width="2" opacity=".45" stroke-linecap="round"/>`;
  }
  if (hair === 'ponytail') {
    return `<path d="M 204 60 C 232 70 238 112 216 148 C 211 122 206 100 208 78 Z" fill="${hairColor}"/><path d="M 213 76 Q 226 98 218 128" fill="none" stroke="${hl}" stroke-width="2" opacity=".45" stroke-linecap="round"/>`;
  }
  return '';
}

function headFront(geo) {
  const { skin, hair, hairColor } = geo;
  const skinD = shade(skin, -0.16);
  const hairL = shade(hairColor, 0.24);
  const neck = `<path d="M 167 97 L 193 97 L 194 124 Q 180 130 166 124 Z" fill="${skin}"/><path d="M 170 102 Q 180 111 190 102 Q 180 107 170 102 Z" fill="${skinD}" opacity=".65"/>`;
  const ears = `<ellipse cx="154.5" cy="78" rx="5.2" ry="7.6" fill="${skin}" stroke="${skinD}" stroke-width=".8"/><ellipse cx="205.5" cy="78" rx="5.2" ry="7.6" fill="${skin}" stroke="${skinD}" stroke-width=".8"/><path d="M 153.5 76 Q 156 80 154.5 82 M 206.5 76 Q 204 80 205.5 82" fill="none" stroke="${skinD}" stroke-width="1" opacity=".7"/>`;
  const face = `<ellipse cx="180" cy="72" rx="25" ry="31" fill="${skin}"/>`;
  const features = `
    <path d="M 167 66 Q 172 63 178 65 M 182 65 Q 188 63 193 66" fill="none" stroke="${shade(hairColor, 0.1)}" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M 168 74.5 Q 172.5 71 177 74.5" fill="none" stroke="#3A2A24" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="172.8" cy="75.4" r="1.7" fill="#2A1E1A"/><circle cx="171.9" cy="74.5" r=".5" fill="#fff" opacity=".8"/>
    <path d="M 183 74.5 Q 187.5 71 192 74.5" fill="none" stroke="#3A2A24" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="187.2" cy="75.4" r="1.7" fill="#2A1E1A"/><circle cx="186.3" cy="74.5" r=".5" fill="#fff" opacity=".8"/>
    <path d="M 180 76 Q 178.2 82 181.2 83" fill="none" stroke="${skinD}" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M 175 89.6 Q 180 92.6 185 89.6 Q 180 90.4 175 89.6 Z" fill="#B86A63" opacity=".9"/>
    <path d="M 176.5 92 Q 180 94 183.5 92" fill="none" stroke="#B86A63" stroke-width="1.1" stroke-linecap="round" opacity=".55"/>
    <ellipse cx="166" cy="84" rx="5" ry="2.7" fill="#E08C84" opacity=".2"/><ellipse cx="194" cy="84" rx="5" ry="2.7" fill="#E08C84" opacity=".2"/>`;
  let front = '';
  if (hair === 'long') {
    front = `<path d="M 154 68 C 151 35 209 35 206 68 C 199 54 191 50 183 50 C 174 55 164 59 154 68 Z" fill="${hairColor}"/><path d="M 155 64 C 149 84 151 108 146 126 C 157 114 160 90 161 68 Z" fill="${hairColor}"/><path d="M 205 64 C 211 84 209 108 214 126 C 203 114 200 90 199 68 Z" fill="${hairColor}"/><path d="M 160 52 Q 166 44 178 43" fill="none" stroke="${hairL}" stroke-width="2" opacity=".55" stroke-linecap="round"/>`;
  } else if (hair === 'bob') {
    front = `<path d="M 153 68 C 152 34 208 34 207 68 C 199 55 189 51 180 51 C 171 55 162 59 153 68 Z" fill="${hairColor}"/><path d="M 153 64 C 148 80 150 98 147 108 C 158 104 160 84 161 68 Z" fill="${hairColor}"/><path d="M 207 64 C 212 80 210 98 213 108 C 202 104 200 84 199 68 Z" fill="${hairColor}"/><path d="M 160 52 Q 172 42 188 44" fill="none" stroke="${hairL}" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
  } else if (hair === 'bun') {
    front = `<circle cx="180" cy="33" r="16" fill="${hairColor}"/><path d="M 154 68 C 153 36 207 36 206 68 C 197 53 188 50 180 50 C 172 53 162 58 154 68 Z" fill="${hairColor}"/><path d="M 170 25 Q 180 18 190 25" fill="none" stroke="${hairL}" stroke-width="2" opacity=".5" stroke-linecap="round"/><path d="M 164 46 Q 180 38 198 46" fill="none" stroke="${hairL}" stroke-width="1.8" opacity=".45" stroke-linecap="round"/>`;
  } else {
    front = `<path d="M 154 66 C 153 33 207 33 206 66 C 198 51 190 48 181 49 C 172 51 162 56 154 66 Z" fill="${hairColor}"/><path d="M 153 64 L 154 82 L 159 70 Z M 207 64 L 206 82 L 201 70 Z" fill="${hairColor}"/><path d="M 160 52 Q 172 41 190 43" fill="none" stroke="${hairL}" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
  }
  return neck + ears + face + features + front;
}

/* ============================================================
   上装 / 外套 / 下装 / 连衣裙
   ============================================================ */
function topBodyPath(geo, { hemY = 280, nw = 15, nd = 4, loosen = 2.5, hemFlare = 0 } = {}) {
  const { S, W, H, sl, sr, wl, wr } = geo;
  const lwl = 180 - W - loosen, lwr = 180 + W + loosen;
  const hm = hemY <= 252 ? W + loosen + 3 : H + loosen + hemFlare;
  const hl = 180 - hm, hr = 180 + hm;
  return `M ${sl + loosen * 0.2} 128 L ${180 - nw} 120 Q 180 ${120 + nd * 2} ${180 + nw} 120 L ${sr - loosen * 0.2} 128 Q ${sr + 3} 145 ${sr + loosen * 0.3} 160 Q ${lwr + 4} 196 ${lwr} 230 Q ${hr - 2} 258 ${hr} ${hemY} L ${hl} ${hemY} Q ${hl + 2} 258 ${lwl} 230 Q ${lwl - 4} 196 ${sl - loosen * 0.3} 160 Q ${sl - 3} 145 ${sl + loosen * 0.2} 128 Z`;
}

function topDetails(geo, item, shape, cfg) {
  const C = item.colorHex;
  const D = shade(C, -0.28);
  const L = shade(C, 0.3);
  const F = itemFill(item);
  const { S, W, H } = geo;
  const { hemY, nw, nd } = cfg;
  let out = '';
  const buttons = (x, ys, r = 2.2, fill = shade(C, -0.32)) => ys.map((y) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${shade(C, -0.45)}" stroke-width=".5"/>`).join('');

  if (shape === 'tee' || shape === 'polo' || shape === 'knit' || shape === 'turtleneck' || shape === 'hoodie') {
    out += `<path d="M ${180 - nw - 1.5} 121 Q 180 ${120 + nd * 2 + 3} ${180 + nw + 1.5} 121" fill="none" stroke="${D}" stroke-width="3.4" opacity=".55" stroke-linecap="round"/>`;
    out += `<path d="M ${180 - H - 3} ${hemY - 7} Q 180 ${hemY - 2} ${180 + H + 3} ${hemY - 7}" fill="none" stroke="${D}" stroke-width="1.4" opacity=".4"/>`;
  }
  if (shape === 'knit') {
    out += `<path d="M ${180 - H - 3} ${hemY - 2} Q 180 ${hemY + 4} ${180 + H + 3} ${hemY - 2}" fill="none" stroke="${D}" stroke-width="1.3" opacity=".55"/>`;
    if (/绞花/.test(item.name)) {
      out += `<path d="M 168 150 Q 160 190 168 225 T 168 278 M 192 150 Q 200 190 192 225 T 192 278" fill="none" stroke="${L}" stroke-width="2" opacity=".55" stroke-linecap="round"/><path d="M 174 150 V 278 M 186 150 V 278" fill="none" stroke="${D}" stroke-width="1.1" opacity=".3"/>`;
    }
  }
  if (shape === 'polo') {
    out += `<path d="M 180 ${132} V 158" stroke="${D}" stroke-width="1.6" opacity=".6"/>${buttons(180, [140, 148, 156], 1.7)}`;
    out += `<path d="M 164 121 L 180 134 L 172 144 L 161 131 Z" fill="${shade(C, 0.12)}" stroke="${D}" stroke-width="1"/><path d="M 196 121 L 180 134 L 188 144 L 199 131 Z" fill="${shade(C, 0.12)}" stroke="${D}" stroke-width="1"/>`;
  }
  if (shape === 'turtleneck') {
    out += `<rect x="165" y="99" width="30" height="28" rx="9" fill="${F}" stroke="${D}" stroke-width="1.1"/><path d="M 171 103 V 123 M 177 102 V 125 M 183 102 V 125 M 189 103 V 123" stroke="${D}" stroke-width="1" opacity=".4"/>`;
  }
  if (shape === 'hoodie') {
    out += `<path d="M 172 131 Q 170 148 169 160 M 188 131 Q 190 148 191 160" fill="none" stroke="${L}" stroke-width="2.2" stroke-linecap="round"/><circle cx="169" cy="161" r="1.8" fill="${L}"/><circle cx="191" cy="161" r="1.8" fill="${L}"/>`;
    out += `<path d="M 160 246 Q 180 234 200 246 L 205 280 Q 180 285 155 280 Z" fill="none" stroke="${D}" stroke-width="2" opacity=".55"/><path d="M 174 246 L 172 270 M 186 246 L 188 270" stroke="${D}" stroke-width="1.5" opacity=".45"/>`;
  }
  if (shape === 'shirt') {
    out += `<path d="M 180 ${134} V ${hemY - 2}" stroke="${D}" stroke-width="1.4" opacity=".5"/>${buttons(180, [146, 168, 190, 212, 234, 256, 276].filter((y) => y < hemY - 4), 2)}`;
    out += `<path d="M 163 121 L 180 135 L 172 146 L 160 131 Z" fill="${shade(C, 0.16)}" stroke="${D}" stroke-width="1"/><path d="M 197 121 L 180 135 L 188 146 L 200 131 Z" fill="${shade(C, 0.16)}" stroke="${D}" stroke-width="1"/>`;
    out += `<path d="M 180 136 L 185 150 M 180 136 L 175 150" stroke="${D}" stroke-width="1.2" opacity=".55"/>`;
    out += `<rect x="${180 + S * 0.25}" y="184" width="17" height="19" rx="2.5" fill="none" stroke="${D}" stroke-width="1.1" opacity=".4"/>`;
    out += `<path d="M ${180 - H - 3} ${hemY - 8} Q 180 ${hemY - 1} ${180 + H + 3} ${hemY - 8}" fill="none" stroke="${D}" stroke-width="1.3" opacity=".4"/>`;
  }
  if (shape === 'blouse') {
    out += `<path d="M 172 134 Q 180 142 188 134 L 188 162 Q 180 168 172 162 Z" fill="${D}" opacity=".28"/><path d="M 174 138 Q 175 158 175 186 M 186 138 Q 185 158 185 186 M 167 180 Q 168 220 166 264 M 193 180 Q 192 220 194 264" fill="none" stroke="${D}" stroke-width="1" opacity=".22"/>`;
    out += `<path d="M 180 132 L 165 122 L 167 139 Z" fill="${shade(C, 0.2)}" stroke="${D}" stroke-width="1"/><path d="M 180 132 L 195 122 L 193 139 Z" fill="${shade(C, 0.2)}" stroke="${D}" stroke-width="1"/><circle cx="180" cy="132" r="3.4" fill="${shade(C, -0.15)}" stroke="${D}" stroke-width="1"/>`;
  }
  if (shape === 'cardigan') {
    out += `<path d="M 180 ${130} Q 170 129 162 132 Q 176 148 172 178 L 171 232 L 171 ${hemY - 1} L 189 ${hemY - 1} L 189 232 L 188 178 Q 184 148 198 132 Q 190 129 180 130 Z" fill="${shade(C, -0.06)}"/>`;
    out += `<path d="M 180 131 V ${hemY - 2}" stroke="${D}" stroke-width="1.4" opacity=".65"/>${buttons(186, [158, 186, 214, 242, 270].filter((y) => y < hemY - 6), 2.3, L)}`;
    out += `<path d="M ${180 - H - 3} ${hemY - 6} Q 180 ${hemY} ${180 + H + 3} ${hemY - 6}" fill="none" stroke="${D}" stroke-width="1.6" opacity=".45"/>`;
  }
  return out;
}

function drawTop(item, geo) {
  const shape = item.shape || 'tee';
  const cfgMap = {
    tee: { hemY: 280, nd: 2, nw: 15, loosen: 2.6, hemFlare: 0, sleeve: 'short' },
    polo: { hemY: 280, nd: 3, nw: 15, loosen: 2.4, hemFlare: 0, sleeve: 'short' },
    blouse: { hemY: 287, nd: 8, nw: 17, loosen: 4, hemFlare: 2, sleeve: 'puff' },
    shirt: { hemY: 292, nd: 7, nw: 17, loosen: 2.6, hemFlare: 0, sleeve: 'long' },
    knit: { hemY: 284, nd: 3.5, nw: 15, loosen: 1.8, hemFlare: -0.5, sleeve: 'long' },
    cardigan: { hemY: 291, nd: 21, nw: 17, loosen: 3.2, hemFlare: 1, sleeve: 'long' },
    turtleneck: { hemY: 286, nd: 3, nw: 14, loosen: 0.6, hemFlare: -1, sleeve: 'long' },
    hoodie: { hemY: 292, nd: 4, nw: 15, loosen: 4.5, hemFlare: 2, sleeve: 'long' }
  };
  const cfg = cfgMap[shape] || cfgMap.tee;
  const F = itemFill(item);
  const D = shade(item.colorHex, -0.22);
  const C = item.colorHex;

  if (shape === 'camisole') {
    const { S, W, H, sl, sr } = geo;
    const body = `M 152 140 L 168 135 Q 180 158 192 135 L 208 140 Q ${180 + W + 3} 175 ${180 + W + 2} 230 Q ${180 + H + 1} 256 ${180 + H + 1} 273 L ${180 - H - 1} 273 Q ${180 - H - 1} 256 ${180 - W - 2} 230 Q ${180 - W - 3} 175 152 140 Z`;
    const straps = `<path d="M 161 140 Q 168 132 ${sl + 10} 127" fill="none" stroke="${F}" stroke-width="4.6" stroke-linecap="round"/><path d="M 199 140 Q 192 132 ${sr - 10} 127" fill="none" stroke="${F}" stroke-width="4.6" stroke-linecap="round"/>`;
    return `${straps}<path d="${body}" fill="${F}" stroke="${D}" stroke-width="1.15" stroke-linejoin="round"/><path d="M 153 141 Q 180 151 207 141" fill="none" stroke="${shade(C, 0.22)}" stroke-width="2" opacity=".7"/><path d="M 162 170 Q 160 210 166 244 M 198 170 Q 200 210 194 244" fill="none" stroke="${shade(C, 0.22)}" stroke-width="1.2" opacity=".3"/>`;
  }
  let out = sleeves(geo, item, cfg.sleeve);
  if (shape === 'hoodie') {
    out += `<path d="M 151 132 Q 148 104 180 102 Q 212 104 209 132 Q 196 142 180 140 Q 164 142 151 132 Z" fill="${shade(C, -0.1)}" stroke="${D}" stroke-width="1.1"/>`;
  }
  out += `<path d="${topBodyPath(geo, cfg)}" fill="${F}" stroke="${D}" stroke-width="1.2" stroke-linejoin="round"/>`;
  out += topDetails(geo, item, shape, cfg);
  return out;
}

/* ---------------- 外套 ---------------- */
function outerPanelPath(geo, side, { hemY, gap, hemHalf, loosen = 4 }) {
  const { S, W } = geo;
  const shoulderTop = 180 + side * (S - 3);
  const armX = 180 + side * (S + 1);
  const neck = 180 + side * 12;
  const waistOuter = 180 + side * (W + loosen);
  const hemOuter = 180 + side * hemHalf;
  const innerChest = 180 + side * 8;
  const innerWaist = 180 + side * (gap + 3);
  const innerHem = 180 + side * gap;
  return `M ${shoulderTop} 128 L ${neck} 119 L ${innerChest} 140 Q ${innerChest} 162 ${innerChest + side * 1} 182 Q ${innerWaist} 210 ${innerWaist} 232 Q ${innerWaist - side * 1} 262 ${innerHem} ${hemY} L ${hemOuter} ${hemY} Q ${hemOuter + side * 2} ${hemY - 62} ${waistOuter} 232 Q ${waistOuter + side * 2} 198 ${armX} 160 Q ${armX + side * 2} 142 ${shoulderTop} 128 Z`;
}

function drawOuter(item, geo) {
  const shape = item.shape || 'blazer';
  const { S, W, H, sl, sr } = geo;
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.24);
  const L = shade(C, 0.18);
  const LL = shade(C, 0.34);
  const cfg = {
    blazer: { hemY: 322, gap: 12, gapTop: 10, hemHalf: H + 5, loosen: 4.5, double: false, lapel: true },
    trench: { hemY: 416, gap: 15, gapTop: 10, hemHalf: H + 14, loosen: 5.5, double: true, lapel: true },
    denimJacket: { hemY: 308, gap: 8, gapTop: 8, hemHalf: H + 5, loosen: 4.5, double: false, lapel: false },
    leatherJacket: { hemY: 305, gap: 7, gapTop: 8, hemHalf: H + 4, loosen: 4, double: false, lapel: true },
    puffer: { hemY: 316, gap: 0, gapTop: 0, hemHalf: H + 6, loosen: 8, double: false, lapel: false, closed: true },
    woolCoat: { hemY: 434, gap: 17, gapTop: 11, hemHalf: H + 16, loosen: 6, double: true, lapel: true }
  }[shape] || { hemY: 320, gap: 11, hemHalf: H + 5, loosen: 4, lapel: true };

  if (cfg.closed) {
    // 羽绒服：闭合、蓬松、横向绗缝
    let out = sleeves(geo, item, 'long');
    const L0 = 180 - S - 3, R0 = 180 + S + 3;
    const body = `M ${L0 + 4} 127 L 164 112 Q 180 107 196 112 L ${R0 - 4} 127 Q ${R0 + 5} 148 ${R0 + 2} 166 Q ${180 + S + 9} 198 ${180 + W + 11} 232 Q ${180 + H + 10} 264 ${180 + H + 11} ${cfg.hemY} Q 180 ${cfg.hemY + 7} ${180 - H - 11} ${cfg.hemY} Q ${180 - H - 10} 264 ${180 - W - 11} 232 Q ${180 - S - 9} 198 ${L0 - 2} 166 Q ${L0 - 5} 148 ${L0 + 4} 127 Z`;
    out += `<path d="${body}" fill="${F}" stroke="${D}" stroke-width="1.3" stroke-linejoin="round"/>`;
    out += `<rect x="161" y="103" width="38" height="23" rx="10" fill="${shade(C, 0.1)}" stroke="${D}" stroke-width="1.2"/>`;
    const rows = [
      [152, S - 5], [180, S - 7], [210, W + 10], [240, W + 13], [270, H + 7], [300, H + 10]
    ];
    for (const [y, hw] of rows) {
      out += `<path d="M ${180 - hw} ${y} Q 180 ${y + 5} ${180 + hw} ${y}" fill="none" stroke="${D}" stroke-width="1.6" opacity=".45"/>`;
    }
    out += `<path d="M 180 122 V ${cfg.hemY - 2}" stroke="${D}" stroke-width="2.2" opacity=".7"/><rect x="178.5" y="122" width="3" height="9" rx="1.5" fill="${LL}"/>`;
    out += `<path d="M ${180 - W - 12} 252 L ${180 - W - 8} 286" stroke="${L}" stroke-width="2" opacity=".45" stroke-linecap="round"/><path d="M ${180 + W + 12} 252 L ${180 + W + 8} 286" stroke="${L}" stroke-width="2" opacity=".45" stroke-linecap="round"/>`;
    return out;
  }

  let out = sleeves(geo, item, 'long');
  // 后领贴片，避免两块前片在肩颈处断开
  out += `<path d="M 163 117 Q 180 108 197 117 L 194 131 Q 180 124 166 131 Z" fill="${shade(C, -0.08)}" stroke="${D}" stroke-width="1"/>`;
  out += `<path d="${outerPanelPath(geo, -1, cfg)}" fill="${F}" stroke="${D}" stroke-width="1.25" stroke-linejoin="round"/>`;
  out += `<path d="${outerPanelPath(geo, 1, cfg)}" fill="${F}" stroke="${D}" stroke-width="1.25" stroke-linejoin="round"/>`;

  // 翻领
  if (cfg.lapel) {
    for (const side of [-1, 1]) {
      const nx = 180 + side * 12, ox = 180 + side * 31, cx = 180 + side * 21, ix = 180 + side * (cfg.gap * 0.62 + 3);
      out += `<path d="M ${nx} 120 L ${ox} 134 L ${cx + side * 1} 152 L ${180 + side * 28} 158 L ${ix} 200 L ${180 + side * (cfg.gap * 0.6 + 1)} 170 Z" fill="${shade(C, 0.14)}" stroke="${D}" stroke-width="1"/>`;
      out += `<path d="M ${nx} 120 L ${ox} 134 L ${cx + side * 1} 152" fill="none" stroke="${LL}" stroke-width="1.2" opacity=".6"/>`;
    }
  }
  if (shape === 'denimJacket') {
    for (const side of [-1, 1]) {
      const nx = 180 + side * 12, sx = 180 + side * 30, ex = 180 + side * 15;
      out += `<path d="M ${nx} 120 L ${sx} 134 L ${ex} 146 L ${180 + side * 9} 132 Z" fill="${shade(C, 0.2)}" stroke="${D}" stroke-width="1.1"/>`;
      const px = 180 + side * (S * 0.48) - 10;
      out += `<rect x="${px}" y="176" width="20" height="18" rx="2.5" fill="none" stroke="${shade(C, -0.3)}" stroke-width="1.2" opacity=".65"/><path d="M ${px + 2} 184 H ${px + 18}" stroke="${shade(C, -0.3)}" stroke-width="1.2" opacity=".55"/>`;
    }
    out += `<path d="M 180 131 V 306" stroke="${D}" stroke-width="1.5" opacity=".65"/>${[150, 190, 230, 270, 298].map((y) => `<circle cx="180" cy="${y}" r="2.7" fill="${LL}" stroke="${D}" stroke-width=".7"/>`).join('')}`;
    out += `<path d="M ${180 - H - 5} 302 Q 180 308 ${180 + H + 5} 302" fill="none" stroke="${D}" stroke-width="2" opacity=".45"/>`;
    out += `<path d="M ${180 - S - 2} 180 Q ${180 - W - 6} 210 ${180 - W - 6} 228 M ${180 + S + 2} 180 Q ${180 + W + 6} 210 ${180 + W + 6} 228" fill="none" stroke="${shade(C, 0.3)}" stroke-width="1.2" opacity=".5" stroke-dasharray="3 2"/>`;
  } else if (shape === 'leatherJacket') {
    out += `<path d="M 186 134 L 176 ${cfg.hemY - 3}" stroke="${LL}" stroke-width="2.2" stroke-linecap="round"/><path d="M 188 138 L 179 ${cfg.hemY - 10}" stroke="${D}" stroke-width="1" opacity=".6" stroke-dasharray="2 2"/>`;
    out += `<rect x="${180 - H - 2}" y="${cfg.hemY - 15}" width="${2 * (H + 2)}" height="15" rx="3" fill="${shade(C, -0.12)}" stroke="${D}" stroke-width="1"/>`;
    out += `<path d="M ${180 - S + 4} 172 Q ${180 - W - 4} 205 ${180 - W - 4} 226 M ${180 + S - 4} 172 Q ${180 + W + 4} 205 ${180 + W + 4} 226" fill="none" stroke="${LL}" stroke-width="2" opacity=".4" stroke-linecap="round"/>`;
    out += `<path d="M 154 136 Q 148 158 146 176 M 206 136 Q 212 158 214 176" fill="none" stroke="${LL}" stroke-width="2" opacity=".45" stroke-linecap="round"/>`;
  } else {
    // 西装 / 风衣 / 大衣纽扣与口袋
    const by = shape === 'blazer' ? [214, 246] : shape === 'trench' ? [206, 246] : [206, 244, 282, 320];
    if (cfg.double) {
      for (const y of by) {
        out += `<circle cx="${180 - 15}" cy="${y}" r="3" fill="${LL}" stroke="${D}" stroke-width=".8"/><circle cx="${180 + 15}" cy="${y}" r="3" fill="${LL}" stroke="${D}" stroke-width=".8"/>`;
        out += `<circle cx="${180 - 17}" cy="${y - 2}" r="1.5" fill="${shade(C, -0.1)}" opacity=".6"/><circle cx="${180 + 13}" cy="${y - 2}" r="1.5" fill="${shade(C, -0.1)}" opacity=".6"/>`;
      }
    } else {
      for (const y of by) out += `<circle cx="${180 + 9}" cy="${y}" r="3" fill="${D}" opacity=".75"/><circle cx="${180 - 9}" cy="${y}" r="2.8" fill="${D}" opacity=".55"/>`;
    }
    if (shape !== 'blazer') {
      for (const side of [-1, 1]) {
        const px = 180 + side * (H + (cfg.hemHalf - H) * 0.55);
        out += `<path d="M ${px - 15} ${cfg.hemY - 76} h 30" stroke="${D}" stroke-width="2" opacity=".5" stroke-linecap="round"/><path d="M ${px - 15} ${cfg.hemY - 72} h 30" stroke="${D}" stroke-width="1" opacity=".3"/>`;
      }
    } else {
      for (const side of [-1, 1]) {
        const px = 180 + side * (W + 8);
        out += `<path d="M ${px - 8} 288 h 20" stroke="${D}" stroke-width="2.2" opacity=".45" stroke-linecap="round"/>`;
      }
    }
    if (shape === 'trench') {
      out += `<path d="M ${180 - W - 8} 225 Q 180 232 ${180 + W + 8} 225 L ${180 + W + 8} 238 Q 180 245 ${180 - W - 8} 238 Z" fill="${shade(C, -0.1)}" stroke="${D}" stroke-width="1.1"/>`;
      out += `<rect x="${180 - 11}" y="222" width="22" height="19" rx="3.5" fill="none" stroke="${LL}" stroke-width="3"/><rect x="${180 - 3}" y="228" width="6" height="7" rx="1.5" fill="${LL}" opacity=".5"/>`;
      out += `<path d="M ${180 - W - 9} 248 Q ${180 - W - 14} 282 ${180 - W - 15} 302 M ${180 + W + 9} 248 Q ${180 + W + 14} 282 ${180 + W + 15} 302" fill="none" stroke="${D}" stroke-width="1.2" opacity=".35"/>`;
    }
  }
  // 左胸/整体柔光
  out += `<path d="M ${180 - S + 16} 144 Q ${180 - W - 2} 186 ${180 - W - 2} 214" fill="none" stroke="${LL}" stroke-width="2" opacity=".28" stroke-linecap="round"/>`;
  return out;
}

/* ---------------- 下装 ---------------- */
function drawPants(item, geo) {
  const shape = item.shape || 'pants';
  const { H, W, S, legCxL, legCxR, ankleHalf, thighHalf } = geo;
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.22);
  const L = shade(C, 0.24);
  const isShorts = shape === 'shorts';
  const hemY = isShorts ? 366 : shape === 'trousers' ? 482 : shape === 'cargo' ? 480 : 480;
  const hemHalf = isShorts ? thighHalf + 5 : shape === 'trousers' ? ankleHalf + 13 : shape === 'cargo' ? ankleHalf + 9 : shape === 'jeans' ? ankleHalf + 7.5 : ankleHalf + 9;
  const crotchY = isShorts ? 310 : 312;
  const innerHem = hemHalf * 0.82;
  const body = `M ${180 - H - 3} 238 L ${180 + H + 3} 238 C ${180 + H + 7} 262 ${180 + H + 6} 286 ${legCxR + hemHalf + 2} 322 L ${legCxR + hemHalf} ${hemY} L ${legCxR - innerHem} ${hemY} L 181.5 ${crotchY} L 178.5 ${crotchY} L ${legCxL + innerHem} ${hemY} L ${legCxL - hemHalf} ${hemY} L ${legCxL - hemHalf - 2} 322 C ${180 - H - 6} 286 ${180 - H - 7} 262 ${180 - H - 3} 238 Z`;
  let out = `<path d="${body}" fill="${F}" stroke="${D}" stroke-width="1.25" stroke-linejoin="round"/>`;
  out += `<rect x="${180 - W - 5}" y="226" width="${2 * (W + 5)}" height="14" rx="3.2" fill="${F}" stroke="${D}" stroke-width="1.15"/>`;
  for (const x of [180 - W + 2, 180, 180 + W - 2]) out += `<rect x="${x - 1.2}" y="225.5" width="2.4" height="15" rx="1" fill="${D}" opacity=".35"/>`;
  out += `<circle cx="180" cy="233" r="2.4" fill="${shade(C, -0.3)}" stroke="${D}" stroke-width=".7"/>`;
  // 口袋与门襟
  out += `<path d="M 180 240 V 262 Q 184 268 180 278" fill="none" stroke="${D}" stroke-width="1.2" opacity=".55"/>`;
  out += `<path d="M ${180 - W - 1} 240 Q ${180 - W + 8} 250 ${180 - W + 18} 247 M ${180 + W + 1} 240 Q ${180 + W - 8} 250 ${180 + W - 18} 247" fill="none" stroke="${D}" stroke-width="1.2" opacity=".45"/>`;

  if (shape === 'jeans') {
    out += `<path d="M ${legCxL - hemHalf + 4} 330 L ${legCxL - hemHalf + 3} ${hemY - 5} M ${legCxR + hemHalf - 4} 330 L ${legCxR + hemHalf - 3} ${hemY - 5}" fill="none" stroke="${L}" stroke-width="1.2" opacity=".65" stroke-dasharray="2.5 2"/>`;
    out += `<path d="M ${legCxL - hemHalf + 6} 334 Q ${legCxL - 2} 380 ${legCxL - 4} ${hemY - 12} M ${legCxR + hemHalf - 6} 334 Q ${legCxR + 2} 380 ${legCxR + 4} ${hemY - 12}" fill="none" stroke="${shade(C, 0.4)}" stroke-width="2" opacity=".35" stroke-linecap="round"/>`;
    out += `<path d="M ${180 - H + 2} 268 Q ${legCxL - 3} 300 ${180 - H - 2} 254" fill="none" stroke="${D}" stroke-width="1" opacity=".35" stroke-dasharray="2 2"/>`;
    out += `<circle cx="${180 - W - 1}" cy="243" r="1.5" fill="${L}"/><circle cx="${180 + W + 1}" cy="243" r="1.5" fill="${L}"/>`;
    out += `<path d="M ${legCxL - hemHalf} ${hemY - 6} H ${legCxL + innerHem} M ${legCxR - innerHem} ${hemY - 6} H ${legCxR + hemHalf}" stroke="${D}" stroke-width="1" opacity=".4" stroke-dasharray="3 2"/>`;
  } else if (shape === 'trousers') {
    out += `<path d="M ${legCxL} 300 V ${hemY - 6} M ${legCxR} 300 V ${hemY - 6}" stroke="${L}" stroke-width="1.5" opacity=".6"/><path d="M ${legCxL + 2.5} 300 V ${hemY - 6} M ${legCxR - 2.5} 300 V ${hemY - 6}" stroke="${D}" stroke-width=".9" opacity=".35"/>`;
    out += `<path d="M ${180 - W - 2} 244 Q ${180 - W + 2} 262 ${180 - W + 6} 276 M ${180 + W + 2} 244 Q ${180 + W - 2} 262 ${180 + W - 6} 276" fill="none" stroke="${D}" stroke-width="1.2" opacity=".4"/>`;
    out += `<path d="M ${legCxL - hemHalf} ${hemY - 1} H ${legCxL + innerHem} M ${legCxR - innerHem} ${hemY - 1} H ${legCxR + hemHalf}" stroke="${D}" stroke-width="1.4" opacity=".4"/>`;
  } else if (shape === 'cargo') {
    for (const side of [-1, 1]) {
      const cx = side < 0 ? legCxL : legCxR;
      const px = cx + side * (hemHalf - 1) - 17 - side * 0;
      out += `<rect x="${px}" y="336" width="20" height="27" rx="3" fill="${shade(C, 0.08)}" stroke="${D}" stroke-width="1.1"/><path d="M ${px + 1} 343 H ${px + 19}" stroke="${D}" stroke-width="1.2" opacity=".55"/><circle cx="${px + 10}" cy="345" r="1.4" fill="${L}"/>`;
    }
    out += `<path d="M ${180 - W - 3} 266 Q ${legCxL - 8} 292 ${180 - W - 6} 250 M ${180 + W + 3} 266 Q ${legCxR + 8} 292 ${180 + W + 6} 250" fill="none" stroke="${D}" stroke-width="1.2" opacity=".35"/>`;
    out += `<path d="M ${legCxL - hemHalf} ${hemY - 4} H ${legCxL + innerHem} M ${legCxR - innerHem} ${hemY - 4} H ${legCxR + hemHalf}" stroke="${D}" stroke-width="1.6" opacity=".45"/>`;
  } else if (isShorts) {
    out += `<path d="M ${legCxL - hemHalf} ${hemY - 4} H ${legCxL + innerHem} M ${legCxR - innerHem} ${hemY - 4} H ${legCxR + hemHalf}" stroke="${D}" stroke-width="1.8" opacity=".45"/>`;
    out += `<path d="M ${180 - W - 2} 244 Q ${180 - W + 2} 256 ${180 - W + 6} 266 M ${180 + W + 2} 244 Q ${180 + W - 2} 256 ${180 + W - 6} 266" fill="none" stroke="${D}" stroke-width="1.2" opacity=".4"/>`;
  } else {
    // 运动裤抽绳与侧条
    out += `<path d="M 175 240 Q 173 252 170 260 M 185 240 Q 187 252 190 260" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round"/><circle cx="170" cy="261" r="1.8" fill="${L}"/><circle cx="190" cy="261" r="1.8" fill="${L}"/>`;
    out += `<path d="M ${180 - H - 1} 256 Q ${180 - H - 4} 272 ${legCxL - hemHalf + 2} 318 L ${legCxL - hemHalf + 1} ${hemY - 8} M ${180 + H + 1} 256 Q ${180 + H + 4} 272 ${legCxR + hemHalf - 2} 318 L ${legCxR + hemHalf - 1} ${hemY - 8}" fill="none" stroke="${L}" stroke-width="2.6" opacity=".55"/>`;
    out += `<path d="M ${legCxL - hemHalf} ${hemY - 6} H ${legCxL + innerHem} M ${legCxR - innerHem} ${hemY - 6} H ${legCxR + hemHalf}" stroke="${D}" stroke-width="1.4" opacity=".45"/>`;
  }
  return out;
}

function drawSkirt(item, geo) {
  const variant = item.variant || 'aline';
  const { W, H } = geo;
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.24);
  const L = shade(C, 0.3);
  const cfg = {
    pleated: { hemY: 358, hemHalf: 53 },
    aline: { hemY: 438, hemHalf: 68 },
    midi: { hemY: 424, hemHalf: 64 },
    satin: { hemY: 432, hemHalf: 60 }
  }[variant] || { hemY: 430, hemHalf: 64 };
  const top = W + 4;
  const body = `M ${180 - top} 228 L ${180 + top} 228 C ${180 + top + 16} 276 ${180 + cfg.hemHalf - 10} ${cfg.hemY - 64} ${180 + cfg.hemHalf} ${cfg.hemY - 10} Q 180 ${cfg.hemY + 7} ${180 - cfg.hemHalf} ${cfg.hemY - 10} C ${180 - cfg.hemHalf + 10} ${cfg.hemY - 64} ${180 - top - 16} 276 ${180 - top} 228 Z`;
  let out = `<path d="${body}" fill="${F}" stroke="${D}" stroke-width="1.25" stroke-linejoin="round"/>`;
  out += `<rect x="${180 - top - 1}" y="223" width="${2 * top + 2}" height="12" rx="3" fill="${F}" stroke="${D}" stroke-width="1.1"/>`;
  if (variant === 'pleated') {
    for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
      const x0 = 180 + k * (top / 3.4), x1 = 180 + k * (cfg.hemHalf / 3.1);
      out += `<path d="M ${x0} 236 L ${x1} ${cfg.hemY - 2}" stroke="${D}" stroke-width="1.5" opacity=".55"/><path d="M ${x0 + 2.5} 236 L ${x1 + 4} ${cfg.hemY - 3}" stroke="${L}" stroke-width="1.2" opacity=".35"/>`;
    }
  } else if (variant === 'satin') {
    out += `<path d="M ${180 - top + 8} 244 Q ${180 - cfg.hemHalf + 20} 330 ${180 - cfg.hemHalf + 16} ${cfg.hemY - 16}" fill="none" stroke="${L}" stroke-width="5" opacity=".42" stroke-linecap="round"/><path d="M ${180 + top - 16} 250 Q ${180 + cfg.hemHalf - 30} 330 ${180 + cfg.hemHalf - 22} ${cfg.hemY - 22}" fill="none" stroke="${L}" stroke-width="2" opacity=".38" stroke-linecap="round"/><path d="M 180 240 Q 174 330 176 ${cfg.hemY - 6}" fill="none" stroke="${D}" stroke-width="1.2" opacity=".28"/>`;
  } else {
    for (const k of [-2, -1, 1, 2]) {
      out += `<path d="M ${180 + k * (top / 3)} 238 Q ${180 + k * (cfg.hemHalf / 4.2)} ${(238 + cfg.hemY) / 2} ${180 + k * (cfg.hemHalf / 2.7)} ${cfg.hemY - 4}" fill="none" stroke="${D}" stroke-width="1.2" opacity=".26"/><path d="M ${180 + k * (top / 3) + 4} 242 Q ${180 + k * (cfg.hemHalf / 4.4) + 5} ${(238 + cfg.hemY) / 2 + 10} ${180 + k * (cfg.hemHalf / 2.7) + 5} ${cfg.hemY - 12}" fill="none" stroke="${L}" stroke-width="1.6" opacity=".3"/>`;
    }
  }
  out += `<path d="M ${180 - cfg.hemHalf + 1} ${cfg.hemY - 9} Q 180 ${cfg.hemY + 8} ${180 + cfg.hemHalf - 1} ${cfg.hemY - 9}" fill="none" stroke="${D}" stroke-width="1.2" opacity=".35"/>`;
  return out;
}

function drawDress(item, geo) {
  const shape = item.shape || 'shirtDress';
  const { S, W, H, sl, sr } = geo;
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.23);
  const L = shade(C, 0.3);
  const cfgMap = {
    shirtDress: { hemY: 420, hemHalf: 60, sleeve: 'long', nw: 17, nd: 9, loosen: 3 },
    knitDress: { hemY: 420, hemHalf: 50, sleeve: 'long', nw: 14, nd: 4, loosen: 0.8 },
    floralDress: { hemY: 438, hemHalf: 74, sleeve: 'puff', nw: 18, nd: 16, loosen: 2.4 },
    slipDress: { hemY: 444, hemHalf: 54, sleeve: 'none', nw: 18, nd: 18, loosen: 1 }
  };
  const cfg = cfgMap[shape] || cfgMap.shirtDress;
  const top = W + 4;
  let out = sleeves(geo, item, cfg.sleeve);
  // 裙摆
  const skirt = `M ${180 - top} 226 L ${180 + top} 226 C ${180 + top + 18} 280 ${180 + cfg.hemHalf - 10} ${cfg.hemY - 60} ${180 + cfg.hemHalf} ${cfg.hemY - 8} Q 180 ${cfg.hemY + 8} ${180 - cfg.hemHalf} ${cfg.hemY - 8} C ${180 - cfg.hemHalf + 10} ${cfg.hemY - 60} ${180 - top - 18} 280 ${180 - top} 226 Z`;
  out += `<path d="${skirt}" fill="${F}" stroke="${D}" stroke-width="1.25" stroke-linejoin="round"/>`;
  // 裙褶
  if (shape === 'knitDress') {
    out += `<path d="M ${180 - top + 5} 244 Q ${180 - H * 0.8} 330 ${180 - cfg.hemHalf + 9} ${cfg.hemY - 16}" fill="none" stroke="${L}" stroke-width="2" opacity=".3"/><path d="M ${180 + top - 8} 244 Q ${180 + H * 0.85} 330 ${180 + cfg.hemHalf - 12} ${cfg.hemY - 16}" fill="none" stroke="${D}" stroke-width="1.2" opacity=".3"/>`;
    out += `<path d="M ${180 - top} 228 Q 180 234 ${180 + top} 228" fill="none" stroke="${D}" stroke-width="1.4" opacity=".4"/>`;
  } else {
    for (const k of [-2, -1, 1, 2]) {
      out += `<path d="M ${180 + k * (top / 3)} 236 Q ${180 + k * (cfg.hemHalf / 4)} ${cfg.hemY - 90} ${180 + k * (cfg.hemHalf / 2.9)} ${cfg.hemY - 4}" fill="none" stroke="${D}" stroke-width="1.2" opacity=".25"/><path d="M ${180 + k * (top / 3) + 4} 240 Q ${180 + k * (cfg.hemHalf / 4.2) + 5} ${cfg.hemY - 90} ${180 + k * (cfg.hemHalf / 2.9) + 5} ${cfg.hemY - 12}" fill="none" stroke="${L}" stroke-width="1.5" opacity=".28"/>`;
    }
    out += `<path d="M ${180 - cfg.hemHalf + 1} ${cfg.hemY - 7} Q 180 ${cfg.hemY + 9} ${180 + cfg.hemHalf - 1} ${cfg.hemY - 7}" fill="none" stroke="${D}" stroke-width="1.2" opacity=".35"/>`;
  }
  if (shape === 'floralDress') {
    // 荷叶边下摆
    for (let i = 0; i < 7; i++) {
      const x0 = 180 - cfg.hemHalf + 8 + i * ((2 * cfg.hemHalf - 16) / 7);
      const x1 = x0 + (2 * cfg.hemHalf - 16) / 7;
      out += `<path d="M ${x0} ${cfg.hemY - 2} Q ${(x0 + x1) / 2} ${cfg.hemY + 11} ${x1} ${cfg.hemY - 2}" fill="none" stroke="${L}" stroke-width="2.4" opacity=".55"/>`;
    }
  }
  // 上身
  if (shape === 'slipDress') {
    const bodice = `M 151 139 L 166 134 L 180 158 L 194 134 L 209 139 Q ${180 + W + 3} 176 ${180 + W + 2} 230 L ${180 - W - 2} 230 Q ${180 - W - 3} 176 151 139 Z`;
    out += `<path d="M 161 138 Q 168 131 ${sl + 10} 127" fill="none" stroke="${F}" stroke-width="4.4" stroke-linecap="round"/><path d="M 199 138 Q 192 131 ${sr - 10} 127" fill="none" stroke="${F}" stroke-width="4.4" stroke-linecap="round"/>`;
    out += `<path d="${bodice}" fill="${F}" stroke="${D}" stroke-width="1.2" stroke-linejoin="round"/>`;
    out += `<path d="M 153 141 Q 180 150 207 141" fill="none" stroke="${L}" stroke-width="1.8" opacity=".6"/><path d="M 164 172 Q 160 202 166 224 M 196 172 Q 200 202 194 224" fill="none" stroke="${D}" stroke-width="1.3" opacity=".28"/><path d="M 150 230 Q 180 236 210 230" fill="none" stroke="${L}" stroke-width="2" opacity=".4"/>`;
    return out;
  }
  out += `<path d="${topBodyPath(geo, { hemY: 244, nw: cfg.nw, nd: cfg.nd, loosen: cfg.loosen, hemFlare: 0 })}" fill="${F}" stroke="${D}" stroke-width="1.2" stroke-linejoin="round"/>`;
  out += `<path d="M ${180 - W - 3} 229 Q 180 235 ${180 + W + 3} 229" fill="none" stroke="${D}" stroke-width="1.8" opacity=".5"/>`;

  if (shape === 'shirtDress') {
    out += `<path d="M 163 121 L 180 135 L 172 146 L 160 131 Z" fill="${shade(C, 0.16)}" stroke="${D}" stroke-width="1"/><path d="M 197 121 L 180 135 L 188 146 L 200 131 Z" fill="${shade(C, 0.16)}" stroke="${D}" stroke-width="1"/>`;
    out += `<path d="M 180 135 V 244" stroke="${D}" stroke-width="1.4" opacity=".55"/>${[148, 170, 192, 214, 236].map((y) => `<circle cx="180" cy="${y}" r="2" fill="${shade(C, 0.25)}" stroke="${D}" stroke-width=".7"/>`).join('')}`;
    out += `<path d="M ${180 - W - 5} 225 Q 180 232 ${180 + W + 5} 225 L ${180 + W + 5} 237 Q 180 244 ${180 - W - 5} 237 Z" fill="${shade(C, -0.12)}" stroke="${D}" stroke-width="1"/><rect x="${180 - 10}" y="222" width="20" height="18" rx="3.5" fill="none" stroke="${L}" stroke-width="2.8"/><rect x="${180 - 3}" y="227.5" width="6" height="7" rx="1.5" fill="${L}" opacity=".55"/>`;
  } else if (shape === 'knitDress') {
    out += `<path d="M ${180 - cfg.nw - 1.5} 121 Q 180 128 ${180 + cfg.nw + 1.5} 121" fill="none" stroke="${D}" stroke-width="3.6" opacity=".5"/>`;
    out += `<path d="M ${180 - W - 3} ${cfg.hemY - 8} Q 180 ${cfg.hemY - 1} ${180 + W + 3} ${cfg.hemY - 8}" fill="none" stroke="${D}" stroke-width="1.5" opacity=".45"/>`;
  } else if (shape === 'floralDress') {
    out += `<path d="M 180 132 L 167 122 L 169 138 Z" fill="${shade(C, 0.2)}" stroke="${D}" stroke-width="1"/><path d="M 180 132 L 193 122 L 191 138 Z" fill="${shade(C, 0.2)}" stroke="${D}" stroke-width="1"/><circle cx="180" cy="132" r="3" fill="${D}" opacity=".5"/>`;
    // 腰间小蝴蝶结
    out += `<path d="M 178 232 L 166 225 L 168 238 Z M 182 232 L 194 225 L 192 238 Z" fill="${shade(C, 0.25)}" stroke="${D}" stroke-width=".9"/><circle cx="180" cy="232" r="3" fill="${D}" opacity=".55"/>`;
  }
  return out;
}

/* ---------------- 鞋袜 ---------------- */
function drawSocks(item, geo) {
  const { legCxL, legCxR, ankleHalf } = geo;
  const F = itemFill(item);
  const D = shade(item.colorHex, -0.25);
  let out = '';
  for (const cx of [legCxL, legCxR]) {
    const half = ankleHalf + 3.2;
    out += `<rect x="${cx - half}" y="448" width="${2 * half}" height="37" rx="4.5" fill="${F}" stroke="${D}" stroke-width="1"/>`;
    out += `<path d="M ${cx - half + 2} 454 H ${cx + half - 2} M ${cx - half + 2} 459 H ${cx + half - 2}" stroke="${D}" stroke-width="1.1" opacity=".4"/>`;
  }
  return out;
}

function drawShoes(item, geo) {
  const shape = item.shape || 'sneakers';
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.3);
  const L = shade(C, 0.35);
  const acc = item.accent || '#F7F3EA';
  const { legCxL, legCxR, S } = geo;
  let out = '';
  for (const [cx, sgn] of [[legCxL, -1], [legCxR, 1]]) {
    const x = cx;
    let el = '';
    if (shape === 'sneakers') {
      el = `<path d="M ${x - 16} 497 L ${x - 15} 476 Q ${x - 14} 469 ${x - 7} 470 L ${x + 8} 470 Q ${x + 14} 474 ${x + 15} 497 Z" fill="${F}" stroke="${D}" stroke-width="1.1"/><rect x="${x - 16.5}" y="493" width="33" height="10.5" rx="5" fill="${acc}" stroke="${D}" stroke-width="1"/><path d="M ${x - 15} 498 H ${x + 15}" stroke="${D}" stroke-width="1" opacity=".35"/><path d="M ${x - 8} 475 H ${x + 8} M ${x - 8} 480 H ${x + 8}" stroke="${acc}" stroke-width="1.8" opacity=".9" stroke-linecap="round"/><path d="M ${x - 9} 487 Q ${x} 481 ${x + 9} 487" fill="none" stroke="${D}" stroke-width="1.1" opacity=".55"/><path d="M ${x - 7} 470 Q ${x} 465 ${x + 7} 470" fill="none" stroke="${L}" stroke-width="2.2" opacity=".6"/>`;
    } else if (shape === 'boots') {
      el = `<path d="M ${x - 12.5} 448 L ${x + 12.5} 448 L ${x + 13.5} 490 Q ${x} 499 ${x - 14} 490 Z" fill="${F}" stroke="${D}" stroke-width="1.15"/><rect x="${x - 13.5}" y="443" width="27" height="8" rx="3.5" fill="${L}" stroke="${D}" stroke-width="1"/><path d="M ${x - 14} 488 Q ${x - 15} 496 ${x - 12} 500 Q ${x} 507 ${x + 13} 500 Q ${x + 16} 495 ${x + 15} 488 Z" fill="${F}" stroke="${D}" stroke-width="1.1"/><rect x="${x - 15.5}" y="497" width="31" height="9" rx="4" fill="${D}" opacity=".85"/><path d="M ${x - 12} 462 H ${x + 12} M ${x - 12} 472 H ${x + 12}" stroke="${D}" stroke-width="1.1" opacity=".4"/><path d="M ${x + 5} 454 Q ${x + 8} 474 ${x + 6} 492" fill="none" stroke="${L}" stroke-width="1.8" opacity=".45"/>`;
    } else if (shape === 'loafers') {
      el = `<path d="M ${x - 15} 496 L ${x - 14} 480 Q ${x - 10} 474 ${x - 3} 475 L ${x + 8} 478 Q ${x + 15} 485 ${x + 16} 496 Z" fill="${F}" stroke="${D}" stroke-width="1.1"/><path d="M ${x - 12} 483 Q ${x} 488 ${x + 13} 484" fill="none" stroke="${D}" stroke-width="2.2"/><rect x="${x - 5}" y="483" width="10" height="5.5" rx="2" fill="${L}" stroke="${D}" stroke-width=".8"/><rect x="${x - 16}" y="494" width="33" height="7" rx="3.2" fill="${D}" opacity=".9"/><path d="M ${x - 5} 476 Q ${x} 472 ${x + 5} 476" fill="none" stroke="${L}" stroke-width="1.6" opacity=".55"/><path d="M ${x + 3} 487 Q ${x + 9} 488 ${x + 12} 492" fill="none" stroke="${L}" stroke-width="1.4" opacity=".45"/>`;
    } else if (shape === 'heels') {
      el = `<path d="M ${x - 12} 486 Q ${x - 8} 479 ${x + 1} 484 Q ${x + 9} 489 ${x + 14} 497 Q ${x + 16} 502 ${x + 12} 505 L ${x - 8} 505 Q ${x - 13} 501 ${x - 12} 486 Z" fill="${F}" stroke="${D}" stroke-width="1.1"/><path d="M ${x - 8} 503 L ${x - 6} 512" stroke="${D}" stroke-width="3.6" stroke-linecap="round"/><path d="M ${x - 8} 502 H ${x + 10}" stroke="${D}" stroke-width="1.5"/><path d="M ${x - 7} 485 Q ${x + 1} 489 ${x + 8} 498" fill="none" stroke="${L}" stroke-width="1.5" opacity=".55"/><path d="M ${x - 12} 486 Q ${x - 10} 496 ${x - 8} 501" fill="none" stroke="${D}" stroke-width="1.2" opacity=".4"/>`;
    } else if (shape === 'sandals') {
      el = `<path d="M ${x - 12} 490 Q ${x - 10} 479 ${x - 1} 480 L ${x + 8} 484 Q ${x + 14} 490 ${x + 15} 497 L ${x - 11} 497 Z" fill="${geo.skin}"/><path d="M ${x - 11} 488 Q ${x} 490 ${x + 14} 495 M ${x - 8} 481 Q ${x} 487 ${x + 9} 491" fill="none" stroke="${F}" stroke-width="4" stroke-linecap="round"/><path d="M ${x - 1} 480 Q ${x + 2} 490 ${x + 3} 497" fill="none" stroke="${F}" stroke-width="3" stroke-linecap="round"/><rect x="${x - 16}" y="495" width="33" height="8" rx="4" fill="${D}" opacity=".9"/>`;
    } else {
      // flats 平底鞋
      el = `<path d="M ${x - 15} 497 Q ${x - 15} 481 ${x - 5} 479 Q ${x + 7} 479 ${x + 15} 497 Z" fill="${F}" stroke="${D}" stroke-width="1.1"/><path d="M ${x - 7} 486 L ${x - 1} 483 L ${x - 1} 489 Z M ${x + 5} 486 L ${x - 1} 483 L ${x - 1} 489 Z" fill="${L}" stroke="${D}" stroke-width=".7"/><circle cx="${x - 1}" cy="486" r="1.8" fill="${D}"/>${item.variant === 'mary' ? '' : ''}<path d="M ${x - 14} 494 H ${x + 15}" stroke="${D}" stroke-width="1.2" opacity=".45"/>`;
      if (item.name.includes('玛丽珍')) {
        el += `<path d="M ${x - 13} 484 Q ${x} 481 ${x + 13} 486" fill="none" stroke="${D}" stroke-width="2.2" opacity=".75"/><circle cx="${x + 10}" cy="486" r="1.8" fill="${L}"/>`;
      }
    }
    out += `<g transform="rotate(${sgn * 4} ${x} 500)">${el}</g>`;
  }
  return out;
}

/* ---------------- 配饰 ---------------- */
function drawHat(item, geo) {
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.25);
  const L = shade(C, 0.3);
  const shape = item.shape;
  if (shape === 'bucket') {
    return `<ellipse cx="180" cy="67" rx="43" ry="11" fill="${L}" stroke="${D}" stroke-width="1.2"/><path d="M 155 65 Q 156 34 180 30 Q 204 34 205 65 Q 180 73 155 65 Z" fill="${F}" stroke="${D}" stroke-width="1.2"/><path d="M 157 55 Q 180 63 203 55" fill="none" stroke="${shade(C, -0.2)}" stroke-width="4" opacity=".65"/><path d="M 156 67 Q 180 76 204 67" fill="none" stroke="${D}" stroke-width="1" opacity=".4"/>`;
  }
  if (shape === 'cap') {
    return `<path d="M 153 62 Q 154 33 180 31 Q 206 33 207 62 Q 180 67 153 62 Z" fill="${F}" stroke="${D}" stroke-width="1.2"/><path d="M 198 54 Q 224 53 236 64 Q 233 71 218 68 L 200 63 Z" fill="${shade(C, -0.12)}" stroke="${D}" stroke-width="1.1"/><circle cx="180" cy="30" r="3.4" fill="${L}" stroke="${D}" stroke-width="1"/><path d="M 180 33 V 62" stroke="${D}" stroke-width="1.1" opacity=".45"/><path d="M 166 42 Q 180 38 194 42" fill="none" stroke="${L}" stroke-width="1.8" opacity=".45" stroke-linecap="round"/>`;
  }
  if (shape === 'beret') {
    return `<g transform="rotate(-10 180 52)"><ellipse cx="176" cy="48" rx="36" ry="19" fill="${F}" stroke="${D}" stroke-width="1.2"/><path d="M 151 61 Q 178 72 207 58 Q 202 70 178 72 Q 158 72 151 61 Z" fill="${shade(C, -0.14)}" stroke="${D}" stroke-width="1"/><path d="M 176 29 V 23" stroke="${D}" stroke-width="2" stroke-linecap="round"/><path d="M 156 44 Q 176 34 198 42" fill="none" stroke="${L}" stroke-width="1.8" opacity=".45"/></g>`;
  }
  if (shape === 'beanie') {
    return `<path d="M 151 66 Q 152 30 180 28 Q 208 30 209 66 Z" fill="${F}" stroke="${D}" stroke-width="1.2"/><rect x="147" y="57" width="66" height="16" rx="7" fill="${L}" stroke="${D}" stroke-width="1.1"/><path d="M 158 59 V 71 M 167 59 V 71 M 176 59 V 71 M 185 59 V 71 M 194 59 V 71 M 203 59 V 71" stroke="${D}" stroke-width="1" opacity=".45"/><path d="M 164 42 Q 166 52 166 58 M 172 35 Q 173 48 173 58 M 180 33 V 58 M 188 35 Q 187 48 187 58 M 196 42 Q 194 52 194 58" fill="none" stroke="${D}" stroke-width="1" opacity=".3"/><circle cx="180" cy="24" r="7" fill="${L}" stroke="${D}" stroke-width="1.1"/>`;
  }
  if (shape === 'sunhat') {
    return `<ellipse cx="180" cy="65" rx="50" ry="12.5" fill="${F}" stroke="${D}" stroke-width="1.2"/><path d="M 156 64 Q 157 34 180 31 Q 203 34 204 64 Q 180 74 156 64 Z" fill="${F}" stroke="${D}" stroke-width="1.1"/><path d="M 156 54 Q 180 63 204 54" fill="none" stroke="${D}" stroke-width="5" opacity=".65"/><path d="M 202 55 Q 212 52 218 60" fill="none" stroke="${D}" stroke-width="2" opacity=".6"/><path d="M 160 68 Q 180 77 200 68" fill="none" stroke="${D}" stroke-width="1" opacity=".35"/><path d="M 168 34 Q 180 29 192 34" fill="none" stroke="${L}" stroke-width="1.6" opacity=".45"/>`;
  }
  return '';
}

function drawScarf(item) {
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.26);
  const L = shade(C, 0.3);
  return `<path d="M 160 115 Q 180 124 200 115 L 205 131 Q 180 143 155 131 Z" fill="${F}" stroke="${D}" stroke-width="1.15"/><path d="M 168 132 L 186 134 L 181 198 L 161 190 Z" fill="${F}" stroke="${D}" stroke-width="1.15"/><path d="M 173 136 Q 176 166 171 192 M 181 137 Q 182 164 178 194" fill="none" stroke="${D}" stroke-width="1.1" opacity=".4"/><path d="M 162 190 L 160 200 M 167 192 L 166 202 M 172 194 L 172 204 M 177 196 L 178 204 M 181 198 L 183 205" stroke="${D}" stroke-width="1.3" opacity=".55" stroke-linecap="round"/><path d="M 158 119 Q 180 130 202 119" fill="none" stroke="${L}" stroke-width="1.7" opacity=".45"/>`;
}

function drawGlasses(item, geo) {
  const C = item.colorHex;
  const D = shade(C, -0.22);
  const variant = item.variant || 'square';
  const frame = D;
  const lensFill = 'rgba(255,255,255,.18)';
  let out = '';
  if (variant === 'round') {
    out = `<circle cx="172" cy="75.5" r="10.2" fill="${lensFill}" stroke="${frame}" stroke-width="2.2"/><circle cx="188" cy="75.5" r="10.2" fill="${lensFill}" stroke="${frame}" stroke-width="2.2"/>`;
  } else if (variant === 'cat') {
    out = `<path d="M 160.5 70 Q 172 65 182.5 72 L 181.5 80 Q 174 86 165 82 Q 160 78 160.5 70 Z" fill="${lensFill}" stroke="${frame}" stroke-width="2.2"/><path d="M 199.5 70 Q 188 65 177.5 72 L 178.5 80 Q 186 86 195 82 Q 200 78 199.5 70 Z" fill="${lensFill}" stroke="${frame}" stroke-width="2.2"/><path d="M 160 70 L 155 66 M 200 70 L 205 66" stroke="${frame}" stroke-width="2" stroke-linecap="round"/>`;
  } else {
    out = `<rect x="160.5" y="68" width="22.5" height="15.5" rx="4.5" fill="${lensFill}" stroke="${frame}" stroke-width="2.2"/><rect x="177" y="68" width="22.5" height="15.5" rx="4.5" fill="${lensFill}" stroke="${frame}" stroke-width="2.2"/>`;
  }
  out += `<path d="M 182 73.5 Q 180 71.6 177.5 73.5" fill="none" stroke="${frame}" stroke-width="2" stroke-linecap="round"/><path d="M 160 74 Q 157 73 155 75 M 200 74 Q 203 73 205 75" fill="none" stroke="${frame}" stroke-width="1.8" stroke-linecap="round"/>`;
  if (item.variant === 'cat' || /墨镜/.test(item.name)) {
    // 墨镜加深镜片
    out = out.replaceAll(lensFill, 'rgba(40,30,24,.62)');
  }
  return out;
}

function drawJewelry(item, geo) {
  const C = item.colorHex;
  const D = shade(C, -0.3);
  const L = shade(C, 0.35);
  const isPearl = item.variant === 'pearl';
  if (item.shape === 'earrings') {
    let out = '';
    for (const sgn of [-1, 1]) {
      const ex = 180 + sgn * 25.5;
      if (isPearl) {
        out += `<circle cx="${ex}" cy="86" r="2.6" fill="${C}" stroke="${D}" stroke-width=".7"/><ellipse cx="${ex}" cy="93.5" rx="3.8" ry="4.6" fill="#F6EFE5" stroke="${D}" stroke-width=".7"/><circle cx="${ex - 1.2}" cy="92" r="1.2" fill="#FFFFFF" opacity=".85"/>`;
      } else {
        out += `<circle cx="${ex}" cy="86" r="1.8" fill="${C}"/><circle cx="${ex}" cy="94" r="6.6" fill="none" stroke="${C}" stroke-width="2.4"/><path d="M ${ex - 4} 89 Q ${ex - 6} 93 ${ex - 3} 98" fill="none" stroke="${L}" stroke-width="1.2" opacity=".7"/>`;
      }
    }
    return out;
  }
  if (item.shape === 'necklace') {
    if (isPearl) {
      const pts = [[168, 118], [170.5, 122.5], [174, 126], [178, 128], [182, 128], [186, 126], [189.5, 122.5], [192, 118]];
      return pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#F6EFE5" stroke="${D}" stroke-width=".65"/><circle cx="${x - .8}" cy="${y - .8}" r=".8" fill="#fff"/>`).join('') + `<ellipse cx="180" cy="133.5" rx="3.8" ry="4.6" fill="#F6EFE5" stroke="${D}" stroke-width=".7"/><circle cx="178.8" cy="132" r="1.1" fill="#fff" opacity=".85"/>`;
    }
    if (item.variant === 'pendant') {
      return `<path d="M 166 118 Q 172 130 180 133 Q 188 130 194 118" fill="none" stroke="${C}" stroke-width="1.9" stroke-linecap="round"/><path d="M 180 133 L 185 140 L 180 148 L 175 140 Z" fill="${L}" stroke="${D}" stroke-width=".8"/><path d="M 180 134 L 182.5 140 L 180 145 L 177.5 140 Z" fill="${C}" opacity=".55"/>`;
    }
    return `<path d="M 166 118 Q 172 130 180 133 Q 188 130 194 118" fill="none" stroke="${C}" stroke-width="1.8" stroke-linecap="round"/><circle cx="180" cy="135" r="3.6" fill="${L}" stroke="${D}" stroke-width=".7"/><circle cx="180" cy="135" r="1.3" fill="${C}"/>`;
  }
  return '';
}

function drawWatch(item, geo) {
  const { S } = geo;
  const wx = 180 - (S + 15);
  const C = item.colorHex;
  const D = shade(C, -0.3);
  const face = item.accent || '#F2EEE6';
  return `<g transform="rotate(9 ${wx} 314)"><rect x="${wx - 7.5}" y="308" width="15" height="12" rx="3.5" fill="${C}" stroke="${D}" stroke-width=".9"/><circle cx="${wx}" cy="314" r="5.8" fill="${face}" stroke="${D}" stroke-width="1.4"/><path d="M ${wx} 314 V 310.4 M ${wx} 314 L ${wx + 2.6} 315.4" stroke="${D}" stroke-width="1.2" stroke-linecap="round"/><circle cx="${wx}" cy="314" r=".9" fill="${D}"/></g>`;
}

function drawBelt(item, geo) {
  const { W, H } = geo;
  const C = item.colorHex;
  const D = shade(C, -0.28);
  const buckle = item.accent || '#C9A86A';
  const x = 180 - W - 9, w = 2 * (W + 9);
  return `<rect x="${x}" y="224.5" width="${w}" height="11" rx="3" fill="${C}" stroke="${D}" stroke-width="1"/><rect x="${180 - 9}" y="222" width="18" height="15.5" rx="3.2" fill="${buckle}" stroke="${shade(buckle, -0.3)}" stroke-width="1"/><rect x="${180 - 4.2}" y="226" width="8.4" height="7.5" rx="1.6" fill="none" stroke="${shade(buckle, -0.35)}" stroke-width="1.3"/><path d="M ${180 + 2} 230 H ${180 + 9.5}" stroke="${shade(buckle, -0.3)}" stroke-width="1.4" stroke-linecap="round"/><circle cx="${180 + W - 3}" cy="230" r="1.3" fill="${shade(C, -0.35)}"/><circle cx="${180 + W + 5}" cy="230" r="1.3" fill="${shade(C, -0.35)}"/>`;
}

function drawHairAcc(item, geo) {
  const C = item.colorHex;
  const D = shade(C, -0.25);
  const L = shade(C, 0.3);
  const x = 209, y = 55;
  if (item.variant === 'scrunchie') {
    // 发圈套在侧边发束 / 丸子头旁
    return `<g transform="rotate(18 211 54)"><ellipse cx="211" cy="54" rx="9" ry="7" fill="${C}" stroke="${D}" stroke-width="1"/><ellipse cx="211" cy="54" rx="5.5" ry="3.8" fill="none" stroke="${D}" stroke-width="1.2" opacity=".5"/><ellipse cx="211" cy="54" rx="10.8" ry="8.8" fill="none" stroke="${C}" stroke-width="2.6" opacity=".75" stroke-dasharray="4 4"/></g>`;
  }
  if (item.variant === 'bow') {
    return `<g transform="rotate(16 211 54)"><path d="M 211 54 L 198 43 Q 193 54 198 65 Z" fill="${C}" stroke="${D}" stroke-width="1"/><path d="M 211 54 L 224 43 Q 229 54 224 65 Z" fill="${C}" stroke="${D}" stroke-width="1"/><path d="M 211 56 L 204 72 L 210 69 L 212 60 Z M 211 56 L 218 72 L 212 69 L 210 60 Z" fill="${shade(C, -0.1)}" stroke="${D}" stroke-width=".8"/><circle cx="211" cy="54" r="4" fill="${L}" stroke="${D}" stroke-width=".9"/></g>`;
  }
  return `<g transform="rotate(24 211 54)"><rect x="201" y="48" width="22" height="9" rx="4.5" fill="${C}" stroke="${D}" stroke-width="1"/><path d="M 205 50.5 Q 212 52 219 50.5 M 205 55.5 Q 212 54 219 55.5" fill="none" stroke="${L}" stroke-width="1.2" opacity=".55"/><circle cx="222" cy="52.5" r="2.4" fill="${L}" stroke="${D}" stroke-width=".8"/></g>`;
}

function drawMask(item) {
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.25);
  return `<path d="M 160 80 Q 180 75.5 200 80 L 197 96 Q 180 103 163 96 Z" fill="${F}" stroke="${D}" stroke-width="1.1"/><path d="M 163 85 Q 180 81 197 85 M 164 91 Q 180 88 196 91 M 166 96 Q 180 99 194 96" fill="none" stroke="${D}" stroke-width="1.05" opacity=".42"/><path d="M 160 81 Q 154 79 154 84 Q 154 88 158 89 M 200 80 Q 206 78 206 83 Q 206 87 202 88" fill="none" stroke="${D}" stroke-width="1.5" opacity=".55"/>`;
}

function drawBag(item, geo) {
  const { S, H, hr } = geo;
  const shape = item.shape || 'tote';
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.28);
  const L = shade(C, 0.3);
  const acc = item.accent || '#C9A86A';
  if (shape === 'crossbody') {
    const bx = 180 - H - 42, by = 292, bw = 36, bh = 42;
    const strap = `<path d="M ${180 + S - 8} 134 Q ${180 + 20} 232 ${bx + bw} 306" fill="none" stroke="${shade(C, -0.12)}" stroke-width="4.6" stroke-linecap="round"/><path d="M ${180 + S - 10} 134 Q ${180 + 18} 228 ${bx + bw - 3} 302" fill="none" stroke="${L}" stroke-width="1.1" opacity=".35"/>`;
    return strap + `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="10" fill="${F}" stroke="${D}" stroke-width="1.2"/><path d="M ${bx + 1} ${by + 10} Q ${bx + bw / 2} ${by + 22} ${bx + bw - 1} ${by + 10} L ${bx + bw - 1} ${by + 5} Q ${bx + bw / 2} ${by - 2} ${bx + 1} ${by + 5} Z" fill="${shade(C, 0.12)}" stroke="${D}" stroke-width="1.1"/><rect x="${bx + bw / 2 - 4.5}" y="${by + 12}" width="9" height="10" rx="2.4" fill="${shade(C, -0.18)}" stroke="${D}" stroke-width=".8"/><circle cx="${bx + bw / 2}" cy="${by + 17}" r="1.8" fill="${acc}"/><path d="M ${bx + 7} ${by + 32} Q ${bx + 8} ${by + 37} ${bx + 13} ${by + 39}" fill="none" stroke="${L}" stroke-width="1.4" opacity=".4" stroke-linecap="round"/>`;
  }
  if (shape === 'clutch') {
    const bx = 180 + S + 10, by = 326;
    return `<g transform="rotate(-10 ${bx + 20} ${by})"><rect x="${bx}" y="${by}" width="42" height="24" rx="6" fill="${F}" stroke="${D}" stroke-width="1.2"/><path d="M ${bx + 2} ${by + 4} L ${bx + 21} ${by + 14} L ${bx + 40} ${by + 4}" fill="none" stroke="${D}" stroke-width="1.1" opacity=".6"/><path d="M ${bx + 5} ${by + 3} L ${bx + 21} ${by + 11} L ${bx + 37} ${by + 3}" fill="none" stroke="${L}" stroke-width="1.1" opacity=".5"/><circle cx="${bx + 21}" cy="${by + 14}" r="3.2" fill="${acc}" stroke="${D}" stroke-width=".8"/></g>`;
  }
  const bx = 180 + S + 20;
  if (shape === 'shoulder') {
    return `<path d="M ${180 + S - 8} 134 Q ${bx + 2} 202 ${bx + 8} 278" fill="none" stroke="${shade(C, -0.16)}" stroke-width="5" stroke-linecap="round"/><path d="M ${bx - 1} 280 Q ${bx + 22} 268 ${bx + 45} 280 L ${bx + 43} 318 Q ${bx + 22} 328 ${bx + 1} 318 Z" fill="${F}" stroke="${D}" stroke-width="1.25"/><path d="M ${bx} 289 Q ${bx + 22} 300 ${bx + 44} 289" fill="none" stroke="${D}" stroke-width="1.2" opacity=".55"/><circle cx="${bx + 22}" cy="293" r="3.4" fill="${acc}" stroke="${D}" stroke-width=".7"/><path d="M ${bx + 7} 298 Q ${bx + 7} 308 ${bx + 12} 315" fill="none" stroke="${L}" stroke-width="1.7" opacity=".4" stroke-linecap="round"/>`;
  }
  // tote 托特包
  return `<path d="M ${180 + S - 8} 134 Q ${bx - 12} 204 ${bx + 11} 288 M ${180 + S - 12} 134 Q ${bx + 4} 206 ${bx + 36} 288" fill="none" stroke="${shade(C, -0.16)}" stroke-width="4.8" stroke-linecap="round"/><rect x="${bx}" y="284" width="48" height="66" rx="8" fill="${F}" stroke="${D}" stroke-width="1.25"/><path d="M ${bx + 2} 293 H ${bx + 46}" stroke="${D}" stroke-width="1.4" opacity=".45"/><path d="M ${bx + 7} 302 Q ${bx + 5} 320 ${bx + 7} 340" fill="none" stroke="${L}" stroke-width="1.8" opacity=".35" stroke-linecap="round"/><rect x="${bx + 29}" y="306" width="13" height="15" rx="2.4" fill="${shade(C, 0.15)}" stroke="${D}" stroke-width=".8" opacity=".85"/><path d="M ${bx + 2} 343 Q ${bx + 24} 348 ${bx + 46} 343" fill="none" stroke="${D}" stroke-width="1.1" opacity=".3"/>`;
}

function drawUmbrella(item, geo) {
  const { S } = geo;
  const hx = 180 + S + 15;
  const F = itemFill(item);
  const C = item.colorHex;
  const D = shade(C, -0.28);
  const L = shade(C, 0.3);
  return `<path d="M ${hx - 2} 310 Q ${hx - 9} 316 ${hx - 1} 322 Q ${hx + 6} 324 ${hx + 3} 330" fill="none" stroke="${D}" stroke-width="3.2" stroke-linecap="round"/><path d="M ${hx + 1} 326 L ${hx + 22} 478" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/><path d="M ${hx + 1} 328 L ${hx + 7} 334 L ${hx + 30} 466 L ${hx + 27} 482 L ${hx + 19} 466 L ${hx + 1} 354 Z" fill="${F}" stroke="${D}" stroke-width="1.1" stroke-linejoin="round"/><path d="M ${hx + 7} 362 L ${hx + 16} 370 L ${hx + 23} 364 L ${hx + 15} 358 Z" fill="${L}" stroke="${D}" stroke-width=".8" opacity=".9"/><path d="M ${hx + 10} 372 L ${hx + 20} 430" stroke="${L}" stroke-width="1.3" opacity=".45"/><circle cx="${hx + 27}" cy="481" r="2.4" fill="${L}" stroke="${D}" stroke-width=".7"/>`;
}

/* ============================================================
   组装
   ============================================================ */
export function modelSVG(model, items = [], opts = {}) {
  if (opts.mode === 'flat') return ''; // 平铺图由 art.js 统一调度
  const geo = computeGeo(model);
  const by = {};
  for (const it of items) {
    if (!it) continue;
    const slot = SLOT_BY_CAT[it.cat];
    if (!slot) continue;
    if (!by[slot]) by[slot] = it;
  }
  const hasDress = !!by.dress;
  const selected = Object.values(by);
  const defs = patternDefsFor(selected);
  const S = geo.S, H = geo.H, hr = geo.hr, W = geo.W;
  const figure = [];
  figure.push(headBack(geo));
  figure.push(bodyBase(geo));
  figure.push(headFront(geo));
  if (by.socks) figure.push(drawSocks(by.socks, geo));
  if (by.shoes) figure.push(drawShoes(by.shoes, geo));
  if (hasDress) figure.push(drawDress(by.dress, geo));
  else {
    if (by.bottom) figure.push(by.bottom.cat === 'skirt' ? drawSkirt(by.bottom, geo) : drawPants(by.bottom, geo));
    if (by.top) figure.push(drawTop(by.top, geo));
  }
  if (by.belt) figure.push(drawBelt(by.belt, geo));
  if (by.outer) figure.push(drawOuter(by.outer, geo));
  if (by.bag) figure.push(drawBag(by.bag, geo));
  if (by.scarf) figure.push(drawScarf(by.scarf));
  if (by.jewelry && !by.scarf) figure.push(drawJewelry(by.jewelry, geo));
  if (by.watch) figure.push(drawWatch(by.watch, geo));
  if (by.glasses) figure.push(drawGlasses(by.glasses, geo));
  if (by.mask) figure.push(drawMask(by.mask));
  if (by.hair) figure.push(drawHairAcc(by.hair, geo));
  if (by.hat) figure.push(drawHat(by.hat, geo));
  if (by.umbrella) figure.push(drawUmbrella(by.umbrella, geo));

  const inner = `<g transform="translate(180 520) scale(1 ${geo.sy}) translate(-180 -520)">${figure.join('')}</g>`;
  const cls = opts.className ? ` class="${opts.className}"` : '';
  return `<svg${cls} viewBox="0 0 360 560" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${opts.label || '图层试穿效果'}">
    <defs>
      <linearGradient id="studioBg" x1="0" y1="0" x2="0.25" y2="1">
        <stop offset="0" stop-color="#F2E9DE"/><stop offset="0.62" stop-color="#E9DCCB"/><stop offset="1" stop-color="#E2D2BF"/>
      </linearGradient>
      <radialGradient id="studioGlow" cx="0.5" cy="0.38" r="0.6">
        <stop offset="0" stop-color="#FCF7EF" stop-opacity=".92"/><stop offset="1" stop-color="#FCF7EF" stop-opacity="0"/>
      </radialGradient>
      ${defs}
    </defs>
    <rect width="360" height="560" fill="url(#studioBg)"/>
    <circle cx="180" cy="228" r="168" fill="url(#studioGlow)"/>
    <path d="M 0 506 Q 180 486 360 506 L 360 560 L 0 560 Z" fill="#E3D3C0" opacity=".55"/>
    <path d="M 0 516 Q 180 498 360 516" fill="none" stroke="#C9B59E" stroke-width="1" opacity=".5"/>
    <ellipse cx="180" cy="514" rx="88" ry="12" fill="#6F543C" opacity=".15"/>
    <ellipse cx="180" cy="516" rx="54" ry="6" fill="#5E4532" opacity=".12"/>
    ${inner}
  </svg>`;
}

export function modelAvatarSVG(model, size = 46, cls = '') {
  const geo = computeGeo(model);
  const skin = geo.skin, hair = geo.hairColor, skinD = shade(skin, -0.16);
  const bg = geo.male ? '#DDE3DE' : (model.id === 'm-su' ? '#E9DCE0' : '#EADCCF');
  const longBack = (geo.hair === 'long' || geo.hair === 'bob' || geo.hair === 'ponytail')
    ? `<path d="M 15 36 C 15 14 49 14 49 36 L 50 64 L 14 64 Z" fill="${hair}"/>` : '';
  const bun = geo.hair === 'bun' ? `<circle cx="32" cy="16" r="7" fill="${hair}"/>` : '';
  const fringe = geo.hair === 'short'
    ? `<path d="M 17 34 C 17 16 47 16 47 34 C 42 26 37 24 32 25 C 26 26 21 29 17 34 Z" fill="${hair}"/>`
    : `<path d="M 17 35 C 17 15 47 15 47 35 C 42 27 37 25 32 25 C 26 27 21 30 17 35 Z" fill="${hair}"/><path d="M 17 33 C 14 44 15 53 13 60 C 19 55 20 43 21 35 Z M 47 33 C 50 44 49 53 51 60 C 45 55 44 43 43 35 Z" fill="${hair}"/>`;
  const face = geo.male
    ? `<ellipse cx="32" cy="37" rx="13.5" ry="16" fill="${skin}"/><path d="M 25 35 h 4 M 35 35 h 4" stroke="#3A2A24" stroke-width="1.6" stroke-linecap="round"/><path d="M 28 45 Q 32 47 36 45" fill="none" stroke="#A8635B" stroke-width="1.4" stroke-linecap="round"/>`
    : `<ellipse cx="32" cy="37" rx="13.2" ry="16" fill="${skin}"/><path d="M 24.5 35 Q 27 32.8 29.5 35 M 34.5 35 Q 37 32.8 39.5 35" fill="none" stroke="#3A2A24" stroke-width="1.6" stroke-linecap="round"/><path d="M 28.8 44.5 Q 32 46.8 35.2 44.5" fill="none" stroke="#B86A63" stroke-width="1.7" stroke-linecap="round"/><ellipse cx="22" cy="41" rx="2.6" ry="1.5" fill="#E08C84" opacity=".28"/><ellipse cx="42" cy="41" rx="2.6" ry="1.5" fill="#E08C84" opacity=".28"/>`;
  return `<svg class="avatar-svg ${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${bg}"/>${longBack}${bun}<path d="M 12 64 Q 14 49 32 49 Q 50 49 52 64 Z" fill="${geo.male ? '#4A4F58' : '#F3EDE4'}"/><path d="M 26 48 L 32 62 L 38 48 Z" fill="${shade(skin, -0.08)}"/>${face}${fringe}<circle cx="32" cy="32" r="31" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="2"/></svg>`;
}
