/** Shared, dependency-free workout calculations. All durations use elapsed time. */
export const ACTIVITIES = Object.freeze([
  { id: 'run', label: '跑步' },
  { id: 'walk', label: '健走' },
  { id: 'strength', label: '力量' },
  { id: 'ride', label: '骑行' },
  { id: 'yoga', label: '瑜伽' },
  { id: 'other', label: '其他' },
]);

const pad = (value) => String(value).padStart(2, '0');
const activityIds = new Set(ACTIVITIES.map((activity) => activity.id));

function timestamp(value) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return Number.isFinite(value) ? new Date(value).getTime() : NaN;
  if (typeof value !== 'string') return NaN;
  // Do not let Date.parse silently turn February 30 into a date in March.
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(?:Z|[+-]\d{2}:\d{2})?$/);
  if (!match) return NaN;
  const [, year, month, day, hour, minute, second = '0'] = match;
  const calendar = new Date(0);
  calendar.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  if (calendar.getUTCFullYear() !== Number(year) || calendar.getUTCMonth() !== Number(month) - 1
    || calendar.getUTCDate() !== Number(day) || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return NaN;
  return Date.parse(value);
}

function recordId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `workout-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/** Validate closed rest intervals without changing their order or the workout endpoints. */
export function normalizePauses(pauses, startAt, endAt) {
  if (pauses === undefined) return [];
  if (!Array.isArray(pauses)) throw new Error('暂停记录格式不正确。');
  const start = timestamp(startAt);
  const end = timestamp(endAt);
  if (![start, end].every(Number.isFinite) || end < start) throw new Error('暂停记录的运动起止时间不正确。');
  let previousEnd = start;
  return Array.from(pauses, (pause) => {
    if (!pause || typeof pause !== 'object' || Array.isArray(pause)) throw new Error('暂停记录格式不正确。');
    const pauseStart = timestamp(pause.startAt);
    const pauseEnd = timestamp(pause.endAt);
    if (![pauseStart, pauseEnd].every(Number.isFinite) || pauseEnd <= pauseStart) throw new Error('暂停结束时间必须晚于暂停开始时间。');
    if (pauseStart < start || pauseEnd > end) throw new Error('暂停时间必须在本次运动的开始与结束时间之间。');
    if (pauseStart < previousEnd) throw new Error('暂停记录必须按时间排列，且不能重叠。');
    previousEnd = pauseEnd;
    return { startAt: new Date(pauseStart).toISOString(), endAt: new Date(pauseEnd).toISOString() };
  });
}

/** Validate and normalize a completed workout. Throws a user-facing Chinese error. */
export function makeRecord(input, now = Date.now()) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('运动记录格式不正确。');
  if (!activityIds.has(input.activity)) throw new Error('请选择有效的运动项目。');
  const start = timestamp(input.startAt);
  const end = timestamp(input.endAt);
  const current = timestamp(now);
  if (![start, end, current].every(Number.isFinite)) throw new Error('请填写有效的开始时间和结束时间。');
  if (end <= start) throw new Error('结束时间必须晚于开始时间。');
  if (start > current) throw new Error('开始时间不能在未来。');
  if (end > current + 1000) throw new Error('结束时间不能在未来。');
  if (input.note !== undefined && typeof input.note !== 'string') throw new Error('运动感受必须是文字。');
  const note = (input.note || '').trim();
  if (note.length > 200) throw new Error('运动感受最多填写 200 个字。');
  const pauses = normalizePauses(input.pauses, start, end);
  return {
    id: recordId(), activity: input.activity,
    startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString(),
    ...(pauses.length ? { pauses } : {}),
    note, createdAt: new Date(current).toISOString(),
  };
}

/** Return actual movement ranges, excluding rest intervals; invalid records contribute nothing. */
export function workoutIntervals(record) {
  const start = timestamp(record && record.startAt);
  const end = timestamp(record && record.endAt);
  if (![start, end].every(Number.isFinite) || end <= start) return [];
  let pauses;
  try { pauses = normalizePauses(record.pauses, start, end); } catch { return []; }
  const intervals = [];
  let cursor = start;
  for (const pause of pauses) {
    const pauseStart = timestamp(pause.startAt);
    if (pauseStart > cursor) intervals.push([cursor, pauseStart]);
    cursor = timestamp(pause.endAt);
  }
  if (cursor < end) intervals.push([cursor, end]);
  return intervals;
}

/** Recalculate active duration from timestamps, never from an imported duration field. */
export function durationMs(record) {
  return workoutIntervals(record).reduce((sum, [start, end]) => sum + end - start, 0);
}

function wholeSeconds(ms) {
  return Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0;
}

export function formatDuration(ms) {
  const seconds = wholeSeconds(ms);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  const parts = [];
  if (hours) parts.push(`${hours} 小时`);
  if (minutes) parts.push(`${minutes} 分钟`);
  if (remainder || parts.length === 0) parts.push(`${remainder} 秒`);
  return parts.join(' ');
}

export function formatTimer(ms) {
  const seconds = wholeSeconds(ms);
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
}

export function localDateKey(dateLike) {
  const date = new Date(timestamp(dateLike));
  if (!Number.isFinite(date.getTime())) return '';
  return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toLocalInputValue(dateLike) {
  const date = new Date(timestamp(dateLike));
  if (!Number.isFinite(date.getTime())) return '';
  return `${localDateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Calendar arithmetic keeps local Mondays correct across daylight-saving changes. */
export function getWeekDays(now = Date.now()) {
  const monday = new Date(timestamp(now));
  if (!Number.isFinite(monday.getTime())) throw new Error('日期不正确。');
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return ['一', '二', '三', '四', '五', '六', '日'].map((label, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return { key: localDateKey(date), label, date };
  });
}

/** A workout belongs to its local start day, including workouts crossing midnight. */
export function getStats(records, now = Date.now()) {
  const today = localDateKey(now);
  const weekKeys = new Set(getWeekDays(now).map((day) => day.key));
  const totalDays = new Set();
  const weekDays = new Set();
  const stats = { totalMs: 0, totalCount: 0, totalDays: 0, weekMs: 0, weekCount: 0, weekDays: 0, todayMs: 0, todayCount: 0 };
  for (const record of records) {
    const ms = durationMs(record);
    const key = localDateKey(record.startAt);
    if (!key || ms <= 0) continue;
    stats.totalMs += ms;
    stats.totalCount += 1;
    totalDays.add(key);
    if (weekKeys.has(key)) {
      stats.weekMs += ms;
      stats.weekCount += 1;
      weekDays.add(key);
    }
    if (key === today) {
      stats.todayMs += ms;
      stats.todayCount += 1;
    }
  }
  stats.totalDays = totalDays.size;
  stats.weekDays = weekDays.size;
  return stats;
}

/** Parse a versioned backup atomically: any invalid record rejects the entire import. */
export function parseBackup(text, now = Date.now()) {
  let payload;
  try { payload = JSON.parse(text); } catch { throw new Error('备份文件不是有效的 JSON 文件。'); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) || payload.version !== 1 || !Array.isArray(payload.records)) {
    throw new Error('备份格式不正确，请选择本应用导出的备份文件。');
  }
  const ids = new Set();
  const records = payload.records.map((raw, index) => {
    try {
      const normalized = makeRecord(raw, now);
      if (typeof raw.id !== 'string' || !raw.id.trim() || raw.id.length > 200) throw new Error('记录编号不正确。');
      if (ids.has(raw.id)) throw new Error('存在重复的记录编号。');
      ids.add(raw.id);
      normalized.id = raw.id;
      if (raw.createdAt !== undefined) {
        const created = timestamp(raw.createdAt);
        if (!Number.isFinite(created) || created > timestamp(now) + 1000) throw new Error('记录创建时间不正确。');
        normalized.createdAt = new Date(created).toISOString();
      }
      return normalized;
    } catch (error) { throw new Error(`第 ${index + 1} 条记录无效：${error.message}`); }
  });
  return { version: 1, records };
}
