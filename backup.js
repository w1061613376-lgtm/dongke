import { parseBackup } from './workout.js?v=2.1.2';
import { parseMeals } from './nutrition.js?v=2.1.2';

export function parseJournalBackup(text, now = Date.now()) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('备份文件不是有效的 JSON 文件。'); }
  if (!raw || ![1, 2].includes(raw.version)) throw new Error('备份版本不支持，请选择动刻导出的备份。');
  if (raw.version === 2 && !Array.isArray(raw.meals)) throw new Error('饮食备份格式不正确。');
  const { records } = parseBackup(JSON.stringify({ ...raw, version: 1 }), now);
  const meals = parseMeals(raw.meals === undefined ? [] : raw.meals, now);
  return { version: 2, records, meals };
}

const recordContent = record => JSON.stringify([record.activity, record.startAt, record.endAt, record.note || '', record.pauses || []]);
const mealContent = meal => JSON.stringify([
  meal.eatenAt, meal.workoutId || null, meal.note || '',
  meal.items.map(item => [item.foodId, item.name, item.grams, item.portionLabel || '', item.kcalPer100g]),
]);

function groupRecords(records) {
  const groups = new Map();
  for (const record of records) {
    const signature = recordContent(record);
    const group = groups.get(signature) || [];
    group.push(record);
    groups.set(signature, group);
  }
  return groups;
}

function planJournalBackup(current, imported) {
  const preview = { addedRecords: 0, addedMeals: 0, skippedRecords: 0, skippedMeals: 0, conflicts: [] };
  const records = [...current.records];
  const meals = [...current.meals];
  const ids = new Map(current.records.map(record => [record.id, record]));
  const incomingIds = new Set(imported.records.map(record => record.id));
  const localGroups = groupRecords(current.records);
  const incomingGroups = groupRecords(imported.records);
  const mappedIds = new Map();
  for (const record of imported.records) {
    const existing = ids.get(record.id);
    if (existing) {
      mappedIds.set(record.id, existing.id);
      if (recordContent(existing) === recordContent(record)) preview.skippedRecords += 1;
      else preview.conflicts.push({ kind: 'record', id: record.id, local: existing, incoming: record });
      continue;
    }
    const signature = recordContent(record);
    const candidates = localGroups.get(signature) || [];
    // Deduplicate only an unambiguous copy already on this device. Never merge
    // distinct entries inside the incoming backup or into an ID it also owns.
    if (candidates.length === 1 && incomingGroups.get(signature).length === 1 && !incomingIds.has(candidates[0].id)) {
      mappedIds.set(record.id, candidates[0].id);
      preview.skippedRecords += 1;
      continue;
    }
    records.push({ ...record });
    mappedIds.set(record.id, record.id);
    preview.addedRecords += 1;
  }
  const recordIds = new Set(records.map(record => record.id));
  const mealIds = new Map(current.meals.map(meal => [meal.id, meal]));
  for (const meal of imported.meals) {
    const workoutId = mappedIds.get(meal.workoutId) || (recordIds.has(meal.workoutId) ? meal.workoutId : null);
    const incoming = { ...meal, workoutId, items: meal.items.map(item => ({ ...item })) };
    const existing = mealIds.get(meal.id);
    if (existing) {
      if (mealContent(existing) === mealContent(incoming)) preview.skippedMeals += 1;
      else preview.conflicts.push({ kind: 'meal', id: meal.id, local: existing, incoming });
      continue;
    }
    meals.push(incoming);
    preview.addedMeals += 1;
  }
  return { preview, records, meals };
}

/** Compare validated backups without changing either input or guessing which edit is newer. */
export function previewJournalBackup(current, imported) {
  return planJournalBackup(current, imported).preview;
}

/** Apply only explicit conflict choices, atomically with all non-conflicting additions. */
export function mergeJournalBackup(next, imported, resolutions = {}) {
  const { preview, records, meals } = planJournalBackup(next, imported);
  for (const conflict of preview.conflicts) {
    const key = `${conflict.kind}:${conflict.id}`;
    if (!Object.prototype.hasOwnProperty.call(resolutions, key) || !['local', 'backup'].includes(resolutions[key])) {
      throw new Error('备份中有内容不同的记录，请先选择保留本机或使用备份。');
    }
  }
  let updatedRecords = 0;
  let updatedMeals = 0;
  const recordIndexes = new Map(records.map((entry, index) => [entry.id, index]));
  const mealIndexes = new Map(meals.map((entry, index) => [entry.id, index]));
  for (const conflict of preview.conflicts) {
    if (resolutions[`${conflict.kind}:${conflict.id}`] === 'local') continue;
    const entries = conflict.kind === 'record' ? records : meals;
    const indexes = conflict.kind === 'record' ? recordIndexes : mealIndexes;
    const index = indexes.get(conflict.id);
    entries[index] = { ...conflict.incoming };
    if (conflict.kind === 'record') updatedRecords += 1;
    else updatedMeals += 1;
  }
  next.records = records;
  next.meals = meals;
  return { ...preview, updatedRecords, updatedMeals };
}
