// 万象时册 · 单品缩略图 / 平铺实拍（纯 SVG，离线可用）
import { esc, shade } from './util.js';

export function accentOf(item) {
  if (item.accent) return item.accent;
  if (item.pattern === 'stripes') return shade(item.colorHex || '#cccccc', 0.55);
  return shade(item.colorHex || '#cccccc', 0.32);
}

export function patternId(item) {
  return `pat-${item.id}`;
}

export function patternDefXML(item) {
  if (!item || !item.pattern || item.pattern === 'solid') return '';
  const id = patternId(item);
  const base = item.colorHex || '#cccccc';
  const acc = accentOf(item);
  const light = shade(base, 0.5);
  const dark = shade(base, -0.28);
  switch (item.pattern) {
    case 'stripes':
      return `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${base}"/><rect y="7.4" width="12" height="3" fill="${acc}" opacity=".68"/></pattern>`;
    case 'plaid':
      return `<pattern id="${id}" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${base}"/><rect x="6.4" width="3.6" height="16" fill="${acc}" opacity=".55"/><rect y="6.4" width="16" height="3.6" fill="${acc}" opacity=".55"/><rect x="11" width="1.4" height="16" fill="${dark}" opacity=".35"/><rect y="11" width="16" height="1.4" fill="${dark}" opacity=".35"/></pattern>`;
    case 'floral':
      return `<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${base}"/><g fill="${acc}" opacity=".8"><circle cx="4.5" cy="4.5" r="2"/><circle cx="7" cy="3.4" r="1.4"/><circle cx="5.4" cy="6.8" r="1.4"/><circle cx="13.5" cy="12.5" r="2"/><circle cx="15.4" cy="14.6" r="1.3"/></g><g fill="${light}" opacity=".9"><circle cx="5" cy="4.8" r=".8"/><circle cx="13.8" cy="12.8" r=".8"/></g><path d="M3 13c2-1 4-1 6 0M12 4c1.2-1 2.6-1 4 0" stroke="${shade(base, -0.3)}" stroke-width=".8" fill="none" opacity=".5"/></pattern>`;
    case 'dots':
      return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${base}"/><circle cx="3" cy="3" r="1.25" fill="${acc}" opacity=".7"/><circle cx="8" cy="8" r="1.25" fill="${acc}" opacity=".7"/></pattern>`;
    case 'denim':
      return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${base}"/><path d="M-2 8 8-2M2 12 12 2" stroke="${light}" stroke-width="1" opacity=".28"/></pattern>`;
    default:
      return '';
  }
}

export function patternDefsFor(items) {
  return (items || []).map((it) => patternDefXML(it)).join('');
}

export function itemFill(item) {
  if (!item) return '#cccccc';
  if (item.pattern && item.pattern !== 'solid') return `url(#${patternId(item)})`;
  return item.colorHex || '#cccccc';
}

/* ============================================================
   单品平铺缩略图（本地坐标 120 × 120）
   ============================================================ */
export function thumbShapes(item) {
  const F = itemFill(item);
  const C = item.colorHex || '#cccccc';
  const Dk = shade(C, -0.22);
  const Lt = shade(C, 0.25);
  const St = shade(C, -0.38);
  const W = `stroke="${St}" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"`;
  const ln = (d, o = '') => `<path d="${d}" fill="none" stroke="${Dk}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity=".68" ${o}/>`;
  const lite = (d, o = '') => `<path d="${d}" fill="none" stroke="${Lt}" stroke-width="1.3" stroke-linecap="round" opacity=".85" ${o}/>`;
  const dot = (cx, cy, r = 1.4) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${Dk}"/>`;
  const shape = item.shape || 'tee';
  const variant = item.variant || '';

  switch (shape) {
    case 'tee':
      return `<path d="M42 22 20 34 28 52 38 47V98Q60 103 82 98V47L92 52 100 34 78 22Q60 34 42 22Z" fill="${F}" ${W}/>${ln('M47 23Q60 35 73 23')}${ln('M42 80Q44 91 42 96', 'opacity=".35"')}${ln('M78 80Q76 91 78 96', 'opacity=".35"')}`;
    case 'polo':
      return `<path d="M44 24 22 36 29 52 39 47V97Q60 102 81 97V47L91 52 98 36 76 24Q66 31 60 32Q54 31 44 24Z" fill="${F}" ${W}/>${ln('M60 32V55')}${dot(60, 40, 1.3)}${dot(60, 47, 1.3)}${dot(60, 54, 1.3)}<path d="M48 24 58 34 53 43 43 31Z" fill="${Lt}" ${W}/><path d="M72 24 62 34 67 43 77 31Z" fill="${Lt}" ${W}/>${ln('M40 94H80')}`;
    case 'camisole':
      return `<path d="M46 14 50 42M74 14 70 42" stroke="${F}" stroke-width="4" stroke-linecap="round"/><path d="M44 38Q60 49 76 38L88 64Q84 86 82 100Q60 106 38 100Q36 86 32 64Z" fill="${F}" ${W}/>${ln('M46 42Q60 55 74 42')}${ln('M38 96Q60 102 82 96', 'opacity=".4"')}`;
    case 'blouse':
      return `<ellipse cx="27" cy="43" rx="12" ry="16" transform="rotate(-18 27 43)" fill="${F}" ${W}/><ellipse cx="93" cy="43" rx="12" ry="16" transform="rotate(18 93 43)" fill="${F}" ${W}/><path d="M46 26Q60 38 74 26L82 46Q80 76 83 96Q60 103 37 96Q40 76 38 46Z" fill="${F}" ${W}/>${ln('M52 46V94', 'opacity=".28"')}${ln('M68 46V94', 'opacity=".28"')}<path d="M60 35 48 28 48 41Z" fill="${Lt}" ${W}/><path d="M60 35 72 28 72 41Z" fill="${Lt}" ${W}/><circle cx="60" cy="35" r="2.4" fill="${Dk}"/>${ln('M24 54Q28 58 33 58')}${ln('M96 54Q92 58 87 58')}`;
    case 'shirt':
      return `<path d="M42 24 28 30 22 86 35 90 43 46Z" fill="${F}" ${W}/><path d="M78 24 92 30 98 86 85 90 77 46Z" fill="${F}" ${W}/><path d="M42 24 78 24 82 46 82 98H38L38 46Z" fill="${F}" ${W}/>${ln('M60 33V98')}${dot(60, 44)}${dot(60, 56)}${dot(60, 68)}${dot(60, 80)}${dot(60, 92)}<path d="M46 24 59 34 52 42 43 31Z" fill="${Lt}" ${W}/><path d="M74 24 61 34 68 42 77 31Z" fill="${Lt}" ${W}/>${ln('M35 86H24')}${ln('M85 86H96')}${ln('M46 58H54V66H46Z', 'opacity=".35"')}`;
    case 'knit':
      return `<path d="M41 25 25 35 20 82 34 87 43 46Z" fill="${F}" ${W}/><path d="M79 25 95 35 100 82 86 87 77 46Z" fill="${F}" ${W}/><path d="M42 24H78L82 46 82 98H38L38 46Z" fill="${F}" ${W}/>${ln('M47 27Q60 39 73 27', 'stroke-width="4.5" opacity=".75"')}${ln('M40 93H80')}${ln('M57 46Q55 66 58 82', 'opacity=".35"')}${ln('M65 46Q67 66 64 82', 'opacity=".35"')}${ln('M24 80L33 83', 'opacity=".5"')}${ln('M96 80L87 83', 'opacity=".5"')}${ln('M42 98H82')}`;
    case 'cardigan':
      return `<path d="M40 25 25 35 20 82 34 87 43 46Z" fill="${F}" ${W}/><path d="M80 25 95 35 100 82 86 87 77 46Z" fill="${F}" ${W}/><path d="M46 25 32 33 27 82 39 86 45 48 45 98H58V56L58 34Z" fill="${F}" ${W}/><path d="M74 25 88 33 93 82 81 86 75 48V98H62V56L62 34Z" fill="${F}" ${W}/>${ln('M58 56V98')}${ln('M62 56V98')}${dot(64, 46, 1.5)}${dot(64, 60, 1.5)}${dot(64, 74, 1.5)}${dot(64, 88, 1.5)}${ln('M46 93H57')}${ln('M63 93H74')}`;
    case 'turtleneck':
      return `<path d="M41 30 25 38 20 82 34 87 43 46Z" fill="${F}" ${W}/><path d="M79 30 95 38 100 82 86 87 77 46Z" fill="${F}" ${W}/><path d="M42 28H78L82 48 82 98H38L38 48Z" fill="${F}" ${W}/><rect x="47" y="10" width="26" height="22" rx="7" fill="${F}" ${W}/>${ln('M52 13V29', 'opacity=".45"')}${ln('M58 13V29', 'opacity=".45"')}${ln('M64 13V29', 'opacity=".45"')}${ln('M70 13V29', 'opacity=".45"')}${ln('M40 93H80')}${ln('M24 80L33 83')}${ln('M96 80L87 83')}`;
    case 'hoodie':
      return `<path d="M41 25 25 35 20 82 34 87 43 46Z" fill="${F}" ${W}/><path d="M79 25 95 35 100 82 86 87 77 46Z" fill="${F}" ${W}/><path d="M42 24H78L82 46 82 98H38L38 46Z" fill="${F}" ${W}/><path d="M44 26Q60 44 76 26Q74 12 60 12Q46 12 44 26Z" fill="${Dk}" ${W}/>${ln('M55 34V50')}${ln('M65 34V50')}${ln('M44 78H76L74 92H46Z', 'opacity=".55"')}${ln('M24 80L33 83')}${ln('M96 80L87 83')}${ln('M40 96H80')}`;
    case 'blazer': {
      const body = `M44 22 27 33 22 86 36 91 42 48 42 98H78L78 48 84 91 98 86 93 33 76 22 60 38Z`;
      return `<path d="${body}" fill="${F}" ${W}/><path d="M46 22 58 35 50 45 44 32Z" fill="${Lt}" ${W}/><path d="M74 22 62 35 70 45 76 32Z" fill="${Lt}" ${W}/>${ln('M60 38V98')}${dot(64, 58)}${dot(64, 72)}${ln('M44 82H56')}${ln('M64 82H76')}${ln('M36 88L26 85', 'opacity=".5"')}${ln('M84 88L94 85', 'opacity=".5"')}`;
    }
    case 'trench': {
      const body = `M46 20 31 31 26 90 37 94 42 52 35 104Q60 110 85 104L78 52 83 94 94 90 89 31 74 20 60 35Z`;
      return `<path d="${body}" fill="${F}" ${W}/><path d="M46 20 58 34 51 43 44 30Z" fill="${Lt}" ${W}/><path d="M74 20 62 34 69 43 76 30Z" fill="${Lt}" ${W}/>${ln('M60 35V104')}${dot(55, 50)}${dot(65, 50)}<rect x="39" y="62" width="42" height="8" rx="2" fill="${Dk}" opacity=".8"/><rect x="55" y="59.5" width="11" height="13" rx="2" fill="${Lt}" stroke="${St}" stroke-width="1"/>${ln('M41 82H51V92H41Z', 'opacity=".45"')}${ln('M69 82H79V92H69Z', 'opacity=".45"')}`;
    }
    case 'denimJacket': {
      const body = `M44 24 29 34 25 82 38 88 42 48 42 93H78V48L82 88 95 82 91 34 76 24 60 37Z`;
      return `<path d="${body}" fill="${F}" ${W}/><path d="M47 24 59 35 53 43 45 31Z" fill="${Lt}" ${W}/><path d="M73 24 61 35 67 43 75 31Z" fill="${Lt}" ${W}/>${ln('M60 37V93', 'opacity=".9"')}${ln('M42 86H78', 'opacity=".9"')}${dot(60, 46)}${dot(60, 58)}${dot(60, 70)}${dot(60, 82)}<rect x="45" y="54" width="11" height="10" rx="1.5" fill="none" stroke="${Dk}" stroke-width="1.1" opacity=".65"/><rect x="64" y="54" width="11" height="10" rx="1.5" fill="none" stroke="${Dk}" stroke-width="1.1" opacity=".65"/>${ln('M38 86L27 82', 'opacity=".5"')}${ln('M82 86L93 82', 'opacity=".5"')}`;
    }
    case 'leatherJacket': {
      const body = `M44 24 28 34 24 84 37 90 43 48 43 94H77V48L83 90 96 84 92 34 76 24 60 37Z`;
      return `<path d="${body}" fill="${F}" ${W}/><path d="M47 24 60 35 52 44 45 31Z" fill="${Lt}" ${W}/><path d="M73 24 60 35 68 44 75 31Z" fill="${Lt}" ${W}/>${ln('M66 36 54 94', 'stroke-width="1.8" opacity=".9"')}${ln('M42 86H78', 'opacity=".9"')}${lite('M36 44Q38 58 37 68', 'opacity=".45"')}${lite('M84 44Q82 58 83 68', 'opacity=".45"')}${dot(71, 72)}${dot(47, 80, 1.6)}`;
    }
    case 'puffer': {
      const lines = [42, 57, 72, 87].map((y) => `<path d="M29 ${y}Q60 ${y + 4} 91 ${y}" fill="none" stroke="${Dk}" stroke-width="1.2" opacity=".55"/>`).join('');
      return `<path d="M35 28Q25 42 24 58Q22 78 28 90Q44 102 60 102Q76 102 92 90Q98 78 96 58Q95 42 85 28L73 24Q60 20 47 24Z" fill="${F}" ${W}/><rect x="48" y="10" width="24" height="17" rx="7" fill="${Lt}" ${W}/>${lines}${ln('M60 24V101', 'opacity=".85"')}${ln('M42 25Q31 50 32 86', 'opacity=".35"')}${ln('M78 25Q89 50 88 86', 'opacity=".35"')}`;
    }
    case 'woolCoat': {
      const body = `M46 19 31 30 27 90 38 94 42 52 36 105Q60 111 84 105L78 52 83 94 93 90 89 30 74 19 60 35Z`;
      return `<path d="${body}" fill="${F}" ${W}/><path d="M46 19 58 33 51 43 44 30Z" fill="${Lt}" ${W}/><path d="M74 19 62 33 69 43 76 30Z" fill="${Lt}" ${W}/>${ln('M60 35V105')}${dot(51, 54)}${dot(69, 54)}${dot(51, 71)}${dot(69, 71)}${ln('M41 84H52V95H41Z', 'opacity=".45"')}${ln('M68 84H79V95H68Z', 'opacity=".45"')}`;
    }
    case 'pants': {
      return `<path d="M42 22H78L86 62 86 102H64L60 58 56 102H34L34 62Z" fill="${F}" ${W}/><rect x="42" y="18" width="36" height="10" rx="3" fill="${Lt}" ${W}/>${ln('M60 29V48')}${ln('M45 38Q50 42 53 48', 'opacity=".45"')}${ln('M45 68L43 98', 'opacity=".3"')}${ln('M75 68L77 98', 'opacity=".3"')}${ln('M40 100H56')}${ln('M64 100H80')}`;
    }
    case 'jeans': {
      return `<path d="M43 22H77L85 60 83 102H64L60 56 56 102H37L35 60Z" fill="${F}" ${W}/><rect x="43" y="18" width="34" height="9" rx="2.5" fill="${Lt}" ${W}/>${ln('M60 27V48')}${ln('M47 27Q50 34 50 38', 'opacity=".45"')}${ln('M40 36L57 38M80 36L63 38', 'stroke-dasharray="2 2" opacity=".85"')}${ln('M38 62L36 99', 'stroke-dasharray="2 2" opacity=".7"')}${ln('M82 62L84 99', 'stroke-dasharray="2 2" opacity=".7"')}${dot(52, 37, 1.2)}${dot(68, 37, 1.2)}${lite('M48 56L46 92', 'opacity=".3"')}${lite('M72 56L74 92', 'opacity=".3"')}`;
    }
    case 'trousers': {
      return `<path d="M41 22H79L89 64 88 102H62L60 56 58 102H32L31 64Z" fill="${F}" ${W}/><rect x="41" y="18" width="38" height="10" rx="2.5" fill="${Lt}" ${W}/>${ln('M60 29V46')}${ln('M60 46V104', 'opacity=".38"')}${ln('M48 30V43', 'opacity=".5"')}${ln('M72 30V43', 'opacity=".5"')}${ln('M36 64L34 98', 'opacity=".45"')}${ln('M84 64L86 98', 'opacity=".45"')}${ln('M37 100H58')}${ln('M62 100H83')}`;
    }
    case 'cargo': {
      return `<path d="M42 22H78L86 62 82 102H62L60 58 58 102H38L34 62Z" fill="${F}" ${W}/><rect x="42" y="18" width="36" height="10" rx="3" fill="${Lt}" ${W}/>${ln('M60 29V48')}<rect x="37" y="62" width="16" height="18" rx="2.5" fill="${Lt}" ${W}/><rect x="67" y="62" width="16" height="18" rx="2.5" fill="${Lt}" ${W}/>${ln('M37 67H53M67 67H83', 'opacity=".8"')}${ln('M44 42L56 50', 'opacity=".5"')}${ln('M42 98H58')}${ln('M64 98H80')}`;
    }
    case 'shorts': {
      return `<path d="M41 24H79L86 62 84 78H64L60 56 56 78H36L34 62Z" fill="${F}" ${W}/><rect x="41" y="20" width="38" height="10" rx="3" fill="${Lt}" ${W}/>${ln('M60 31V48')}${ln('M45 40Q50 44 53 48', 'opacity=".5"')}${ln('M38 74H54')}${ln('M66 74H82')}${ln('M39 58L44 55', 'opacity=".3"')}${ln('M81 58L76 55', 'opacity=".3"')}`;
    }
    case 'skirt': {
      const mini = variant === 'pleated';
      const hem = mini ? 76 : 100;
      const wHem = mini ? 46 : 36;
      const pleats = mini
        ? `<path d="M52 32 34 72M60 32V74M68 32 86 72M46 32 27 66M74 32 93 66" fill="none" stroke="${Dk}" stroke-width="1.2" opacity=".65"/>`
        : `<path d="M50 34 36 95M56 34 50 98M64 34 70 98M70 34 84 95" fill="none" stroke="${Dk}" stroke-width="1.1" opacity=".35"/>`;
      const shine = variant === 'satin' ? lite('M46 44Q40 66 39 88', 'opacity=".55"') : '';
      return `<path d="M44 30H76L${60 + wHem} ${hem - 4}Q60 ${hem + 3} ${60 - wHem} ${hem - 4}Z" fill="${F}" ${W}/><rect x="44" y="24" width="32" height="10" rx="2.5" fill="${Lt}" ${W}/>${pleats}${shine}<path d="M${60 - wHem} ${hem - 4}Q60 ${hem + 3} ${60 + wHem} ${hem - 4}" fill="none" stroke="${St}" stroke-width="1.3"/>`;
    }
    case 'shirtDress':
    case 'knitDress':
    case 'floralDress':
    case 'slipDress': {
      const longSleeves = shape === 'shirtDress' || shape === 'knitDress';
      const puffs = shape === 'floralDress';
      const slip = shape === 'slipDress';
      const hem = shape === 'floralDress' ? 106 : shape === 'slipDress' ? 104 : 102;
      const hemHalf = shape === 'knitDress' ? 30 : shape === 'shirtDress' ? 38 : shape === 'floralDress' ? 46 : 38;
      const sleeves = longSleeves
        ? `<path d="M44 22 29 30 23 68 35 72 44 42Z" fill="${F}" ${W}/><path d="M76 22 91 30 97 68 85 72 76 42Z" fill="${F}" ${W}/>${ln('M35 68L25 64')}${ln('M85 68L95 64')}`
        : puffs
          ? `<ellipse cx="31" cy="37" rx="11" ry="14" fill="${F}" ${W}/><ellipse cx="89" cy="37" rx="11" ry="14" fill="${F}" ${W}/>${ln('M24 48Q30 52 36 49')}${ln('M96 48Q90 52 84 49')}`
          : '';
      const straps = slip ? `<path d="M49 12 51 32M71 12 69 32" stroke="${F}" stroke-width="3.6" stroke-linecap="round"/>` : '';
      const collar = shape === 'shirtDress' ? `<path d="M47 23 59 32 52 40 44 29Z" fill="${Lt}" ${W}/><path d="M73 23 61 32 68 40 76 29Z" fill="${Lt}" ${W}/>` : '';
      const placket = shape === 'shirtDress' ? `${ln('M60 32V48')}${dot(60, 39)}${dot(65, 46, 1.2)}` : '';
      const waist = shape === 'knitDress' ? '' : `<path d="M46 48Q60 53 74 48" fill="none" stroke="${Dk}" stroke-width="2.2" opacity=".55"/>`;
      const knitLines = shape === 'knitDress' ? `${ln('M49 28Q60 38 71 28', 'stroke-width="4" opacity=".6"')}${ln('M44 92H76', 'opacity=".5"')}` : '';
      const bodice = slip
        ? `<path d="M44 32Q60 48 76 32L74 50Q62 55 60 50Q58 55 46 50Z" fill="${F}" ${W}/>`
        : `<path d="M46 24Q60 36 74 24L76 34 76 50H44L44 34Z" fill="${F}" ${W}/>`;
      return `${straps}${sleeves}<path d="M46 48H74L${60 + hemHalf} ${hem - 10}Q60 ${hem + 6} ${60 - hemHalf} ${hem - 10}Z" fill="${F}" ${W}/>${bodice}${collar}${placket}${knitLines}${waist}${shape === 'floralDress' ? ln('M57 50Q56 70 58 86', 'opacity=".25"') : ''}${shape === 'slipDress' ? lite('M50 58Q44 76 42 92', 'opacity=".5"') : ''}`;
    }
    case 'sneakers':
      return `<path d="M22 86Q22 82 28 82H94Q101 82 101 88V94Q101 98 96 98H28Q22 98 22 92Z" fill="#F8F4EC" stroke="${St}" stroke-width="1.3"/><path d="M28 84Q28 68 37 62L48 62 56 70 69 74Q86 76 95 82V86H28Z" fill="${F}" ${W}/><path d="M28 86Q28 76 36 72" fill="none" stroke="${Lt}" stroke-width="1.6" opacity=".7"/><path d="M47 66 56 72M52 64 61 71M57 62 66 70" stroke="${St}" stroke-width="1.2" opacity=".7"/><path d="M75 77Q88 78 95 84" fill="none" stroke="${Dk}" stroke-width="1.1" opacity=".6"/><path d="M36 62 38 54 46 54 48 62Z" fill="${Lt}" ${W}/>${ln('M28 90H96', 'opacity=".35"')}`;
    case 'loafers':
      return `<path d="M22 86Q22 82 29 82H95Q101 82 101 89V94Q101 98 96 98H29Q22 98 22 92Z" fill="${Dk}" stroke="${St}" stroke-width="1.2"/><path d="M24 84Q26 68 41 64L54 64 64 72Q80 76 96 82V86H24Z" fill="${F}" ${W}/><path d="M38 68Q52 72 66 72" fill="none" stroke="${Dk}" stroke-width="2.2"/><rect x="45" y="68" width="14" height="6" rx="2.5" fill="${Lt}" stroke="${St}" stroke-width="1"/><path d="M27 88H95" stroke="${Lt}" stroke-width="1" opacity=".5"/>${lite('M59 76Q76 78 88 82', 'opacity=".35"')}`;
    case 'boots':
      return `<path d="M36 22Q36 18 40 18H60Q64 18 64 22L66 62H34Z" fill="${F}" ${W}/><path d="M34 62H66L92 76Q99 80 97 88V94H34Z" fill="${F}" ${W}/><rect x="34" y="92" width="64" height="8" rx="2.5" fill="${Dk}" stroke="${St}" stroke-width="1"/><rect x="34" y="16" width="32" height="8" rx="3" fill="${Lt}" ${W}/>${ln('M38 36H62')}${lite('M41 42Q42 52 41 60', 'opacity=".4"')}${ln('M66 78Q82 80 93 85', 'opacity=".6"')}${ln('M70 66V90', 'opacity=".55"')}${lite('M38 88H32V94', 'opacity=".5"')}`;
    case 'heels':
      return `<path d="M33 42Q44 58 47 88L96 88Q88 78 78 70L66 54 58 40Z" fill="${F}" ${W}/><path d="M48 74 44 100" stroke="${St}" stroke-width="4" stroke-linecap="round"/><path d="M92 86Q101 86 100 92Q98 96 92 94Z" fill="${Dk}"/><path d="M35 42Q44 42 48 54Q40 52 35 48Z" fill="${Lt}" opacity=".6"/>${lite('M55 52Q66 70 86 82', 'opacity=".4"')}${ln('M50 88H96')}`;
    case 'sandals':
      return `<path d="M24 86Q24 80 32 80H94Q101 80 101 88V94Q101 98 95 98H30Q24 98 24 92Z" fill="${F}" ${W}/><path d="M27 86Q27 72 39 64L52 66 68 74Q86 76 97 84V86Z" fill="#E8C6AD" stroke="${Dk}" stroke-width="1" opacity=".9"/><path d="M33 74Q50 70 70 78M38 64Q56 68 78 78M60 67Q80 70 96 83" fill="none" stroke="${F}" stroke-width="3" stroke-linecap="round"/><path d="M35 62L50 66M35 62Q42 72 50 72" fill="none" stroke="${F}" stroke-width="2.6" stroke-linecap="round"/><circle cx="88" cy="81" r="2.2" fill="${Lt}"/>${ln('M28 91H96', 'opacity=".3"')}`;
    case 'flats':
      return `<path d="M23 88Q23 82 31 82H95Q101 82 101 89V94Q101 98 95 98H30Q23 98 23 92Z" fill="${Dk}" stroke="${St}" stroke-width="1.1"/><path d="M25 84Q27 70 42 68Q58 68 70 75Q86 78 96 83V86H25Z" fill="${F}" ${W}/><path d="M43 72Q48 66 54 72Q49 75 43 72ZM54 72Q60 66 65 72Q60 75 54 72Z" fill="${Lt}" ${W}/><circle cx="54" cy="72" r="1.8" fill="${Dk}"/>${ln('M27 88H95', 'opacity=".3"')}${lite('M73 79Q84 80 92 84', 'opacity=".35"')}`;
    case 'tote': {
      const strap = `<path d="M41 48Q39 20 50 20Q61 20 59 48M61 48Q59 20 70 20Q81 20 79 48" fill="none" stroke="${Dk}" stroke-width="4" stroke-linecap="round"/>`;
      return `${strap}<path d="M28 44H92L96 100Q60 106 24 100Z" fill="${F}" ${W}/>${ln('M30 52H90', 'opacity=".5"')}${ln('M28 92Q60 98 92 92', 'opacity=".35"')}${lite('M34 62Q33 76 34 88', 'opacity=".35"')}<rect x="68" y="64" width="14" height="16" rx="2" fill="${Lt}" stroke="${Dk}" stroke-width="1" opacity=".85"/>`;
    }
    case 'shoulder':
      return `<path d="M37 50Q36 22 52 18Q72 16 82 46" fill="none" stroke="${Dk}" stroke-width="4.2" stroke-linecap="round"/><path d="M25 52Q60 38 95 52L91 82Q60 94 29 82Z" fill="${F}" ${W}/><path d="M26 56Q60 70 94 56" fill="none" stroke="${Dk}" stroke-width="1.3" opacity=".65"/><rect x="55" y="55" width="10" height="9" rx="2.5" fill="${Lt}" stroke="${St}" stroke-width="1"/>${lite('M36 60Q34 70 35 78', 'opacity=".4"')}`;
    case 'crossbody':
      return `<path d="M38 54Q28 14 60 14Q92 14 82 54" fill="none" stroke="${Dk}" stroke-width="3.6" stroke-linecap="round"/><rect x="34" y="50" width="52" height="42" rx="9" fill="${F}" ${W}/><path d="M35 60Q60 73 85 60V54Q60 48 35 54Z" fill="${Lt}" ${W}/><rect x="55" y="63" width="10" height="11" rx="2.5" fill="${Dk}" stroke="${St}" stroke-width="1"/><circle cx="60" cy="68" r="1.6" fill="${Lt}"/>${lite('M41 80Q42 86 46 88', 'opacity=".3"')}`;
    case 'clutch':
      return `<rect x="18" y="42" width="84" height="44" rx="7" fill="${F}" ${W}/><path d="M18 50 60 70 102 50" fill="none" stroke="${Dk}" stroke-width="1.3" opacity=".65"/><path d="M24 44 60 61 96 44" fill="none" stroke="${Lt}" stroke-width="1.4" opacity=".7"/><circle cx="60" cy="70" r="5" fill="${Lt}" stroke="${St}" stroke-width="1.1"/><circle cx="60" cy="70" r="1.8" fill="${Dk}"/>${lite('M26 78H46', 'opacity=".35"')}`;
    case 'bucket':
      return `<ellipse cx="60" cy="76" rx="42" ry="11" fill="${Lt}" stroke="${St}" stroke-width="1.2"/><path d="M36 74Q37 36 47 32Q60 28 73 32Q83 36 84 74Q60 83 36 74Z" fill="${F}" ${W}/><path d="M38 60Q60 68 82 60" fill="none" stroke="${Dk}" stroke-width="3.2" opacity=".65"/><path d="M40 78Q60 86 80 78" fill="none" stroke="${Dk}" stroke-width="1" opacity=".45"/>${lite('M45 42Q42 52 42 56', 'opacity=".4"')}`;
    case 'cap':
      return `<path d="M31 64Q31 34 58 32Q85 32 85 64Z" fill="${F}" ${W}/><path d="M78 56Q97 56 107 66Q104 72 92 70L80 66Z" fill="${Dk}" ${W}/><path d="M58 34V30" stroke="${St}" stroke-width="1.5"/><circle cx="58" cy="29" r="3" fill="${Lt}" ${W}/><path d="M58 33V62" fill="none" stroke="${Dk}" stroke-width="1.1" opacity=".55"/><path d="M42 52Q58 58 74 52" fill="none" stroke="${Dk}" stroke-width="1" opacity=".35"/>${lite('M43 40Q50 36 58 36', 'opacity=".45"')}`;
    case 'beret':
      return `<g transform="rotate(-10 60 60)"><ellipse cx="58" cy="56" rx="37" ry="20" fill="${F}" ${W}/><path d="M31 68Q58 78 87 64Q84 76 58 78Q36 78 31 68Z" fill="${Dk}" ${W}/><path d="M57 36V30" stroke="${St}" stroke-width="1.6"/><path d="M58 44Q76 46 86 58" fill="none" stroke="${Lt}" stroke-width="1.4" opacity=".45"/></g>`;
    case 'beanie':
      return `<path d="M30 72Q30 32 60 30Q90 32 90 72Z" fill="${F}" ${W}/><rect x="27" y="64" width="66" height="18" rx="7" fill="${Lt}" ${W}/><path d="M39 66V80M48 66V80M57 66V80M66 66V80M75 66V80" stroke="${Dk}" stroke-width="1.1" opacity=".55"/><path d="M44 42Q46 56 46 64M52 36Q53 52 53 64M60 34V64M68 36Q67 52 67 64M76 42Q74 56 74 64" fill="none" stroke="${Dk}" stroke-width="1" opacity=".35"/><circle cx="60" cy="26" r="7" fill="${Lt}" ${W}/>`;
    case 'sunhat':
      return `<ellipse cx="60" cy="76" rx="48" ry="13" fill="${F}" ${W}/><path d="M37 74Q38 42 47 38Q60 34 73 38Q82 42 83 74Q60 86 37 74Z" fill="${F}" ${W}/><path d="M37 62Q60 71 83 62" fill="none" stroke="${Dk}" stroke-width="5.5" opacity=".7"/><path d="M42 80Q60 89 78 80" fill="none" stroke="${Dk}" stroke-width="1.2" opacity=".45"/><path d="M40 80 36 76M84 78 88 74M50 87 48 92M70 87 72 92M60 90V96" stroke="${Dk}" stroke-width="1" opacity=".45"/>${lite('M45 48Q42 58 43 64', 'opacity=".4"')}`;
    case 'socks': {
      const sock = (tx, rot) => `<g transform="translate(${tx} 0) rotate(${rot} 36 58)"><path d="M24 26H44V62Q52 64 64 68Q72 72 68 82Q64 88 52 86L24 78Z" fill="${F}" ${W}/><path d="M24 33H44" stroke="${Dk}" stroke-width="1.2" opacity=".6"/><path d="M24 39H44" stroke="${Lt}" stroke-width="1.6" opacity=".7"/><path d="M58 72Q64 74 66 80" fill="none" stroke="${Dk}" stroke-width="1.1" opacity=".5"/></g>`;
      return sock(8, -10) + sock(46, 8);
    }
    case 'umbrella':
      return `<path d="M40 18Q40 10 48 12Q56 14 52 22L45 30" fill="none" stroke="${Dk}" stroke-width="4" stroke-linecap="round"/><path d="M43 28 77 94" stroke="${St}" stroke-width="2.2" stroke-linecap="round"/><path d="M44 28 60 34 86 84 81 98 66 90 50 50Z" fill="${F}" ${W}/><path d="M48 46 60 38 66 50 55 58Z" fill="${Lt}" stroke="${Dk}" stroke-width="1.2" opacity=".85"/><path d="M66 68 80 62M72 80 85 74" stroke="${Dk}" stroke-width="1.2" opacity=".55"/><circle cx="80" cy="96" r="2.6" fill="${Lt}" ${W}/>`;
    case 'scarf':
      return `<path d="M28 30Q32 16 49 20Q60 6 73 20Q92 16 94 32Q96 48 82 52Q74 55 68 48Q72 72 62 102L46 98Q56 74 46 54Q34 58 28 46Q24 38 28 30Z" fill="${F}" ${W}/><path d="M34 34Q46 46 58 36Q70 44 86 32" fill="none" stroke="${Dk}" stroke-width="1.3" opacity=".55"/><path d="M50 62Q60 68 68 60" fill="none" stroke="${Dk}" stroke-width="1.2" opacity=".5"/><path d="M46 98 42 108M51 99 48 109M56 100 54 110M61 101 60 110" stroke="${Dk}" stroke-width="1.2" opacity=".65" stroke-linecap="round"/>`;
    case 'glasses': {
      const round = variant === 'round' || !['square', 'cat'].includes(variant);
      const lenses = round
        ? `<circle cx="34" cy="58" r="18" fill="#FFFDF9" fill-opacity=".28" stroke="${St}" stroke-width="4"/><circle cx="86" cy="58" r="18" fill="#FFFDF9" fill-opacity=".28" stroke="${St}" stroke-width="4"/>`
        : variant === 'cat'
          ? `<g transform="rotate(-7 35 58)"><ellipse cx="35" cy="58" rx="19" ry="13" fill="#FFFDF9" fill-opacity=".28" stroke="${St}" stroke-width="4"/></g><g transform="rotate(7 85 58)"><ellipse cx="85" cy="58" rx="19" ry="13" fill="#FBF8F1" fill-opacity=".25" stroke="${St}" stroke-width="4"/></g><path d="M17 48 11 42M103 48 109 42" stroke="${St}" stroke-width="3.5" stroke-linecap="round"/>`
          : `<rect x="14" y="43" width="39" height="29" rx="8" fill="#FFFDF9" fill-opacity=".28" stroke="${St}" stroke-width="4"/><rect x="67" y="43" width="39" height="29" rx="8" fill="#FFFDF9" fill-opacity=".28" stroke="${St}" stroke-width="4"/>`;
      const bridge = `<path d="M52 55Q60 49 68 55" fill="none" stroke="${St}" stroke-width="3.8" stroke-linecap="round"/><path d="M14 55 4 50M106 55 116 50" fill="none" stroke="${St}" stroke-width="3.4" stroke-linecap="round"/>`;
      const glint = `<path d="M25 49Q29 45 34 45M76 49Q80 45 85 45" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
      return lenses + bridge + glint;
    }
    case 'earrings': {
      if (variant === 'pearl') {
        return `<circle cx="38" cy="32" r="4" fill="${Dk}"/><circle cx="82" cy="32" r="4" fill="${Dk}"/><circle cx="38" cy="56" r="15" fill="#F6EFE5" stroke="${St}" stroke-width="1.6"/><circle cx="82" cy="56" r="15" fill="#F6EFE5" stroke="${St}" stroke-width="1.6"/><circle cx="33" cy="50" r="4" fill="#FFFFFF" opacity=".8"/><circle cx="77" cy="50" r="4" fill="#FFFFFF" opacity=".8"/><path d="M38 62Q42 68 38 74" fill="none" stroke="${St}" stroke-width="1.5"/><circle cx="38" cy="78" r="5" fill="#F6EFE5" stroke="${St}" stroke-width="1.4"/><circle cx="82" cy="64" r="5" fill="#F6EFE5" stroke="${St}" stroke-width="1.4"/>`;
      }
      return `<circle cx="36" cy="54" r="18" fill="none" stroke="${St}" stroke-width="5.5"/><circle cx="84" cy="54" r="18" fill="none" stroke="${St}" stroke-width="5.5"/><circle cx="36" cy="54" r="18" fill="none" stroke="${Lt}" stroke-width="1.2" opacity=".7"/><circle cx="84" cy="54" r="18" fill="none" stroke="${Lt}" stroke-width="1.2" opacity=".7"/><circle cx="36" cy="31" r="3.2" fill="${Dk}"/><circle cx="84" cy="31" r="3.2" fill="${Dk}"/>${lite('M24 44Q28 38 36 36', 'opacity=".7"')}${lite('M72 44Q76 38 84 36', 'opacity=".7"')}`;
    }
    case 'necklace': {
      const chain = `<path d="M22 28Q30 74 60 82Q90 74 98 28" fill="none" stroke="${St}" stroke-width="2.6" stroke-linecap="round"/>`;
      if (variant === 'pearl') {
        const dots = [[26, 40], [30, 52], [37, 64], [46, 73], [54, 79], [66, 79], [74, 73], [83, 64], [90, 52], [94, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4" fill="#F6EFE5" stroke="${St}" stroke-width="1.1"/><circle cx="${x - 1.2}" cy="${y - 1.2}" r="1.3" fill="#FFFFFF"/>`).join('');
        return dots + `<circle cx="60" cy="88" r="6" fill="#F6EFE5" stroke="${St}" stroke-width="1.2"/>${lite('M24 30Q24 38 26 44', 'opacity=".6"')}`;
      }
      if (variant === 'pendant') {
        return `${chain}<path d="M60 82 68 91 60 103 52 91Z" fill="${Lt}" stroke="${St}" stroke-width="1.8"/><path d="M60 84 64 91 60 98 56 91Z" fill="${Dk}" opacity=".45"/>${lite('M27 36Q32 66 58 80', 'opacity=".65"')}`;
      }
      return `${chain}<circle cx="60" cy="88" r="5.5" fill="${Lt}" stroke="${St}" stroke-width="1.6"/><circle cx="60" cy="88" r="2" fill="${Dk}"/><path d="M48 32Q48 40 50 46M72 32Q72 40 70 46" fill="none" stroke="${Lt}" stroke-width="1.6" opacity=".6" stroke-linecap="round"/>`;
    }
    case 'watch': {
      const faceBg = shade(item.accent || '#F2EEE6', 0.1);
      return `<rect x="48" y="14" width="24" height="92" rx="9" fill="${F}" ${W}/>${ln('M49 24H71M49 96H71', 'opacity=".5"')}${ln('M50 40H70M50 82H70', 'opacity=".4"')}<rect x="45" y="36" width="30" height="38" rx="8" fill="${Lt}" stroke="${St}" stroke-width="1.4"/><circle cx="60" cy="55" r="16" fill="${faceBg}" stroke="${St}" stroke-width="2.2"/><path d="M60 55V44M60 55 68 60" stroke="${St}" stroke-width="2" stroke-linecap="round"/><circle cx="60" cy="55" r="1.7" fill="${Dk}"/><circle cx="75" cy="55" r="2.6" fill="${Lt}" stroke="${St}" stroke-width="1.2"/><path d="M51 48Q53 45 56 44" fill="none" stroke="#FFFFFF" stroke-width="1.4" opacity=".55" stroke-linecap="round"/>`;
    }
    case 'belt':
      return `<path d="M12 44Q60 66 108 44V60Q60 82 12 60Z" fill="${F}" ${W}/><path d="M12 48Q60 70 108 48" fill="none" stroke="${Dk}" stroke-width="1.1" opacity=".5"/><rect x="46" y="47" width="28" height="24" rx="5" fill="none" stroke="${Lt}" stroke-width="5.2"/><rect x="46" y="47" width="28" height="24" rx="5" fill="none" stroke="${St}" stroke-width="1.2"/><path d="M60 58V68" stroke="${Lt}" stroke-width="3.2" stroke-linecap="round"/><circle cx="84" cy="61" r="2" fill="${Dk}"/><circle cx="92" cy="57" r="2" fill="${Dk}"/><circle cx="30" cy="59" r="2" fill="${Dk}"/><path d="M14 48Q14 54 16 58" fill="none" stroke="${Lt}" stroke-width="1.4" opacity=".55"/>`;
    case 'hairclip': {
      if (variant === 'scrunchie') {
        return `<ellipse cx="60" cy="60" rx="34" ry="27" fill="none" stroke="${F}" stroke-width="14"/><ellipse cx="60" cy="60" rx="34" ry="27" fill="none" stroke="${Dk}" stroke-width="1.4" opacity=".55"/><ellipse cx="60" cy="60" rx="22" ry="15" fill="none" stroke="${Lt}" stroke-width="1.2" opacity=".6" stroke-dasharray="4 4"/>${lite('M31 52Q33 42 42 36', 'opacity=".55"')}`;
      }
      if (variant === 'bow') {
        return `<path d="M56 58 26 36Q16 58 26 80Z" fill="${F}" ${W}/><path d="M64 58 94 36Q104 58 94 80Z" fill="${F}" ${W}/><path d="M54 62 38 96 52 90 60 70Z" fill="${Dk}" ${W}/><path d="M66 62 82 96 68 90 60 70Z" fill="${Dk}" ${W}/><rect x="53" y="48" width="14" height="22" rx="5" fill="${Lt}" ${W}/>${lite('M31 42Q26 48 25 54', 'opacity=".4"')}${lite('M89 42Q94 48 95 54', 'opacity=".4"')}`;
      }
      return `<g transform="rotate(-32 60 60)"><rect x="48" y="34" width="24" height="56" rx="10" fill="${F}" ${W}/><path d="M51 50Q60 46 69 50M51 62Q60 58 69 62M51 74Q60 70 69 74" fill="none" stroke="${Dk}" stroke-width="1.2" opacity=".55"/><path d="M52 38Q60 42 68 38" fill="none" stroke="${Lt}" stroke-width="2" opacity=".7"/><circle cx="60" cy="60" r="3" fill="${Lt}" stroke="${St}" stroke-width="1"/></g>`;
    }
    case 'mask':
      return `<path d="M25 42Q60 34 95 42L90 74Q60 86 30 74Z" fill="${F}" ${W}/><path d="M29 51Q60 46 91 51M30 61Q60 56 90 61M33 70Q60 67 87 70" fill="none" stroke="${Dk}" stroke-width="1.2" opacity=".45"/><path d="M25 44Q12 40 7 50M25 62Q12 64 9 74M95 44Q108 40 113 50M95 62Q108 64 111 74" fill="none" stroke="${Lt}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`;
    default:
      return `<rect x="30" y="30" width="60" height="60" rx="12" fill="${F}" ${W}/><path d="M44 46H76M44 58H76M44 70H66" stroke="${Dk}" stroke-width="2" opacity=".4"/>`;
  }
}

export function itemArtSVG(item, cls = '') {
  if (!item) return '';
  if (item.image) {
    return `<img class="item-img ${cls}" src="${item.image}" alt="${esc(item.name)}" loading="lazy" draggable="false">`;
  }
  return `<svg class="item-svg ${cls}" viewBox="0 0 120 120" role="img" aria-label="${esc(item.name)}" xmlns="http://www.w3.org/2000/svg"><defs>${patternDefXML(item)}</defs><ellipse cx="60" cy="103" rx="30" ry="4.5" fill="#4b3829" opacity=".10"/>${thumbShapes(item)}</svg>`;
}

export function itemVisual(item, cls = '') {
  return `<div class="item-visual ${item.image ? 'has-photo' : ''} ${cls}">${itemArtSVG(item)}</div>`;
}

/* ============================================================
   平铺实拍（3 列拍立得卡片风格，360 × 560）
   ============================================================ */
export function flatLaySVG(items = [], opts = {}) {
  const list = items.slice(0, 9);
  const defs = patternDefsFor(list);
  const head = `
    <defs>
      <linearGradient id="flatBg" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stop-color="#F3EADF"/><stop offset="1" stop-color="#E8DACA"/>
      </linearGradient>
      <filter id="flatShadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#6b4d35" flood-opacity=".16"/>
      </filter>
      ${defs}
    </defs>`;
  const base = `<rect width="360" height="560" fill="url(#flatBg)"/>
    <circle cx="308" cy="52" r="86" fill="#F8F2E8" opacity=".55"/>
    <circle cx="34" cy="512" r="92" fill="#DCCBB8" opacity=".35"/>
    <text x="24" y="36" font-family="KaiTi, STKaiti, serif" font-size="23" font-weight="700" fill="#2E2823">今日实拍</text>
    <text x="336" y="35" text-anchor="end" font-family="Georgia, serif" font-size="10" letter-spacing="2" fill="#8B7B6C">TODAY'S FLAT LAY</text>`;
  if (!list.length) {
    return `<svg class="model-svg" viewBox="0 0 360 560" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${head}${base}
      <g opacity=".5" transform="translate(120 198) scale(5)" fill="none" stroke="#8C7B6B" stroke-width="1.4" stroke-linecap="round"><path d="M12 7.2a2.2 2.2 0 1 1 2.1-2.9"/><path d="M12 7.2c0 1.4-2.1 1.6-2.1 3.2v1.1"/><path d="M3.4 17.2 9.9 11.5c.9-.8 2.2-.8 3.1 0l6.6 5.7c.9.8.4 2.3-.8 2.3H4.2c-1.2 0-1.6-1.5-.8-2.3Z"/></g>
      <text x="180" y="362" text-anchor="middle" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="14" fill="#6E6054">还没有选单品</text>
      <text x="180" y="384" text-anchor="middle" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="11" fill="#9B8C7D">点右侧卡片，把今天穿什么摆出来</text>
    </svg>`;
  }
  const cols = 3, tileW = 104, tileH = 126, gapX = 8, gapY = 12;
  const x0 = (360 - (cols * tileW + (cols - 1) * gapX)) / 2;
  const y0 = 60;
  let tiles = '';
  list.forEach((it, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = x0 + col * (tileW + gapX);
    const y = y0 + row * (tileH + gapY);
    const rot = i % 2 === 0 ? -1.2 : 1.2;
    const clip = `flatclip-${i}`;
    const inner = it.image
      ? `<image href="${it.image}" x="8" y="9" width="${tileW - 16}" height="${tileH - 18}" preserveAspectRatio="xMidYMid meet"/>`
      : `<g transform="translate(4 4) scale(${(tileW - 8) / 120})">${thumbShapes(it)}</g>`;
    tiles += `<g transform="rotate(${rot} ${x + tileW / 2} ${y + tileH / 2})">
      <rect x="${x}" y="${y + 4}" width="${tileW}" height="${tileH}" rx="15" fill="#6B4D35" opacity=".12" filter="url(#flatShadow)"/>
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="15" fill="#FFFDF9" stroke="#E9DED0" stroke-width="1"/>
      <clipPath id="${clip}"><rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="15"/></clipPath>
      <g clip-path="url(#${clip})"><rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" fill="#FBF7F0"/>${it.image ? inner : `<g transform="translate(${x} ${y})"><g transform="translate(4 4) scale(${(tileW - 8) / 120})">${thumbShapes(it)}</g></g>`}</g>
    </g>`;
  });
  return `<svg class="model-svg" viewBox="0 0 360 560" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${head}${base}${tiles}
    <text x="180" y="538" text-anchor="middle" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="11" fill="#8B7B6C" letter-spacing="1">${list.length} 件单品 · 图层实拍${opts.dateLabel ? ` · ${esc(opts.dateLabel)}` : ''}</text>
  </svg>`;
}
