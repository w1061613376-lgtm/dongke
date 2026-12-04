import { getGardenProgress } from './garden.js?v=2.1.2';

/** Garden presentation: render the derived getGardenProgress model; persist only cosmetic choices. */
export const GARDEN_STYLES = Object.freeze({
  species: [
    { id: 'oak', name: '青栎', symbol: '叶', trees: 0 },
    { id: 'cherry', name: '春樱', symbol: '花', trees: 1 },
    { id: 'ginkgo', name: '银杏', symbol: '秋', trees: 3 },
  ],
  pot: [
    { id: 'clay', name: '陶土盆', symbol: '陶', trees: 0 },
    { id: 'ceramic', name: '白瓷盆', symbol: '瓷', trees: 1 },
    { id: 'stone', name: '石纹盆', symbol: '石', trees: 3 },
  ],
  scene: [
    { id: 'meadow', name: '晴日草地', symbol: '晴', trees: 0 },
    { id: 'dawn', name: '晨光山谷', symbol: '晨', trees: 1 },
    { id: 'night', name: '静谧星夜', symbol: '夜', trees: 3 },
  ],
});
const styleLabels = { species: '树种', pot: '花盆', scene: '背景' };
const stages = [
  { name: '种子', sun: 0 }, { name: '发芽', sun: 6 }, { name: '树苗', sun: 30 },
  { name: '树冠', sun: 60 }, { name: '繁茂', sun: 90 }, { name: '成熟', sun: 150 },
];
const symbols = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  fruit: '<path d="M12 7c-9-5-12 9-5 13 2 1 3 0 5 0s3 1 5 0c7-4 4-18-5-13ZM12 7c0-3 2-5 5-5"/>',
  flower: '<path d="M12 8c-7-10-11 1-6 4-8 5 1 12 6 5 5 7 14 0 6-5 5-3 1-14-6-4Z"/><circle cx="12" cy="12" r="2"/>',
  gem: '<path d="m6 3-4 7 10 12 10-12-4-7ZM2 10h20M6 3l6 19 6-19M6 3h12"/>',
  leaf: '<path d="M20 3C9 2 3 7 5 14c2 7 14 7 15-11ZM3 22 16 8M8 17l1-6m3 2 5-1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-14 5 3 3 7-5"/>',
  flame: '<path d="M13 2c1 7 8 8 8 14a9 9 0 0 1-18 0c0-4 2-6 4-8-1 5 4 6 4 2s2-5 2-8Z"/>',
  crown: '<path d="m3 6 4 5 5-8 5 8 4-5-2 14H5L3 6ZM5 16h14"/>',
  tree: '<path d="M12 3 4 12h4l-5 6h8v4h2v-4h8l-5-6h4L12 3Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
const glyph = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name] || symbols.leaf}</svg>`;
const numeral = value => Number(Number(value || 0).toFixed(1)).toLocaleString('zh-CN');
const dayLabel = value => value ? String(value).slice(0, 10).replace(/-/g, '.') : '等待第一束阳光';
const ratio = (value, max) => Math.max(0, Math.min(100, max > 0 ? value / max * 100 : 0));

function treeArt(stage, style, reward = '') {
  const flowers = reward === 'flower' || reward === 'special';
  const fruit = reward === 'fruit' || flowers;
  const branches = stage < 2 ? '' : '<path class="garden-branch" d="M155 243V137m0 64-30-25m30 12 33-31m-33 10-19-22m19 75 25-15"/>';
  let leaves;
  if (stage === 0) leaves = '<ellipse class="garden-seed" cx="156" cy="239" rx="10" ry="6" transform="rotate(-25 156 239)"/><path class="garden-seed-line" d="m151 241 10-5"/>';
  else if (stage === 1) leaves = '<path class="garden-sprout-stem" d="M155 244v-32"/><path class="garden-leaf garden-leaf-light" d="M155 220c-1-19-23-24-27-17 1 15 18 20 27 17Z"/><path class="garden-leaf" d="M155 215c2-21 23-24 29-18-2 16-17 20-29 18Z"/>';
  else {
    const crowns = [
      [155, 146, 28, 36, 0], [129, 168, 29, 22, -28], [181, 161, 31, 23, 30],
      [124, 128, 30, 31, -28], [184, 120, 31, 33, 24], [153, 105, 30, 39, 0],
      [99, 147, 29, 28, -20], [208, 147, 28, 28, 25], [113, 106, 30, 29, -30],
      [194, 94, 29, 29, 20], [153, 76, 35, 35, 0], [91, 117, 25, 28, -20],
    ];
    const amount = stage === 2 ? 3 : stage === 3 ? 6 : stage === 4 ? 10 : 12;
    leaves = crowns.slice(0, amount).map(([x,y,rx,ry,rotation], index) => `<ellipse class="garden-leaf ${index % 3 === 1 ? 'garden-leaf-light' : index % 3 === 2 ? 'garden-leaf-dark' : ''}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rotation} ${x} ${y})"/>`).join('');
    leaves += '<path class="garden-leaf-vein" d="m155 110 0 54m-36-28 20 20m53-25-19 20"/>';
  }
  const ornaments = stage < 2 ? '' : `${fruit ? '<circle class="garden-fruit" cx="129" cy="153" r="8"/><path class="garden-fruit-stem" d="m129 145 3-4"/>' : ''}${flowers ? '<g class="garden-bloom"><circle cx="179" cy="122" r="8"/><circle cx="188" cy="122" r="8"/><circle cx="183" cy="115" r="8"/><circle cx="183" cy="128" r="8"/><circle class="garden-bloom-center" cx="183" cy="122" r="4"/></g>' : ''}${reward === 'special' ? '<path class="garden-special-fruit" d="m158 163 9 9-9 11-9-11Z"/><path class="garden-gem-glint" d="m155 169 3-3 3 3"/>' : ''}`;
  return `<svg class="garden-tree-svg stage-${stage} species-${style.species} pot-${style.pot} scene-${style.scene}" viewBox="0 0 310 310" role="img" aria-label="${GARDEN_STYLES.species.find(item => item.id === style.species).name} · ${stages[stage].name}"><circle class="garden-sky-disc" cx="155" cy="142" r="112"/><circle class="garden-sky-sun" cx="226" cy="61" r="16"/><path class="garden-cloud" d="M42 98h39m-28-8h41"/><g class="garden-stars"><path d="M67 65v10m-5-5h10m161 29v8m-4-4h8M104 43v6m-3-3h6"/></g><ellipse class="garden-ground" cx="155" cy="278" rx="93" ry="13"/><path class="garden-grass" d="m59 270 5-8 6 8m161-1 4-10 5 10"/>${branches}${leaves}${ornaments}<path class="garden-pot-body" d="m126 243 7 34q22 10 44 0l7-34Z"/><path class="garden-pot-band" d="M124 239h62v10h-62Z"/><path class="garden-pot-highlight" d="m138 257 3 14"/><path class="garden-soil" d="M129 239h52"/></svg>`;
}

export function createGardenUI({ getState, commit, renderApp, toast, navigate, escapeHtml }) {
  const $ = selector => document.querySelector(selector);
  const esc = escapeHtml;
  let latest = null;
  let saving = false;
  function styleFor(model) {
    const saved = getState().gardenStyle || {};
    return Object.fromEntries(Object.entries(GARDEN_STYLES).map(([group, options]) => [group, options.find(item => item.id === saved[group] && item.trees <= model.trees.length)?.id || options[0].id]));
  }
  function meter(value, max, label, className = '') {
    return `<div class="garden-meter ${className}" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(max, Math.max(0, value))}"><span style="width:${ratio(value,max)}%"></span></div>`;
  }
  function badgeIcon(badge) {
    return glyph({ '启程': 'leaf', '日积月累': 'clock', '稳定节奏': 'calendar', '连续进步': 'flame', '圆满一周': 'crown', '我的花园': 'tree' }[badge.series] || 'leaf');
  }
  function badgeBrief(badge, unlocked) {
    if (!badge) return `<span class="garden-empty-line">${unlocked ? '第一枚徽章，等你开始。' : '全部徽章已点亮，新的故事还在继续。'}</span>`;
    return `<span class="garden-mini-medal ${unlocked ? 'is-earned' : ''}">${badgeIcon(badge)}</span><span><small>${unlocked ? '最近获得' : '下一枚最接近'}</small><strong>${esc(badge.title)}</strong><span>${unlocked ? dayLabel(badge.unlockedAt) : `${numeral(badge.current)} / ${numeral(badge.target)} ${esc(badge.unit)}`}</span></span>`;
  }
  function render(model) {
    if (!model) return;
    latest = model;
    const style = styleFor(model);
    const tree = model.activeTree;
    const treeReward = tree.specialFruits ? 'special' : tree.flowers ? 'flower' : tree.fruits ? 'fruit' : 'none';
    const stage = stages.reduce((result, entry, index) => tree.sun >= entry.sun ? index : result, 0);
    const next = stages[stage + 1] || stages[5];
    const week = model.currentWeek;
    const today = model.today;
    const unlocked = model.badges.filter(badge => badge.unlocked);
    const recent = [...unlocked].sort((a,b) => String(b.unlockedAt).localeCompare(String(a.unlockedAt)) || b.target - a.target)[0];
    const nearest = model.badges.filter(badge => !badge.unlocked).sort((a,b) => b.current / b.target - a.current / a.target)[0];
    const remaining = Math.max(0, next.sun - tree.sun);
    const weekDescription = week.qualifiedDays < 5 ? `再完成 ${5 - week.qualifiedDays} 天，就能收获本周果实。` : week.qualifiedDays < 7 ? `本周已达标，${week.qualifiedDays === 5 ? '再完成 1 天会开花' : '再完成 1 天可收获星光果'}。按自己的节奏来。` : '七日足迹已点亮，本周收获星光果。';
    $('#garden-home').innerHTML = `<section class="card garden-home-card" aria-labelledby="garden-home-title"><div class="garden-home-art">${treeArt(stage, style, treeReward)}</div><div class="garden-home-copy"><span class="garden-eyebrow">YOUR LITTLE GARDEN</span><h2 id="garden-home-title">每一点运动，都在长大</h2><p>第 ${tree.index} 棵 · ${stages[stage].name}，距${next.name}还差 <strong>${remaining}</strong> 点阳光</p><div class="garden-home-facts"><span>${glyph('sun')}今天 <strong>${numeral(today.ms / 60000)} / 60</strong> 分钟 · ${today.sun} 点阳光</span><span>${glyph('calendar')}本周 <strong>${week.qualifiedDays} / 5</strong> 天${week.qualifiedDays > 5 ? ` · 额外完成 ${week.qualifiedDays - 5} 天` : ''}</span></div><button class="text-button garden-open-button" data-page="garden">去看我的花园 <span aria-hidden="true">↗</span></button></div><div class="garden-home-badges"><button class="garden-badge-link" data-page="garden">${badgeBrief(recent, true)}</button><button class="garden-badge-link" data-page="garden">${badgeBrief(nearest, false)}</button></div></section>`;
    const weekDays = week.days.map((day,index) => `<li class="${day.qualified ? 'is-complete' : day.key === today.key ? 'is-today' : ''}"><span>周${['一','二','三','四','五','六','日'][index]}</span><span class="garden-day-mark">${day.qualified ? glyph('check') : day.sun ? glyph('leaf') : '<span aria-hidden="true">·</span>'}</span><strong>${numeral(day.ms / 60000)}<small> 分</small></strong><span class="garden-day-label">${day.qualified ? '已完成' : day.key > today.key ? '待相逢' : day.ms ? '在积累' : '慢慢来'}</span></li>`).join('');
    const collections = model.trees.length ? `<div class="garden-forest">${[...model.trees].reverse().map(item => `<article class="garden-collected-tree"><div>${treeArt(5, style, item.specialFruits ? 'special' : item.flowers ? 'flower' : item.fruits ? 'fruit' : '')}</div><h3>第 ${item.index} 棵 · ${GARDEN_STYLES.species.find(option => option.id === style.species).name}</h3><p>${dayLabel(item.plantedAt)} 种下<br>${dayLabel(item.maturedAt)} 成熟</p><div class="garden-tree-memo"><span>${glyph('sun')}150 点阳光</span><span>${glyph('clock')}${numeral(item.creditedMinutes ?? 1500)} 分钟滋养</span><span>${glyph('fruit')}${item.fruits || 0} 颗果实</span></div></article>`).join('')}</div>` : '<div class="garden-collection-empty">' + glyph('tree') + '<p>第一棵成熟树，会在这里安家。</p><span>积累 150 点阳光即可养成；每周完成 5 天，大约需要 5 周。</span></div>';
    const seriesNames = { '启程': ['启程', '每一个开始，都值得纪念'], '日积月累': ['日积月累', '每一分钟，都成为你的积累'], '稳定节奏': ['稳定节奏', '每周完成至少 5 天，休息不抹去积累'], '连续进步': ['连续进步', '记录每周的节奏，也记住最好的一次'], '圆满一周': ['圆满一周', '七天都留下足迹，是额外的惊喜'], '我的花园': ['我的花园', '一棵，再一棵，看见时间的形状'] };
    const groups = [...new Set(model.badges.map(badge => badge.series))];
    const badgeGroups = groups.map(series => `<section class="garden-badge-group"><div class="garden-group-heading"><h3>${esc(seriesNames[series]?.[0] || series)}</h3><p>${esc(seriesNames[series]?.[1] || '')}</p></div><div class="garden-badge-grid">${model.badges.filter(badge => badge.series === series).map(badge => `<article class="garden-achievement ${badge.unlocked ? 'is-unlocked' : 'is-locked'}"><div class="garden-medal">${badgeIcon(badge)}<span>${badge.unlocked ? glyph('check') : glyph('lock')}</span></div><h4>${esc(badge.title)}</h4><p>${esc(badge.description)}</p>${meter(Math.min(badge.current,badge.target), badge.target, badge.title)}<span class="garden-achievement-progress">${badge.unlocked ? `${dayLabel(badge.unlockedAt)} 获得` : `${numeral(badge.current)} / ${numeral(badge.target)} ${esc(badge.unit)}`}</span></article>`).join('')}</div></section>`).join('');
    const decorations = Object.entries(GARDEN_STYLES).map(([group, options]) => `<fieldset class="garden-style-group"><legend>${styleLabels[group]}</legend><div>${options.map(option => { const available = option.trees <= model.trees.length; return `<button type="button" data-garden-style="${group}" data-garden-choice="${option.id}" class="garden-style-option ${style[group] === option.id ? 'is-selected' : ''}" aria-pressed="${style[group] === option.id}" ${available ? '' : 'disabled'}><span class="garden-style-swatch ${group}-${option.id}">${available ? option.symbol : glyph('lock')}</span><span>${option.name}<small>${available ? style[group] === option.id ? '使用中' : '已解锁' : `养成 ${option.trees} 棵后解锁`}</small></span></button>`; }).join('')}</div></fieldset>`).join('');
    $('#garden-content').innerHTML = `<div class="garden-layout"><section class="card garden-hero"><div class="garden-hero-top"><span class="garden-eyebrow">GROW AT YOUR OWN PACE</span><span class="garden-soft-pill">第 ${tree.index} 棵小树</span></div><div class="garden-hero-art">${treeArt(stage, style, treeReward)}<span class="garden-stage-tag">${stages[stage].name}</span></div><div class="garden-growth-copy"><h2>今天的坚持，明天的枝叶</h2><p>休息时它也会等你。无需浇水，运动就是阳光。</p><div class="garden-growth-number"><span>${glyph('sun')} <strong>${tree.sun}</strong> / 150 点阳光</span><span>距${next.name}还差 ${remaining} 点</span></div>${meter(tree.sun,150,'当前小树成长进度')}<ol class="garden-stage-steps">${stages.map((entry,index) => `<li class="${index <= stage ? 'is-reached' : ''}" ${index === stage ? 'aria-current="step"' : ''}><span></span><strong>${entry.name}</strong><small>${entry.sun}</small></li>`).join('')}</ol></div></section><div class="garden-aside"><section class="card garden-week-card"><div class="garden-section-heading"><div><span class="garden-eyebrow">THIS WEEK</span><h2>五天结果，七天添彩</h2></div><span class="garden-week-score"><strong>${week.qualifiedDays}</strong> / 5 天</span></div><p class="garden-week-description">${weekDescription}</p><ol class="garden-week-days">${weekDays}</ol><div class="garden-week-rewards"><span class="${week.qualifiedDays >= 5 ? 'is-earned' : ''}">${glyph('fruit')}5 天 · 果实</span><span class="${week.qualifiedDays >= 6 ? 'is-earned' : ''}">${glyph('flower')}6 天 · 开花</span><span class="${week.qualifiedDays >= 7 ? 'is-earned' : ''}">${glyph('gem')}7 天 · 星光果</span></div><p class="garden-week-range">${dayLabel(week.key)} 起的一周 · 每天累计 60 分钟算完成</p></section><section class="card garden-today-card"><div><span>今天已运动</span><strong>${numeral(today.ms / 60000)} <small>/ 60 分钟</small></strong></div><div><span>今天的阳光</span><strong class="garden-gold-number">${today.sun} <small>/ 6 点</small></strong></div>${meter(Math.min(today.ms / 60000,60),60,'今日花园运动目标')}<p>${today.qualified ? '今天的阳光已收好，好好休息也很重要。' : `再运动 ${Math.ceil(Math.max(0,60-today.ms / 60000))} 分钟，就能完成今日目标。`}</p></section><div class="garden-streak-card"><span>${glyph('flame')}当前连续达标 <strong>${model.currentStreak}</strong> 周</span><span>历史最好 <strong>${model.bestStreak}</strong> 周</span></div></div></div><section class="garden-harvest" aria-label="花园累计收获"><div>${glyph('tree')}<strong>${model.trees.length}</strong><span>棵成熟树</span></div><div>${glyph('fruit')}<strong>${model.fruits}</strong><span>颗周目标果实</span></div><div>${glyph('flower')}<strong>${model.flowers}</strong><span>次六日开花</span></div><div>${glyph('gem')}<strong>${model.specialFruits}</strong><span>颗七日星光果</span></div></section><section class="card garden-decoration-card"><div class="garden-section-heading"><div><h2>给花园换个心情</h2><p>养成第 1、3 棵树，解锁新的树种、花盆与风景。</p></div></div><div class="garden-decorations">${decorations}</div></section><section class="card garden-collection"><div class="garden-section-heading"><div><h2>我的小小森林</h2><p>成熟的小树留在这里，新的种子会继续生长。</p></div><span class="garden-soft-pill">${model.trees.length} 棵已养成</span></div>${collections}</section><section class="card garden-badges"><div class="garden-section-heading"><div><h2>每一份坚持，都有名字</h2><p>六组成就，记录开始、积累与自己的节奏。</p></div><span class="garden-soft-pill">${unlocked.length} / ${model.badges.length} 枚已点亮</span></div>${badgeGroups}</section><details class="card garden-rules"><summary>小树和徽章如何成长？</summary><ul><li>每天每满 10 分钟获得 1 点阳光，最多 6 点；分次运动可以累计，不足 10 分钟的部分不跨天结转。</li><li>每天累计 60 分钟算完成一天；周一至周日完成 5 天结果，6 天开花，7 天获得星光果。一天运动再久也只算一天。</li><li>积累 150 点阳光养成一棵树，下一棵自动开始。休息不扣阳光、不让小树枯萎。</li><li>历史记录自动参与。重叠运动时段只计算一次；跨午夜按实际日期分配。补录、编辑、删除或导入后，成长和徽章会随记录重新核算。</li><li>进行中的运动保存后才参与成长。花园固定使用每天 60 分钟、每周 5 天的规则，个人提醒目标可以另外调整。</li><li>连续周数按达标周计算；本周尚未结束时保留上周延续的节奏。已完成的历史成就不会因普通休息而消失。</li></ul></details>`;
  }
  document.addEventListener('click', async event => {
    const button = event.target.closest('button[data-garden-style]');
    if (!button || !latest || saving) return;
    const group = button.dataset.gardenStyle;
    const choice = GARDEN_STYLES[group]?.find(option => option.id === button.dataset.gardenChoice);
    if (!choice || choice.trees > latest.trees.length) return;
    saving = true;
    try {
      const ok = await commit(next => {
        if (choice.trees > getGardenProgress(next.records).trees.length) throw new Error('运动记录已更新，这个外观暂未解锁。');
        next.gardenStyle = { ...(next.gardenStyle || {}), [group]: choice.id };
      });
      if (ok) {
        if (renderApp) renderApp(); else render(getGardenProgress(getState().records));
        toast(`已换成${choice.name}，花园又有了新心情。`);
        $(`[data-garden-style="${group}"][data-garden-choice="${choice.id}"]`)?.focus?.({ preventScroll: true });
      }
    } catch (error) { toast(error.message || '外观未能保存，请稍后重试。'); }
    finally { saving = false; }
  });
  return { render };
}
