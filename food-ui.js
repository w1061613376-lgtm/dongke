import { FOODS, getFood, searchFoods, calculateCalories, makeMeal, mealTotals, parseMeals } from './nutrition.js?v=2.1.2';
import { localDateKey, toLocalInputValue } from './workout.js?v=2.1.2';

export function createFoodUI({ getState, commit, renderApp, toast, confirm, navigate, icon, escapeHtml, activityLabel }) {
  const $ = selector => document.querySelector(selector);
  const esc = escapeHtml;
  const number = value => Number(value.toFixed(1)).toLocaleString('zh-CN');
  const categories = { all: '全部', staple: '主食', protein: '肉蛋豆类', dairy: '奶制品', fruit: '水果', vegetable: '蔬菜', mixed: '家常菜', drink: '饮品', snack: '零食' };
  let category = 'all';
  let selection = null;
  let draft = [];
  let editingItem = null;
  let editingMeal = null;
  let originalMeal = null;
  let portionLabel = '';
  let portionBase = null;
  let busy = false;
  let lastWorkoutId = null;
  let followToday = true;
  function syncDate() {
    if (followToday) $('#food-date').value = localDateKey(Date.now());
  }
  function showToday() { followToday = true; syncDate(); }
  showToday();
  $('#food-library-info').textContent = `内置 ${FOODS.length} 种常见食物，离线可查。份量按可食重量估计，不提供固定套餐。`;

  function workoutText(record) {
    const date = new Date(record.endAt);
    return `${date.getMonth() + 1}月${date.getDate()}日 ${date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })} · ${activityLabel(record.activity)}`;
  }
  function render() {
    syncDate();
    const state = getState();
    const meals = state.meals.filter(meal => localDateKey(meal.eatenAt) === $('#food-date').value).sort((a, b) => Date.parse(b.eatenAt) - Date.parse(a.eatenAt));
    const totals = mealTotals(meals.flatMap(meal => meal.items));
    $('#food-daily-kcal').innerHTML = `${number(totals.kcal)} <small>大卡</small>`;
    $('#food-daily-count').textContent = `${meals.length} 餐${totals.unknownCount ? ` · ${totals.unknownCount} 项待估算，未计入` : ''}`;
    const today = state.meals.filter(meal => localDateKey(meal.eatenAt) === localDateKey(Date.now()));
    const todayTotals = mealTotals(today.flatMap(meal => meal.items));
    $('#home-food-summary').textContent = today.length ? `今天已记录 ${today.length} 餐，已知热量约 ${number(todayTotals.kcal)} 大卡${todayTotals.unknownCount ? `，另有 ${todayTotals.unknownCount} 项待估算` : ''}。` : '记录你实际吃的食物和份量，自动估算这一餐的大卡。';
    $('#meal-list').innerHTML = meals.length ? meals.map(meal => {
      const total = mealTotals(meal);
      const workout = state.records.find(record => record.id === meal.workoutId);
      return `<article class="card meal-card"><div class="meal-heading"><div><h2>${new Date(meal.eatenAt).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' })} 的一餐</h2><small>${meal.items.length} 项食物</small></div><div class="meal-controls"><button class="icon-button" data-meal-edit="${esc(meal.id)}" aria-label="编辑这一餐">${icon('edit')}</button><button class="icon-button" data-meal-delete="${esc(meal.id)}" aria-label="删除这一餐">${icon('trash')}</button></div></div>${workout ? `<p class="meal-linked">运动后饮食 · ${esc(workoutText(workout))}</p>` : ''}${meal.items.map(item => `<div class="meal-food-row"><div><strong>${esc(item.name)}</strong><small>${number(item.grams)} 克${item.portionLabel ? ` · ${esc(item.portionLabel)}` : ''}${item.kcalPer100g !== null ? ` · 参考 ${number(item.kcalPer100g)} 大卡 / 100 克` : ''}</small></div><span class="food-value ${item.kcal === null ? 'pending-value' : ''}">${item.kcal === null ? '待估算' : `约 ${number(item.kcal)} 大卡`}</span></div>`).join('')}<div class="meal-total"><span>已知热量合计${total.unknownCount ? ` · ${total.unknownCount} 项待估算` : ''}</span><strong>约 ${number(total.kcal)} 大卡</strong></div>${meal.note ? `<p class="meal-note">${esc(meal.note)}</p>` : ''}</article>`;
    }).join('') : '<div class="card empty-state"><span class="empty-icon">' + icon('food') + '</span><p>这一天还没有饮食记录</p><small>点“记一餐”，从你吃的第一项食物开始。</small></div>';
  }
  function renderSearch() {
    $('#food-categories').innerHTML = Object.entries(categories).map(([key, label]) => `<button type="button" data-food-category="${key}" class="${category === key ? 'active' : ''}" aria-pressed="${category === key}">${label}</button>`).join('');
    const matches = searchFoods($('#food-search').value, category);
    $('#food-results').innerHTML = matches.length ? matches.map(food => `<button type="button" class="food-result" data-food="${esc(food.id)}"><span><strong>${esc(food.name)}</strong><small>${esc(food.note)}</small></span><span>${food.kcalPer100g} 大卡<small>每 100 克参考</small></span></button>`).join('') : '<p class="food-results-empty">没有匹配到这项食物。试试更具体的名称，或先记为待估算。</p>';
  }
  function selectFood(food, index = null, snapshot = null) {
    selection = food;
    editingItem = index;
    $('#selected-food-name').textContent = food.name;
    $('#selected-food-note').textContent = food.note || '热量暂时未知，保存后会标记为待估算。';
    $('#portion-panel').hidden = false;
    $('#food-grams').disabled = false;
    $('#portion-presets').innerHTML = (food.portions || []).map((portion, index) => `<button type="button" data-portion="${index}">${esc(portion.label)} · ${portion.grams} 克</button>`).join('');
    $('#food-grams').value = snapshot?.grams ?? food.portions?.[0]?.grams ?? 100;
    portionLabel = snapshot?.portionLabel || food.portions?.[0]?.label || '估计重量';
    portionBase = snapshot ? null : food.portions?.[0] || null;
    $('#food-count').value = 1;
    $('#food-count').disabled = !portionBase;
    $('#add-food-item').textContent = index === null ? '加入这一餐' : '更新这项食物';
    updatePortion();
    $('#portion-panel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function replaceFood(food) {
    // Matching an existing item changes its reference food, not the entered weight.
    const snapshot = editingItem === null ? null : { grams: $('#food-grams').value, portionLabel: '自填重量' };
    selectFood(food, editingItem, snapshot);
  }
  function updatePortion() {
    const grams = Number($('#food-grams').value);
    const density = selection?.savedItem?.kcalPer100g;
    $('#portion-kcal').textContent = !Number.isFinite(grams) || grams <= 0 || grams > 10000 ? '请填写重量' : selection?.id ? `约 ${number(typeof density === 'number' ? density * grams / 100 : calculateCalories(selection.id, grams))} 大卡` : '待估算';
    $('#portion-hint').textContent = `${portionLabel}；克数按可食用部分填写，默认份量可修改。`;
    document.querySelectorAll('[data-portion]').forEach(button => {
      const preset = selection?.portions?.[Number(button.dataset.portion)];
      button.classList.toggle('active', preset?.grams === grams && preset.label === portionLabel);
    });
  }
  function renderDraft() {
    $('#meal-draft-items').innerHTML = draft.length ? draft.map((item, index) => `<div class="draft-food-row"><div><strong>${esc(item.name)}</strong><small>${number(item.grams)} 克${item.portionLabel ? ` · ${esc(item.portionLabel)}` : ''}</small></div><span>${item.kcal === null ? '待估算' : `约 ${number(item.kcal)} 大卡`}</span><button type="button" class="icon-button" data-draft-edit="${index}" aria-label="修改${esc(item.name)}份量">${icon('edit')}</button><button type="button" class="icon-button" data-draft-remove="${index}" aria-label="移除${esc(item.name)}">${icon('x')}</button></div>`).join('') : '<p class="meal-draft-empty">还没有添加食物，先在上方搜索。</p>';
    const totals = mealTotals(draft);
    $('#meal-draft-total').textContent = `约 ${number(totals.kcal)} 大卡`;
    $('#meal-pending-note').textContent = totals.unknownCount ? `${totals.unknownCount} 项待估算，未计入合计。可编辑这项食物并从库中匹配。` : '热量为参考估算；不同做法和实际份量会影响结果。';
  }
  function resetSelection() { selection = null; editingItem = null; $('#portion-panel').hidden = true; $('#food-grams').disabled = true; $('#food-count').disabled = true; }
  function open(workoutId = null, meal = null) {
    if (workoutId) showToday(); else syncDate();
    const state = getState();
    editingMeal = meal;
    originalMeal = meal ? JSON.stringify(meal) : null;
    draft = meal ? meal.items.map(item => ({ ...item })) : [];
    category = 'all';
    resetSelection();
    $('#meal-dialog-title').textContent = meal ? '编辑这一餐' : '记录这一餐';
    const records = [...state.records].sort((a, b) => Date.parse(b.endAt) - Date.parse(a.endAt));
    $('#meal-workout').innerHTML = '<option value="">单独记录，不关联运动</option>' + records.map(record => `<option value="${esc(record.id)}">${esc(workoutText(record))}</option>`).join('');
    $('#meal-workout').value = meal?.workoutId || workoutId || '';
    let time = meal ? new Date(meal.eatenAt) : new Date();
    if (!meal && !workoutId && $('#food-date').value && $('#food-date').value !== localDateKey(time)) time = new Date(`${$('#food-date').value}T12:00:00`);
    $('#meal-time').value = toLocalInputValue(time);
    $('#meal-note').value = meal?.note || '';
    $('#food-search').value = '';
    $('#meal-error').textContent = '';
    renderSearch();
    renderDraft();
    $('#meal-dialog').showModal();
  }
  function afterWorkout(id) { lastWorkoutId = id; $('#after-workout-dialog').showModal(); }
  function linkedSummary(record) {
    const meals = getState().meals.filter(meal => meal.workoutId === record.id);
    const totals = mealTotals(meals.flatMap(meal => meal.items));
    const names = meals.flatMap(meal => meal.items.map(item => item.name)).join('、');
    return `<button class="text-button record-meal-button" data-workout-meal="${esc(record.id)}">${icon('food')}记录这一餐${meals.length ? ` · 已记 ${meals.length} 餐` : ''}</button>${meals.length ? `<p class="record-meal-summary">${esc(names)} · 已知约 ${number(totals.kcal)} 大卡${totals.unknownCount ? `，${totals.unknownCount} 项待估算` : ''}</p>` : ''}`;
  }
  $('#add-meal').addEventListener('click', () => open());
  $('#home-add-meal').addEventListener('click', () => { showToday(); open(); });
  $('#close-meal').addEventListener('click', () => $('#meal-dialog').close());
  $('#food-date').addEventListener('change', () => { followToday = !$('#food-date').value || $('#food-date').value === localDateKey(Date.now()); render(); });
  $('#food-back-today').addEventListener('click', () => { showToday(); render(); });
  $('#food-search').addEventListener('input', () => { category = 'all'; renderSearch(); });
  $('#food-search').addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
  $('#food-grams').addEventListener('input', () => { portionLabel = '自填重量'; portionBase = null; $('#food-count').value = 1; $('#food-count').disabled = true; updatePortion(); });
  $('#food-count').addEventListener('input', () => {
    if (!portionBase) return;
    const count = Number($('#food-count').value);
    $('#food-grams').value = count > 0 && count <= 100 ? Math.round(portionBase.grams * count * 100) / 100 : '';
    portionLabel = `${count} × ${portionBase.label}`;
    updatePortion();
  });
  $('#cancel-food-selection').addEventListener('click', resetSelection);
  $('#unknown-food').addEventListener('click', () => {
    const name = $('#food-search').value.trim();
    if (!name) { $('#meal-error').textContent = '先在搜索框填写食物名称，再记为待估算。'; $('#food-search').focus(); return; }
    replaceFood({ id: null, name, portions: [], note: '暂无匹配参考值，先记录食物和重量，热量标为待估算。' });
    $('#meal-error').textContent = '';
  });
  $('#add-food-item').addEventListener('click', () => {
    try {
      if (!selection) return;
      const now = new Date().toISOString();
      const grams = Number($('#food-grams').value);
      const item = selection.savedItem
        ? parseMeals([{ id: 'editing-item', eatenAt: now, createdAt: now, items: [{ ...selection.savedItem, grams, portionLabel }] }])[0].items[0]
        : makeMeal({ eatenAt: now, items: [{ foodId: selection.id, name: selection.name, grams, portionLabel }] }).items[0];
      if (editingItem === null) draft.push(item); else draft[editingItem] = item;
      resetSelection();
      renderDraft();
      $('#meal-error').textContent = '';
    } catch (error) { $('#meal-error').textContent = error.message; }
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.foodCategory) { category = button.dataset.foodCategory; renderSearch(); }
    if (button.dataset.food) replaceFood(getFood(button.dataset.food));
    if (button.dataset.portion !== undefined && selection) { const preset = selection.portions[Number(button.dataset.portion)]; $('#food-grams').value = preset.grams; portionLabel = preset.label; portionBase = preset; $('#food-count').value = 1; $('#food-count').disabled = false; updatePortion(); }
    if (button.dataset.draftRemove !== undefined) { draft.splice(Number(button.dataset.draftRemove), 1); resetSelection(); renderDraft(); }
    if (button.dataset.draftEdit !== undefined) {
      const index = Number(button.dataset.draftEdit);
      const item = draft[index];
      $('#food-search').value = item.name;
      category = 'all';
      renderSearch();
      const current = getFood(item.foodId);
      selectFood({ ...current, id: item.foodId, name: item.name, portions: current?.portions || [], savedItem: { ...item } }, index, item);
    }
    if (button.dataset.workoutMeal) open(button.dataset.workoutMeal);
    if (button.dataset.mealEdit) { const meal = getState().meals.find(meal => meal.id === button.dataset.mealEdit); if (meal) open(null, meal); }
    if (button.dataset.mealDelete) {
      const id = button.dataset.mealDelete;
      confirm('删除这一餐？', '饮食统计会同步更新，关联的运动记录会保留。', '确认删除', async () => {
        if (await commit(next => { next.meals = next.meals.filter(meal => meal.id !== id); })) { renderApp(); toast('这一餐已删除。'); }
      });
    }
  });
  $('#meal-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    $('#save-meal').disabled = true;
    try {
      if (selection) throw new Error('请先点击“加入这一餐”或“更新这项食物”，确认当前选择。');
      const workoutId = $('#meal-workout').value || null;
      const meal = parseMeals([{ id: editingMeal?.id || globalThis.crypto?.randomUUID?.() || `meal-${Date.now()}-${Math.random().toString(36).slice(2)}`, eatenAt: $('#meal-time').value, workoutId, note: $('#meal-note').value, items: draft, createdAt: editingMeal?.createdAt || new Date().toISOString() }])[0];
      const original = originalMeal;
      const editing = Boolean(editingMeal);
      const ok = await commit(next => {
        const workout = next.records.find(record => record.id === workoutId);
        if (workoutId && !workout) throw new Error('关联的运动已删除，请重新选择。');
        if (workout && Date.parse(meal.eatenAt) + 59999 < Date.parse(workout.endAt)) throw new Error('这餐早于运动结束时间，请调整用餐时间或取消关联。');
        if (editing) {
          const index = next.meals.findIndex(item => item.id === meal.id);
          if (index === -1 || JSON.stringify(next.meals[index]) !== original) throw new Error('这一餐已在其他页面修改，请关闭后重新打开。');
          next.meals[index] = meal;
        } else next.meals.push(meal);
      });
      if (!ok) return;
      $('#meal-dialog').close();
      $('#food-date').value = localDateKey(meal.eatenAt);
      followToday = $('#food-date').value === localDateKey(Date.now());
      navigate('food');
      const totals = mealTotals(meal);
      toast(`这一餐已保存，已知热量约 ${number(totals.kcal)} 大卡${totals.unknownCount ? `，${totals.unknownCount} 项待估算` : ''}。`);
    } catch (error) { $('#meal-error').textContent = error.message; }
    finally { busy = false; $('#save-meal').disabled = false; }
  });
  $('#skip-after-meal').addEventListener('click', () => $('#after-workout-dialog').close());
  $('#add-after-meal').addEventListener('click', () => { $('#after-workout-dialog').close(); open(lastWorkoutId); });
  return { render, open, afterWorkout, linkedSummary };
}
