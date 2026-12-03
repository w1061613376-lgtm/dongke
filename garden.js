import { localDateKey, getWeekDays } from './workout.js?v=2.1.1';

export const GARDEN_RULES = Object.freeze({ dailyMinutes: 60, weeklyDays: 5, minutesPerSun: 10, dailySun: 6, treeSun: 150 });
export const TREE_STAGES = Object.freeze([
  { name: '种子', threshold: 0, index: 0 },
  { name: '发芽', threshold: 6, index: 1 },
  { name: '小树苗', threshold: 30, index: 2 },
  { name: '长出树冠', threshold: 60, index: 3 },
  { name: '枝叶繁茂', threshold: 90, index: 4 },
  { name: '成熟树', threshold: 150, index: 5 },
].map(stage => Object.freeze(stage)));

const MINUTE = 60000;
const dayAt = key => new Date(`${key}T12:00:00`);
function shiftedDay(key, count) {
  const date = dayAt(key);
  date.setDate(date.getDate() + count);
  return localDateKey(date);
}
const mondayOf = key => getWeekDays(dayAt(key))[0].key;
const emptyDay = key => ({ key, ms: 0, sun: 0, qualified: false });
const rewardFor = count => count >= 7 ? 'special' : count >= 6 ? 'flower' : count >= 5 ? 'fruit' : 'none';
function timestamp(value) {
  // Reuse the app's strict calendar validation (including February 30 rejection).
  return localDateKey(value) ? new Date(value).getTime() : NaN;
}

function dailyMovement(records, now) {
  const intervals = [];
  for (const record of Array.isArray(records) ? records : []) {
    if (!record || record.endAt == null) continue;
    const start = timestamp(record.startAt);
    const end = Math.min(timestamp(record.endAt), now);
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) intervals.push([start, end]);
  }
  intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged = [];
  for (const [start, end] of intervals) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  const totals = new Map();
  for (const [start, end] of merged) {
    let cursor = start;
    while (cursor < end) {
      const nextMidnight = new Date(cursor);
      nextMidnight.setHours(24, 0, 0, 0);
      const boundary = Math.min(end, nextMidnight.getTime());
      if (!(boundary > cursor)) break;
      const key = localDateKey(cursor);
      totals.set(key, (totals.get(key) || 0) + boundary - cursor);
      cursor = boundary;
    }
  }
  return [...totals].sort(([a], [b]) => a.localeCompare(b)).map(([key, ms]) => ({
    key, ms,
    sun: Math.min(GARDEN_RULES.dailySun, Math.floor(ms / (GARDEN_RULES.minutesPerSun * MINUTE))),
    qualified: ms >= GARDEN_RULES.dailyMinutes * MINUTE,
  }));
}

function collectWeeks(days, thisWeek) {
  const map = new Map();
  for (const day of days) {
    const key = mondayOf(day.key);
    if (!map.has(key)) map.set(key, { key, qualifiedDays: 0, reward: 'none', qualifiedAt: null, flowerAt: null, perfectAt: null });
    const week = map.get(key);
    if (!day.qualified) continue;
    week.qualifiedDays += 1;
    if (week.qualifiedDays === 5) week.qualifiedAt = day.key;
    if (week.qualifiedDays === 6) week.flowerAt = day.key;
    if (week.qualifiedDays === 7) week.perfectAt = day.key;
    week.reward = rewardFor(week.qualifiedDays);
  }
  if (!map.has(thisWeek)) map.set(thisWeek, { key: thisWeek, qualifiedDays: 0, reward: 'none', qualifiedAt: null, flowerAt: null, perfectAt: null });
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

function collectTrees(days, weeks) {
  const fruitDays = new Set(weeks.filter(week => week.qualifiedAt).map(week => week.qualifiedAt));
  const flowerDays = new Set(weeks.filter(week => week.flowerAt).map(week => week.flowerAt));
  const perfectDays = new Set(weeks.filter(week => week.perfectAt).map(week => week.perfectAt));
  const trees = [];
  const weekOwners = new Map();
  let active = { index: 1, plantedAt: days[0]?.key || null, sun: 0, creditedMinutes: 0, fruits: 0, flowers: 0, specialFruits: 0 };
  for (const day of days) {
    let lastNurturedIndex = active.index;
    let remaining = day.sun;
    while (remaining > 0) {
      if (!active.plantedAt) active.plantedAt = day.key;
      lastNurturedIndex = active.index;
      const given = Math.min(remaining, GARDEN_RULES.treeSun - active.sun);
      active.sun += given;
      active.creditedMinutes += given * GARDEN_RULES.minutesPerSun;
      remaining -= given;
      if (active.sun === GARDEN_RULES.treeSun) {
        trees.push({ ...active, maturedAt: day.key });
        active = { index: active.index + 1, plantedAt: remaining ? day.key : null, sun: 0, creditedMinutes: 0, fruits: 0, flowers: 0, specialFruits: 0 };
      }
    }
    // The fifth qualifying day earns its fruit at 60 minutes, alongside that
    // day's sixth sunshine. It belongs to the tree receiving that final point.
    if (fruitDays.has(day.key)) {
      const tree = lastNurturedIndex <= trees.length ? trees[lastNurturedIndex - 1] : active;
      tree.fruits += 1;
      weekOwners.set(mondayOf(day.key), tree.index);
    }
    // Sixth/seventh-day decorations stay with the tree that earned this week's
    // fruit, including when that tree matured before the weekend.
    const owner = weekOwners.get(mondayOf(day.key));
    const decorated = owner && (owner <= trees.length ? trees[owner - 1] : active);
    if (decorated && flowerDays.has(day.key)) decorated.flowers += 1;
    if (decorated && perfectDays.has(day.key)) decorated.specialFruits += 1;
  }
  const stage = [...TREE_STAGES].reverse().find(item => active.sun >= item.threshold);
  const nextStage = TREE_STAGES[stage.index + 1];
  return { trees, activeTree: { ...active, stage, nextStage, remainingSun: nextStage.threshold - active.sun } };
}

function collectStreaks(weeks, thisWeek) {
  let previous = null;
  let run = 0;
  let best = 0;
  const unlockDates = new Map();
  const runs = new Map();
  for (const week of weeks) {
    if (week.qualifiedDays < GARDEN_RULES.weeklyDays) continue;
    run = previous && shiftedDay(previous, 7) === week.key ? run + 1 : 1;
    previous = week.key;
    best = Math.max(best, run);
    runs.set(week.key, run);
    for (const target of [2, 4, 8]) if (run >= target && !unlockDates.has(target)) unlockDates.set(target, week.qualifiedAt);
  }
  // An unfinished current week has not broken last week's streak yet.
  const current = runs.get(thisWeek) || runs.get(shiftedDay(thisWeek, -7)) || 0;
  return { current, best, unlockDates };
}

function collectBadges(days, weeks, trees, totalMs, streaks) {
  const badges = [];
  const qualifiedDays = days.filter(day => day.qualified);
  const qualifiedWeeks = weeks.filter(week => week.qualifiedAt);
  const perfectWeeks = weeks.filter(week => week.perfectAt);
  const hours = totalMs / (60 * MINUTE);
  function add({ id, title, series, glyph, target, current, unit, unlockedAt, description }) {
    const unlocked = current >= target;
    badges.push({ id, title, series, glyph, target, current, unit, unlocked, unlockedAt: unlocked ? unlockedAt : null, progress: Math.min(1, current / target), description });
  }
  add({ id: 'first-workout', title: '播下第一颗种子', series: '启程', glyph: '🌱', target: 1, current: days.length ? 1 : 0, unit: '次', unlockedAt: days[0]?.key, description: '保存第一次运动记录，开启你的花园。' });
  add({ id: 'first-hour', title: '第一个完整小时', series: '启程', glyph: '☀️', target: 1, current: qualifiedDays.length ? 1 : 0, unit: '天', unlockedAt: qualifiedDays[0]?.key, description: '一天累计运动达到 60 分钟。' });
  for (const target of [10, 30, 60, 100]) {
    let cumulative = 0;
    const reached = days.find(day => { cumulative += day.ms; return cumulative >= target * 60 * MINUTE; });
    add({ id: `hours-${target}`, title: `日积月累 · ${target} 小时`, series: '日积月累', glyph: '⏱️', target, current: hours, unit: '小时', unlockedAt: reached?.key, description: `累计运动 ${target} 小时，重叠时段只计算一次。` });
  }
  for (const target of [1, 4, 12, 24]) add({ id: `weeks-${target}`, title: `稳定节奏 · ${target} 周`, series: '稳定节奏', glyph: '📅', target, current: qualifiedWeeks.length, unit: '周', unlockedAt: qualifiedWeeks[target - 1]?.qualifiedAt, description: `累计 ${target} 周，每周至少 5 天运动满 60 分钟。` });
  for (const target of [2, 4, 8]) add({ id: `streak-${target}`, title: `连续进步 · ${target} 周`, series: '连续进步', glyph: '🔥', target, current: streaks.best, unit: '周', unlockedAt: streaks.unlockDates.get(target), description: `连续 ${target} 周完成每周目标，历史最好成绩会保留。` });
  for (const target of [1, 4, 12]) add({ id: `perfect-${target}`, title: `圆满一周 · ${target} 次`, series: '圆满一周', glyph: '🌈', target, current: perfectWeeks.length, unit: '次', unlockedAt: perfectWeeks[target - 1]?.perfectAt, description: `累计 ${target} 次一周 7 天完成每日目标。` });
  for (const target of [1, 3, 6, 12]) add({ id: `trees-${target}`, title: `我的花园 · ${target} 棵`, series: '我的花园', glyph: '🌳', target, current: trees.length, unit: '棵', unlockedAt: trees[target - 1]?.maturedAt, description: `养成 ${target} 棵成熟树，每棵需要 150 点阳光。` });
  return badges;
}

/** Recompute rewards from saved movement. No counters, decay, or claim state. */
export function getGardenProgress(records, now = Date.now()) {
  const current = timestamp(now);
  if (!Number.isFinite(current)) throw new Error('日期不正确。');
  const todayKey = localDateKey(current);
  const thisWeek = mondayOf(todayKey);
  const days = dailyMovement(records, current);
  const byDay = new Map(days.map(day => [day.key, day]));
  const weeks = collectWeeks(days, thisWeek);
  const currentWeek = {
    ...weeks.find(week => week.key === thisWeek),
    days: getWeekDays(current).map(day => ({ ...(byDay.get(day.key) || emptyDay(day.key)), label: day.label })),
  };
  const totalMs = days.reduce((sum, day) => sum + day.ms, 0);
  const totalSun = days.reduce((sum, day) => sum + day.sun, 0);
  const qualifiedWeeks = weeks.filter(week => week.qualifiedDays >= 5).length;
  const perfectWeeks = weeks.filter(week => week.qualifiedDays >= 7).length;
  const streaks = collectStreaks(weeks, thisWeek);
  const { trees, activeTree } = collectTrees(days, weeks);
  return {
    today: byDay.get(todayKey) || emptyDay(todayKey), days, totalMs, totalSun,
    completedDays: days.filter(day => day.qualified).length,
    qualifiedWeeks, perfectWeeks, currentStreak: streaks.current, bestStreak: streaks.best,
    fruits: qualifiedWeeks, flowers: weeks.filter(week => week.qualifiedDays >= 6).length,
    specialFruits: perfectWeeks, currentWeek, weeks, trees, activeTree,
    badges: collectBadges(days, weeks, trees, totalMs, streaks),
  };
}
