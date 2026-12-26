import { sects, stages, story } from './story.js';
import { getEnding, relics } from './endings.js';

export const stats = {
  life: '掌门寿元', legacy: '宗门香火', treasury: '财库',
  power: '战力', fame: '声望', morale: '弟子人心',
};
export const realms = ['炼气', '筑基', '金丹', '元婴'];
export const heirs = { su: '苏晚晴', gu: '顾长风', lin: '林小满' };
export const startAge = 36;
const baseStats = { life: 42, legacy: 30, treasury: 30, power: 40, fame: 35, morale: 50 };
const ceilings = { life: 300, legacy: 600, treasury: 999, power: 100, fame: 100, morale: 100 };
const elapsed = [1, 1, 2, 1, 1, 2, 1, 1];
const crisisOrder = ['life', 'legacy', 'morale', 'power', 'treasury', 'fame'];

export const outcomeReasons = {
  review: '十年重审', voluntary: '主动结算', life: '寿元耗尽', legacy: '山门断代',
  treasury: '账房封门', power: '山门失守', fame: '仙盟拒审', morale: '弟子离散',
};

const crises = {
  life: {
    title: '临终传位',
    text: (s) => s.retired
      ? '前任掌门的气息渐微。继任者捧着宗谱，在灯下等你交代最后一句。'
      : '天快亮了。你知道，这是自己最后一次看见青岚山上的雾。',
    options: [
      { label: '将宗谱交给继承人', when: (s) => s.heir || s.morale >= 35,
        resolve: (s) => ({ heir: s.heir || 'su' }), retired: true, change: { legacy: 20 },
        end: true, flags: { passed: true },
        result: '你把最后一页留给继承人。此后每年的掌门名讳，都由他们亲笔添上。' },
      { label: '发动夺舍禁术', when: (s) => !s.retired && !!s.flags.ancestralClue && !s.flags.possession,
        change: { life: 24, fame: -18, morale: -15, legacy: -10 }, flags: { possession: true },
        result: '你再度睁开眼。玉案上那枚掌门印，比记忆中轻了许多。' },
      { label: '留下最后一道剑意', end: true, flags: { passed: true },
        result: '你用最后一息在门楣刻下剑意。从此起雾时，山门会多亮一盏灯。' },
    ],
  },
  legacy: {
    title: '山门断代',
    text: '最后一口灵泉沉入石底。祖师堂里的灯一盏接一盏熄灭。',
    options: [
      { label: '再以寿元接续灵脉', when: (s) => !s.retired && s.life > 0 && !s.flags.lastVein,
        change: { life: -14, legacy: 24, morale: 10 }, flags: { lastVein: true, veinRepaired: true, sacrifice: true },
        result: '灵泉再次涌上石阶。弟子摸着温热的泉水，谁也没有说话。' },
      { label: '让弟子带着宗谱下山', when: (s) => s.morale > 0, end: true,
        flags: { evacuated: true }, result: '你把灵田的种子分给众人，让他们沿不同的路下山。' },
      { label: '封存祖师殿', end: true, result: '最后一道封门符落下。山里只剩风声。' },
    ],
  },
  morale: {
    title: '弟子离散',
    text: '名册上的人都来了。他们带的是行囊，想拿回入门时交出的旧籍。',
    options: [
      { label: '请继承人接下宗门', when: (s) => !!s.heir, retired: true, end: true,
        change: { legacy: 12 }, flags: { finalSuccession: true },
        result: '继承人把掌门令反扣在地，请愿意留下的人在天亮前自己回来。' },
      { label: '发还行囊，送他们下山', end: true, flags: { evacuated: true },
        result: '最后一名弟子走了三步，回头照旧喊了你一声师父。' },
    ],
  },
  power: {
    title: '山门失守',
    text: '护山阵碎成一阵青光。赤霄门的人已经踏上石阶，守山弟子退到了祖师殿。',
    options: [
      { label: '燃寿撑起护山阵', when: (s) => !s.retired && s.life > 0 && !s.flags.lastGuard,
        change: { life: -18, power: 25, legacy: 18 }, flags: { lastGuard: true, sacrifice: true },
        result: '山门重新合拢，你在阵眼里听见自己骨头轻轻作响。' },
      { label: '请落霞宗来援', when: (s) => s.flags.luoxia && !s.flags.calledLuoxia,
        change: { power: 22, fame: 8 }, flags: { calledLuoxia: true },
        result: '山谷里响起落霞宗的鹤哨。当年欠下的情，今天他们来还。' },
      { label: '掩护弟子撤离', end: true, flags: { evacuated: true },
        result: '你在山门前守到最后一声鹤哨，弟子们已经翻过了北坡。' },
      { label: '交出灵脉，接受收编', end: true, flags: { annexed: true },
        result: '赤霄门保留了殿上的牌匾，取走了宗门自己盖印的权力。' },
    ],
  },
  treasury: {
    title: '账房封门',
    text: '最后一块灵石已经交付，账簿上还压着明日的口粮单。',
    options: [
      { label: '抵押祖传法器', when: (s) => !s.flags.soldRelic,
        change: { treasury: 22, legacy: -10, fame: -5 }, flags: { soldRelic: true },
        result: '账房又开了门。祖师殿里那口钟沉默了下来。' },
      { label: '签一张黑市债契', when: (s) => !s.flags.blackDebt && !s.flags.returnedDebt,
        change: { treasury: 30, morale: -15, legacy: -12 }, flags: { blackDebt: true },
        result: '对方一枚枚数出灵石，临走前拓走了你印上的纹样。' },
      { label: '停账清点家底', end: true, result: '账房收起笔，把剩下的一页交给你签名。' },
    ],
  },
  fame: {
    title: '仙盟拒审',
    text: '青岚宗的名字被从仙盟名册上抹去。送信人甚至没有踏过山门。',
    options: [
      { label: '托落霞宗递上联名帖', when: (s) => s.flags.luoxia && !s.flags.sentLetter,
        change: { fame: 22 }, flags: { sentLetter: true },
        result: '落霞宗掌门摁下印，请仙盟再看一眼这座小山。' },
      { label: '用灵石供办一场山试', when: (s) => !s.flags.hostedTrial,
        change: { treasury: -12, fame: 16 }, flags: { hostedTrial: true },
        result: '消息传了出去。有人翻过山来看试炼，也有人留下来点了一炷香。' },
      { label: '撤下仙盟文书，闭门隐修', end: true, flags: { secluded: true },
        result: '仙盟来年仍会绘制诸宗地图。你叮嘱弟子们，青岚宗可以空在那里。' },
    ],
  },
};

function normalizedStat(key, value) {
  return Math.max(0, Math.min(ceilings[key], value));
}

function applyChanges(state, change = {}) {
  for (const key of Object.keys(stats)) {
    state[key] = normalizedStat(key, state[key] + (change[key] || 0));
  }
}

function pickEvent(state) {
  const candidates = stages[state.turn].filter((id) => !story[id].when || story[id].when(state));
  if (state.first || candidates.length < 2) return candidates[0];
  // Each year has its own draw so save/resume and run replays see the same events.
  let roll = Math.imul((state.seed + state.turn + 1) >>> 0, 0x9e3779b1) >>> 0;
  roll = Math.imul(roll ^ (roll >>> 16), 0x85ebca6b) >>> 0;
  return candidates[((roll ^ (roll >>> 13)) >>> 0) % candidates.length];
}

export function newGame({ sect, first = true, relic = null, seed } = {}) {
  const selected = sects.find((item) => item.id === sect) ?? sects[0];
  const equipped = relics.find((item) => relic === item.id);
  const state = {
    ...baseStats, sect: selected.id, first, relic: equipped?.id ?? null,
    seed: Number.isInteger(seed) ? seed >>> 0 : Math.floor(Math.random() * 0x100000000),
    phase: 'event', turn: 0, year: 0, realm: 0, heir: null, retired: false,
    eventId: null, crisis: null, feedback: null, outcome: null, log: [], flags: {},
    finishReason: null,
  };
  applyChanges(state, selected.change);
  if (equipped) applyChanges(state, equipped.change);
  state.eventId = pickEvent(state);
  return state;
}

function resolveText(value, state) {
  return typeof value === 'function' ? value(state) : value;
}

export function getEvent(state) {
  if (state.phase !== 'event' && state.phase !== 'crisis') return null;
  const crisis = state.phase === 'crisis';
  const id = crisis ? state.crisis : state.eventId;
  const current = crisis ? crises[id] : story[id];
  const years = crisis ? 0 : elapsed[state.turn];
  return {
    id, years, title: current.title, text: resolveText(current.text, state),
    options: current.options.filter((option) => !option.when || option.when(state)).map((option) => {
      const resolved = { ...option, ...option.resolve?.(state) };
      const disabled = state.treasury + (resolved.change?.treasury ?? 0) < 0;
      return { ...resolved, text: resolveText(resolved.text, state), disabled };
    }),
  };
}

export function formatChanges(changes = {}) {
  return Object.keys(stats).filter((key) => changes[key]).map((key) => ({
    key, label: stats[key], value: changes[key], unit: key === 'life' || key === 'legacy' ? '年' : '',
  }));
}

export function choose(state, index) {
  const event = getEvent(state);
  const option = event?.options[index];
  if (!option || option.disabled) return state;
  const next = { ...state, flags: { ...state.flags, ...option.flags }, phase: 'feedback' };
  const crisis = state.phase === 'crisis';
  applyChanges(next, option.change);
  next.realm = Math.max(0, Math.min(realms.length - 1, next.realm + (option.realm ?? 0)));
  next.heir = option.heir ?? next.heir;
  next.retired = option.retired ?? next.retired;
  if (!crisis) {
    next.year += event.years;
    next.turn++;
    applyChanges(next, { life: -event.years, legacy: -event.years });
  }
  if (next.retired && !state.retired && next.life > 0) next.flags.retirementAge = startAge + next.year;
  if (option.end || (crisis && next[state.crisis] === 0)) next.finishReason = state.crisis;
  next.feedback = {
    title: option.label, text: resolveText(option.result, state) ?? '', years: event.years,
    changes: Object.fromEntries(Object.keys(stats).map((key) => [key, next[key] - state[key]])),
    realm: next.realm !== state.realm ? realms[next.realm] : '',
    heir: next.heir !== state.heir ? heirs[next.heir] : '',
  };
  next.log = [...state.log, { year: next.year, title: event.title, label: option.label }];
  return next;
}

function finish(state, reason) {
  const ending = getEnding(state, reason);
  const dissolved = ['legacy', 'power', 'morale'].includes(reason) &&
    !state.flags.annexed && !state.flags.finalSuccession;
  const legacy = (dissolved || ending.closesSect) ? 0 : state.legacy;
  return {
    ...state, phase: 'ended', crisis: null, feedback: null,
    outcome: { endingId: ending.id, reason, age: startAge + state.year, legacy },
  };
}

export function advance(state) {
  if (state.phase !== 'feedback') return state;
  if (state.finishReason) return finish(state, state.finishReason);
  const crisis = crisisOrder.find((key) => state[key] <= 0);
  if (crisis) return { ...state, phase: 'crisis', crisis, feedback: null };
  if (state.turn >= stages.length) return finish(state, 'review');
  const next = { ...state, phase: 'event', crisis: null, feedback: null };
  next.eventId = pickEvent(next);
  return next;
}

export function canSettle(state) {
  return state.phase === 'event' && state.turn >= 3;
}

export function settle(state) {
  return canSettle(state) ? finish(state, 'voluntary') : state;
}
