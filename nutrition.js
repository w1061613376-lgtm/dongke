// Offline reference estimates, not individually verified nutrition measurements.
const ESTIMATE_REFERENCE = '内置常见食物热量估算，未逐项核验；请以包装营养标签或可靠食物成分表为准。';
const PORTION_NOTE = '份量为可食部分重量估算；实际热量随品种、品牌和做法变化。';
function food(id, name, category, aliases, kcalPer100g, portions, note = '') {
  return Object.freeze({
    id, name, category, aliases: Object.freeze(aliases), kcalPer100g,
    portions: Object.freeze(portions.map(([label, grams]) => Object.freeze({ label, grams }))),
    note: note ? `${note} ${PORTION_NOTE}` : PORTION_NOTE,
    reference: ESTIMATE_REFERENCE,
  });
}

export const FOODS = Object.freeze([
  food('rice-cooked', '米饭（熟）', 'staple', ['白米饭', '大米饭', '饭'], 116, [['小碗', 150], ['普通碗', 200], ['大碗', 300]], '按熟米饭计算，不是生米重量。'),
  food('brown-rice-cooked', '糙米饭（熟）', 'staple', ['杂粮饭', '糙米'], 123, [['一碗', 200]], '按熟重估算，杂粮配比不同会改变热量。'),
  food('rice-congee', '白米粥', 'staple', ['白粥', '稀饭', '大米粥'], 46, [['一碗', 250]], '粥的稀稠差别很大。'),
  food('millet-congee', '小米粥', 'staple', ['小米稀饭'], 46, [['一碗', 250]], '按不加糖的稀粥估算。'),
  food('noodles-cooked', '面条（煮熟）', 'staple', ['水煮面', '挂面', '面'], 110, [['一碗', 250]], '仅面条熟重，不含汤、油和浇头。'),
  food('mantou', '馒头', 'staple', ['白馒头', '馍'], 223, [['一个', 80], ['小个', 50]]),
  food('bread', '吐司面包', 'staple', ['面包', '吐司', '切片面包'], 265, [['一片', 30]], '不同品牌差别较大。'),
  food('whole-wheat-bread', '全麦面包', 'staple', ['全麦吐司', '粗粮面包'], 247, [['一片', 35]]),
  food('oats-dry', '燕麦片（干）', 'staple', ['麦片', '燕麦'], 380, [['一份', 40]], '按干燕麦计算，冲泡用奶另计。'),
  food('corn-cooked', '玉米（煮熟）', 'staple', ['甜玉米', '玉米棒'], 112, [['一根可食部分', 150]], '不含玉米芯。'),
  food('sweet-potato', '红薯（蒸熟）', 'staple', ['地瓜', '番薯', '烤红薯'], 90, [['一个中等大小', 180]], '烤制失水后每 100 克热量可能更高。'),
  food('potato', '土豆（煮熟）', 'staple', ['马铃薯', '洋芋'], 87, [['一个中等大小', 150]], '不含煎炸油。'),
  food('egg-boiled', '鸡蛋（水煮）', 'protein', ['水煮蛋', '煮鸡蛋', '鸡蛋', '白煮蛋'], 144, [['一个', 50], ['半个', 25]], '去壳后的可食重量。'),
  food('egg-white', '鸡蛋蛋白', 'protein', ['蛋白', '鸡蛋清'], 52, [['一个鸡蛋的蛋白', 33]]),
  food('egg-fried', '煎鸡蛋', 'protein', ['煎蛋', '荷包蛋'], 196, [['一个', 55]], '粗略估算，煎油用量影响明显。'),
  food('chicken-breast', '鸡胸肉（熟、去皮）', 'protein', ['鸡胸', '鸡肉', '水煮鸡胸'], 165, [['一份', 100], ['一块', 150]], '按无额外烹调油的熟重估算。'),
  food('chicken-thigh', '鸡腿肉（熟、去皮）', 'protein', ['鸡腿', '鸡腿肉'], 180, [['一只去骨可食部分', 90]], '不含骨和皮。'),
  food('beef-lean', '瘦牛肉（熟）', 'protein', ['牛肉', '牛腱', '牛肉片'], 200, [['一份', 100]], '部位和脂肪含量会影响热量。'),
  food('pork-lean', '瘦猪肉（熟）', 'protein', ['猪肉', '里脊', '猪里脊'], 210, [['一份', 100]]),
  food('fish-steamed', '鱼肉（蒸熟）', 'protein', ['蒸鱼', '鱼', '白鱼肉'], 110, [['一份', 100]], '按较低脂鱼类可食肉估算，不含骨和调味油。'),
  food('salmon', '三文鱼', 'protein', ['鲑鱼', '三文鱼肉'], 208, [['一份', 100]]),
  food('shrimp', '虾仁（煮熟）', 'protein', ['虾', '白灼虾', '大虾'], 99, [['一份', 100]], '去头去壳后的可食重量。'),
  food('tofu-firm', '北豆腐', 'protein', ['老豆腐', '豆腐', '硬豆腐'], 98, [['一份', 100], ['一块', 200]], '按未加油烹调估算。'),
  food('tofu-soft', '南豆腐', 'protein', ['嫩豆腐', '软豆腐'], 57, [['一份', 100], ['一盒', 300]]),
  food('edamame', '毛豆（煮熟）', 'protein', ['枝豆', '毛豆仁'], 121, [['一份豆仁', 100]], '不含豆荚。'),
  food('milk-whole', '纯牛奶（全脂）', 'dairy', ['牛奶', '全脂奶', '纯奶'], 61, [['一杯', 250], ['一盒', 250]], '液体以克估算份量，接近同体积毫升数。'),
  food('milk-skim', '脱脂牛奶', 'dairy', ['脱脂奶', '低脂奶'], 35, [['一杯', 250]], '低脂奶通常高于脱脂奶，请优先看包装。'),
  food('yogurt-plain', '原味酸奶', 'dairy', ['酸奶', '发酵乳'], 85, [['一杯', 180], ['一小杯', 100]], '按常见加糖原味酸奶估算，不同品牌差异较大。'),
  food('yogurt-unsweetened', '无糖酸奶', 'dairy', ['无蔗糖酸奶', '无糖发酵乳'], 63, [['一杯', 180]], '无蔗糖不一定无添加糖，仍以包装标签为准。'),
  food('soy-milk', '豆浆（无糖）', 'drink', ['豆浆', '无糖豆浆', '豆乳'], 31, [['一杯', 250]], '豆水比例不同会改变热量。'),
  food('apple', '苹果', 'fruit', ['红苹果', '青苹果'], 52, [['一个中等大小', 180], ['半个', 90]], '去核后的可食重量。'),
  food('banana', '香蕉', 'fruit', ['芭蕉'], 89, [['一根', 100], ['半根', 50]], '不含果皮。'),
  food('orange', '橙子', 'fruit', ['橙', '甜橙'], 47, [['一个', 150]], '去皮可食重量。'),
  food('mandarin', '橘子', 'fruit', ['桔子', '柑橘', '砂糖橘'], 53, [['一个', 80]], '不含果皮。'),
  food('pear', '梨', 'fruit', ['雪梨', '香梨'], 51, [['一个', 180]], '去核可食重量。'),
  food('grapes', '葡萄', 'fruit', ['提子', '青提', '红提'], 69, [['一小碗', 150]]),
  food('watermelon', '西瓜', 'fruit', ['瓜瓤'], 30, [['一块可食部分', 250]], '不含瓜皮。'),
  food('strawberry', '草莓', 'fruit', ['鲜草莓'], 32, [['一小碗', 150]]),
  food('kiwi', '猕猴桃', 'fruit', ['奇异果'], 61, [['一个', 75]], '去皮可食重量。'),
  food('mango', '芒果', 'fruit', ['鲜芒果'], 60, [['一个可食部分', 150]], '不含果皮与果核。'),
  food('tomato', '番茄', 'vegetable', ['西红柿', '小番茄', '圣女果'], 18, [['一个', 150], ['一小碗', 100]]),
  food('cucumber', '黄瓜', 'vegetable', ['青瓜'], 15, [['一根', 200]]),
  food('broccoli', '西兰花（煮熟）', 'vegetable', ['西蓝花', '绿花菜'], 35, [['一份', 150]], '不含额外油脂。'),
  food('spinach', '菠菜（煮熟）', 'vegetable', ['菠菜叶'], 23, [['一份', 150]], '不含额外油脂。'),
  food('bok-choy', '小白菜', 'vegetable', ['青菜', '油菜', '上海青'], 15, [['一份', 150]], '不含额外油脂。'),
  food('carrot', '胡萝卜', 'vegetable', ['红萝卜'], 41, [['一根', 100]]),
  food('cabbage', '卷心菜', 'vegetable', ['包菜', '圆白菜', '洋白菜'], 25, [['一份', 150]], '不含额外油脂。'),
  food('mushroom', '鲜蘑菇', 'vegetable', ['蘑菇', '口蘑', '菌菇'], 22, [['一份', 100]], '不同菌菇略有差别，不含额外油脂。'),
  food('pumpkin', '南瓜（蒸熟）', 'vegetable', ['南瓜'], 26, [['一份', 150]], '不同品种含糖量差异较大。'),
  food('peanuts', '花生仁', 'snack', ['花生', '熟花生'], 567, [['一小把', 20]], '不含壳，未额外裹糖或油炸。'),
  food('almonds', '杏仁', 'snack', ['巴旦木', '杏仁仁'], 579, [['一小把', 20]]),
  food('walnuts', '核桃仁', 'snack', ['核桃'], 654, [['一小把', 20]], '不含壳。'),
  food('potato-chips', '薯片', 'snack', ['炸薯片', '膨化薯片'], 536, [['一小包', 40]], '品牌不同，以包装为准。'),
  food('chocolate', '巧克力', 'snack', ['牛奶巧克力'], 535, [['一小块', 10], ['一份', 25]], '不同可可、糖和乳含量差别较大。'),
  food('cola', '可乐（含糖）', 'drink', ['可乐', '汽水', '碳酸饮料'], 42, [['一罐', 330]], '不是无糖可乐；液体份量按克近似估算。'),
  food('coffee-black', '黑咖啡（无糖无奶）', 'drink', ['美式', '黑咖啡', '咖啡'], 2, [['一杯', 250]]),
  food('tea-unsweetened', '茶水（无糖）', 'drink', ['茶', '绿茶', '红茶', '乌龙茶'], 0, [['一杯', 250]], '不含糖、奶或配料。'),
  food('water', '饮用水', 'drink', ['水', '白开水', '矿泉水'], 0, [['一杯', 250], ['一瓶', 500]]),
  food('fried-rice', '蛋炒饭', 'mixed', ['炒饭', '扬州炒饭'], 180, [['一碗', 300]], '混合菜粗略估算；配料、炒油和份量差异很大。'),
  food('pork-dumplings', '猪肉水饺', 'mixed', ['饺子', '水饺', '肉饺'], 220, [['一个', 25], ['十个', 250]], '混合菜粗略估算；馅料、肥瘦比例和皮厚不同。'),
  food('pork-baozi', '猪肉包子', 'mixed', ['包子', '肉包'], 250, [['一个', 80]], '混合菜粗略估算，不同大小与馅料差别较大。'),
  food('tomato-egg', '番茄炒蛋', 'mixed', ['西红柿炒鸡蛋', '番茄炒鸡蛋', '西红柿炒蛋'], 105, [['一份', 200]], '混合菜粗略估算；油和糖的用量影响明显。'),
  food('kung-pao-chicken', '宫保鸡丁', 'mixed', ['宫爆鸡丁', '鸡丁'], 180, [['一份', 250]], '混合菜粗略估算；花生、油和酱汁比例影响明显。'),
  food('braised-pork', '红烧肉', 'mixed', ['红烧猪肉', '五花肉'], 400, [['一份', 150]], '混合菜粗略估算；肥瘦、酱汁和糖的用量影响明显。'),
  food('beef-noodle-soup', '牛肉汤面', 'mixed', ['牛肉面', '牛肉拉面', '拉面'], 100, [['一碗（含汤）', 600]], '整碗含汤重量的粗略估算，剩汤及面肉比例会显著影响结果。'),
  food('milk-tea', '珍珠奶茶', 'mixed', ['奶茶', '波霸奶茶'], 90, [['一杯', 500]], '整杯含配料的粗略估算，糖度、奶和珍珠用量差异很大。'),
]);

const FOOD_MAP = new Map(FOODS.map((entry) => [entry.id, entry]));
const trimText = (value) => value.trim();

export function getFood(id) { return FOOD_MAP.get(id); }

export function searchFoods(query = '', category = 'all') {
  const terms = String(query ?? '').trim().toLocaleLowerCase('zh-CN').split(/\s+/).filter(Boolean);
  return FOODS.filter((entry) => (category === 'all' || entry.category === category)
    && terms.every((term) => [entry.name, ...entry.aliases].some((text) => text.toLocaleLowerCase('zh-CN').includes(term))));
}

function validGrams(grams) {
  if (typeof grams !== 'number' || !Number.isFinite(grams) || grams <= 0 || grams > 10000) throw new Error('食物重量须大于 0 且不超过 10000 克。');
  return grams;
}

export function calculateCalories(foodId, grams) {
  const entry = getFood(foodId);
  if (!entry) throw new Error('未找到该食物，请重新选择或记为待补充。');
  return entry.kcalPer100g * validGrams(grams) / 100;
}

function textValue(value, field, maxLength, required = false) {
  if (value === undefined && !required) return '';
  if (typeof value !== 'string') throw new Error(`${field}格式不正确。`);
  const result = trimText(value);
  if ((required && !result) || result.length > maxLength) throw new Error(`${field}${required ? '不能为空，且' : ''}最多 ${maxLength} 个字。`);
  return result;
}

function validId(value, field) { return textValue(value, field, 200, true); }

function timestamp(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return Number.isFinite(value) ? new Date(value).getTime() : NaN;
  if (typeof value !== 'string') return NaN;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(?:Z|[+-]\d{2}:\d{2})?$/);
  if (!match) return NaN;
  const [, year, month, day, hour, minute, second = '0'] = match;
  const date = new Date(0);
  date.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)
    || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return NaN;
  return Date.parse(value);
}

function mealId() {
  return globalThis.crypto?.randomUUID?.() || `meal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function validItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 100) throw new Error('每次饮食请记录 1 到 100 种食物。');
  for (const item of items) if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('食物记录格式不正确。');
}

function normalizeMeal(input, now, snapshot) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('饮食记录格式不正确。');
  const current = timestamp(now);
  const eaten = timestamp(input.eatenAt);
  if (!Number.isFinite(current) || !Number.isFinite(eaten)) throw new Error('请填写有效的进食时间。');
  if (eaten > current) throw new Error('进食时间不能在未来。');
  const id = input.id === undefined && !snapshot ? mealId() : validId(input.id, '饮食记录编号');
  const workoutId = input.workoutId == null ? null : validId(input.workoutId, '关联运动编号');
  const note = textValue(input.note, '饮食小记', 200);
  validItems(input.items);
  const items = input.items.map((item) => {
    const foodId = item.foodId == null ? null : validId(item.foodId, '食物编号');
    const grams = validGrams(item.grams);
    const portionLabel = textValue(item.portionLabel, '份量说明', 80);
    if (foodId === null) {
      if (snapshot && item.kcalPer100g != null) throw new Error('待补充食物的参考热量应为空。');
      return { foodId: null, name: textValue(item.name, '待补充食物名称', 100, true), grams, portionLabel, kcalPer100g: null, kcal: null };
    }
    if (snapshot) {
      // A valid snapshot remains usable if its food was renamed or removed in a later database.
      const name = textValue(item.name, '食物名称', 100, true);
      const density = item.kcalPer100g;
      if (typeof density !== 'number' || !Number.isFinite(density) || density < 0 || density > 1000) throw new Error('食物参考热量须为 0 到 1000 千卡 / 100 克。');
      return { foodId, name, grams, portionLabel, kcalPer100g: density, kcal: density * grams / 100 };
    }
    const entry = getFood(foodId);
    if (!entry) throw new Error('未找到该食物，请重新选择或记为待补充。');
    return { foodId, name: entry.name, grams, portionLabel, kcalPer100g: entry.kcalPer100g, kcal: calculateCalories(foodId, grams) };
  });
  const created = snapshot ? timestamp(input.createdAt) : current;
  if (!Number.isFinite(created) || created > current) throw new Error('饮食记录创建时间不正确。');
  return { id, eatenAt: new Date(eaten).toISOString(), workoutId, note, items, createdAt: new Date(created).toISOString() };
}

export function makeMeal(input, now = Date.now()) { return normalizeMeal(input, now, false); }

/** Only round for display; unknown food remains visible separately from the known subtotal. */
export function mealTotals(mealOrItems) {
  const items = Array.isArray(mealOrItems) ? mealOrItems : mealOrItems?.items;
  if (!Array.isArray(items)) throw new Error('食物记录格式不正确。');
  return items.reduce((sum, item) => {
    if (!item || typeof item.kcal !== 'number' || !Number.isFinite(item.kcal)) sum.unknownCount += 1;
    else sum.kcal += item.kcal;
    return sum;
  }, { kcal: 0, unknownCount: 0 });
}

/** Validate saved meals atomically and recompute totals from their saved reference densities. */
export function parseMeals(raw, now = Date.now()) {
  if (!Array.isArray(raw)) throw new Error('饮食备份应为记录数组。');
  const ids = new Set();
  return raw.map((entry, index) => {
    try {
      const meal = normalizeMeal(entry, now, true);
      if (ids.has(meal.id)) throw new Error('存在重复的饮食记录编号。');
      ids.add(meal.id);
      return meal;
    } catch (error) { throw new Error(`第 ${index + 1} 条饮食记录无效：${error.message}`); }
  });
}
