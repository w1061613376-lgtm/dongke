import { ACTIVITIES, makeRecord, durationMs, normalizePauses, formatDuration, formatTimer, localDateKey, toLocalInputValue, getWeekDays, getStats } from './workout.js?v=2.1.2';
import { parseJournalBackup, previewJournalBackup, mergeJournalBackup } from './backup.js?v=2.1.2';
import { createFoodUI } from './food-ui.js?v=2.1.2';
import { getGardenProgress } from './garden.js?v=2.1.2';
import { createGardenUI } from './garden-ui.js?v=2.1.2';

const $ = (selector) => document.querySelector(selector);
const STORAGE_KEY = 'dongke.personal.v1';
const paths = {
  food: '<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v19M4 6h6M20 3c-4 3-4 9 0 10V3Zm0 10v9"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="m8 5 11 7-11 7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6zM9 12l2 2 4-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  edit: '<path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  flag: '<path d="M5 21V4m0 0c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m4 0h4m-10 3h2"/>',
  'arrow-right': '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  'chevron-left': '<path d="m14 6-6 6 6 6"/>',
  'chevron-right': '<path d="m10 6 6 6-6 6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4M10 5h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  run: '<circle cx="15" cy="4" r="2"/><path d="m9 8 4-1 3 5 4 1M4 12l4-4m5 0-2 6 5 3-1 5M11 14l-4 5H3"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m7 13 2-5 4-1 3 6h4M13 8l-2 6 4 8M11 14l-4 8"/>',
  strength: '<path d="m6 4-2 2 14 14 2-2M4 10l6-6M14 20l6-6M2 8l6-6M16 22l6-6"/>',
  ride: '<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="m5 17 5-10 5 10H5m9-13h3l2 13M8 7h5"/>',
  yoga: '<circle cx="12" cy="4" r="2"/><path d="M12 8v7m-7-3 4-4h6l4 4M8 14l-5 5h18l-5-5M12 15l4 4m-4-4-4 4"/>',
  other: '<path d="M20 13c-2 4-8 8-8 8S4 16 3 12c-2-6 6-10 9-4 3-6 11-2 9 4"/>',
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.activity}</svg>`;
function icons(root = document) { root.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = icon(node.dataset.icon); }); }
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const activityLabel = (id) => ACTIVITIES.find((item) => item.id === id)?.label || '运动';
const clockTime = (value) => new Date(value).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
const dateLabel = (value) => new Date(value).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });
const minuteValue = (ms) => Number((ms / 60000).toFixed(1)).toLocaleString('zh-CN');
function inputTime(value) {
  const date = new Date(value);
  return `${toLocalInputValue(date)}:${String(date.getSeconds()).padStart(2, '0')}`;
}
const freshState = () => ({ version: 2, records: [], meals: [], active: null, goalMinutes: 60, gardenPlanVersion: 1, gardenStyle: {} });
let state = freshState();
let storageHealthy = true;
let selectedActivity = 'run';
let currentPage = 'today';
let displayedMonth = new Date();
displayedMonth.setDate(1);
displayedMonth.setHours(0, 0, 0, 0);
let selectedDay = null;
let formContext = null;
let confirmAction = null;
let installPrompt = null;
let toastTimeout;
let todayKey = localDateKey(Date.now());
let commitQueue = Promise.resolve();
let timerBusy = false;
let recordSubmitting = false;
let foodUI;
let gardenUI;
let pendingImport = null;
let importBusy = false;

function warnStorage(message) {
  $('#storage-warning').textContent = message;
  $('#storage-warning').hidden = false;
}
function readState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return freshState();
  const saved = JSON.parse(raw);
  const validated = parseJournalBackup(raw);
  if (!Number.isInteger(saved.goalMinutes) || saved.goalMinutes < 1 || saved.goalMinutes > 1440) throw new Error('每日目标数据不正确');
  let active = null;
  if (saved.active) {
    const item = saved.active;
    if (!ACTIVITIES.some((entry) => entry.id === item.activity) || typeof item.id !== 'string' || !item.id
      || typeof item.startAt !== 'string' || !Number.isFinite(Date.parse(item.startAt))) throw new Error('进行中的运动数据不正确');
    if (item.endAt && (!Number.isFinite(Date.parse(item.endAt)) || Date.parse(item.endAt) <= Date.parse(item.startAt))) throw new Error('结束时间数据不正确');
    active = { id: item.id, activity: item.activity, startAt: item.startAt, endAt: item.endAt || null };
    // A running session has no end yet. Validate its closed breaks independently
    // of the current clock so a clock correction cannot erase the saved session.
    const pauses = normalizePauses(item.pauses, item.startAt, item.endAt || item.pausedAt || '9999-12-31T23:59:59.999Z');
    if (pauses.length) active.pauses = pauses;
    if (item.pausedAt != null) {
      const paused = Date.parse(item.pausedAt);
      if (item.endAt || typeof item.pausedAt !== 'string' || !localDateKey(item.pausedAt)
        || paused < Date.parse(pauses.at(-1)?.endAt || item.startAt)) throw new Error('暂停时间数据不正确');
      active.pausedAt = new Date(paused).toISOString();
    }
  }
  // Adopt the agreed 60-minute plan once; later personal goal changes stay intact.
  const gardenStyle = saved.gardenStyle && typeof saved.gardenStyle === 'object' && !Array.isArray(saved.gardenStyle)
    ? Object.fromEntries(Object.entries(saved.gardenStyle).filter(([key, value]) => ['species', 'pot', 'scene'].includes(key) && typeof value === 'string')) : {};
  return { ...validated, active, goalMinutes: saved.gardenPlanVersion === 1 ? saved.goalMinutes : 60, gardenPlanVersion: 1, gardenStyle };
}
function loadState() {
  try {
    state = readState();
    storageHealthy = true;
    $('#storage-warning').hidden = true;
  } catch (error) {
    storageHealthy = false;
    warnStorage('暂时无法读取本机记录，已暂停保存以保护原数据。请允许浏览器存储；如果数据损坏，可在“我的空间”导出原始数据，或导入有效备份进行恢复。');
    console.warn('无法读取运动记录', error);
  }
}
function withStorageLock(action) {
  // Web Locks coordinate tabs. The queue also serializes this page on older browsers.
  const run = () => navigator.locks?.request
    ? navigator.locks.request(STORAGE_KEY, { mode: 'exclusive' }, action)
    : action();
  const pending = commitQueue.then(run, run);
  commitQueue = pending.catch(() => {});
  return pending;
}
async function commit(change, onError) {
  try {
    return await withStorageLock(() => {
      if (!storageHealthy) throw new Error('本机存储暂不可用，请先查看页面顶部的提示。');
      const next = readState();
      change(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      state = next;
      $('#storage-warning').hidden = true;
      return true;
    });
  } catch (error) {
    onError?.(error);
    if (error.name === 'QuotaExceededError' || error.name === 'SecurityError') warnStorage('本机存储空间不足或被浏览器禁用，本次修改尚未保存。请导出备份并检查浏览器存储设置。');
    toast(error.message || '未能保存，请稍后重试。');
    return false;
  }
}
function toast(message) {
  clearTimeout(toastTimeout);
  $('#toast-message').textContent = message;
  $('#toast').hidden = false;
  toastTimeout = setTimeout(() => { $('#toast').hidden = true; }, 4000);
}
function navigate(page, changeHash = true) {
  if (!['today', 'records', 'food', 'garden', 'settings'].includes(page)) page = 'today';
  currentPage = page;
  document.querySelectorAll('.page-section').forEach((section) => { section.hidden = section.id !== `page-${page}`; });
  document.querySelectorAll('[data-page]').forEach((button) => {
    const active = button.dataset.page === page;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  if (changeHash) history.replaceState(null, '', `#${page}`);
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}
function renderActivities() {
  const selected = state.active?.activity || selectedActivity;
  $('#activity-options').innerHTML = ACTIVITIES.map((activity) => `<button class="activity-option ${selected === activity.id ? 'active' : ''}" data-activity="${activity.id}" aria-pressed="${selected === activity.id}" ${state.active ? 'disabled' : ''}>${icon(activity.id)}<span>${activity.label}</span></button>`).join('');
}
function activeDuration(active, now = Date.now()) {
  return active ? durationMs({ ...active, endAt: active.endAt || active.pausedAt || now }) : 0;
}
const activeSnapshot = active => JSON.stringify(active);
function renderTimer() {
  const active = state.active;
  const elapsed = activeDuration(active);
  const paused = Boolean(active?.pausedAt);
  $('#timer-digits').textContent = formatTimer(elapsed);
  $('#timer-digits').setAttribute('aria-label', `运动时长 ${formatDuration(elapsed)}`);
  $('#start-time').textContent = active ? clockTime(active.startAt) : '--:--:--';
  $('#end-time').textContent = active?.endAt ? clockTime(active.endAt) : '--:--:--';
  $('#timer-state').innerHTML = `<span class="status-dot"></span>${active ? active.endAt ? '运动已结束' : paused ? '已暂停 · 休息中' : '运动进行中' : '准备开始'}`;
  $('#timer-button-label').textContent = active ? active.endAt ? '确认时长并打卡' : '结束运动' : '开始运动';
  $('#timer-button > [data-icon]').innerHTML = icon(active ? active.endAt ? 'check' : 'stop' : 'play');
  $('#timer-ring').style.setProperty('--progress', `${Math.min(100, elapsed / (state.goalMinutes * 60000) * 100)}%`);
  $('.timer-visual').classList.toggle('running', Boolean(active && !active.endAt && !paused));
  $('.timer-visual').classList.toggle('paused', paused);
  $('#pause-timer').hidden = !active || Boolean(active.endAt);
  $('#pause-timer-label').textContent = paused ? '继续运动' : '暂停休息';
  $('#pause-timer > [data-icon]').innerHTML = icon(paused ? 'play' : 'pause');
  $('#pause-timer').disabled = timerBusy;
  $('#timer-button').disabled = timerBusy;
  $('#timer-help').innerHTML = `${icon('shield')}${active ? active.endAt ? '已扣除休息时间，确认后记入统计' : paused ? '休息不计时，刷新后也会保持暂停' : '需要休息可点暂停，锁屏时仍继续计时' : '运动中可以暂停休息，只记录实际运动时长'}`;
  $('#cancel-timer').hidden = !active;
}
function emptyState(text, subtitle, action = false) {
  return `<div class="empty-state"><span class="empty-icon">${icon('activity')}</span><p>${text}</p><small>${subtitle}</small>${action ? '<button class="text-button" data-empty-start>开启你的第一次运动 →</button>' : ''}</div>`;
}
function recordRows(records) {
  return records.map((record) => {
    const sameDay = localDateKey(record.startAt) === localDateKey(record.endAt);
    const rest = new Date(record.endAt) - new Date(record.startAt) - durationMs(record);
    return `<article class="record-row"><span class="record-activity-icon">${icon(record.activity)}</span><div class="record-main"><strong>${activityLabel(record.activity)}</strong><span class="record-date">${dateLabel(record.startAt)}</span><span class="record-times">${clockTime(record.startAt)} → ${sameDay ? '' : `${dateLabel(record.endAt)} `}${clockTime(record.endAt)}</span>${rest > 0 ? `<span class="record-times">已扣除休息 ${formatDuration(rest)}</span>` : ''}${record.note ? `<p class="record-note">${escapeHtml(record.note)}</p>` : ''}${foodUI?.linkedSummary(record) || ''}</div><div class="record-duration">${formatDuration(durationMs(record))}<span>已完成打卡</span></div><div class="record-actions"><button class="icon-button" data-edit="${escapeHtml(record.id)}" aria-label="编辑${activityLabel(record.activity)}记录">${icon('edit')}</button><button class="icon-button" data-delete="${escapeHtml(record.id)}" aria-label="删除${activityLabel(record.activity)}记录">${icon('trash')}</button></div></article>`;
  }).join('');
}
function sortedRecords() { return [...state.records].sort((a, b) => new Date(b.startAt) - new Date(a.startAt)); }
function renderDashboard(garden) {
  const stats = getStats(state.records);
  // Targets and growth use elapsed time once, split over the actual local days.
  stats.todayMs = garden.today.ms;
  stats.totalMs = garden.totalMs;
  stats.totalDays = garden.days.length;
  stats.weekMs = garden.currentWeek.days.reduce((sum, day) => sum + day.ms, 0);
  $('#today-date').textContent = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
  $('#today-status').textContent = stats.todayCount ? `今天已完成 ${stats.todayCount} 次打卡` : '新的一天，动起来';
  $('#today-minutes').textContent = minuteValue(stats.todayMs);
  $('#goal-value').textContent = state.goalMinutes;
  const percent = Math.min(100, stats.todayMs / (state.goalMinutes * 60000) * 100);
  $('#goal-progress-fill').style.width = `${percent}%`;
  $('#goal-progress').setAttribute('aria-valuenow', Math.floor(percent));
  $('#goal-percent').textContent = `${Math.floor(percent)}%`;
  $('#goal-description').textContent = percent >= 100 ? '今日目标已完成，记得好好休息' : stats.todayMs ? `距离今日目标还有 ${Math.ceil(state.goalMinutes - stats.todayMs / 60000)} 分钟` : '从第一分钟开始，慢慢来就好';
  $('#total-minutes').innerHTML = `${minuteValue(stats.totalMs)} <small>分钟</small>`;
  $('#total-count').innerHTML = `${stats.totalCount} <small>次</small>`;
  $('#total-days').innerHTML = `${stats.totalDays} <small>天</small>`;
  const days = getWeekDays();
  const totals = garden.currentWeek.days.map(day => day.ms);
  const max = Math.max(...totals, state.goalMinutes * 60000);
  $('#week-chart').innerHTML = days.map((day, index) => `<div class="week-day ${day.key === localDateKey(Date.now()) ? 'is-today' : ''}" title="${day.key}：${formatDuration(totals[index])}"><div class="bar-space"><div class="week-bar" style="height:${Math.max(6, totals[index] / max * 100)}%"></div></div><span>${day.label}</span></div>`).join('');
  $('#week-range').textContent = `${days[0].date.getMonth() + 1}.${days[0].date.getDate()} – ${days[6].date.getMonth() + 1}.${days[6].date.getDate()}`;
  $('#week-total').textContent = minuteValue(stats.weekMs);
  const recent = sortedRecords().slice(0, 3);
  $('#recent-records').innerHTML = recent.length ? recordRows(recent) : emptyState('还没有运动记录，今天就是一个好开始', '开始一次运动，让第一份坚持在这里留下来。', true);
}
function renderCalendar() {
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();
  $('#calendar-month').textContent = `${year} 年 ${month + 1} 月`;
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const offset = (first.getDay() + 6) % 7;
  const recordedDays = new Set(state.records.map((record) => localDateKey(record.startAt)));
  let calendar = '<span></span>'.repeat(offset);
  for (let day = 1; day <= last.getDate(); day += 1) {
    const key = localDateKey(new Date(year, month, day));
    const hasRecords = recordedDays.has(key);
    calendar += `<button class="calendar-day ${key === todayKey ? 'today' : ''} ${key === selectedDay ? 'selected' : ''} ${hasRecords ? 'has-records' : ''}" data-date="${key}" aria-label="${year}年${month + 1}月${day}日${hasRecords ? '，有运动记录' : ''}" aria-pressed="${key === selectedDay}">${day}${hasRecords ? '<span class="day-dot"></span>' : ''}</button>`;
  }
  $('#calendar-grid').innerHTML = calendar;
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const records = sortedRecords().filter((record) => selectedDay ? localDateKey(record.startAt) === selectedDay : localDateKey(record.startAt).startsWith(prefix));
  $('#record-list-title').textContent = selectedDay ? `${Number(selectedDay.slice(5, 7))} 月 ${Number(selectedDay.slice(8))} 日` : '本月记录';
  $('#clear-date-filter').hidden = !selectedDay;
  $('#record-month-summary').textContent = `${records.length} 次打卡 · 累计 ${formatDuration(records.reduce((sum, record) => sum + durationMs(record), 0))}`;
  $('#all-records').innerHTML = records.length ? recordRows(records) : emptyState('这里还没有运动记录', selectedDay ? '休息也是计划的一部分，按自己的节奏来。' : '记录每一次开始，也记住每一次坚持。');
}
function render() {
  const garden = getGardenProgress(state.records);
  renderActivities();
  renderTimer();
  renderDashboard(garden);
  if (currentPage === 'records') renderCalendar();
  foodUI?.render();
  gardenUI?.render(garden);
  if (document.activeElement !== $('#goal-input')) $('#goal-input').value = state.goalMinutes;
  $('#backup-info').textContent = `当前设备共有 ${state.records.length} 条运动记录、${state.meals.length} 餐饮食记录`;
}
async function startOrFinish() {
  if (timerBusy) return;
  timerBusy = true;
  renderTimer();
  try {
    loadState();
    if (!storageHealthy) { toast('请先查看页面顶部的存储提示。'); return; }
    const active = state.active;
    const now = new Date().toISOString();
    if (!active) {
      const activity = selectedActivity;
      const ok = await commit((next) => {
        if (next.active) throw new Error('已有一场运动正在进行，请先结束本次运动。');
        next.active = { id: globalThis.crypto?.randomUUID?.() || `session-${Date.now()}-${Math.random().toString(36).slice(2)}`, activity, startAt: now, endAt: null };
      });
      if (ok) { render(); toast('运动开始！按自己的节奏来。'); }
      return;
    }
    if (!active.endAt) {
      if (activeDuration(active) < 1000) { toast('实际运动不足 1 秒，请继续运动后再结束。'); return; }
      const ok = await commit((next) => {
        if (activeSnapshot(next.active) !== activeSnapshot(active)) throw new Error('运动状态已在其他页面更新，请重新查看。');
        closePause(next.active, now);
        next.active.endAt = now;
      });
      if (!ok) return;
    }
    renderTimer();
    openRecordDialog('finish', state.active);
  } finally {
    timerBusy = false;
    loadState();
    renderTimer();
  }
}
function closePause(active, now) {
  if (!active.pausedAt) return;
  if (Date.parse(now) < Date.parse(active.pausedAt)) throw new Error('当前时间早于暂停时间，请检查设备时间后重试。');
  if (Date.parse(now) > Date.parse(active.pausedAt)) {
    active.pauses = [...(active.pauses || []), { startAt: active.pausedAt, endAt: now }];
  }
  delete active.pausedAt;
}
async function pauseOrResume() {
  if (timerBusy || !state.active || state.active.endAt) return;
  const snapshot = activeSnapshot(state.active);
  const wasPaused = Boolean(state.active.pausedAt);
  timerBusy = true;
  renderTimer();
  try {
    const now = new Date().toISOString();
    const ok = await commit(next => {
      if (activeSnapshot(next.active) !== snapshot) throw new Error('运动状态已在其他页面更新，请重新查看。');
      if (wasPaused) closePause(next.active, now);
      else {
        if (Date.parse(now) < Date.parse(next.active.pauses?.at(-1)?.endAt || next.active.startAt)) throw new Error('当前时间早于运动时间，请检查设备时间后重试。');
        next.active.pausedAt = now;
      }
    });
    if (ok) toast(wasPaused ? '继续运动，计时已恢复。' : '已暂停，好好休息，休息时间不会计入运动。');
  } finally {
    timerBusy = false;
    loadState();
    renderTimer();
  }
}
const recordSnapshot = (record) => JSON.stringify([record.id, record.activity, record.startAt, record.endAt, record.note || '', record.createdAt, record.pauses || []]);
function openRecordDialog(mode = 'manual', record = null) {
  const now = new Date();
  if (mode === 'manual') record = { activity: selectedActivity, startAt: new Date(now - 30 * 60000), endAt: now, note: '' };
  $('#dialog-title').textContent = mode === 'finish' ? '运动完成，给自己一个赞' : mode === 'edit' ? '编辑运动记录' : '补录一次运动';
  $('#dialog-description').textContent = mode === 'finish' ? '确认开始与结束时间，把这一次坚持收进日记。' : '填写开始和结束时间，自动计算运动时长。';
  $('#record-activity').value = record.activity;
  $('#record-start').value = inputTime(record.startAt);
  $('#record-end').value = inputTime(record.endAt);
  // datetime-local normalizes zero seconds; compare its actual values when saving.
  formContext = {
    mode, id: record.id, originalStart: $('#record-start').value, originalEnd: $('#record-end').value,
    startAt: record.startAt, endAt: record.endAt, pauses: record.pauses || [], originalRecord: mode === 'edit' ? recordSnapshot(record) : null,
    originalActive: mode === 'finish' ? activeSnapshot(record) : null,
  };
  $('#record-note').value = record.note || '';
  $('#save-record-label').textContent = mode === 'edit' ? '保存修改' : '保存并打卡';
  $('#form-error').textContent = '';
  updateDurationPreview();
  $('#record-dialog').showModal();
}
function formRecord() {
  // Preserve exact timer endpoints unless the user changes the displayed time.
  const startAt = $('#record-start').value === formContext.originalStart ? formContext.startAt : $('#record-start').value;
  const endAt = $('#record-end').value === formContext.originalEnd ? formContext.endAt : $('#record-end').value;
  // Keep the recorded breaks when editing, clipping only to the new endpoints.
  const pauses = formContext.pauses.map(pause => ({
    startAt: Math.max(Date.parse(pause.startAt), new Date(startAt).getTime()),
    endAt: Math.min(Date.parse(pause.endAt), new Date(endAt).getTime()),
  })).filter(pause => pause.endAt > pause.startAt);
  return makeRecord({ activity: $('#record-activity').value, startAt, endAt, pauses, note: $('#record-note').value });
}
function updateDurationPreview() {
  $('#record-pause-summary').hidden = !formContext.pauses.length;
  try {
    const record = formRecord();
    $('#duration-preview').textContent = formatDuration(durationMs(record));
    const rest = new Date(record.endAt) - new Date(record.startAt) - durationMs(record);
    $('#record-pause-summary').textContent = `已扣除休息 ${formatDuration(rest)}。调整起止时间时，只扣除与新时段重叠的休息。`;
    $('#form-error').textContent = '';
  } catch (error) { $('#duration-preview').textContent = '待确认'; $('#record-pause-summary').hidden = true; $('#form-error').textContent = error.message; }
}
function confirm(title, description, label, action) {
  $('#confirm-title').textContent = title;
  $('#confirm-description').textContent = description;
  $('#confirm-accept').textContent = label;
  confirmAction = action;
  $('#confirm-dialog').showModal();
}
function downloadFile(content, filename) {
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const journalSnapshot = (journal) => JSON.stringify([journal.records, journal.meals]);
function importRecordDetails(kind, item, journal) {
  const timestamp = value => new Date(value).toLocaleString('zh-CN', { hour12: false });
  if (kind === 'record') {
    const breaks = item.pauses?.length ? `\n休息：${item.pauses.map(pause => `${timestamp(pause.startAt)} → ${timestamp(pause.endAt)}`).join('；')}` : '';
    return `${activityLabel(item.activity)} · ${formatDuration(durationMs(item))}\n${timestamp(item.startAt)} → ${timestamp(item.endAt)}${breaks}\n小记：${item.note || '无'}`;
  }
  const workout = journal.records.find(record => record.id === item.workoutId);
  const link = workout ? `${activityLabel(workout.activity)} · ${timestamp(workout.startAt)}` : item.workoutId ? '关联运动不在此备份中' : '无';
  const foods = item.items.map(food => `${food.name} · ${food.grams} 克 · ${food.kcal === null ? '待估算' : `约 ${Number(food.kcal.toFixed(1))} 大卡`}${food.portionLabel ? `（${food.portionLabel}）` : ''}`).join('\n');
  return `${timestamp(item.eatenAt)}\n${foods}\n关联运动：${link}\n备注：${item.note || '无'}`;
}
function openImportPreview(imported) {
  const preview = previewJournalBackup(state, imported);
  pendingImport = { imported, preview, snapshot: journalSnapshot(state) };
  $('#import-summary').textContent = `新增 ${preview.addedRecords} 条运动、${preview.addedMeals} 餐饮食；${preview.skippedRecords + preview.skippedMeals} 条内容相同，将跳过；${preview.conflicts.length} 条记录内容不同，需要确认。`;
  const incomingJournal = { records: [...imported.records, ...state.records] };
  $('#import-conflicts').innerHTML = preview.conflicts.map((conflict, index) => `<section class="import-conflict"><h3>${index + 1}. ${conflict.kind === 'record' ? '运动记录' : '饮食记录'}有不同版本</h3><div class="import-comparison"><div><strong>本机版本</strong><p>${escapeHtml(importRecordDetails(conflict.kind, conflict.local, state))}</p></div><div><strong>备份版本</strong><p>${escapeHtml(importRecordDetails(conflict.kind, conflict.incoming, incomingJournal))}</p></div></div><label for="import-choice-${index}">这条记录如何处理？</label><select id="import-choice-${index}"><option value="local">保留本机版本</option><option value="backup">采用备份版本</option></select></section>`).join('');
  preview.conflicts.forEach((_, index) => { $(`#import-choice-${index}`).value = 'local'; });
  $('#import-error').textContent = '';
  $('#import-dialog').showModal();
}
async function recoverFromBackup(imported, originalRaw) {
  try {
    await withStorageLock(() => {
      if (localStorage.getItem(STORAGE_KEY) !== originalRaw) throw new Error('本机数据已在其他页面更新，请重新导入备份。');
      const restored = { ...freshState(), records: imported.records, meals: imported.meals };
      const backupKey = `${STORAGE_KEY}.recovery.${Date.now()}-${Math.random().toString(36).slice(2)}`;
      // Keep an exact local copy before replacing anything; failures leave the source intact.
      localStorage.setItem(backupKey, originalRaw);
      downloadFile(originalRaw, `动刻-恢复前原始数据-${todayKey}.json`);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(restored));
      state = restored;
      storageHealthy = true;
      $('#storage-warning').hidden = true;
    });
    render();
    toast(`已恢复 ${imported.records.length} 条运动、${imported.meals.length} 餐饮食，并保留原始数据备份。`);
  } catch (error) {
    if (error.name === 'QuotaExceededError' || error.name === 'SecurityError') warnStorage('本机存储空间不足或被浏览器禁用，恢复未完成，原始数据仍保留。请导出备份并检查浏览器存储空间和权限。');
    toast(`恢复失败：${error.message}`);
  }
}

icons();
loadState();
$('#record-activity').innerHTML = ACTIVITIES.map((activity) => `<option value="${activity.id}">${activity.label}</option>`).join('');
document.addEventListener('click', (event) => {
  const pageButton = event.target.closest('[data-page]');
  if (pageButton) navigate(pageButton.dataset.page);
  const activity = event.target.closest('[data-activity]');
  if (activity && !state.active) { selectedActivity = activity.dataset.activity; renderActivities(); }
  const edit = event.target.closest('[data-edit]');
  if (edit) { const record = state.records.find((entry) => entry.id === edit.dataset.edit); if (record) openRecordDialog('edit', record); }
  const deletion = event.target.closest('[data-delete]');
  if (deletion) {
    const record = state.records.find((entry) => entry.id === deletion.dataset.delete);
    if (record) confirm('确认删除这条记录？', `${dateLabel(record.startAt)}的${activityLabel(record.activity)}，共 ${formatDuration(durationMs(record))}。删除后将同步更新统计。`, '确认删除', async () => {
      if (await commit((next) => { next.records = next.records.filter((entry) => entry.id !== record.id); next.meals.forEach(meal => { if (meal.workoutId === record.id) meal.workoutId = null; }); })) { render(); toast('这条记录已删除。'); }
    });
  }
  const day = event.target.closest('[data-date]');
  if (day) { selectedDay = day.dataset.date === selectedDay ? null : day.dataset.date; renderCalendar(); }
  if (event.target.closest('[data-empty-start]')) { $('#timer-title').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#timer-button').focus({ preventScroll: true }); }
});
$('#timer-button').addEventListener('click', startOrFinish);
$('#pause-timer').addEventListener('click', pauseOrResume);
$('#cancel-timer').addEventListener('click', () => {
  const id = state.active?.id;
  confirm('取消本次运动？', '本次计时将被清除，不会生成打卡记录。已经保存的历史记录不受影响。', '取消本次运动', async () => {
    if (await commit((next) => { if (next.active?.id === id) next.active = null; })) { render(); toast('本次运动已取消。'); }
  });
});
$('#manual-button').addEventListener('click', () => openRecordDialog());
$('#records-add').addEventListener('click', () => openRecordDialog());
$('#close-dialog').addEventListener('click', () => $('#record-dialog').close());
$('#record-start').addEventListener('input', updateDurationPreview);
$('#record-end').addEventListener('input', updateDurationPreview);
$('#record-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (recordSubmitting) return;
  recordSubmitting = true;
  $('#record-form button[type="submit"]').disabled = true;
  try {
    const record = formRecord();
    const context = formContext;
    const ok = await commit((next) => {
      if (context.mode === 'edit') {
        const index = next.records.findIndex((item) => item.id === context.id);
        if (index === -1) throw new Error('这条记录已在其他页面删除。');
        if (recordSnapshot(next.records[index]) !== context.originalRecord) throw new Error('这条记录已在其他页面修改，请关闭窗口后重新打开，查看最新记录。');
        record.id = context.id;
        record.createdAt = next.records[index].createdAt;
        next.records[index] = record;
      } else {
        if (context.mode === 'finish') {
          if (activeSnapshot(next.active) !== context.originalActive) throw new Error('本次运动已在其他页面处理，请关闭窗口查看最新记录。');
          record.id = context.id;
          next.active = null;
        }
        if (next.records.some((item) => item.activity === record.activity && item.startAt === record.startAt && item.endAt === record.endAt && JSON.stringify(item.pauses || []) === JSON.stringify(record.pauses || []))) throw new Error('相同起止时间的运动已保存，请勿重复打卡。');
        next.records.push(record);
      }
    });
    if (!ok) return;
    if (formContext === context) $('#record-dialog').close();
    render();
    toast(context.mode === 'edit' ? '记录已更新。' : `打卡成功！这次运动了 ${formatDuration(durationMs(record))}。`);
    if (context.mode !== 'edit') foodUI.afterWorkout(record.id);
  } catch (error) { $('#form-error').textContent = error.message; }
  finally { recordSubmitting = false; $('#record-form button[type="submit"]').disabled = false; }
});
$('#confirm-cancel').addEventListener('click', () => $('#confirm-dialog').close());
$('#confirm-accept').addEventListener('click', async () => {
  const action = confirmAction;
  confirmAction = null;
  $('#confirm-dialog').close();
  try { await action?.(); } catch (error) { toast(error.message || '操作失败，请稍后重试。'); }
});
$('#confirm-dialog').addEventListener('close', () => { confirmAction = null; });
$('#prev-month').addEventListener('click', () => { displayedMonth.setMonth(displayedMonth.getMonth() - 1); selectedDay = null; renderCalendar(); });
$('#next-month').addEventListener('click', () => { displayedMonth.setMonth(displayedMonth.getMonth() + 1); selectedDay = null; renderCalendar(); });
$('#clear-date-filter').addEventListener('click', () => { selectedDay = null; renderCalendar(); });
$('#edit-goal').addEventListener('click', () => { navigate('settings'); $('#goal-input').focus(); });
$('#goal-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const goal = Number($('#goal-input').value);
  if (!Number.isInteger(goal) || goal < 1 || goal > 1440) { toast('每日目标请填写 1 到 1440 之间的整数。'); return; }
  if (await commit((next) => { next.goalMinutes = goal; })) { render(); toast(`每日目标已设为 ${goal} 分钟。`); }
});
$('#export-button').addEventListener('click', () => {
  try {
    if (!storageHealthy) {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) throw new Error('没有可导出的原始数据。');
      downloadFile(raw, `动刻-原始数据-${todayKey}.json`);
      toast('已导出原始数据，请妥善保存以便恢复。');
    } else {
      const latest = readState();
      downloadFile(JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), records: latest.records, meals: latest.meals }, null, 2), `动刻-运动与饮食-${todayKey}.json`);
      toast(`已导出 ${latest.records.length} 条运动、${latest.meals.length} 餐饮食记录。`);
    }
  } catch (error) { toast(`导出失败：${error.message}`); }
});
$('#import-button').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (event) => {
  if (importBusy || pendingImport) { event.target.value = ''; return; }
  const file = event.target.files[0];
  if (!file) return;
  importBusy = true;
  $('#import-button').disabled = true;
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error('备份文件过大，请选择小于 10 MB 的文件。');
    const imported = parseJournalBackup(await file.text());
    loadState();
    if (!storageHealthy) {
      const originalRaw = localStorage.getItem(STORAGE_KEY);
      if (originalRaw === null) throw new Error('本机存储暂不可用，请先允许浏览器存储。');
      confirm('从备份恢复本机记录？', `当前本机数据无法读取。确认后会先保留并导出原始数据，再用所选备份恢复 ${imported.records.length} 条运动、${imported.meals.length} 餐饮食记录。每日目标将重置为 60 分钟，进行中的计时不会恢复。小树和徽章会根据恢复的运动重新计算。`, '备份原数据并恢复', () => recoverFromBackup(imported, originalRaw));
      return;
    }
    openImportPreview(imported);
  } catch (error) { toast(error.message); }
  finally { event.target.value = ''; importBusy = false; $('#import-button').disabled = false; }
});
$('#import-cancel').addEventListener('click', () => { if (!importBusy) $('#import-dialog').close(); });
$('#import-dialog').addEventListener('cancel', event => { if (importBusy) event.preventDefault(); });
$('#import-dialog').addEventListener('close', () => { pendingImport = null; });
$('#import-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (importBusy || !pendingImport) return;
  const context = pendingImport;
  const resolutions = Object.fromEntries(context.preview.conflicts.map((conflict, index) => [`${conflict.kind}:${conflict.id}`, $(`#import-choice-${index}`).value]));
  importBusy = true;
  $('#import-accept').disabled = true;
  $('#import-cancel').disabled = true;
  $('#import-error').textContent = '';
  try {
    let counts;
    const ok = await commit(next => {
      if (journalSnapshot(next) !== context.snapshot) throw new Error('记录已在其他页面更新。请取消本次导入，重新选择备份以查看最新差异。');
      counts = mergeJournalBackup(next, context.imported, resolutions);
    }, error => { $('#import-error').textContent = error.message || '导入失败，请稍后重试。'; });
    if (!ok) return;
    $('#import-dialog').close();
    render();
    const updated = counts.updatedRecords + counts.updatedMeals;
    const kept = context.preview.conflicts.length - updated;
    toast(`导入完成：新增 ${counts.addedRecords} 条运动、${counts.addedMeals} 餐饮食，更新 ${updated} 条，保留本机版本 ${kept} 条。`);
  } finally {
    importBusy = false;
    $('#import-accept').disabled = false;
    $('#import-cancel').disabled = false;
  }
});
window.addEventListener('storage', (event) => { if (event.key === STORAGE_KEY || event.key === null) { loadState(); render(); } });
window.addEventListener('hashchange', () => navigate(location.hash.slice(1), false));
document.addEventListener('visibilitychange', () => { if (!document.hidden) { loadState(); render(); } });
setInterval(() => {
  if (document.hidden) return;
  renderTimer();
  const newDay = localDateKey(Date.now());
  if (todayKey !== newDay) { todayKey = newDay; render(); }
}, 1000);
window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installPrompt = event; $('#install-button').hidden = false; });
window.addEventListener('appinstalled', () => { installPrompt = null; $('#install-button').hidden = true; $('#install-status').textContent = '已添加到主屏幕，随时开始运动。'; });
$('#install-button').addEventListener('click', async () => {
  if (!installPrompt) return;
  await installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $('#install-button').hidden = true;
});
foodUI = createFoodUI({ getState: () => state, commit, renderApp: render, toast, confirm, navigate, icon, escapeHtml, activityLabel });
gardenUI = createGardenUI({ getState: () => state, commit, renderApp: render, toast, navigate, escapeHtml });
navigate(location.hash.slice(1) || 'today', false);
window.dispatchEvent(new Event('dongke-ready'));
