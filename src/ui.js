import {
  newGame,
  getEvent,
  advance,
  canSettle,
  choose,
  settle,
  act,
  getPeople,
  getLesson,
  getRoster,
  faceOf,
  sceneFace,
  masterPortrait,
  sprite,
  getActions,
  getProgress,
  nominate,
  retire,
  realms,
  formatChanges,
  heirs,
  stats,
  startAge,
  outcomeReasons,
} from './game.js';
import { sects } from './story.js';
import { endings } from './endings.js';
import { endings as classicEndings, relics } from './v1/endings.js';
import { readProfile, commitProfile, persistProfile, storageWarning } from './profile.js';

import {
  sectOf,
  nameOf,
  label,
  esc,
  mark,
  art as baseArt,
  out,
  button,
  pressed,
  signed,
  changes,
} from './markup.js';
import { mountFeed } from './feed.js';
const byId = (id) => endings.find((e) => e.id === id);
const entryFor = (g) => (g.version === 1 ? classicEndings : endings).find((e) => e.id === g.outcome.endingId);
function art(kind, cls = '') {
  const spec = sprite(kind);
  if (!spec) return baseArt(kind, cls);
  return `<i aria-hidden="true" class="art ${cls}" style="background-image:var(--${spec.source});background-size:${spec.size};background-position:${spec.position}"></i>`;
}
const heirName = (g) => g.people?.[g.heir]?.name || heirs[g.heir] || '未立';
const top = (title, back = 'home', right = '') =>
  `<header class="top">${out(back, '<b>‹</b> ' + (back === 'archive' ? '图鉴' : '山门'), 'back')}<strong>${title}</strong><div>${right}</div></header>`;
const groups = [
  ['修行', '闭关 · 突破', 'lotus'],
  ['宗务', '经营 · 修缮', 'scale'],
  ['门人', '收徒 · 指点', 'token'],
  ['游历', '历练 · 炼丹', 'pack'],
];
const resources = ['treasury', 'power', 'fame', 'morale'];
const summary = (g) =>
  resources.map((key) => `<div><span>${label[key]}</span> <b>${g[key]}</b></div>`).join('');
const entries = (g) =>
  `<div class="entries">${
    g.log.length
      ? [...g.log]
          .reverse()
          .map(
            (row) =>
              `<div class="entry"><small>${row.year ? '第' + row.year + '年' : '接印'} </small><span>${row.title ? '<b>' + esc(row.title) + '</b>　' : ''}${esc(row.label)}</span></div>`,
          )
          .join('')
      : '初登山门，等你写下第一笔。'
  }</div>`;
const notice = (g) =>
  g.pending && !g.finishReason
    ? `<p class="notice">${esc(g.pending.label)} · 尚余 ${g.pending.remaining} 年，处理后继续。</p>`
    : '';
const debt = (g) =>
  g.flags.blackDebt && !g.flags.returnedDebt
    ? `黑市债契未清${g.debtDue != null ? '，第 ' + g.debtDue + ' 年到期' : ''}`
    : '无未清债契';
const last = (g) => getEvent(g)?.title || g.feedback?.title || g.log[g.log.length - 1]?.label || '初登山门';
const remaining = (g) => (g.version === 2 ? Math.max(0, 3 - g.actions) : Math.max(0, 3 - g.turn));

function home(g, count) {
  const active = g && !g.outcome;
  return `<div class="cover"><div class="cover-title">${mark()}<h1>宗门掌门<br><span>模拟器</span></h1></div>
  <div class="coverfoot"><p>${active ? `${startAge + g.year} 岁　·　${nameOf(g.sect)}${realms[g.realm]}　·　${esc(last(g))}${g.version === 1 ? '（旧卷）' : ''}` : '36 岁接印，十年后仙盟重审。'}</p>
  ${active ? button('resume', '继续此生', 'gold') : button('new', g ? '再来一局' : '接下掌门令', 'gold')}
  <div class="coverlinks">${g ? out(active ? 'new' : 'resume', active ? '另起一局' : '上次结局', 'link') : ''}${out('archive', '结局图鉴　' + count + ' / ' + endings.length, 'link')}</div></div></div>`;
}

function setup(id) {
  const selected = sectOf(id);
  const opening = newGame({ sect: id });
  const specialty = {
    sword: '剑阵可掩护弟子撤离。',
    pill: '灵田枯竭时配药可节省灵石。',
    beast: '兽潮来袭时可安抚兽群。',
  };
  return `<div class="paper setup">${top('开山立宗')}
  <div class="slim-scene"><h2>择一门传承</h2><p>师父一去不返，七名弟子等你开仓放粮。</p></div>
  <div class="pad"><div class="sectlist">${sects.map((s) => out('sect', art(s.id) + `<div><strong>${s.title}</strong><p class="prices">${changes(s.change)}</p></div><i class="radio"></i>`, 'sectline', s.id, pressed(id === s.id))).join('')}</div>
  <p class="explain">${selected.text}${specialty[id]}</p><div class="rel-title"><h3>接印之初</h3><small>寿元 ${opening.life} 年　香火 ${opening.legacy} 年</small></div>
  <div class="summaryline">${summary(opening)}</div>${button('begin', '以' + nameOf(id) + '立宗')}</div></div>`;
}

function hud(g) {
  const { nextYear, nextTitle } = getProgress(g);
  const dim = (key) => (g[key] <= (key === 'life' || key === 'legacy' ? 10 : 15) ? 'danger' : '');
  const years = (key) =>
    `<div class="years ${dim(key)}"><span>${stats[key]}</span><b>${g[key]}</b><span>年</span></div>`;
  const stat = (key) => `<div class="stat ${dim(key)}"><span>${label[key]}</span><b>${g[key]}</b></div>`;
  return `<div class="hud ${g.phase === 'crisis' ? 'trouble' : ''}">
   <div class="hudtop">${out('home', '<b>‹</b> 青岚宗', 'back')}<span>${startAge + g.year} 岁 · ${nameOf(g.sect)} · ${realms[g.realm]}</span>${out('book', '手札', 'book')}</div>
   <div class="yearbar"><b>执掌 ${g.year} 年</b><i></i><span>${g.version === 1 ? '旧卷 · ' : ''}${Number.isFinite(nextYear) ? `${nextTitle} · ${nextYear === g.year ? '当年' : nextYear - g.year + ' 年后'}` : '山中岁月'}</span></div>
   <div class="years-line">${years('life')}${years('legacy')}</div>
   <div class="ministats">${resources.map(stat).join('')}</div></div>`;
}

function option(o, index, event) {
  const note = o.disabled || o.warning;
  const years = o.years ?? event?.years;
  const hint = event?.id === 'ledger' ? '' : o.text;
  const preview = (o.failureChange ? '成功时 ' : '') + changes(o.change);
  return out(
    event ? 'choose' : 'act',
    `<div class="opt-main"><div class="opt-name">${esc(o.label)}${years ? '<small>' + years + ' 年</small>' : ''}</div>
    ${hint ? '<div class="hint">' + esc(hint) + '</div>' : ''}
    ${preview ? '<p class="prices">' + preview + '</p>' : ''}
    ${note ? '<em>' + esc(note) + '</em>' : ''}</div><i class="chev"></i>`,
    'option ' + (o.warning && !o.disabled ? 'alert' : ''),
    event ? index : o.id,
    o.disabled ? 'disabled' : '',
  );
}

function sealLink(g) {
  if (canSettle(g)) return out('settle', '就此封卷', 'afterlink');
  return remaining(g) ? `<div class="endrow">再完成 ${remaining(g)} 次主行动可封卷</div>` : '';
}

function scene(g) {
  const e = getEvent(g);
  const crisis = g.phase === 'crisis';
  const face = sceneFace(g, e);
  const review = e.id === 'review';
  const title = crisis
    ? '危机 · ' + label[g.crisis] + '已耗尽'
    : review
      ? '第十年 · 仙盟听审'
      : e.id === 'ledger'
        ? '接印之初'
        : '执掌第 ' + g.year + ' 年';
  return `<div class="paper run ${crisis ? 'crisis' : ''} ${review ? 'trial' : ''}">${hud(g)}<div class="runbody">
  <div class="story ${face ? 'with-face' : ''}">${face ? art(face, 'portrait') : ''}
   <div><div class="scene-time">${title}</div><h2>${esc(e.title)}</h2></div><p>${esc(e.text)}</p></div>
   ${notice(g)}<div class="opts">${e.options.map((o, i) => option(o, i, e)).join('')}</div>
   ${crisis ? '' : sealLink(g)}</div></div>`;
}

function manage(g, group, report) {
  const { required } = getProgress(g);
  const actions = getActions(g);
  const shown = actions.filter((a) => a.group === group).flatMap((a) => (a.risky ? [a, a.risky] : [a]));
  const control = groups
    .map(([title, desc, kind]) =>
      out(
        'group',
        art(kind) + `<strong>${title}</strong><small>${desc}</small>`,
        'school',
        title,
        pressed(group === title),
      ),
    )
    .join('');
  const cultivation = required ? '修为 ' + g.cultivation + ' / ' + required : '已至渡劫';
  const sub =
    group === '门人'
      ? out('people', '门人册 · ' + g.disciples + ' 人 ›', 'plain')
      : group === '修行'
        ? '下一境 · ' + (realms[g.realm + 1] || '渡劫')
        : group === '宗务'
          ? debt(g)
          : '收益已扣除岁月消耗';
  return `<div class="paper run">${hud(g)}<div class="runbody">
    <div class="manage-head"><h2>掌门事务</h2>${out('book', cultivation + ' ›', 'plain')}</div>
    ${report ? `<div class="inline-result" role="status"><b>${esc(report.title)}</b><div class="prices">${changes(report.changes)}</div></div>` : ''}
    <div class="schools">${control}</div>
    <div class="rel-title"><h3>${group}</h3><small>${sub}</small></div>
    <div class="opts">${shown.map((a) => option(a)).join('')}</div>
    <div class="endrow">${out('people', g.heir ? '首徒 · ' + esc(heirName(g)) : '门人册', 'quiet')}${g.heirValid ? out('retire', '正式交印', 'quiet') : ''}${sealLink(g)}</div>
    </div></div>`;
}

function feedback(g) {
  const f = g.feedback;
  const face = faceOf(g, f.personId) || (f.realm ? masterPortrait(g) : '');
  const actual = formatChanges(f.changes)
    .sort((a, b) => Number(!!a.unit) - Number(!!b.unit))
    .map(
      ({ key, value, unit }) =>
        `<div class="changed"><span>${label[key]}</span><s>${g[key] - value}${unit}</s><i>→</i><strong>${g[key]}${unit}</strong><b class="${value < 0 ? 'down' : 'up'}">${signed(value)}</b></div>`,
    )
    .join('');
  const next = advance(g);
  const nextLabel =
    next.phase === 'ended'
      ? '查看结局'
      : next.phase === 'crisis'
        ? '应对危机'
        : f.milestone
          ? '继续执掌'
          : next.phase === 'event'
            ? '处理' + getEvent(next).title
            : next.phase === 'feedback'
              ? '继续' + g.pending?.label
              : '继续经营';
  return `<div class="paper run">${hud(g)}<div class="runbody"><div class="report">${face ? art(face, 'report-face') : ''}
    <div class="scene-time">${f.milestone ? '第 ' + g.year + ' 年 · 宗门大事' : f.years ? '历时 ' + f.years + ' 年' : '掌门手札'}</div>
    <h2>${esc(f.title)}</h2>${face ? '' : mark('已录')}<p>${esc(f.text)}</p></div>
    ${actual ? '<div class="ledger">' + actual + '</div>' : ''}
    ${g.pending && f.milestone ? notice(g) : ''}
    <p class="explain">${f.heir ? '首徒 · ' + esc(f.heir) + '　' : ''}${f.crisis ? stats[f.crisis] + '已耗尽，需立即处置。' : canSettle(g) ? '可以继续执掌，也可以将此刻写成结局。' : f.years ? '已扣除这 ' + f.years + ' 年的寿元与香火。' : '此事未额外耗费时间。'}</p>
    ${button('advance', esc(nextLabel))}${canSettle(g) ? sealLink(g) : ''}</div></div>`;
}

function rosterTop(title, right) {
  return `<header class="top">${out('dismiss', '<b>‹</b> 返回', 'back')}<strong>${title}</strong><div>${right}</div></header>`;
}

function training(p) {
  return `<span class="discipline" aria-label="已指点 ${p.progress} 次">${[1, 2, 3].map((n) => '<i class="' + (p.progress >= n ? 'earned' : '') + '"></i>').join('')}</span>`;
}

function people(g, teaching, tab) {
  const { active, past } = getRoster(g);
  const current = tab !== 'past' || teaching;
  const members = current ? active : past;
  const filters = teaching
    ? '<div class="roster-intro">选择门人，查看指点所需年数。</div>'
    : `<div class="roster-tabs">${out('members', '在宗　' + active.length, '', 'active', pressed(current))}${out('members', '旧人　' + past.length, '', 'past', pressed(!current))}</div>`;
  const cards = members
    .map((p) => {
      const seal = p.id === g.heir ? p.status : p.eligible ? '可立' : '';
      const note = !p.present ? p.status : p.remaining <= 10 ? '余寿 ' + p.remaining + ' 年' : p.age + ' 岁';
      return out(
        'person',
        `
      <div class="facecard">${art(p.portrait)}${seal ? '<span class="badge">' + seal + '</span>' : ''}</div>
      <div class="person-name"><b>${esc(p.name)}</b><small class="${p.present && p.remaining <= 10 ? 'down' : ''}">${note}</small></div>
      <div class="person-level">${p.stage}${training(p)}</div>`,
        'person',
        p.id,
      );
    })
    .join('');
  return (
    rosterTop(teaching ? '指点弟子' : '门人册', '第 ' + g.year + ' 年') +
    filters +
    (cards
      ? '<div class="roster-grid">' + cards + '</div>'
      : '<p class="roster-intro">' +
        (current
          ? g.outcome || g.flags.soloSince != null
            ? '山中已无门人，往事可在旧人中查看。'
            : '暂无在宗门人，可开山收徒。'
          : '离宗、出师和离世的门人会留在这里。') +
        '</p>')
  );
}

function personDetail(g, id) {
  const p = getPeople(g).find((p) => p.id === id);
  const lesson = getLesson(g, p);
  const heir = g.heir === p.id;
  const hand = lesson && heir && g.heirValid;
  const select = lesson && p.eligible && !heir;
  const teach = lesson
    ? out(
        'teach',
        '<span>指点' + esc(p.name) + ' · ' + lesson.years + ' 年</span>',
        'big' + (hand || select ? ' alternate' : ''),
        p.id,
      )
    : '';
  const nominate = hand
    ? button('retire', '正式交印')
    : select
      ? out('nominate', '<span>' + (g.heir ? '商议改立' : '立为首徒') + '</span>', 'big', p.id)
      : '';
  const history = p.history
    .slice()
    .reverse()
    .map(
      ({ year, text }) =>
        `<div class="entry"><small>${year ? '第 ' + year + ' 年' : '接印'}</small><span>${esc(text)}</span></div>`,
    )
    .join('');
  return (
    rosterTop('门人小传', p.status) +
    `
    <div class="likeness">${art(p.portrait)}<div>
    <div class="scene-time">青岚宗 · ${p.role}</div>
    <h2>${esc(p.name)}</h2>
    <span class="award">${p.stage}</span>
    </div></div>
    <div class="pad">
      <div class="traits"><div><small>${!p.alive ? '终年' : p.present ? '年岁' : '离宗时'}</small>${p.age} 岁</div>
      <div><small>余寿</small>${p.remaining == null ? '未详' : p.remaining + ' 年'}</div><div><small>资质</small>${p.root}</div><div><small>性情</small>${p.trait}</div></div>
      <p class="bio">${p.bio}</p>
      <div class="tutor">
        <div class="person-name"><b>亲授 ${p.progress} / 3</b>${training(p)}</div>
        <span class="hint">${p.succession}</span>
      </div>
      ${lesson ? `<div class="lesson">${p.progress === 3 ? '<div class="hint">' + lesson.text + '</div>' : ''}<div class="prices"><b>指点</b>${changes(lesson.change)}</div>${lesson.warning ? '<div class="hint down">' + esc(lesson.warning) + '</div>' : ''}<div class="commands">${teach}${nominate}</div></div>` : ''}
      <h3 class="life-heading">门中纪事</h3><div class="chronicle">${history || '旧卷未载。'}</div></div>`
  );
}

function book(g) {
  const { required, nextYear, nextTitle } = getProgress(g);
  const peopleCount =
    g.version === 2 ? out('people', '门人册 · ' + g.disciples + ' 人 ›', 'plain') : '旧版存档';
  return `<div class="journal-master">${art(masterPortrait(g))}<div><h2>掌门手札</h2><span class="scene-time">${startAge + g.year} 岁 · 执掌 ${g.year} 年</span></div></div>
    <div class="rel-title"><h3>${realms[g.realm]}${required ? ' · 修为 ' + g.cultivation + '/' + required : ''}</h3>${peopleCount}</div>
    <div class="explain">首徒 · ${esc(heirName(g))}　${debt(g)}<br>
    ${Number.isFinite(nextYear) ? '第 ' + nextYear + ' 年 · ' + esc(nextTitle) : ''}${g.flags.luoxia ? '　已与落霞宗结盟' : ''}</div>
    ${notice(g)}
    <div class="rel-title"><h3>山中纪事</h3><small>共 ${g.log.length} 笔</small></div>${entries(g)}`;
}

function emblem(g) {
  if (g.heir && faceOf(g, g.heir)) return faceOf(g, g.heir);
  const id = g.outcome.endingId;
  if (id === 'black-robe') return 'gu';
  if (id === 'thunder-heir') return 'lin';
  if (id === 'burnt-vow') return 'sword';
  return (
    { 宗门兴业: g.sect, 掌门生涯: 'crane', 山门余响: 'lamp', 继业传承: 'hall', 隐秘卷宗: 'scroll' }[
      byId(id).group
    ] ||
    g.sect ||
    'crane'
  );
}

function facts(g) {
  const { age, reason, legacy } = g.outcome;
  const ageLabel =
    reason === 'possession' || g.outcome.endingId === 'body-borrower'
      ? '夺舍时'
      : reason === 'returnMaster'
        ? '归印时'
        : reason === 'retire'
          ? '交印时'
          : reason === 'life' || g.life === 0 || reason === 'thunderDeath'
            ? '掌门终年'
            : ['ascend', 'ascendAll'].includes(reason)
              ? '飞升时'
              : '掌门时年';
  return `<div class="facts"><div><small>${ageLabel}</small><strong>${age}<i> 岁</i></strong></div>
  <div><small>亲历执掌</small><strong>${g.year}<i> 年</i></strong></div>
  <div><small>离任后预计续存</small><strong>${legacy}<i> 年</i></strong></div></div>`;
}
function result(g, count, record) {
  const e = entryFor(g),
    o = g.outcome;
  const outline = o.details
    ?.map((x) => `<div class="entry"><span>${esc(x.label)}</span><b>${signed(x.years)} 年</b></div>`)
    .join('');
  const repeat =
    record && g.latest
      ? `<p class="explain">共达成 ${g.count} 次，以下为首次档案。最近一次执掌 ${g.latest.year} 年，修至${realms[g.latest.realm]}。</p>`
      : '';
  return `<div class="paper endpage">${top(record ? '宗门档案' : '宗门结局', record ? 'archive' : 'home', out('share', '分享', 'plain'))}
    <div class="ending-hero">${art(emblem(g), 'endface')}<div><div class="scene-time">${e.group}</div><h2>${e.title}</h2><span class="award">${e.titleOfMaster}</span></div></div>
    <div class="pad">${facts(g)}<p class="endstory">${e.text}</p>
    <div class="secondstats">${realms[g.realm]} · ${outcomeReasons[o.reason] || '功成身退'}${g.heir ? '　首徒 · ' + esc(heirName(g)) : ''}</div>
    ${record && g.treasury != null ? '<div class="summaryline">' + summary(g) + '</div>' : ''}
    ${repeat}${record && g.version === 1 && e.relic ? '<p class="explain">旧卷纪念 · ' + esc(relics.find((r) => r.id === e.relic)?.title) + '</p>' : ''}
    ${outline ? `<details class="projection"><summary>后世推演<span>自接印起预计共传 ${o.total} 年</span></summary><div class="entries">${outline}</div></details>` : ''}
    ${g.rosterVersion ? out('people', '门人册 · 在宗 ' + g.disciples + ' 人 ›', 'plain') : ''}
    <details ${record ? 'open' : ''}><summary>${record ? '掌门手札' : '本局手札'}<span>共 ${g.log.length} 笔</span></summary>${entries(g)}</details>
    ${record ? button('archive', '返回图鉴', 'alternate') : button('new', '再来一局') + out('archive', '查看结局图鉴　' + count + ' / ' + endings.length, 'afterlink')}</div></div>`;
}

function poster(g, shared) {
  const e = shared || entryFor(g);
  return `<div class="cover poster"><div class="poster-title">${mark()}<h2>${e.title}</h2><p>${e.titleOfMaster}</p></div>
  <div class="posterfoot">${shared ? '' : facts(g)}<p>${e.text}</p>
  ${shared ? button('home', '回山开局', 'gold') : button('send', '分享此生', 'gold')}</div>
  ${shared ? '' : out('closeShare', '‹ 返回', 'posterback')}</div>`;
}
function gallery(profile, group) {
  const { records, best, completed } = profile;
  const categories = [...new Set(endings.map((e) => e.group))];
  const list = endings
    .filter((e) => group === '全部' || group === e.group || group === (records[e.id] ? '已收录' : '未收录'))
    .sort((a, b) => Number(!!records[b.id]) - Number(!!records[a.id]));
  return `<div class="paper gallery">${top('宗门志')}<div class="slim-scene galleryhead"><h2>结局图鉴</h2><p>已收录 <b>${Object.keys(records).length}</b> / ${endings.length}</p></div>
  <div class="pad">${completed ? `<div class="records">共 ${completed} 局　最长执掌 ${best.years} 年　最高${realms[best.realm]}<br>最长预计传承 ${best.legacy} 年</div>` : ''}
  <div class="filter">${['全部', '已收录', '未收录'].map((x) => out('filter', x, 'smallchip', x, pressed(group === x))).join('')}<select aria-label="按卷分类" class="smallchip"><option value="全部">按卷查看</option>${categories.map((cat) => `<option ${cat === group ? 'selected' : ''}>${cat}</option>`).join('')}</select></div>
   <div class="volumes">${
     list
       .map((e) => {
         const g = records[e.id];
         return out(
           'record',
           (g ? art(emblem(g)) : '<i class="closed">封</i>') +
             `<div><strong>${g ? e.title : '未解之卷'}</strong><p>${g ? e.titleOfMaster + ' · ' + e.group : e.hint}</p></div><i class="chev"></i>`,
           'volume ' + (g ? '' : 'locked'),
           e.id,
         );
       })
       .join('') || '<p class="explain">此卷暂无记录。</p>'
   }</div></div></div>`;
}

function overlay(modal, g, payload) {
  const cancel = (text) => out('dismiss', text, 'afterlink');
  let inside = '';
  switch (modal) {
    case 'book':
      inside = book(g) + button('dismiss', '合上手札');
      break;
    case 'people':
    case 'teach':
      inside = people(g, modal === 'teach', payload);
      break;
    case 'person':
      inside = personDetail(g, payload);
      break;
    case 'hint': {
      const e = byId(payload);
      inside =
        `<h2>未解之卷</h2><div class="scene-time">${e.group}</div><p>${e.hint}</p>` +
        button('dismiss', '收好线索');
      break;
    }
    case 'overwrite':
      inside =
        `<h2>山中还有一局</h2><p>${startAge + g.year} 岁，${nameOf(g.sect)}${realms[g.realm]}。上次停在「${esc(last(g))}」。另起一局将放弃这段进度，已收录的图鉴会保留。</p>` +
        button('resume', '继续原局') +
        out('overwrite', '放弃旧局，重新接印', 'afterlink');
      break;
    case 'warn':
      inside =
        `<h2>${esc(payload.option.label)}</h2><p>${esc(payload.option.warning || (payload.option.failureChange ? payload.option.text : '此举将结束这一世，写入结局图鉴。'))}</p>${payload.option.failureChange ? '<div>若成功</div><div class="prices">' + changes(payload.option.change) + '</div><p>若失败</p><div class="prices">' + changes(payload.option.failureChange) + '</div><br>' : ''}` +
        button('risk', payload.option.effect?.end === 'retire' ? '确认交印' : '确认选择') +
        cancel('再想想');
      break;
    case 'settle':
    case 'retire': {
      const hand = modal === 'retire';
      inside =
        `<h2>${hand ? '正式交印？' : '就此封卷？'}</h2>
      <p>你已执掌青岚宗 ${g.year} 年。${hand ? '将掌门印交给' + esc(heirName(g)) + '，自此归隐。' : '首徒 · ' + esc(heirName(g)) + '。'}${debt(g)}。</p>
      ${g.pending ? `<p class="down">${esc(g.pending.label)}尚余 ${g.pending.remaining} 年，已付 ${g.pending.paid} 灵石。封卷将取消余下行动，不再获得收益。</p>` : ''}
      <div class="summaryline"><span>掌门寿元 <b>${g.life} 年</b></span><span>宗门香火 <b>${g.legacy} 年</b></span></div>
      <p>确认后这一世就此结束，后世只记入宗门志。</p>` +
        button('confirm', hand ? '确认交印' : '确认封卷') +
        cancel('继续执掌');
      break;
    }
    case 'copy':
      inside = `<h2>分享此生</h2><p class="copy">${esc(payload)}</p>` + button('dismiss', '收起');
      break;
  }
  return `<div class="veil"><div class="sheet ${['teach', 'people', 'person'].includes(modal) ? 'roster' : ''}" role="dialog" aria-modal="true" tabindex="-1">${inside}</div></div>`;
}

export function mount(
  root,
  { storage, query = new URLSearchParams(), onEnter, share, card = false, clearQuery = () => {} },
) {
  if (card) return mountFeed(root, onEnter, query.get('sect'));
  let profile = readProfile(storage);
  let g = profile.run,
    saveNotice = storageWarning(profile);
  const requested = sectOf(query.get('sect'));
  const feedEntry = requested ? requested.id + '-' + (query.get('entry') || 'direct') : '';
  let shared = byId(query.get('ending'));
  let sect = requested?.id || 'sword',
    group = '修行',
    filter = '全部';
  let modal = '',
    payload,
    report = null,
    recordId = '',
    returnTo = 'home',
    view = 'home';
  let toastTimer,
    archiveScroll = 0;
  const inspecting = () => (recordId ? profile.records[recordId] : g);
  const layers = [];
  let restoreScroll = 0;
  const open = (name, data) => {
    if (modal) layers.push({ modal, payload, scroll: root.querySelector('.sheet')?.scrollTop || 0 });
    modal = name;
    payload = data;
  };
  function dismiss() {
    const prior = layers.pop();
    modal = prior?.modal || '';
    payload = prior?.payload;
    restoreScroll = prior?.scroll || 0;
  }
  const count = () => Object.keys(profile.records).length;
  const screens = {
    home: () => home(g, count()),
    setup: () => setup(sect),
    gallery: () => gallery(profile, filter),
    detail: () => result(inspecting(), count(), true),
    poster: () => poster(inspecting(), shared),
    play: () =>
      g.phase === 'ended'
        ? result(g, count())
        : g.phase === 'manage'
          ? manage(g, group, report)
          : g.phase === 'feedback'
            ? feedback(g)
            : scene(g),
  };

  function draw(stay = false) {
    const previous = root.querySelector('.paper')?.scrollTop || 0;
    root.classList.toggle('has-save-notice', !!saveNotice);
    root.innerHTML =
      screens[view]() +
      (saveNotice ? '<div class="unsaved" role="alert">' + esc(saveNotice) + '</div>' : '') +
      (modal ? overlay(modal, inspecting(), payload) : '');
    const paper = root.querySelector('.paper');
    if (paper && stay) paper.scrollTop = previous;
    if (paper && view === 'gallery' && !stay) paper.scrollTop = archiveScroll;
    if (modal) {
      root.firstElementChild.inert = true;
      const sheet = root.querySelector('.sheet');
      sheet.focus({ preventScroll: true });
      sheet.scrollTop = restoreScroll;
      restoreScroll = 0;
    }
  }
  function toast(text) {
    clearTimeout(toastTimer);
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = text;
    root.querySelector('.toast')?.remove();
    root.append(el);
    toastTimer = setTimeout(() => el.remove(), 2400);
  }
  function commit(next, entry) {
    if (g === next && entry == null) return;
    layers.length = 0;
    const result = persistProfile(storage, commitProfile(profile, next, entry));
    profile = result.profile;
    saveNotice = result.warning;
    g = profile.run;
    report = null;
    modal = '';
    view = g ? 'play' : 'home';
    recordId = '';
  }
  function start(entry = '') {
    group = '修行';
    commit(newGame({ sect }), entry);
    clearQuery();
  }
  function submit(type, id, target, confirmed = false) {
    const action = type === 'act';
    const option =
      action && id === 'teach' && target
        ? getLesson(
            g,
            getPeople(g).find((p) => p.id === target),
          )
        : action
          ? getActions(g)
              .flatMap((a) => [a, a.risky].filter(Boolean))
              .find((a) => a.id === id)
          : getEvent(g)?.options[+id];
    if (!option || option.disabled) return;
    if (action && id === 'teach' && !target) return open('teach');
    if (!confirmed && (option.warning || option.failureChange || option.effect?.end === 'retire'))
      return open('warn', { type, id, option, target });
    const next = action ? act(g, id, target) : choose(g, +id);
    // Ordinary work returns to the same panel, with the ledger visible in place.
    if (
      action &&
      !['risk', 'break', 'teach', 'recruit'].includes(id) &&
      next.phase === 'feedback' &&
      !next.pending
    ) {
      const after = advance(next);
      if (after.phase === 'manage') {
        commit(after);
        if (g === after) report = next.feedback;
        return;
      }
    }
    commit(next);
  }
  async function send() {
    const current = inspecting(),
      e = entryFor(current);
    const text = `我执掌青岚宗 ${current.year} 年，修至${realms[current.realm]}，留下「${e.title}」一卷。${e.text}`;
    try {
      const outcome = await share?.(e.id, text);
      if (outcome === 'shared') return;
      if (outcome) {
        toast('分享文案已复制');
        return;
      }
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
    open('copy', text);
    draw();
  }

  root.onclick = (ev) => {
    const target = ev.target.closest('[data-act]');
    if (!target || target.disabled || !root.contains(target)) return;
    const { act: command, id } = target.dataset;
    if (
      ev.detail > 1 &&
      ['act', 'advance', 'choose', 'confirm', 'risk', 'teach', 'nominate'].includes(command)
    )
      return;
    const stay = [
      'sect',
      'group',
      'dismiss',
      'book',
      'people',
      'retire',
      'settle',
      'share',
      'record',
    ].includes(command);
    switch (command) {
      case 'home':
        view = 'home';
        recordId = '';
        modal = '';
        shared = null;
        clearQuery();
        break;
      case 'new':
        view = 'setup';
        sect = 'sword';
        modal = '';
        break;
      case 'resume':
        if (modal === 'overwrite' && payload) commit(g, payload);
        view = g ? 'play' : 'home';
        modal = '';
        clearQuery();
        break;
      case 'sect':
        sect = id;
        break;
      case 'begin':
        if (g && !g.outcome) open('overwrite');
        else start();
        break;
      case 'overwrite':
        start(payload || '');
        break;
      case 'choose':
      case 'act':
        submit(command, id);
        break;
      case 'risk':
        submit(payload.type, payload.id, payload.target, true);
        break;
      case 'members':
        payload = id;
        break;
      case 'person':
        open('person', id);
        break;
      case 'teach':
        submit('act', 'teach', id);
        break;
      case 'nominate':
        commit(nominate(g, id));
        break;
      case 'group':
        group = id;
        break;
      case 'advance':
        commit(advance(g));
        break;
      case 'people':
        open(command, inspecting().disciples === 0 ? 'past' : 'active');
        break;
      case 'book':
      case 'settle':
      case 'retire':
        open(command);
        break;
      case 'confirm':
        commit(modal === 'retire' ? retire(g) : settle(g));
        break;
      case 'dismiss':
        dismiss();
        break;
      case 'archive':
        view = 'gallery';
        if (!recordId) {
          filter = '全部';
          archiveScroll = 0;
        }
        recordId = '';
        break;
      case 'filter':
        filter = id;
        archiveScroll = 0;
        break;
      case 'record':
        if (profile.records[id]) {
          archiveScroll = root.querySelector('.paper').scrollTop;
          recordId = id;
          view = 'detail';
        } else open('hint', id);
        break;
      case 'share':
        returnTo = view;
        view = 'poster';
        break;
      case 'closeShare':
        view = returnTo;
        break;
      case 'send':
        send();
        return;
      default:
        return;
    }
    draw((stay && command !== 'record') || !!modal);
  };
  root.onchange = (ev) => {
    if (ev.target.matches('.filter select')) {
      filter = ev.target.value;
      archiveScroll = 0;
      draw();
    }
  };
  root.onkeydown = (ev) => {
    if (ev.key === 'Escape' && modal) {
      dismiss();
      draw(true);
    }
  };

  if (shared) view = 'poster';
  else if (requested) {
    if (g && (profile.feedEntry === feedEntry || (!query.get('entry') && !g.outcome && sect === g.sect))) {
      view = 'play';
      clearQuery();
    } else if (g && !g.outcome) open('overwrite', feedEntry);
    else start(feedEntry);
  }
  draw();
}
