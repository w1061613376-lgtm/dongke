import { parseBackup } from './workout.js';
import { parseMeals } from './nutrition.js';

export function parseJournalBackup(text, now = Date.now()) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('备份文件不是有效的 JSON 文件。'); }
  if (!raw || ![1, 2].includes(raw.version)) throw new Error('备份版本不支持，请选择动刻导出的备份。');
  if (raw.version === 2 && !Array.isArray(raw.meals)) throw new Error('饮食备份格式不正确。');
  const { records } = parseBackup(JSON.stringify({ ...raw, version: 1 }), now);
  const meals = parseMeals(raw.meals === undefined ? [] : raw.meals, now);
  return { version: 2, records, meals };
}

export function mergeJournalBackup(next, imported) {
  let addedRecords = 0;
  let addedMeals = 0;
  const ids = new Map(next.records.map(record => [record.id, record]));
  const signature = record => `${record.activity}|${record.startAt}|${record.endAt}`;
  const signatures = new Map(next.records.map(record => [signature(record), record.id]));
  const mappedIds = new Map();
  for (const record of imported.records) {
    const existing = ids.get(record.id);
    if (existing) { mappedIds.set(record.id, existing.id); continue; }
    const same = signatures.get(signature(record));
    if (same) { mappedIds.set(record.id, same); continue; }
    next.records.push(record);
    ids.set(record.id, record);
    signatures.set(signature(record), record.id);
    mappedIds.set(record.id, record.id);
    addedRecords += 1;
  }
  const mealIds = new Set(next.meals.map(meal => meal.id));
  for (const meal of imported.meals) {
    if (mealIds.has(meal.id)) continue;
    const workoutId = mappedIds.get(meal.workoutId) || (ids.has(meal.workoutId) ? meal.workoutId : null);
    next.meals.push({ ...meal, workoutId });
    mealIds.add(meal.id);
    addedMeals += 1;
  }
  return { addedRecords, addedMeals };
}
