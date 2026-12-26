export const stats = {
  life: '掌门寿元', legacy: '宗门香火', treasury: '财库',
  power: '战力', fame: '声望', morale: '弟子人心',
};
export const realms = ['炼气', '筑基', '金丹', '元婴', '化神', '炼虚', '合体', '大乘', '渡劫'];

const periods = [1, 2, 4, 8, 15, 25, 35, 50, 50];
const tuition = [20, 30, 45, 60, 75, 90, 110, 130];
const extraLife = [30, 80, 150, 300, 500, 800, 1000, 0];
const thresholds = [40, 60, 60, 80, 80, 80, 100, 100, 0];
const caps = { power: 100, fame: 100, morale: 100, treasury: 999 };
const labels = { ...stats, cultivation: '修为' };

export function required(state) {
  return thresholds[state.realm];
}

export function formatChanges(changes = {}) {
  return Object.keys(labels).filter((key) => changes[key]).map((key) => ({
    key, label: labels[key], value: changes[key], unit: key === 'life' || key === 'legacy' ? '年' : '',
  }));
}

export function difference(before, after) {
  const change = {};
  for (const key of Object.keys(labels)) {
    if (after[key] !== before[key]) change[key] = after[key] - before[key];
  }
  return change;
}

export function applyChanges(state, changes = {}) {
  for (const key of Object.keys(changes)) {
    if (!(key in labels)) continue;
    const cap = key === 'cultivation' ? required(state) : caps[key] ?? Infinity;
    state[key] = Math.max(0, Math.min(cap, state[key] + changes[key]));
  }
}

// Preview the same debit, elapsed years and completion award used by the scheduler.
export function preview(state, reward, years = 0, cost = 0) {
  const projected = { ...state, treasury: state.treasury - cost };
  const funds = cost + Math.max(0, -(reward.treasury || 0));
  const disabled = funds > state.treasury ? '还缺 ' + (funds - state.treasury) + ' 灵石' : '';
  if (years > 0 && cost > 0 && projected.treasury === 0) {
    return {
      change: difference(state, projected), disabled,
      warning: '付清灵石后财库将归零，行动暂缓。化解危机后才会继续。',
    };
  }
  const elapsed = Math.min(years, state.life, state.legacy);
  applyChanges(projected, { life: -elapsed, legacy: -elapsed });
  if (elapsed === years) applyChanges(projected, reward);
  const dangers = Object.entries(stats)
    .filter(([key]) => state[key] > 0 && projected[key] <= 0)
    .map(([key, name]) => (elapsed < years && (key === 'life' || key === 'legacy')
      ? '途中' + name + '将耗尽' : name + '将归零'));
  return { change: difference(state, projected), disabled, warning: dangers.join('、') };
}

function plan(state, id, group, label, text, years, cost, reward, reason = '') {
  years = Math.min(100, years);
  const estimate = preview(state, reward, years, cost);
  const heir = state.people[state.heir];
  if (heir?.present && heir.expires <= state.year + years) {
    estimate.warning = [estimate.warning, '首徒' + heir.name + '将至寿限'].filter(Boolean).join('、');
  }
  return {
    id, group, label, text, years, cost, reward, ...estimate,
    disabled: reason || estimate.disabled,
  };
}

function breakthrough(state, base, risky = false) {
  const level = state.realm;
  const need = required(state);
  const shortfall = need - state.cultivation;
  const guaranteed = risky && state.failedRealm === level;
  const cost = tuition[level] - (risky ? 10 : 0);
  const label = risky ? '冒险突破' : '冲击境界';
  const target = realms[level + 1] || '渡劫';
  const odds = !risky ? '稳妥突破' : guaranteed ? '上次失利，本次必成' : '省 10 灵石，七成可成。失败损失 ' + need / 2 + ' 修为，无法延寿。';
  const action = plan(state, risky ? 'risk' : 'break', '修行', label,
    target + ' · ' + odds, base, cost || 0, { life: extraLife[level] || 0, cultivation: -need },
    need === 0 ? '已至渡劫' : shortfall > 0 ? '还缺 ' + shortfall + ' 修为' : '');
  if (risky && !guaranteed && cost < state.treasury && Math.min(state.life, state.legacy) >= base) {
    action.failureChange = preview(state, { cultivation: -need / 2 }, base, cost).change;
    if (state.life === base) action.warning = [action.warning, '突破失败将耗尽寿元'].filter(Boolean).join('、');
  }
  return action;
}

export function getActions(state) {
  const base = state.year < 10 ? 1 : periods[state.realm];
  const repairCap = Math.max(45, 40 * base);
  const repair = Math.min(base * 15, repairCap - state.legacy + base);
  const hasPill = !!state.pills[state.realm];
  const solo = state.flags.soloSince != null;
  const students = Object.values(state.people).filter(p => p.present && p.alive);
  const canTeach = students.length > 0;
  const hasClass = students.some(p => p.expires > state.year + base);
  const advance = breakthrough(state, base);
  if (state.realm >= 2 && state.realm < 8) advance.risky = breakthrough(state, base, true);

  return [
    plan(state, 'train', '修行', '闭关修炼', '潜心参悟，积累修为。', 2 * base, 0, { cultivation: 20 },
      state.cultivation >= required(state) ? '修为已满，可冲击境界' : ''),
    advance,
    plan(state, 'business', '宗务', '经营产业', !canTeach ? '独自下山贩卖灵草。' : '派门人下山经营铺面，稍伤人心。',
      base, 0, { treasury: 18, morale: -3 }),
    plan(state, 'repair', '宗务', '修缮灵脉', '重疏山泉，香火最多补至 ' + repairCap + ' 年。',
      base, 15, { legacy: Math.max(base, repair) }, state.legacy >= repairCap ? '香火已足，暂不必修缮' : ''),
    plan(state, 'recruit', '门人', '开山收徒', '招收后进门人，补充守山之力。', base, 10,
      { power: 6, fame: 4 }, solo ? '已立下独守誓约' : ''),
    plan(state, 'teach', '门人', '指点弟子', '选择一位在宗门人，指点其修行。', base, 0,
      hasClass ? { morale: 8 } : {}, canTeach ? '' : '暂无在宗门人'),
    plan(state, 'travel', '游历', '下山历练', '亲自护送商旅，磨炼剑术。', 3 * base, 0,
      { treasury: 12, power: 8 }),
    plan(state, 'alchemy', '游历', '采药炼丹', hasPill ? '本境已服延寿丹，改炼疗伤丹。' : '本境首次服用，可延寿 ' + (5 * base) + ' 年。',
      2 * base, 12, hasPill ? { power: 10, morale: 6 } : { life: 5 * base }),
  ];
}

export function getPlan(state, id) {
  if (id === 'aid') {
    const base = periods[state.realm];
    return plan(state, 'aid', '宗务', '援助落霞宗', '驰援落霞宗，缔结盟约。', base, 10, { fame: 15 });
  }
  const actions = getActions(state);
  return id === 'risk' ? actions[1].risky : actions.find((a) => a.id === id);
}
