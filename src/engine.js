import { sects, story, milestones, centuries } from './story.js';
import { dispersesDisciples, getEnding, projectLegacy } from './endings.js';
import { stats, realms, getPlan, applyChanges, required, preview, difference } from './actions.js';
import { founders } from './lineage.js';
import { completeRoster, disband, remember, getPeople, applyPeople, checkHeir, recruit, mentor, nextExpiry, updateAges } from './people.js';

export { stats, realms, getActions, formatChanges } from './actions.js';
export { getPeople, heirs } from './people.js';

export const startAge = 36;
const baseStats = { life: 42, legacy: 30, treasury: 30, power: 40, fame: 35, morale: 50 };
const crisisOrder = ['life', 'legacy', 'morale', 'power', 'treasury', 'fame'];

export const outcomeReasons = {
  review: '十年重审', voluntary: '主动封卷', life: '寿元耗尽', legacy: '山门断代',
  treasury: '账房封门', power: '山门失守', fame: '仙盟拒审', morale: '弟子离散',
  retire: '交印归隐', annexed: '受他宗收编', possession: '夺舍禁术', ascend: '独登天门',
  ascendAll: '举宗飞升', thunderDeath: '渡劫陨落', returnMaster: '师父归山', eternity: '留在人间',
  graves: '旧居守陵', orchard: '开枝散叶', solo: '独守百年', lastCultivator: '守住传承',
};

const crises = {
  life: {
    title: (s) => s.heirValid && s.legacy > 0 ? '临终传位' : '最后一息',
    text: '天快亮了。你知道，这是自己最后一次看见青岚山上的雾。',
    options: [
      { label: (s) => '将宗谱交给' + s.people[s.heir].name, when: (s) => s.heirValid && s.legacy > 0,
        retired: true,
        end: true, flags: { passed: true },
        result: '你把最后一页留给继承人。此后每年的掌门名讳，都由他们亲笔添上。' },
      { label: '发动夺舍禁术', when: (s) => !s.retired && !!s.flags.ancestralClue && !s.flags.possession,
        end: 'possession', change: { fame: -18, morale: -15, legacy: -10 }, flags: { possession: true },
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
      { label: '请继承人接下宗门', when: (s) => s.heirValid, retired: true, end: 'retire',
        flags: { finalSuccession: true },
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
      { label: '拆下剑阵，为弟子争取时间', when: (s) => s.sect === 'sword' && !s.flags.swordGuard,
        change: { power: 16, legacy: -8 }, flags: { swordGuard: true },
        result: '你以阵中残剑封住山道。弟子们在后山站稳脚跟，重新结阵。' },
      { label: '掩护弟子撤离', end: true, flags: { evacuated: true },
        result: '你在山门前守到最后一声鹤哨，弟子们已经翻过了北坡。' },
      { label: '交出灵脉，接受收编', end: 'annexed', flags: { annexed: true },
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
      { label: '签一张黑市债契', when: (s) => !s.flags.blackDebt && !s.flags.returnedDebt && !s.flags.lastLoan,
        change: { treasury: 30, morale: -15, legacy: -12 }, flags: { blackDebt: true, lastLoan: true },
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

const council = {
  relocate: {
    title: '仙盟驳回山契',
    text: '重审未过。仙盟只给了两条路，迁往灵气稀薄的深山，或将山门交给赤霄门。',
    options: [
      { label: '迁宗保全', change: { legacy: -10 }, flags: { secluded: true },
        result: '你亲手摘下青岚宗的匾额。此后山高水远，仙盟名册上再无青岚二字。' },
      { label: '接受收编', flags: { annexed: true }, end: 'annexed',
        result: '每月初一，赤霄门都会派人来收走门中账册。' },
    ],
  },
  replace: {
    title: '首徒之议',
    text: (s) => s.people[s.heir].name + '将宗谱放在桌上：“若有人更合适，我愿意让贤。”',
    options: [
      { label: (s) => '改立' + s.people[s.candidate].name, resolve: (s) => ({ heir: s.candidate }),
        result: (s) => s.people[s.heir].name + '沉默了片刻，取下腰间的首徒令，放在新人手心。' },
      { label: '维持原议', result: '你把宗谱送回首徒手中，众人安心散去。' },
    ],
  },
};

function succession(state) {
  return {
    title: '首徒之位空悬',
    text: '掌门案头，首徒令已经送回。今后交给谁保管？',
    options: [
      ...getPeople(state).filter((p) => p.eligible).map((p) => ({
        label: '改立' + p.name, heir: p.id, result: p.name + '接过首徒令，向你郑重行礼。',
      })),
      { label: '来日再议', result: '你将首徒令收起，待新一代弟子长成。' },
    ],
  };
}

export function newGame({ sect, seed, randomEvents = true } = {}) {
  const selected = sects.find((item) => item.id === sect) ?? sects[0];
  const randomSeed = Number.isInteger(seed) ? seed >>> 0 : Math.floor(Math.random() * 0x100000000);
  const state = {
    version: 2, runId: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
    ...baseStats, sect: selected.id, seed: randomSeed, rng: randomSeed, randomEvents,
    phase: 'event', eventId: 'ledger', crisis: null, feedback: null, outcome: null, finishReason: null,
    year: 0, turn: 0, actions: 0, revision: 0, realm: 0, cultivation: 0, pills: {}, failedRealm: null,
    retired: false, heir: null, heirValid: false, people: {}, disciples: founders.length, recruits: 0,
    log: [], flags: { su: true, alumni: 0, menteeDeaths: 0 }, milestones: {}, seen: {},
    pending: null, debtDue: null, drawAfter: null, quiet: 0, recent: [],
  };
  applyPeople(state, { flags: { su: true } });
  applyChanges(state, selected.change);
  return completeRoster(state);
}

// Each transition owns its mutable fields. The source slot stays usable if saving fails.
function transition(state) {
  const people = {};
  for (const person of Object.values(state.people)) people[person.id] = { ...person };
  return {
    ...state, people, flags: { ...state.flags }, seen: { ...state.seen }, pills: { ...state.pills },
    pending: state.pending && { ...state.pending }, milestones: { ...state.milestones }, log: [...state.log],
    revision: state.revision + 1, feedback: null, crisis: null, eventId: null,
  };
}

function roll(state) {
  state.rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0;
  return state.rng / 0x100000000;
}

const resolve = (value, state) => typeof value === 'function' ? value(state) : value;
const danger = (state) => crisisOrder.find((key) => state[key] <= 0);
const solo = (state) => state.flags.soloSince != null;

function nextMilestone(s) {
  if (solo(s)) return s.seen.soloEnd ? Infinity : s.flags.soloSince + 100;
  const special = Object.keys(milestones).map(Number).find((year) => year > s.year);
  return Math.min(special ?? Infinity, (Math.floor(s.year / 100) + 1) * 100);
}

function milestoneAt(s, year) {
  if (solo(s)) return year === s.flags.soloSince + 100 ? 'soloEnd' : null;
  if (year === 1000) return 'eternity';
  if (milestones[year]) return milestones[year];
  return year && year % 100 === 0 ? centuries[(year / 100 - 1) % centuries.length] : null;
}

export function getProgress(s) {
  let nextYear = nextMilestone(s);
  let id = milestoneAt(s, nextYear);
  // Include a milestone in the header on the day it becomes due.
  const due = milestoneAt(s, s.year);
  if (due && (s.eventId === due || (!s.milestones[s.year] && s.phase !== 'manage' && !s.finishReason))) {
    nextYear = s.year;
    id = due;
  }
  if (s.debtDue != null && s.debtDue <= nextYear) {
    nextYear = s.debtDue;
    id = 'debtDay';
  }
  return { nextYear, nextTitle: resolve(story[id]?.title, s) || '宗门大事', required: required(s) };
}


function eventData(s) {
  if (s.phase === 'crisis') return crises[s.crisis];
  if (s.phase !== 'event') return null;
  if (s.eventId === 'replaceVacancy') return succession(s);
  return council[s.eventId] || story[s.eventId];
}

function resolveOption(s, option, years) {
  const effect = { ...option, ...option.resolve?.(s) };
  const plan = effect.action && getPlan(s, effect.action);
  const reward = { ...effect.change };
  if (effect.cultivation) reward.cultivation = effect.cultivation;
  const estimate = plan || preview(s, reward, years);
  const consequence = {};
  for (const key of ['flags', 'mentor', 'heir', 'solo', 'graduate', 'retired', 'end']) {
    if (effect[key] != null) consequence[key] = effect[key];
  }
  return {
    label: resolve(effect.label, s), text: resolve(effect.text, s) || '',
    result: resolve(effect.result, s) || '', years: plan ? plan.years : years,
    change: estimate.change, disabled: estimate.disabled, warning: estimate.warning,
    effect: consequence,
    reward, plan,
  };
}

export function getEvent(s) {
  const event = eventData(s);
  if (!event) return null;
  const id = s.crisis || s.eventId;
  const years = id === 'ledger' ? 1 : 0;
  const options = event.options.filter((o) => !o.when || o.when(s)).map((o) => resolveOption(s, o, years));
  return {
    id, years, title: resolve(event.title, s), text: resolve(event.text, s),
    options, milestone: s.milestones[s.year] === id,
  };
}

function applyEffect(s, effect) {
  Object.assign(s.flags, effect.flags);
  if (s.flags.blackDebt && s.debtDue == null) {
    s.debtDue = s.year + 10;
    s.log.push({ year: s.year, title: '签下债契', label: '执掌第 ' + s.debtDue + ' 年到期' });
  }
  if (!s.flags.blackDebt || s.flags.returnedDebt) s.debtDue = null;
  if (effect.retired || effect.end === 'retire') {
    s.retired = true;
    s.flags.retirementAge = startAge + s.year;
    if (s.heir && s.heirValid) remember(s.people[s.heir], s.year, '正式接掌青岚宗');
  }
  applyPeople(s, effect);
}

function feedback(s, previous, title, text, milestone = false, personId = null) {
  s.phase = 'feedback';
  checkHeir(s);
  s.feedback = {
    title, text, years: s.year - previous.year, changes: difference(previous, s),
    realm: s.realm !== previous.realm ? realms[s.realm] : '',
    heir: s.heir && s.heir !== previous.heir ? s.people[s.heir].name : '',
    personId: personId || (s.heir !== previous.heir ? s.heir : null),
    milestone, crisis: (!s.finishReason && danger(s)) || null,
  };
  return s;
}

export function choose(state, index) {
  const event = getEvent(state);
  const option = event?.options[index];
  if (!option || option.disabled) return state;
  const s = transition(state);
  const { id } = event;
  const { effect } = option;
  if (!state.crisis) s.seen[id] = (s.seen[id] || 0) + 1;
  if (option.plan) return begin(state, s, option.plan, null, option);
  if (id === 'ledger') {
    spendYears(s, 1);
    s.turn = ++s.actions;
  }
  applyChanges(s, option.reward);
  applyEffect(s, effect);
  if (s.life === 0 && state.life > 0 && effect.flags?.sacrifice) s.flags.fatalSacrifice = true;
  if (effect.end) s.finishReason = effect.end === true ? state.crisis : effect.end;
  if (state.crisis && !s.finishReason && s[state.crisis] === 0) s.finishReason = state.crisis;
  let title = option.label;
  let milestone = event.milestone || id === 'relocate';
  if (id === 'review') {
    const passed = !s.flags.reviewFailed && s.flags.review !== 'withdraw';
    s.review = { passed, method: s.flags.review, heir: s.heir, realm: s.realm };
    for (const key of Object.keys(stats)) s.review[key] = s[key];
    title = passed ? '重审通过' : s.flags.reviewFailed ? '重审失利' : '迁入深山';
    milestone = !s.flags.reviewFailed;
    s.afterReview = passed;
  }
  if (id === 'replace') s.candidate = null;
  s.log.push({ year: s.year, title: event.title, label: option.label });
  return feedback(s, state, title, option.result, milestone, effect.mentor);
}

function recordDecade(s, year) {
  const remaining = s.legacy + s.year - year;
  s.log.push({ year, title: '十年纪事',
    label: '掌门 ' + (startAge + year) + ' 岁 · ' + realms[s.realm] + ' · 香火尚余 ' + remaining + ' 年' });
}

function spendYears(s, elapsed) {
  const firstDecade = (Math.floor(s.year / 10) + 1) * 10;
  s.year += elapsed;
  applyChanges(s, { life: -elapsed, legacy: -elapsed });
  // A decade ending on the completion date must include that day's rewards.
  for (let i = firstDecade; i < s.year; i += 10) recordDecade(s, i);
  // The roster and ending must already be accurate when the player reads the report.
  if (elapsed) updateAges(s);
}

const completed = {
  train: '静室的香燃尽了。你推门而出，旧日晦涩的功法已能运转自如。',
  business: '山下分号送来新账。商路渐稳，门中的早课却少了几个人。',
  repair: '最后一方阵石落下，山泉越过青苔，重新流进祖师堂前的池塘。',
  travel: '你带商队穿过险道。回到青岚山，守门弟子向你讨教起新剑招。',
  alchemy: '丹炉渐冷。一缕药香从丹房飘到了山下。',
  aid: '落霞宗送来盟书，约定两宗有难时彼此照应。',
};

// A paid action remains serializable through every interruption. Only its final
// segment earns the reward. Even a successful breakthrough cannot revive the dead.
function continueAction(previous, s) {
  const job = s.pending;
  const deadline = Math.min(
    s.year + job.remaining, s.year + s.life, s.year + s.legacy, nextExpiry(s),
    s.debtDue ?? Infinity, nextMilestone(s),
  );
  const elapsed = danger(s) ? 0 : Math.max(0, deadline - s.year);
  spendYears(s, elapsed);
  job.remaining -= elapsed;
  if (job.remaining > 0) {
    if (elapsed && s.year % 10 === 0) recordDecade(s, s.year);
    if (!job.interrupted) {
      const paid = job.paid ? '，已付 ' + job.paid + ' 灵石' : '';
      s.log.push({ year: s.year, title: '宗务暂缓', label: job.label + '尚需 ' + job.remaining + ' 年' + paid });
    }
    job.interrupted = true;
    const reason = danger(s) ? stats[danger(s)] + '已耗尽' : '山中有事，需掌门过问';
    const text = reason + '。' + job.label + '尚需 ' + job.remaining + ' 年，办妥后继续。';
    return feedback(s, previous, job.label + '暂缓', text);
  }

  const { id } = job;
  let title = job.label;
  let result = job.result || completed[id];
  // A vow or a death can empty the school while a paid action is in flight.
  const noStudents = id === 'teach' && !s.disciples;
  const turnedAway = id === 'recruit' && solo(s);
  if (!noStudents && !turnedAway) applyChanges(s, job.reward);
  if (id === 'break' || id === 'risk') {
    if (job.failed) {
      title = '突破失利';
      result = '灵气冲散了丹田。你保住一半修为，下一次冒险突破必定成功。';
      s.failedRealm = s.realm;
    } else {
      s.realm++;
      s.failedRealm = null;
      title = '突破至' + realms[s.realm];
      result = s.realm === realms.length - 1
        ? '九天劫云聚于山巅。最后一关，已无法独自闭关度过。'
        : '你顺着灵气走完最后一周天，窗外又是一个春日。';
    }
  }
  if (id === 'alchemy' && job.reward.life) s.pills[s.realm] = true;
  if (id === 'repair') s.flags.veinRepaired = true;
  if (id === 'aid') s.flags.luoxia = true;
  if (id === 'recruit') {
    result = turnedAway ? '独守之誓已立。来拜师的孩子转投邻宗，未获得收徒收益。'
      : recruit(s, job.years) + '拜过祖师，正式入门。可在门人册中指点这位新弟子。';
  }
  if (id === 'teach') {
    const person = s.people[job.target];
    if (person.present && person.expires > s.year) {
      const trained = person.progress === 3;
      mentor(s, job.target);
      result = trained
        ? person.name + '已尽得真传。这次与同门切磋，巩固了所学。'
        : person.name + '领悟了你的教诲。培养进度 ' + person.progress + '/3。';
    } else {
      result = person.name + (noStudents
        ? '已不在山中。讲堂空无一人，这次指点未能传下。'
        : '已不在山中。你将课业留给了其他门人。');
    }
  }
  if (job.effect) applyEffect(s, job.effect);
  s.turn = ++s.actions;
  s.pending = null;
  s.drawAfter = job.interrupted || job.effect ? null : id;
  if (elapsed && s.year % 10 === 0) recordDecade(s, s.year);
  const personId = id === 'teach' ? job.target
    : id === 'recruit' && !turnedAway ? 'junior' + (s.recruits - 1) : null;
  s.log.push({ year: s.year, title, label: (personId ? s.people[personId].name + ' · ' : '') + job.years + ' 年 · ' + realms[s.realm] });
  return feedback(s, previous, title, result, false, personId);
}

function begin(previous, s, plan, target, option) {
  s.treasury -= plan.cost;
  const failed = plan.id === 'risk' && s.failedRealm !== s.realm && roll(s) < 0.3;
  s.pending = {
    id: plan.id, label: option?.label || plan.label, target: target || null, years: plan.years,
    remaining: plan.years, paid: plan.cost, failed,
    reward: failed ? { cultivation: -required(s) / 2 } : plan.reward,
    result: option?.result || '', effect: option?.effect || null,
  };
  s.flags.closedDoor = plan.id === 'train';
  return continueAction(previous, s);
}

export function act(state, actionId, targetId) {
  if (state.phase !== 'manage' || actionId === 'aid') return state;
  const plan = getPlan(state, actionId);
  if (!plan || plan.disabled) return state;
  if (actionId === 'teach' && !state.people[targetId]?.present) return state;
  return begin(state, transition(state), plan, targetId);
}


function finish(s, reason) {
  const ending = getEnding(s, reason);
  const projection = projectLegacy(s, ending);
  if (dispersesDisciples(ending)) disband(s);
  s.phase = 'ended';
  s.finishReason = reason;
  s.pending = null;
  s.feedback = null;
  s.crisis = null;
  s.eventId = null;
  s.outcome = {
    endingId: ending.id, reason, age: startAge + s.year,
    legacy: projection.future, ...projection,
  };
  return s;
}

function openEvent(s, id) {
  s.eventId = id;
  s.phase = 'event';
  s.drawAfter = null;
  return s;
}

function draw(s, action) {
  if (!s.randomEvents || solo(s)) return null;
  if (s.quiet < 2 && roll(s) >= 0.35) {
    s.quiet++;
    return null;
  }
  const pool = [];
  let sum = 0;
  for (const [id, event] of Object.entries(story)) {
    if (!event.actions || s.recent.includes(id) || (s.seen[id] && !event.repeat)) continue;
    if (event.when && !event.when(s)) continue;
    if (!event.options.some((o) => (!o.when || o.when(s)) && !resolveOption(s, o, 0).disabled)) continue;
    const matched = event.actions.includes(action === 'risk' ? 'break' : action);
    const weight = (matched ? 4 : 1) * (event.sect === s.sect ? 2 : 1);
    sum += weight;
    pool.push({ id, sum });
  }
  if (!sum) {
    // A sparse late-game pool must still release repeatable events from cooldown.
    s.recent = s.recent.slice(1);
    s.log.push({ year: s.year, title: '山中无事', label: '山河安定，诸事如常。' });
    return null;
  }
  const sample = roll(s) * sum;
  const id = pool.find((item) => sample < item.sum).id;
  s.recent = [...s.recent.slice(-2), id];
  s.quiet = 0;
  return id;
}

export function advance(state) {
  if (state.phase !== 'feedback') return state;
  const s = transition(state);
  if (s.finishReason) return finish(s, s.finishReason);
  const crisis = danger(s);
  if (crisis) {
    s.drawAfter = null;
    s.phase = 'crisis';
    s.crisis = crisis;
    return s;
  }
  updateAges(s);
  if (s.replaceHeir) {
    s.replaceHeir = false;
    return openEvent(s, 'replaceVacancy');
  }
  if (s.debtDue != null && s.debtDue <= s.year) return openEvent(s, 'debtDay');
  if (s.flags.reviewFailed && !s.seen.relocate) return openEvent(s, 'relocate');
  const milestone = milestoneAt(s, s.year);
  if (milestone && !s.milestones[s.year]) {
    s.milestones[s.year] = milestone;
    return openEvent(s, milestone);
  }
  if (s.realm === realms.length - 1) return openEvent(s, 'tribulation');
  if (!solo(s)) {
    if (s.flags.menteeDeaths >= 2 && !s.seen.graves) return openEvent(s, 'graves');
    if (s.flags.alumni >= 3 && !s.seen.orchard) return openEvent(s, 'orchard');
  }
  if (s.pending) return continueAction(state, s);
  s.flags.closedDoor = false;
  if (s.afterReview) {
    s.afterReview = false;
    return openEvent(s, 'afterReview');
  }
  if (s.drawAfter) {
    const event = draw(s, s.drawAfter);
    s.drawAfter = null;
    if (event) return openEvent(s, event);
  }
  s.phase = 'manage';
  return s;
}

export function canSettle(state) {
  if (state.actions < 3 || state.finishReason || danger(state)) return false;
  if (state.realm === realms.length - 1) return false;
  return state.phase === 'manage' || (state.phase === 'feedback' && !!state.feedback?.milestone);
}

export function settle(state) {
  if (!canSettle(state)) return state;
  const next = transition(state);
  next.log.push({ year: next.year, title: '主动封卷', label: '卸下掌门之位' });
  return finish(next, 'voluntary');
}

export function nominate(state, id) {
  if (state.phase !== 'manage' || state.heir === id) return state;
  const person = getPeople(state).find((p) => p.id === id && p.eligible);
  if (!person) return state;
  const next = transition(state);
  if (state.heir) {
    next.candidate = id;
    return openEvent(next, 'replace');
  }
  applyPeople(next, { heir: id });
  next.log.push({ year: next.year, title: '立为首徒', label: person.name });
  return feedback(next, state, '首徒已立', person.name + '接过首徒令。掌门印仍由你保管。');
}

export function retire(state) {
  if (state.phase !== 'manage' || !state.heirValid || !state.heir) return state;
  const next = transition(state);
  checkHeir(next);
  if (!next.heirValid) return state;
  applyEffect(next, { retired: true });
  next.log.push({ year: next.year, title: '正式交印', label: next.people[next.heir].name + '接掌青岚宗' });
  return finish(next, 'retire');
}
