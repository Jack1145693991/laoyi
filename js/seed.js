// 万象时册 · 示例数据与领域字典
import { isoDaysAgo, isoHoursAgo, addDaysStr, toDateStr, uid } from './util.js';

export const SCENES = [
  { id: 'date', name: '约会', icon: 'heart', accent: '#D48D89', subtitle: '柔软一点，留下记忆点' },
  { id: 'work', name: '上班', icon: 'briefcase', accent: '#927A64', subtitle: '利落、体面、好行动' },
  { id: 'interview', name: '面试', icon: 'badge', accent: '#62717F', subtitle: '干净、可信、有精神' },
  { id: 'friends', name: '朋友聚会', icon: 'chat', accent: '#C5975C', subtitle: '松弛有趣，不必用力' },
  { id: 'hike', name: '徒步', icon: 'mountain', accent: '#76886B', subtitle: '轻装、耐走、能应对天气' },
  { id: 'sport', name: '运动', icon: 'dumbbell', accent: '#5E8A8B', subtitle: '透气、舒展、无负担' }
];
export const SCENE_MAP = Object.fromEntries(SCENES.map((s) => [s.id, s]));

export const GROUPS = [
  { id: 'clothing', name: '衣物', icon: 'hanger' },
  { id: 'shoesbags', name: '鞋·包', icon: 'bag' },
  { id: 'accessories', name: '配饰', icon: 'sparkles' }
];

export const CATEGORIES = [
  { id: 'outer', name: '外套', group: 'clothing', slot: 'outer', defaultShape: 'blazer', shapes: ['blazer', 'trench', 'denimJacket', 'leatherJacket', 'puffer', 'woolCoat'] },
  { id: 'top', name: '上衣', group: 'clothing', slot: 'top', defaultShape: 'tee', shapes: ['tee', 'polo', 'camisole'] },
  { id: 'shirt', name: '衬衫', group: 'clothing', slot: 'top', defaultShape: 'shirt', shapes: ['shirt', 'blouse'] },
  { id: 'knit', name: '针织', group: 'clothing', slot: 'top', defaultShape: 'knit', shapes: ['knit', 'cardigan', 'turtleneck'] },
  { id: 'pants', name: '裤子', group: 'clothing', slot: 'bottom', defaultShape: 'pants', shapes: ['pants', 'jeans', 'trousers', 'cargo', 'shorts'] },
  { id: 'skirt', name: '半裙', group: 'clothing', slot: 'bottom', defaultShape: 'skirt', shapes: ['skirt'] },
  { id: 'dress', name: '连衣裙', group: 'clothing', slot: 'dress', defaultShape: 'dress', shapes: ['dress'] },
  { id: 'shoes', name: '鞋子', group: 'shoesbags', slot: 'shoes', defaultShape: 'sneakers', shapes: ['sneakers', 'loafers', 'boots', 'heels', 'sandals', 'flats'] },
  { id: 'bag', name: '包包', group: 'shoesbags', slot: 'bag', defaultShape: 'tote', shapes: ['tote', 'shoulder', 'crossbody', 'clutch'] },
  { id: 'hat', name: '帽子', group: 'shoesbags', slot: 'hat', defaultShape: 'bucket', shapes: ['bucket', 'cap', 'beret', 'beanie', 'sunhat'] },
  { id: 'socks', name: '袜子', group: 'shoesbags', slot: 'socks', defaultShape: 'socks', shapes: ['socks'] },
  { id: 'umbrella', name: '雨伞', group: 'shoesbags', slot: 'umbrella', defaultShape: 'umbrella', shapes: ['umbrella'] },
  { id: 'scarf', name: '围巾', group: 'accessories', slot: 'scarf', defaultShape: 'scarf', shapes: ['scarf'] },
  { id: 'glasses', name: '眼镜', group: 'accessories', slot: 'glasses', defaultShape: 'glasses', shapes: ['glasses'] },
  { id: 'jewelry', name: '首饰', group: 'accessories', slot: 'jewelry', defaultShape: 'necklace', shapes: ['necklace', 'earrings'] },
  { id: 'watch', name: '手表', group: 'accessories', slot: 'watch', defaultShape: 'watch', shapes: ['watch'] },
  { id: 'belt', name: '腰带', group: 'accessories', slot: 'belt', defaultShape: 'belt', shapes: ['belt'] },
  { id: 'hair', name: '发饰', group: 'accessories', slot: 'hair', defaultShape: 'hairclip', shapes: ['hairclip'] },
  { id: 'mask', name: '口罩', group: 'accessories', slot: 'mask', defaultShape: 'mask', shapes: ['mask'] }
];
export const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const SLOT_BY_CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.slot]));
export const SLOT_LABEL = {
  outer: '外套', top: '上装', bottom: '下装', dress: '连衣裙', shoes: '鞋子', bag: '包包', hat: '帽子',
  socks: '袜子', umbrella: '雨伞', scarf: '围巾', glasses: '眼镜', jewelry: '首饰', watch: '手表',
  belt: '腰带', hair: '发饰', mask: '口罩'
};
export const SHAPE_LABEL = {
  tee: 'T 恤', polo: 'Polo 衫', camisole: '背心', blouse: '衬衫', shirt: '衬衫', knit: '毛衣', cardigan: '开衫',
  turtleneck: '高领针织', blazer: '西装外套', trench: '风衣', denimJacket: '牛仔夹克', leatherJacket: '皮夹克',
  puffer: '羽绒服', woolCoat: '大衣', pants: '休闲裤', jeans: '牛仔裤', trousers: '西裤', cargo: '工装裤',
  shorts: '短裤', skirt: '半裙', dress: '连衣裙', sneakers: '运动鞋', loafers: '乐福鞋', boots: '靴子',
  heels: '高跟鞋', sandals: '凉鞋', flats: '平底鞋', tote: '托特包', shoulder: '腋下包', crossbody: '斜挎包',
  clutch: '手拿包', bucket: '渔夫帽', cap: '棒球帽', beret: '贝雷帽', beanie: '针织帽', sunhat: '遮阳帽',
  socks: '袜子', umbrella: '雨伞', scarf: '围巾', glasses: '眼镜', necklace: '项链', earrings: '耳饰',
  watch: '手表', belt: '腰带', hairclip: '发饰', mask: '口罩'
};
export const SLOT_ORDER = ['hat', 'glasses', 'earrings', 'scarf', 'jewelry', 'outer', 'dress', 'top', 'belt', 'bottom', 'socks', 'shoes', 'bag', 'watch', 'hair', 'mask', 'umbrella'];

const VIBE_BY_SHAPE = {
  tee: ['casual', 'minimal', 'sport'], polo: ['casual', 'smart'], camisole: ['soft', 'romantic', 'minimal'],
  blouse: ['soft', 'romantic', 'smart'], shirt: ['smart', 'minimal', 'classic'], knit: ['soft', 'classic', 'minimal'],
  cardigan: ['soft', 'smart', 'romantic'], turtleneck: ['minimal', 'classic', 'smart'],
  blazer: ['smart', 'formal', 'minimal'], trench: ['smart', 'classic'], denimJacket: ['casual', 'vintage', 'outdoor'],
  leatherJacket: ['vintage', 'casual', 'smart'], puffer: ['outdoor', 'casual', 'sport'], woolCoat: ['smart', 'classic', 'formal'],
  pants: ['casual', 'comfort', 'sport'], jeans: ['casual', 'vintage'], trousers: ['smart', 'formal', 'minimal'],
  cargo: ['outdoor', 'casual', 'sport'], shorts: ['casual', 'comfort', 'sport'], skirt: ['soft', 'romantic', 'smart'],
  dress: ['soft', 'romantic', 'smart'], sneakers: ['casual', 'sport', 'comfort'], loafers: ['smart', 'classic'],
  boots: ['smart', 'outdoor', 'classic'], heels: ['formal', 'smart', 'romantic'], flats: ['soft', 'vintage', 'smart'],
  sandals: ['soft', 'casual', 'romantic'], tote: ['smart', 'casual', 'minimal'], shoulder: ['vintage', 'smart', 'romantic'],
  crossbody: ['casual', 'outdoor', 'smart'], clutch: ['formal', 'romantic', 'smart'], bucket: ['casual', 'soft', 'outdoor'],
  cap: ['sport', 'casual', 'outdoor'], beret: ['romantic', 'vintage', 'soft'], beanie: ['outdoor', 'casual', 'comfort'],
  sunhat: ['romantic', 'outdoor', 'soft'], socks: ['casual', 'comfort'], umbrella: ['outdoor'],
  scarf: ['soft', 'classic', 'smart'], glasses: ['smart', 'minimal', 'casual'], necklace: ['romantic', 'smart'],
  earrings: ['romantic', 'smart'], watch: ['smart', 'minimal', 'classic'], belt: ['smart', 'classic'],
  hairclip: ['soft', 'romantic'], mask: ['casual']
};

export const DEFAULT_MODELS = [
  {
    id: 'm-lin', name: '林小满', gender: 'female', height: 165, weight: 50, bodyType: '梨形',
    skin: '#E9C6AA', hair: 'long', hairColor: '#30251F', photo: null, builtin: true, note: '日常试穿主模特'
  },
  {
    id: 'm-su', name: '苏念', gender: 'female', height: 170, weight: 54, bodyType: '沙漏', skin: '#F0D2BC',
    hair: 'bob', hairColor: '#3A2A22', photo: null, builtin: true, note: '高挑通勤感'
  },
  {
    id: 'm-chen', name: '陈屿', gender: 'male', height: 178, weight: 68, bodyType: '倒三角', skin: '#D9B08C',
    hair: 'short', hairColor: '#2A211C', photo: null, builtin: true, note: '家庭共用衣橱'
  }
];

const AUTO_MAT = {
  tee: '棉', polo: '珠地棉', camisole: '针织', blouse: '雪纺', shirt: '棉', knit: '羊毛混纺', cardigan: '羊毛混纺',
  turtleneck: '羊绒混纺', blazer: '羊毛混纺', trench: '棉质', denimJacket: '牛仔', leatherJacket: '皮革',
  puffer: '聚酯纤维', woolCoat: '羊毛', pants: '棉', jeans: '牛仔', trousers: '聚酯纤维', cargo: '棉', shorts: '棉',
  skirt: '聚酯纤维', dress: '聚酯纤维', sneakers: '帆布', loafers: '皮革', boots: '皮革', heels: '皮革',
  sandals: '皮革', flats: '皮革', tote: '帆布', shoulder: '皮革', crossbody: '皮革', clutch: '缎面',
  bucket: '棉', cap: '棉', beret: '羊毛', beanie: '羊毛', sunhat: '草编', socks: '棉', umbrella: '碰击布',
  scarf: '羊毛', glasses: '板材', necklace: '合金', earrings: '合金', watch: '不锈钢', belt: '皮革', hairclip: '醋酸', mask: '棉'
};
const AUTO_WARMTH = {
  outer: 4, top: 2, pants: 3, skirt: 2, dress: 3, shoes: 2, bag: 1, hat: 2, socks: 1, umbrella: 1, scarf: 2,
  glasses: 1, jewelry: 1, watch: 1, belt: 1, hair: 1, mask: 1
};
const AUTO_FORMAL = {
  outer: 3, top: 2, pants: 3, skirt: 3, dress: 4, shoes: 3, bag: 3, hat: 2, socks: 1, umbrella: 2, scarf: 2,
  glasses: 2, jewelry: 3, watch: 4, belt: 3, hair: 2, mask: 1
};

export function inferItemMeta({ cat, shape, colorHex, material, seasons = [], warmth, formal, gender, vibes }) {
  const c = CAT_MAP[cat] || CAT_MAP.top;
  const baseWarmth = warmth ?? AUTO_WARMTH[c.slot] ?? 2;
  const cold = seasons.includes('冬') || seasons.includes('秋冬');
  return {
    warmth: Math.round(baseWarmth + (cold ? 0.5 : 0)),
    formal: formal ?? AUTO_FORMAL[c.slot] ?? 2,
    gender: gender || (['dress', 'skirt', 'heels'].includes(shape) ? 'f' : 'u'),
    vibes: vibes || VIBE_BY_SHAPE[shape] || ['casual'],
    material: material || AUTO_MAT[shape] || '棉'
  };
}

const SEED_ITEMS = [];
const _catCount = {};
function seedItem(id, name, cat, shape, colorName, colorHex, opts = {}) {
  const c = CAT_MAP[cat];
  const material = opts.mat || AUTO_MAT[shape] || '棉';
  const seasons = opts.seasons || ['春', '秋'];
  const inferred = inferItemMeta({ cat, shape, colorHex, material, seasons, warmth: opts.warmth, formal: opts.formal, gender: opts.g, vibes: opts.vibes });
  const order = _catCount[cat] || 0;
  _catCount[cat] = order + 1;
  const wear = opts.wear ?? 0;
  const item = {
    id, name, cat, shape, colorName, colorHex,
    accent: opts.accent || null,
    pattern: opts.pattern || 'solid',
    variant: opts.variant || null,
    material,
    seasons,
    scenes: opts.scenes || ['日常'],
    warmth: inferred.warmth,
    formal: inferred.formal,
    gender: inferred.gender,
    vibes: inferred.vibes,
    tags: opts.tags || [],
    price: opts.price ?? 199,
    notes: opts.notes || '',
    image: null,
    source: 'seed',
    pinned: false,
    order,
    wearCount: wear,
    unwashedCount: opts.unwashed ?? 0,
    lastWornAt: wear > 0 ? isoDaysAgo(opts.wornDays ?? 5 + (order * 3) % 18, 9) : null,
    createdAt: isoDaysAgo(45 - (order * 2), 11),
    updatedAt: isoDaysAgo(2, 12),
    favorite: !!opts.fav
  };
  SEED_ITEMS.push(item);
  return item;
}

// —— 外套 ——
seedItem('o1', '黑色西装外套', 'outer', 'blazer', '炭黑', '#2E2C2B', { warmth: 3, formal: 5, price: 399, seasons: ['春', '秋'], scenes: ['上班', '面试', '约会', '朋友聚会'], tags: ['利落', '显瘦'], wear: 6, unwashed: 1, wornDays: 2 });
seedItem('o2', '燕麦色风衣', 'outer', 'trench', '燕麦', '#C9B79C', { warmth: 3, formal: 4, price: 529, seasons: ['春', '秋'], scenes: ['上班', '约会', '朋友聚会'], tags: ['防风', '经典'], wear: 4, wornDays: 8 });
seedItem('o3', '浅蓝牛仔夹克', 'outer', 'denimJacket', '雾蓝', '#7C93AE', { warmth: 3, formal: 2, price: 269, seasons: ['春', '秋'], scenes: ['朋友聚会', '约会', '徒步', '日常'], tags: ['休闲', '耐穿'], wear: 5, unwashed: 1, wornDays: 3 });
seedItem('o4', '焦糖皮质夹克', 'outer', 'leatherJacket', '焦糖', '#9A5A32', { warmth: 4, formal: 3, price: 699, seasons: ['秋', '冬'], scenes: ['约会', '朋友聚会'], tags: ['复古', '显气质'], wear: 3, wornDays: 11 });
seedItem('o5', '雾灰短款羽绒服', 'outer', 'puffer', '雾灰', '#C9C6C0', { warmth: 5, formal: 1, price: 459, seasons: ['冬'], scenes: ['日常', '徒步', '运动'], tags: ['保暖', '防风'], wear: 2, wornDays: 25 });
seedItem('o6', '格纹羊毛大衣', 'outer', 'woolCoat', '栗棕', '#8B6B4F', { pattern: 'plaid', accent: '#D8C2A4', warmth: 5, formal: 4, price: 899, seasons: ['秋', '冬'], scenes: ['上班', '约会', '面试'], tags: ['保暖', '高级'], wear: 4, unwashed: 1, wornDays: 6 });

// —— 上衣 ——
seedItem('t1', '奶油白圆领T恤', 'top', 'tee', '奶油白', '#F3EBDD', { warmth: 1, formal: 2, price: 99, scenes: ['日常', '朋友聚会', '运动', '约会', '徒步'], tags: ['基础款', '透气'], wear: 9, wornDays: 4 });
seedItem('t2', '蓝灰圆领T恤', 'top', 'tee', '灰蓝', '#7A8FA6', { warmth: 1, formal: 2, price: 129, scenes: ['日常', '朋友聚会', '上班', '徒步'], tags: ['基础款', '显白'], wear: 7, wornDays: 1 });
seedItem('t3', '炭黑修身T恤', 'top', 'tee', '炭黑', '#35322F', { warmth: 1, formal: 3, price: 129, mat: '莫代尔', scenes: ['日常', '上班', '朋友聚会', '约会'], tags: ['显瘦', '基础款'], wear: 6, wornDays: 9 });
seedItem('t4', '白色Polo衫', 'top', 'polo', '米白', '#F7F2E8', { warmth: 2, formal: 3, price: 199, scenes: ['上班', '朋友聚会', '运动'], tags: ['清爽'], wear: 3, wornDays: 15 });
seedItem('t5', '雾粉短袖T恤', 'top', 'tee', '雾粉', '#E7B7B4', { warmth: 1, formal: 2, price: 129, scenes: ['日常', '约会', '朋友聚会'], tags: ['温柔'], wear: 4, wornDays: 7 });
seedItem('t6', '炭黑短款背心', 'top', 'camisole', '炭黑', '#2F2C2B', { warmth: 1, formal: 2, price: 89, mat: '针织', seasons: ['夏'], scenes: ['约会', '朋友聚会', '日常'], tags: ['内搭'], wear: 2, wornDays: 18, g: 'f' });

// —— 衬衫 ——
seedItem('sh1', '白色牛津衬衫', 'shirt', 'shirt', '奶油白', '#F8F4EC', { warmth: 2, formal: 4, price: 259, scenes: ['上班', '面试', '约会', '朋友聚会'], tags: ['百搭', '通勤'], wear: 12, unwashed: 1, wornDays: 2 });
seedItem('sh2', '蓝白条纹衬衫', 'shirt', 'shirt', '雾蓝', '#A9BFD4', { pattern: 'stripes', accent: '#F8F4EC', warmth: 2, formal: 3, price: 239, scenes: ['上班', '朋友聚会', '约会'], tags: ['清爽', '通勤'], wear: 5, wornDays: 10 });
seedItem('sh3', '浅蓝牛津纺衬衫', 'shirt', 'shirt', '浅雾蓝', '#C6D5E2', { warmth: 2, formal: 3, price: 229, scenes: ['上班', '面试', '日常'], tags: ['清爽'], wear: 4, wornDays: 13 });
seedItem('sh4', '奶咖真丝衬衫', 'shirt', 'blouse', '奶茶', '#D8BE9F', { warmth: 2, formal: 4, price: 399, mat: '真丝', scenes: ['约会', '上班'], tags: ['光泽', '温柔'], wear: 3, wornDays: 12, g: 'f' });

// —— 针织 ——
seedItem('k1', '粉针织开衫', 'knit', 'cardigan', '雾粉', '#E7B4B8', { warmth: 3, formal: 3, price: 329, scenes: ['约会', '上班', '朋友聚会'], tags: ['温柔', '显白'], wear: 6, unwashed: 2, wornDays: 1 });
seedItem('k2', '燕麦针织开衫', 'knit', 'cardigan', '燕麦', '#D8C7AE', { warmth: 3, formal: 2, price: 299, scenes: ['日常', '上班', '约会', '朋友聚会'], tags: ['松弛'], wear: 4, wornDays: 6 });
seedItem('k3', '灰蓝圆领毛衣', 'knit', 'knit', '灰蓝', '#7C8FA0', { warmth: 4, formal: 3, price: 359, scenes: ['上班', '约会', '朋友聚会'], tags: ['保暖'], wear: 5, unwashed: 1, wornDays: 5 });
seedItem('k4', '奶白高领打底', 'knit', 'turtleneck', '奶油白', '#F4EBDD', { warmth: 4, formal: 2, price: 199, mat: '羊绒混纺', seasons: ['冬'], scenes: ['日常', '上班', '约会', '徒步'], tags: ['保暖', '内搭'], wear: 8, wornDays: 3 });
seedItem('k5', '墨绿绞花毛衣', 'knit', 'knit', '墨绿', '#4F6657', { warmth: 4, formal: 3, price: 389, seasons: ['秋', '冬'], scenes: ['上班', '约会', '朋友聚会'], tags: ['复古', '显白'], wear: 3, wornDays: 14 });
seedItem('k6', '炭黑短款开衫', 'knit', 'cardigan', '炭黑', '#34312F', { warmth: 2, formal: 3, price: 269, scenes: ['上班', '约会'], tags: ['显瘦'], wear: 2, wornDays: 20, g: 'f' });

// —— 裤子 ——
seedItem('p1', '深灰抽绳运动裤', 'pants', 'pants', '深灰', '#4A4A4E', { warmth: 3, formal: 1, price: 159, scenes: ['运动', '徒步', '朋友聚会', '日常'], tags: ['舒适', '松紧腰'], wear: 8, unwashed: 1, wornDays: 1 });
seedItem('p2', '浅水洗直筒牛仔裤', 'pants', 'jeans', '浅水洗蓝', '#9DB3C6', { warmth: 3, formal: 2, price: 279, scenes: ['日常', '上班', '约会', '朋友聚会', '徒步'], tags: ['显腿直'], wear: 10, wornDays: 2 });
seedItem('p3', '浅蓝做旧牛仔裤', 'pants', 'jeans', '牛仔蓝', '#A9BED0', { warmth: 3, formal: 2, price: 299, scenes: ['日常', '朋友聚会', '约会'], tags: ['复古'], wear: 4, wornDays: 9 });
seedItem('p4', '米灰垂感阔腿裤', 'pants', 'trousers', '米灰', '#C8C0B4', { warmth: 3, formal: 4, price: 329, scenes: ['上班', '面试', '约会', '朋友聚会'], tags: ['垂感', '显高'], wear: 5, wornDays: 4 });
seedItem('p5', '黑色直筒西裤', 'pants', 'trousers', '炭黑', '#2D2C2C', { warmth: 3, formal: 5, price: 359, scenes: ['上班', '面试', '约会'], tags: ['通勤', '显瘦'], wear: 9, unwashed: 1, wornDays: 3 });
seedItem('p6', '卡其工装裤', 'pants', 'cargo', '卡其', '#B7A17F', { warmth: 3, formal: 2, price: 299, scenes: ['徒步', '朋友聚会', '日常'], tags: ['机能', '耐脏'], wear: 4, wornDays: 8 });
seedItem('p7', '奶白休闲短裤', 'pants', 'shorts', '奶油白', '#EFE5D5', { warmth: 1, formal: 2, price: 169, seasons: ['夏'], scenes: ['日常', '朋友聚会', '约会'], tags: ['清凉'], wear: 2, wornDays: 30 });
seedItem('p8', '深蓝直筒牛仔裤', 'pants', 'jeans', '深蓝', '#4E637C', { warmth: 3, formal: 3, price: 299, seasons: ['春', '秋', '冬'], scenes: ['上班', '约会', '朋友聚会', '徒步'], tags: ['百搭'], wear: 7, wornDays: 5 });

// —— 半裙 ——
seedItem('sk1', '黑色百褶短裙', 'skirt', 'skirt', '炭黑', '#2E2C2B', { variant: 'pleated', warmth: 2, formal: 3, price: 239, scenes: ['约会', '朋友聚会', '上班'], tags: ['显高'], wear: 4, wornDays: 6, g: 'f' });
seedItem('sk2', '米白A字长裙', 'skirt', 'skirt', '米白', '#EFE4D2', { variant: 'aline', warmth: 2, formal: 3, price: 299, scenes: ['约会', '上班', '朋友聚会'], tags: ['温柔'], wear: 5, wornDays: 5, g: 'f' });
seedItem('sk3', '焦糖格纹半裙', 'skirt', 'skirt', '焦糖', '#A5744F', { variant: 'midi', pattern: 'plaid', accent: '#E8D5BC', warmth: 3, formal: 3, price: 319, seasons: ['秋', '冬'], scenes: ['约会', '上班', '朋友聚会'], tags: ['复古'], wear: 3, wornDays: 13, g: 'f' });
seedItem('sk4', '雾粉缎面半裙', 'skirt', 'skirt', '雾粉', '#E3B5B1', { variant: 'satin', warmth: 2, formal: 3, price: 289, scenes: ['约会', '朋友聚会', '上班'], tags: ['光泽'], wear: 2, wornDays: 17, g: 'f' });

// —— 连衣裙 ——
seedItem('d1', '雾蓝衬衫裙', 'dress', 'shirtDress', '雾蓝', '#A8BFD2', { warmth: 2, formal: 4, price: 399, scenes: ['上班', '约会', '面试'], tags: ['知性'], wear: 4, wornDays: 7, g: 'f' });
seedItem('d2', '黑色针织连衣裙', 'dress', 'knitDress', '炭黑', '#2F2D2C', { warmth: 4, formal: 4, price: 459, seasons: ['秋', '冬'], scenes: ['上班', '约会', '面试'], tags: ['显瘦', '保暖'], wear: 5, unwashed: 1, wornDays: 4, g: 'f' });
seedItem('d3', '碎花茶歇裙', 'dress', 'floralDress', '奶油杏', '#E9D6C2', { pattern: 'floral', accent: '#B67B6B', warmth: 2, formal: 3, price: 369, mat: '雪纺', seasons: ['春', '夏'], scenes: ['约会', '朋友聚会'], tags: ['浪漫'], wear: 3, wornDays: 10, g: 'f' });
seedItem('d4', '焦糖吊带裙', 'dress', 'slipDress', '奶茶', '#C78A5D', { warmth: 1, formal: 3, price: 329, seasons: ['夏'], scenes: ['约会', '朋友聚会'], tags: ['度假'], wear: 1, wornDays: 40, g: 'f' });

// —— 鞋子 ——
seedItem('so1', '米白厚底帆布鞋', 'shoes', 'sneakers', '米白', '#EFE7D8', { accent: '#FFFFFF', warmth: 2, formal: 2, price: 299, scenes: ['日常', '朋友聚会', '约会', '徒步'], tags: ['舒适', '百搭'], wear: 11, wornDays: 1 });
seedItem('so2', '白灰运动鞋', 'shoes', 'sneakers', '暖灰', '#D8D6D2', { accent: '#F4F1EC', warmth: 2, formal: 1, price: 399, scenes: ['运动', '徒步', '日常', '朋友聚会'], tags: ['舒适', '缓震'], wear: 7, wornDays: 4 });
seedItem('so3', '黑色乐福鞋', 'shoes', 'loafers', '炭黑', '#2F2C2A', { warmth: 2, formal: 4, price: 429, scenes: ['上班', '面试', '约会'], tags: ['通勤'], wear: 6, wornDays: 2 });
seedItem('so4', '深棕切尔西短靴', 'shoes', 'boots', '深棕', '#6B4A38', { warmth: 4, formal: 3, price: 599, seasons: ['秋', '冬'], scenes: ['约会', '上班', '朋友聚会', '徒步'], tags: ['防水', '保暖'], wear: 5, wornDays: 6 });
seedItem('so5', '黑色尖头高跟鞋', 'shoes', 'heels', '炭黑', '#2B2928', { warmth: 2, formal: 5, price: 499, scenes: ['面试', '上班', '约会'], tags: ['正式', '显高'], wear: 3, wornDays: 15, g: 'f' });
seedItem('so6', '焦糖玛丽珍鞋', 'shoes', 'flats', '焦糖', '#B7774E', { warmth: 2, formal: 3, price: 389, scenes: ['约会', '上班', '朋友聚会'], tags: ['复古'], wear: 4, wornDays: 8, g: 'f' });
seedItem('so7', '米色编织凉鞋', 'shoes', 'sandals', '米色', '#D6B998', { warmth: 1, formal: 2, price: 259, seasons: ['夏'], scenes: ['约会', '朋友聚会', '日常'], tags: ['透气'], wear: 2, wornDays: 32, g: 'f' });
seedItem('so8', '黑色切尔西雨靴', 'shoes', 'boots', '炭黑', '#2F3032', { warmth: 3, formal: 2, price: 459, mat: '橡胶', scenes: ['徒步', '日常', '上班'], tags: ['防水', '耐脏'], wear: 2, wornDays: 21 });
seedItem('so9', '浅棕德训鞋', 'shoes', 'sneakers', '浅卡其', '#C8B39B', { accent: '#F4EFE6', warmth: 2, formal: 2, price: 369, scenes: ['日常', '朋友聚会', '约会', '徒步'], tags: ['舒适', '复古'], wear: 6, wornDays: 5 });

// —— 包包 ——
seedItem('b1', '黑色托特包', 'bag', 'tote', '炭黑', '#2C2A28', { formal: 4, price: 459, mat: '皮革', scenes: ['上班', '面试', '约会'], tags: ['大容量'], wear: 8, wornDays: 2 });
seedItem('b2', '焦糖腋下包', 'bag', 'shoulder', '焦糖', '#B97951', { formal: 3, price: 399, mat: '皮革', seasons: ['春', '夏', '秋'], scenes: ['约会', '朋友聚会'], tags: ['复古'], wear: 5, wornDays: 5 });
seedItem('b3', '米白帆布包', 'bag', 'tote', '米白', '#EFE6D4', { formal: 1, price: 129, mat: '帆布', scenes: ['日常', '朋友聚会', '徒步', '运动'], tags: ['轻便'], wear: 6, wornDays: 3 });
seedItem('b4', '棕色斜挎小包', 'bag', 'crossbody', '深棕', '#8E5F42', { formal: 2, price: 299, mat: '皮革', scenes: ['日常', '约会', '朋友聚会', '徒步'], tags: ['轻便'], wear: 4, wornDays: 7 });
seedItem('b5', '香槟金手拿包', 'bag', 'clutch', '香槟', '#D9BE96', { formal: 5, price: 359, mat: '缎面', seasons: ['春', '夏', '秋'], scenes: ['约会', '朋友聚会'], tags: ['晚宴'], wear: 1, wornDays: 26, g: 'f' });

// —— 帽子 ——
seedItem('h1', '浅蓝渔夫帽', 'hat', 'bucket', '浅雾蓝', '#9DB4C8', { seasons: ['春', '夏', '秋'], scenes: ['约会', '朋友聚会', '徒步', '日常'], tags: ['遮阳'], wear: 5, wornDays: 1 });
seedItem('h2', '米白棒球帽', 'hat', 'cap', '米白', '#F0E8DA', { seasons: ['春', '夏', '秋'], scenes: ['运动', '徒步', '朋友聚会', '日常'], tags: ['运动'], wear: 6, wornDays: 3 });
seedItem('h3', '黑色贝雷帽', 'hat', 'beret', '炭黑', '#2F2C2B', { seasons: ['秋', '冬'], scenes: ['约会', '朋友聚会', '上班'], tags: ['法式'], wear: 3, wornDays: 9 });
seedItem('h4', '焦糖针织帽', 'hat', 'beanie', '焦糖', '#C08A5E', { seasons: ['冬'], scenes: ['徒步', '日常', '运动'], tags: ['保暖'], wear: 2, wornDays: 20 });
seedItem('h5', '草编遮阳帽', 'hat', 'sunhat', '草编', '#E4CFA8', { seasons: ['夏'], scenes: ['约会', '朋友聚会', '徒步'], tags: ['度假'], wear: 1, wornDays: 47 });

// —— 袜子 / 雨伞 ——
seedItem('soc1', '米白中筒袜', 'socks', 'socks', '米白', '#F2EADC', { scenes: ['日常', '上班', '约会', '朋友聚会'], wear: 8, wornDays: 2 });
seedItem('soc2', '浅灰运动袜', 'socks', 'socks', '暖灰', '#D3D0CB', { scenes: ['运动', '徒步', '日常'], wear: 5, wornDays: 6 });
seedItem('soc3', '深蓝条纹袜', 'socks', 'socks', '深蓝', '#68788C', { pattern: 'stripes', accent: '#E9E4DA', seasons: ['秋', '冬'], scenes: ['上班', '约会', '朋友聚会'], wear: 3, wornDays: 11 });
seedItem('u1', '黑胶折叠伞', 'umbrella', 'umbrella', '炭黑', '#2D2C2D', { tags: ['防水'], wear: 2, wornDays: 16 });
seedItem('u2', '奶油长柄伞', 'umbrella', 'umbrella', '奶油白', '#EDE2CD', { scenes: ['约会', '上班', '朋友聚会'], tags: ['防水'], wear: 1, wornDays: 33 });

// —— 围巾 / 眼镜 / 首饰 ——
seedItem('sc1', '焦糖格纹围巾', 'scarf', 'scarf', '焦糖', '#B07A52', { pattern: 'plaid', accent: '#E8D6BD', warmth: 2, formal: 3, seasons: ['秋', '冬'], scenes: ['约会', '上班', '朋友聚会', '徒步'], tags: ['保暖'], wear: 4, wornDays: 7 });
seedItem('sc2', '米白羊绒围巾', 'scarf', 'scarf', '米白', '#EFE6D8', { warmth: 2, formal: 3, seasons: ['冬'], scenes: ['上班', '约会', '徒步'], tags: ['保暖'], wear: 3, wornDays: 12 });
seedItem('sc3', '雾蓝真丝小方巾', 'scarf', 'scarf', '雾蓝', '#9FB7C9', { mat: '真丝', seasons: ['春', '秋'], scenes: ['上班', '约会', '朋友聚会'], tags: ['点睛'], wear: 2, wornDays: 19 });
seedItem('gl1', '细金框眼镜', 'glasses', 'glasses', '金色', '#C9A86A', { variant: 'round', scenes: ['上班', '面试', '日常', '约会'], tags: ['斯文'], wear: 10, wornDays: 1, price: 399 });
seedItem('gl2', '黑框方圆镜', 'glasses', 'glasses', '炭黑', '#2B2928', { variant: 'square', scenes: ['上班', '面试', '日常', '朋友聚会'], tags: ['斯文'], wear: 5, wornDays: 4, price: 359 });
seedItem('gl3', '琥珀猫眼墨镜', 'glasses', 'glasses', '焦糖', '#8C5B38', { variant: 'cat', seasons: ['春', '夏', '秋'], scenes: ['约会', '朋友聚会'], tags: ['气场'], wear: 2, wornDays: 15, price: 429, g: 'f' });
seedItem('gl4', '玳瑁方圆墨镜', 'glasses', 'glasses', '栗棕', '#6E4A33', { variant: 'square', accent: '#C99A5B', seasons: ['春', '夏'], scenes: ['约会', '朋友聚会', '徒步'], tags: ['遮阳'], wear: 3, wornDays: 10, price: 399 });
seedItem('j1', '金色圆环耳环', 'jewelry', 'earrings', '金色', '#C8A25A', { variant: 'hoop', scenes: ['约会', '朋友聚会', '上班'], tags: ['点睛'], price: 129, wear: 5, wornDays: 5 });
seedItem('j2', '珍珠耳钉', 'jewelry', 'earrings', '珍珠白', '#F1E8DC', { variant: 'pearl', accent: '#D8C39A', scenes: ['上班', '约会', '面试'], tags: ['温润'], price: 159, wear: 6, wornDays: 2 });
seedItem('j3', '细金锁骨链', 'jewelry', 'necklace', '金色', '#C8A25A', { variant: 'chain', scenes: ['约会', '上班', '朋友聚会'], tags: ['点睛'], price: 199, wear: 8, wornDays: 3 });
seedItem('j4', '珍珠项链', 'jewelry', 'necklace', '珍珠白', '#F1E8DC', { variant: 'pearl', accent: '#D8C39A', scenes: ['约会', '上班'], tags: ['温润'], price: 269, wear: 2, wornDays: 14 });
seedItem('j5', '金色蛇骨链', 'jewelry', 'necklace', '金色', '#C8A25A', { variant: 'pendant', scenes: ['约会', '朋友聚会'], tags: ['点睛'], price: 229, wear: 3, wornDays: 8 });
seedItem('j6', '银色圆环耳环', 'jewelry', 'earrings', '银色', '#C7C9CC', { variant: 'hoop', scenes: ['朋友聚会', '上班'], tags: ['冷调'], price: 119, wear: 2, wornDays: 16 });

// —— 手表 / 腰带 / 发饰 / 口罩 ——
seedItem('w1', '棕带小方表', 'watch', 'watch', '深棕', '#7A543C', { accent: '#E7D9C4', formal: 4, scenes: ['上班', '面试', '约会'], tags: ['知性'], price: 699, wear: 7, wornDays: 2 });
seedItem('w2', '银色钢带表', 'watch', 'watch', '银色', '#C7C9CC', { accent: '#F2EEE6', formal: 4, scenes: ['上班', '面试', '约会', '朋友聚会'], tags: ['利落'], price: 899, wear: 4, wornDays: 6 });
seedItem('w3', '黑色运动手表', 'watch', 'watch', '炭黑', '#2D2C2B', { accent: '#B7D1C4', formal: 1, seasons: ['春', '夏', '秋', '冬'], scenes: ['运动', '徒步', '日常'], tags: ['运动'], price: 499, wear: 6, wornDays: 1 });
seedItem('be1', '黑色细皮带', 'belt', 'belt', '炭黑', '#2C2A28', { accent: '#C9A86A', scenes: ['上班', '约会', '面试'], price: 159, wear: 4, wornDays: 6 });
seedItem('be2', '棕色金属扣腰带', 'belt', 'belt', '深棕', '#7A543C', { accent: '#C9A86A', scenes: ['约会', '朋友聚会', '上班'], price: 199, wear: 3, wornDays: 12 });
seedItem('be3', '编织草绳腰带', 'belt', 'belt', '草编', '#D8BE96', { accent: '#B79A6B', seasons: ['春', '夏'], scenes: ['约会', '朋友聚会'], price: 129, wear: 1, wornDays: 28 });
seedItem('ha1', '奶油大肠发圈', 'hair', 'hairclip', '奶油白', '#EFE1CC', { variant: 'scrunchie', scenes: ['日常', '约会', '运动'], price: 39, wear: 6, wornDays: 3, g: 'f' });
seedItem('ha2', '焦糖醋酸发夹', 'hair', 'hairclip', '焦糖', '#B7774E', { variant: 'clip', scenes: ['上班', '约会', '朋友聚会'], price: 59, wear: 5, wornDays: 5, g: 'f' });
seedItem('ha3', '黑色丝绒蝴蝶结', 'hair', 'hairclip', '炭黑', '#2E2B2A', { variant: 'bow', scenes: ['约会', '朋友聚会'], price: 49, wear: 3, wornDays: 11, g: 'f' });
seedItem('ma1', '雾霾蓝口罩', 'mask', 'mask', '雾霾蓝', '#9CB3C5', { seasons: ['春', '夏', '秋', '冬'], scenes: ['日常', '上班', '徒步'], tags: ['防护'], price: 29, wear: 3, wornDays: 9 });
seedItem('ma2', '燕麦色口罩', 'mask', 'mask', '燕麦', '#D8C7B0', { seasons: ['春', '夏', '秋', '冬'], scenes: ['日常', '上班', '朋友聚会'], tags: ['防护'], price: 29, wear: 2, wornDays: 18 });

export const SEED_ITEM_LIST = SEED_ITEMS;

function makeOutfit(id, title, scene, itemIds, modelId, privacy, daysAgo, likes, favorites, note, extra = {}) {
  return {
    id, title, scene, itemIds, modelId,
    privacy, note, tags: [SCENE_MAP[scene]?.name || '日常', ...(extra.tags || [])],
    likes, favorites,
    createdAt: isoDaysAgo(daysAgo, 20),
    aiImage: null, source: 'seed', sharedPostId: extra.sharedPostId || null
  };
}

export function defaultWeather() {
  return {
    cityId: 'beijing', city: '北京',
    temp: 18, feels: 17, humidity: 45, wind: 3, code: 3, text: '阴',
    source: 'demo', updatedAt: null, daily: []
  };
}

function buildPosts() {
  const posts = [
    {
      id: 'c1', author: '林小满', authorColor: '#C8A788', initial: '林', hoursAgo: 2,
      text: '通勤这样穿真的很稳，黑西装+白衬衫不会出错。今天见客户也很有底气。',
      tags: ['适合 18-25', '上班'], scene: 'work', cover: { modelId: 'm-lin', itemIds: ['o1', 'sh1', 'p5', 'so3', 'b1'] },
      views: 326, likes: 60, favorites: 22, dislikes: 2, pkWins: 60, pkRate: 60, comments: [
        { id: 'cm1', author: 'Yuki', initial: 'Y', color: '#D8B4A0', text: '西裤的垂感好好，求问身高！', createdAt: isoHoursAgo(1.6) },
        { id: 'cm2', author: '阿梨', initial: '梨', color: '#C8B6D4', text: '白衬衫领口很挺，通勤照抄了。', createdAt: isoHoursAgo(1.1) }
      ]
    },
    {
      id: 'c2', author: 'Yuki', authorColor: '#D9B6A4', initial: 'Y', hoursAgo: 26,
      text: '这件驼色大衣是我今年最爱，配粉色贝雷帽意外地显白，约会一整天心情都很好。',
      tags: ['适合 20-28', '约会'], scene: 'date', cover: { modelId: 'm-su', itemIds: ['o6', 'd3', 'h3', 'so4', 'b2'] },
      views: 260, likes: 49, favorites: 18, dislikes: 1, pkWins: 49, pkRate: 58, comments: [
        { id: 'cm3', author: '苏念', initial: '念', color: '#B8C6B0', text: '格纹大衣和碎花的叠穿太妙了。', createdAt: isoHoursAgo(20) }
      ]
    },
    {
      id: 'c3', author: '陈默', authorColor: '#9EA9B4', initial: '陈', hoursAgo: 72,
      text: '面试就穿这套，干净利落，进门第一印象就稳了。男生也可以把基础款穿得很讲究。',
      tags: ['适合 25-40', '面试'], scene: 'interview', cover: { modelId: 'm-chen', itemIds: ['o1', 'sh1', 'p5', 'so3', 'w2'] },
      views: 220, likes: 38, favorites: 14, dislikes: 1, pkWins: 38, pkRate: 54, comments: [
        { id: 'cm4', author: '小屿', initial: '屿', color: '#A8BBA4', text: '皮鞋和表带同色系，细节到位。', createdAt: isoHoursAgo(60) }
      ]
    },
    {
      id: 'c4', author: '阿梨', authorColor: '#C8B6D4', initial: '梨', hoursAgo: 50,
      text: '周末看展，牛仔外套配百褶裙刚刚好，走一天也不累，帆布包还能塞下相机。',
      tags: ['适合 18-25', '朋友聚会'], scene: 'friends', cover: { modelId: 'm-lin', itemIds: ['o3', 't5', 'sk1', 'so1', 'h2', 'b3'] },
      views: 198, likes: 44, favorites: 16, dislikes: 0, pkWins: 44, pkRate: 62, comments: []
    },
    {
      id: 'c5', author: '小屿', authorColor: '#A8BBA4', initial: '屿', hoursAgo: 96,
      text: '徒步也要好看，卡其工装裤真的很能装，水壶和能量棒都塞得下。',
      tags: ['适合 20-35', '徒步'], scene: 'hike', cover: { modelId: 'm-chen', itemIds: ['o3', 't2', 'p6', 'so2', 'h2', 'b4'] },
      views: 180, likes: 35, favorites: 11, dislikes: 1, pkWins: 35, pkRate: 56, comments: []
    },
    {
      id: 'c6', author: 'Momo', authorColor: '#B4C7CC', initial: 'M', hoursAgo: 120,
      text: '晨跑五公里，轻装上阵。运动手表记录配速，棒球帽挡风也挡汗。',
      tags: ['适合 18-35', '运动'], scene: 'sport', cover: { modelId: 'm-su', itemIds: ['t1', 'p1', 'so2', 'h2', 'w3'] },
      views: 160, likes: 31, favorites: 9, dislikes: 0, pkWins: 31, pkRate: 53, comments: []
    },
    {
      id: 'c7', author: '苏念', authorColor: '#B8C6B0', initial: '念', hoursAgo: 8,
      text: '粉开衫配米白长裙，去见想见的人。珍珠耳钉是最后一步，温柔但不甜腻。',
      tags: ['适合 20-30', '约会'], scene: 'date', cover: { modelId: 'm-su', itemIds: ['k1', 'sk2', 'so6', 'b2', 'j2', 'h3'] },
      views: 142, likes: 27, favorites: 12, dislikes: 0, pkWins: 27, pkRate: 61, comments: []
    }
  ];
  return posts.map((p) => ({
    id: p.id, author: p.author, authorColor: p.authorColor, initial: p.initial,
    createdAt: isoHoursAgo(p.hoursAgo), text: p.text, tags: p.tags, scene: p.scene,
    cover: p.cover, views: p.views, likes: p.likes, favorites: p.favorites,
    dislikes: p.dislikes, pkWins: p.pkWins, pkRate: p.pkRate, comments: p.comments,
    liked: false, favorited: false, source: 'seed', outfitId: null
  }));
}

function buildBounties(today) {
  return [
    {
      id: 'bn1', title: '通勤也能穿的运动鞋', reward: 120, entries: 8,
      deadline: addDaysStr(today, 3), scene: 'work', tags: ['上班', '运动'],
      desc: '想要一双上班不违和、下班能快走的鞋，最好浅色系、鞋底别太厚。',
      submissions: [
        { id: 'sub1', name: 'Yuki', initial: 'Y', color: '#D9B6A4', itemIds: ['o1', 'sh1', 'p5', 'so2', 'b1'], text: '白灰运动鞋配黑色直筒西裤，意外地和谐。', likes: 24, favorites: 9, mine: false, createdAt: isoHoursAgo(30) },
        { id: 'sub2', name: '阿梨', initial: '梨', color: '#C8B6D4', itemIds: ['o3', 'sh3', 'p8', 'so9', 'b4'], text: '德训鞋更复古，配深蓝牛仔刚刚好。', likes: 18, favorites: 6, mine: false, createdAt: isoHoursAgo(18) }
      ]
    },
    {
      id: 'bn2', title: '小个子显高约会穿搭', reward: 180, entries: 12,
      deadline: addDaysStr(today, 5), scene: 'date', tags: ['约会', '显高'],
      desc: '身高 158 左右，想找一套温柔但不幼稚的约会搭配，最好能复用衣橱里的基础款。',
      submissions: [
        { id: 'sub3', name: '苏念', initial: '念', color: '#B8C6B0', itemIds: ['k1', 'sk2', 'so6', 'b2'], text: '同色系鞋包 + 高腰长裙，视觉上拉长很多。', likes: 31, favorites: 14, mine: false, createdAt: isoHoursAgo(40) }
      ]
    },
    {
      id: 'bn3', title: '周末两天一夜徒步打包', reward: 90, entries: 5,
      deadline: addDaysStr(today, 7), scene: 'hike', tags: ['徒步', '打包'],
      desc: '山里早晚温差大，只带一个双肩能装下的量，求一套能直接照抄的两日穿搭清单。',
      submissions: []
    },
    {
      id: 'bn4', title: '低温面试的体面与保暖', reward: 150, entries: 6,
      deadline: addDaysStr(today, 6), scene: 'interview', tags: ['面试', '保暖'],
      desc: '冬天面试不想只穿单薄西装，有什么既保暖又显得专业的叠穿思路？',
      submissions: [
        { id: 'sub4', name: '陈默', initial: '陈', color: '#9EA9B4', itemIds: ['o6', 'k4', 'p5', 'so4'], text: '高领打底 + 羊毛大衣，进室内脱掉大衣仍然正式。', likes: 20, favorites: 8, mine: false, createdAt: isoHoursAgo(52) }
      ]
    }
  ];
}

export function buildSeed() {
  const today = toDateStr();
  const day = (n) => addDaysStr(today, -n);
  const posts = buildPosts();
  const bounties = buildBounties(today);
  const outfits = [
    makeOutfit('o-seed-1', '约会 · 粉调温柔', 'date', ['h1', 'k1', 'sk2', 'so6', 'b2', 'j2'], 'm-lin', 'public', 3, 60, 22, '粉开衫压住米白长裙的甜度，焦糖色鞋包把整体色调收暖。'),
    makeOutfit('o-seed-2', '上班 · 白衬衫通勤', 'work', ['o1', 'sh1', 'p5', 'so3', 'b1', 'w1'], 'm-lin', 'public', 6, 49, 18, '不想思考的周一就穿它：黑、白、棕三色，利落又不会太严肃。'),
    makeOutfit('o-seed-3', '面试 · 利落正式', 'interview', ['o1', 'sh3', 'p5', 'so3', 'b1', 'w2'], 'm-lin', 'public', 9, 38, 14, '浅蓝衬衫比纯白更柔和，黑西装和有跟乐福鞋撑住正式感。'),
    makeOutfit('o-seed-4', '朋友聚会 · 松弛有度', 'friends', ['o3', 't1', 'p2', 'so9', 'b3', 'gl1', 'h2'], 'm-lin', 'public', 15, 37, 10, '牛仔夹克 + 奶油白 T，帆布包和德训鞋让整个人很松弛。', { tags: ['复古'] }),
    makeOutfit('o-seed-5', '聚餐 · 咖调暖冬', 'friends', ['o4', 'k4', 'p4', 'so4', 'b2', 'be2', 'sc1'], 'm-su', 'private', 20, 22, 8, '焦糖皮衣配燕麦高领，阔腿裤中和皮衣的攻击性。'),
    makeOutfit('o-seed-6', '徒步 · 山系轻装', 'hike', ['o3', 't2', 'p6', 'so2', 'h2', 'b4', 'soc2'], 'm-chen', 'private', 28, 15, 6, '工装裤、运动鞋和斜挎包，颜色控制在蓝灰与卡其之间。')
  ];
  outfits[0].sharedPostId = 'c7';

  const calendar = {
    [day(1)]: { date: day(1), itemIds: ['h1', 'k1', 'p2', 'so1', 'b2'], modelId: 'm-lin', scene: 'date', note: '下班后去书店，穿得轻松一点。', createdAt: isoDaysAgo(1, 8) },
    [day(2)]: { date: day(2), itemIds: ['o1', 'sh1', 'p5', 'so3', 'b1'], modelId: 'm-lin', scene: 'work', note: '周一例会。', createdAt: isoDaysAgo(2, 8) },
    [day(4)]: { date: day(4), itemIds: ['o3', 't1', 'p2', 'so9', 'b3', 'h2'], modelId: 'm-lin', scene: 'friends', note: '周末看展。', createdAt: isoDaysAgo(4, 9) },
    [day(7)]: { date: day(7), itemIds: ['o6', 'k3', 'p8', 'so4', 'b2'], modelId: 'm-su', scene: 'work', note: '降温了，换大衣。', createdAt: isoDaysAgo(7, 8) },
    [day(11)]: { date: day(11), itemIds: ['k2', 't1', 'p1', 'so2', 'h2'], modelId: 'm-lin', scene: 'hike', note: '香山半日徒步。', createdAt: isoDaysAgo(11, 9) },
    [day(15)]: { date: day(15), itemIds: ['d1', 'so4', 'b4'], modelId: 'm-lin', scene: 'interview', note: '线下面试。', createdAt: isoDaysAgo(15, 8) }
  };

  return {
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    profile: {
      name: '小满', points: 1280,
      ledger: [
        { id: 'pl1', title: '连续记录 7 天穿搭', delta: 30, date: day(2) },
        { id: 'pl2', title: '公开发布搭配被收藏', delta: 12, date: day(3) },
        { id: 'pl3', title: '每日首次记录穿搭', delta: 10, date: day(1) }
      ]
    },
    models: DEFAULT_MODELS.map((m) => ({ ...m })),
    wardrobe: SEED_ITEMS.map((it) => ({ ...it })),
    categoryOrder: CATEGORIES.map((c) => c.id),
    pinnedCats: [],
    outfits,
    calendar,
    community: {
      posts,
      pkBattles: [
        { id: 'pk1', title: '通勤 vs 约会', endsAt: addDaysStr(today, 2), postA: 'c1', postB: 'c7', votesA: 168, votesB: 132, voted: null },
        { id: 'pk2', title: '周末动起来', endsAt: addDaysStr(today, 4), postA: 'c5', postB: 'c6', votesA: 64, votesB: 58, voted: null }
      ],
      bounties
    },
    current: { modelId: 'm-lin', itemIds: ['h1', 't2', 'p1', 'so1'], scene: 'date' },
    weather: defaultWeather(),
    settings: {
      city: 'beijing',
      lastTab: 'fitting',
      autoWeather: true,
      adjustMode: false,
      layout: {},
      ai: {
        mode: 'openai', endpoint: 'https://api.openai.com/v1', apiKey: '', model: 'gpt-image-1',
        size: '1024x1536', prompt: '保持模特的脸、发型、姿势与背景不变，只根据参考单品更换服装、鞋包与配饰，输出真实自然的全身穿搭照片。',
        textEnabled: false, textEndpoint: '', textModel: '', timeout: 120
      }
    }
  };
}

export function emptyWardrobeState() {
  const s = buildSeed();
  s.wardrobe = [];
  s.outfits = [];
  s.calendar = {};
  s.community.posts = [];
  s.profile.points = 0;
  s.current.itemIds = [];
  return s;
}
