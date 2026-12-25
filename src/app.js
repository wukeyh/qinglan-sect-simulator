import {
  advance, canSettle, choose, formatChanges, getEvent, heirs, newGame,
  outcomeReasons, realms, settle, startAge, stats,
} from './engine.js';
import { endings, relics } from './endings.js';
import { sects } from './story.js';

const app = document.querySelector('#app');
const storageKey = 'qinglan-sect-v1';
const endById = Object.fromEntries(endings.map((ending) => [ending.id, ending]));
const relicById = Object.fromEntries(relics.map((relic) => [relic.id, relic]));
const isCard = document.body.dataset.surface === 'card';
const sectFromCard = new URLSearchParams(location.search).get('sect');
let selectedSect = sects.find((sect) => sect.id === sectFromCard)?.id ?? null;
let selectedRelic = null;
let galleryGroup = '全部';
let galleryFrom = 'home';
let viewing = null;
let modal = null;
let toast = '';
let profile = readProfile();
let run = profile.run;
let screen = run && !selectedSect ? run.phase === 'ended' ? 'ending' : 'play' : 'home';

if (selectedSect && !run && !isCard) {
  startRun();
}
render();

function readProfile() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (stored?.version === 1 && stored.records && Number.isInteger(stored.completed)) return stored;
  } catch {
    // The session still works when the browser has disabled storage.
  }
  return { version: 1, completed: 0, records: {}, run: null };
}

function saveProfile() {
  profile.run = run;
  try {
    localStorage.setItem(storageKey, JSON.stringify(profile));
  } catch {
    toast = '当前浏览器无法保存进度，本次游玩仍可继续。';
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function button(label, action, className = 'button', attributes = '') {
  return `<button type="button" class="${className}" data-action="${action}" ${attributes}>${escapeHtml(label)}</button>`;
}

function signed(value) {
  return (value > 0 ? '+' : '') + value;
}

function changes(change) {
  return formatChanges(change).map(({ label, value, unit }) =>
    `<span class="delta ${value < 0 ? 'loss' : 'gain'}">${label} ${signed(value)}${unit}</span>`).join('');
}

function masthead() {
  return `<header class="masthead">
    <button type="button" class="brand" data-action="home" aria-label="回到青岚宗首页">
      <span class="brand-seal" aria-hidden="true">岚</span><span>青岚宗</span>
    </button>
    ${button('结局图鉴 ' + Object.keys(profile.records).length + '/' + endings.length, 'gallery', 'index-link')}
  </header>`;
}

function heroContent() {
  return `<div class="hero-copy">
    <p class="hero-mark">青岚宗掌门手札</p>
    <h1 id="screen-title" tabindex="-1">宗门掌门<br>模拟器</h1>
    <p class="hero-intro">师父渡劫失踪，留下七名弟子和三十块灵石。<br>十年后，仙盟来收山。你能守住青岚宗吗？</p>
  </div>`;
}

function renderHome() {
  const actions = [];
  if (run) actions.push(button(run.phase === 'ended' ? '查看上次结局' : '继续掌门生涯', 'resume', 'button primary'));
  actions.push(button(run ? '另起一局' : selectedSect ? '确认宗门传承' : '接下掌门令',
    'setup', 'button ' + (run ? 'secondary' : 'primary')));
  if (!run) actions.push(button('查看结局图鉴', 'gallery', 'button secondary'));
  return `<main class="home"><div class="hero" role="region" aria-labelledby="screen-title">
    ${heroContent()}
    <div class="hero-actions">${actions.join('')}</div>
    <ul class="hero-facts" aria-label="本局概况"><li><strong>十年</strong><span>重建期限</span></li>
      <li><strong>四十二年</strong><span>初始寿元</span></li><li><strong>${endings.length} 种</strong><span>可收集结局</span></li></ul>
  </div></main>`;
}

function sectChoices(card = false) {
  return sects.map((sect) => {
    const key = escapeHtml(sect.id);
    const art = { sword: '剑', pill: '丹', beast: '兽' }[sect.id];
    return `<button type="button" class="sect-choice" data-action="sect" data-id="${key}" aria-pressed="${sect.id === selectedSect}">
      <span class="choice-stamp" aria-hidden="true">${art}</span><span class="choice-body">
        <strong>${escapeHtml(sect.title)}</strong>${card ? '' : `<span class="choice-caption">${escapeHtml(sect.text)}</span>`}
        ${card ? '' : `<span class="deltas">${changes(sect.change)}</span>`}
      </span></button>`;
  }).join('');
}

function renderCard() {
  const sect = sects.find((item) => item.id === selectedSect);
  return `<main class="feed-wrap"><section class="feed">
    <div class="feed-hero">${heroContent()}</div>
    <div class="feed-controls">
      <h2>先定下宗门传承</h2>
      <div class="feed-choices">${sectChoices(true)}</div>
      <div class="feed-result" aria-live="polite">${sect
        ? `<strong>${escapeHtml(sect.title)}</strong><span class="deltas">${changes(sect.change)}</span>`
        : '<span>点选流派，查看开局变化。</span>'}</div>
      ${sect ? `<a class="button primary" href="./index.html?sect=${encodeURIComponent(sect.id)}">进入山门</a>`
        : '<button type="button" class="button primary" disabled>进入山门</button>'}
    </div>
  </section></main>`;
}

function renderSetup() {
  const availableRelics = getUnlockedRelics();
  const relicOptions = availableRelics.map((relic) =>
    button(relic.title, 'relic', 'chip', `data-id="${escapeHtml(relic.id)}" aria-pressed="${selectedRelic === relic.id}"`));
  return `<main class="content setup">
    <div class="small-banner"><p class="kicker">接印之日</p><h1 id="screen-title" tabindex="-1">开山立门</h1>
      <p>先选一门立宗之道，再以掌门的身份度过十年。</p></div>
    <div class="sect-list">${sectChoices()}</div>
    ${availableRelics.length ? `<section class="relic-picker"><h2>掌门遗物</h2>
      <p>可带一件遗物开启新的一局。</p><div class="chips">
      ${button('不携带', 'relic', 'chip', `data-id="" aria-pressed="${selectedRelic === null}"`)}${relicOptions.join('')}</div>
      <p class="relic-effect">${selectedRelic ? changes(relicById[selectedRelic].change) : ''}</p>
      </section>` : ''}
    ${button('接下掌门令', 'start', 'button primary wide', selectedSect ? '' : 'disabled')}
  </main>`;
}

function getUnlockedRelics() {
  const unlocked = new Set(Object.keys(profile.records).map((id) => endById[id]?.relic));
  return relics.filter((relic) => unlocked.has(relic.id));
}

function meters(state, withYears = true) {
  const lower = { life: 10, legacy: 10, treasury: 12, power: 20, fame: 15, morale: 20 };
  return `<dl class="meters" aria-label="宗门状态">${Object.entries(stats).filter(([key]) => withYears || (key !== 'life' && key !== 'legacy')).map(([key, label]) =>
    `<div class="meter ${key === 'life' || key === 'legacy' ? 'meter-years' : ''}
      ${state[key] <= lower[key] ? 'meter-low' : ''}"><dt>${label}</dt><dd>${state[key]}${key === 'life' || key === 'legacy' ? '<small> 年</small>' : ''}</dd></div>`).join('')}</dl>`;
}

function renderPlay() {
  const event = getEvent(run);
  const feedback = run.phase === 'feedback';
  const crisis = run.phase === 'crisis';
  const nextYear = event?.years ? '，此事历时' + event.years + '年' : '';
  const sect = sects.find((item) => item.id === run.sect);
  const years = crisis || feedback ? '已过 ' + run.year + ' / 10 年' : '第 ' + (run.year + 1) + ' 年 / 共 10 年';
  const statsHead = `<div class="status-heading"><span>${escapeHtml(sect?.title)} · ${realms[run.realm]}${run.retired ? ' · 已退位' : ''}</span><span>${years}</span></div>
    <div class="timeline" role="progressbar" aria-label="十年重建进度" aria-valuenow="${run.year}" aria-valuemax="10"><span style="width:${run.year * 10}%"></span></div>`;
  let eventBody;
  if (feedback) {
    const note = run.feedback.years ? '本回合已过去 ' + run.feedback.years + ' 年，以下为实际变化。' : '本次应变的实际变化。';
    eventBody = `<article class="episode feedback">
      <p class="kicker">此抉择已记入宗谱</p>
      <h1 id="screen-title" tabindex="-1">${escapeHtml(run.feedback.title)}</h1>
      <p class="episode-text">${escapeHtml(run.feedback.text)}</p>
      <p class="fine">${note}</p>
      <div class="deltas feedback-deltas">${changes(run.feedback.changes)}
        ${run.feedback.realm ? `<span class="delta gain">境界 · ${run.feedback.realm}</span>` : ''}
        ${run.feedback.heir ? `<span class="delta gain">继承人 · ${run.feedback.heir}</span>` : ''}</div>
      ${button('继续', 'advance', 'button primary wide')}
    </article>`;
  } else {
    const heading = crisis ? '山门危机' : (event.id === 'review' ? '十年重审' : '青岚宗纪事');
    eventBody = `<article class="episode ${crisis ? 'crisis' : ''}">
      <p class="kicker">${heading}</p>
      <h1 id="screen-title" tabindex="-1">${escapeHtml(event.title)}</h1>
      <p class="episode-text">${escapeHtml(event.text)}</p>
      <p class="fine">${crisis ? '作出最后应对。' : '选择一项行动' + nextYear + '。'}</p>
      <div class="actions">${event.options.map((option, index) =>
        `<button type="button" class="action" data-action="choose" data-index="${index}" ${option.disabled ? 'disabled' : ''}>
          <span class="action-copy"><strong>${escapeHtml(option.label)}</strong>
          ${option.text ? `<span class="choice-caption">${escapeHtml(option.text)}</span>` : ''}
          <span class="deltas">${changes(option.change)}${option.disabled ? '<span class="delta loss">财库不足</span>' : ''}</span></span>
          <span class="action-caret" aria-hidden="true">›</span>
        </button>`).join('')}</div>
    </article>`;
  }
  const seal = `<aside class="run-aside"><div class="run-image" role="img" aria-label="云雾中的青岚山门"></div>
    <div class="run-journal"><h2>掌门手札</h2>
      ${run.log.length ? `<ol>${run.log.slice(-3).reverse().map((entry) =>
        `<li><span>${entry.year} 年</span><strong>${escapeHtml(entry.label)}</strong></li>`).join('')}</ol>`
        : '<p>宗谱翻到新的一页，等你写下第一笔。</p>'}
      ${run.heir ? `<p class="heir-line">继承人 <strong>${heirs[run.heir]}</strong></p>` : ''}
    </div></aside>`;
  return `<main class="content play">
    <div class="play-main"><section class="status" aria-label="重建进度">${statsHead}${meters(run)}</section>${eventBody}
      <div class="play-footer">
        ${canSettle(run) ? button('结算当前命运', 'ask-settle', 'button outline') :
          run.turn < 3 && !crisis ? '<span class="fine">完成前三次抉择后可主动结算</span>' : ''}
      </div>
    </div>${seal}</main>`;
}

function dossier(record) {
  const { outcome, realm, retired, heir, life: remaining, flags } = record;
  const ageLabel = remaining === 0 ? '掌门终年' : '结算时年龄';
  return `<dl class="dossier">
    <div><dt>${ageLabel}</dt><dd>${outcome.age} 岁</dd></div>
    <div><dt>剩余寿元</dt><dd>${remaining} 年</dd></div>
    <div><dt>宗门预计续存</dt><dd>${outcome.legacy} 年</dd></div>
    <div><dt>最终境界</dt><dd>${realms[realm]}</dd></div>
    <div><dt>继承人</dt><dd>${heir ? heirs[heir] : '未指定'}${retired && flags.retirementAge ? ' · 已接印' : ''}</dd></div>
    <div><dt>结算缘由</dt><dd>${outcomeReasons[outcome.reason]}</dd></div>
  </dl>`;
}

function epitaph(ending) {
  return `<p class="kicker">${escapeHtml(ending.group)}</p>
    <h1 id="screen-title" tabindex="-1">${escapeHtml(ending.title)}</h1>
    <p class="ending-name">${escapeHtml(ending.titleOfMaster)}</p>
    <p class="ending-text">${escapeHtml(ending.text)}</p>`;
}

function keyChoices(log) {
  return `<details class="key-choices"><summary>翻阅本局抉择</summary><ol>
    ${log.map((entry) => `<li><span>${entry.year} 年 · ${escapeHtml(entry.title)}</span><strong>${escapeHtml(entry.label)}</strong></li>`).join('')}
    </ol></details>`;
}

function renderEnding() {
  const ending = endById[run.outcome.endingId];
  const relic = relicById[ending.relic];
  return `<main class="content result">
    <section class="ending-banner">${epitaph(ending)}</section>
    <section class="result-record" aria-label="宗门结算档案">
      ${dossier(run)}${meters(run, false)}${keyChoices(run.log)}
      ${relic ? `<p class="relic-earned">掌门遗物 · ${escapeHtml(relic.title)} <span>${escapeHtml(relic.text)}</span></p>` : ''}
      <div class="result-actions">${button('再当一次掌门', 'setup', 'button primary')}
        ${button('查看结局图鉴', 'gallery', 'button secondary')}${button('分享我的结局', 'share', 'button outline')}</div>
    </section></main>`;
}

function renderGallery() {
  const groups = ['全部', ...new Set(endings.map((ending) => ending.group))];
  const filtered = endings.filter((ending) => galleryGroup === '全部' || ending.group === galleryGroup);
  return `<main class="content gallery">
    <button class="back-link" type="button" data-action="leave-gallery">返回</button>
    <div class="small-banner"><p class="kicker">青岚宗志</p><h1 id="screen-title" tabindex="-1">结局图鉴</h1>
      <p>已收录 ${Object.keys(profile.records).length} / ${endings.length} 种命运</p></div>
    <div class="chips" aria-label="按类别筛选">${groups.map((group) =>
      button(group, 'filter', 'chip', `data-id="${escapeHtml(group)}" aria-pressed="${galleryGroup === group}"`)).join('')}</div>
    <div class="gallery-list">${filtered.map((ending) => {
      const unlocked = !!profile.records[ending.id];
      return `<article class="archive-entry ${unlocked ? '' : 'locked'}">
        <span class="archive-mark" aria-hidden="true">${unlocked ? '录' : '封'}</span>
        <div><h2>${unlocked ? escapeHtml(ending.title) : '未解锁'}</h2>
          <p>${escapeHtml(unlocked ? ending.titleOfMaster : ending.hint)}</p></div>
        ${unlocked ? button('查看档案', 'detail', 'index-link', `data-id="${escapeHtml(ending.id)}" aria-label="查看${escapeHtml(ending.title)}的档案"`) : ''}
      </article>`;
    }).join('')}</div></main>`;
}

function renderDetail() {
  const ending = endById[viewing];
  const record = profile.records[viewing];
  return `<main class="content result">
    <button class="back-link" type="button" data-action="gallery-back">返回图鉴</button>
    <section class="ending-banner">${epitaph(ending)}</section>
    <section class="result-record">${dossier(record)}${meters(record, false)}${keyChoices(record.log)}
      ${button('分享这个结局', 'share', 'button outline')}</section>
  </main>`;
}

function renderModal() {
  if (!modal) return '';
  const definitions = {
    settle: ['结算当前命运？', '这局将按现有状态和抉择结算，你仍可将结果收录进图鉴。', '确认结算', 'settle'],
    restart: ['另起一局？', '确认后，本局未结算的进度会被替换，已收录的结局仍可在图鉴中查看。', '开始新的一局', 'restart'],
    share: ['分享你的宗门命运', '', '关闭', 'cancel'],
  };
  const [title, body, label, action] = definitions[modal.type];
  return `<dialog id="confirmation" aria-labelledby="dialog-title">
    <h2 id="dialog-title">${title}</h2>${body ? `<p>${body}</p>` : ''}
    ${modal.type === 'share' ? `<textarea id="share-text" readonly aria-label="可复制的结局文案">${escapeHtml(modal.text)}</textarea>` : ''}
    <div class="dialog-actions">
      ${modal.type === 'share' ? '' : button('返回', 'cancel', 'button secondary')}
      ${button(label, action, 'button primary')}
    </div>
  </dialog>`;
}

function render({ focus = false } = {}) {
  const pages = { home: renderHome, setup: renderSetup, play: renderPlay, ending: renderEnding,
    gallery: renderGallery, detail: renderDetail };
  app.innerHTML = isCard ? renderCard() : masthead() + pages[screen]() + renderModal() +
    `<div class="toast" role="status">${escapeHtml(toast)}</div>`;
  if (modal) {
    const dialog = document.querySelector('#confirmation');
    dialog.showModal();
    dialog.addEventListener('cancel', (event) => { event.preventDefault(); dismiss(); });
    if (modal.type === 'share') document.querySelector('#share-text').select();
  } else if (focus) {
    window.scrollTo(0, 0);
    document.querySelector('#screen-title')?.focus({ preventScroll: true });
  }
}

function go(next) {
  screen = next;
  modal = null;
  toast = '';
  render({ focus: true });
}

function dismiss() {
  const returnAction = { settle: 'ask-settle', restart: 'start', share: 'share' }[modal?.type];
  modal = null;
  render();
  document.querySelector('[data-action="' + returnAction + '"]')?.focus();
}

function startRun() {
  run = newGame({ sect: selectedSect, first: profile.completed === 0, relic: selectedRelic });
  screen = 'play';
  modal = null;
  galleryGroup = '全部';
  saveProfile();
  if (sectFromCard) {
    try { history.replaceState(null, '', location.pathname); } catch { /* Local file URL. */ }
  }
}

function updateRun(next) {
  if (next === run) return;
  run = next;
  if (run.phase === 'ended') {
    const id = run.outcome.endingId;
    profile.records[id] ??= run;
    profile.completed++;
    screen = 'ending';
  }
  modal = null;
  saveProfile();
  render({ focus: true });
}

async function share() {
  const current = screen === 'detail' ? profile.records[viewing] : run;
  const ending = endById[current.outcome.endingId];
  const text = `在《宗门掌门模拟器》，我解锁了「${ending.title}」，获称「${ending.titleOfMaster}」。` +
    `掌门${current.life === 0 ? '终年' : '时年'} ${current.outcome.age} 岁，青岚宗预计再存续 ${current.outcome.legacy} 年。`;
  if (navigator.share) {
    try {
      await navigator.share({ title: '我的青岚宗结局', text });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast = '已复制结局文案。';
    render();
  } catch {
    modal = { type: 'share', text };
    render();
  }
}

app.addEventListener('click', (event) => {
  const control = event.target.closest('button[data-action]');
  if (!control || control.disabled) return;
  const { action, id, index } = control.dataset;
  switch (action) {
    case 'home': go('home'); break;
    case 'setup': go('setup'); break;
    case 'resume': go(run.phase === 'ended' ? 'ending' : 'play'); break;
    case 'sect':
      selectedSect = id;
      render();
      document.querySelector('[data-action="sect"][data-id="' + id + '"]')?.focus();
      break;
    case 'relic':
      selectedRelic = id || null;
      render();
      document.querySelector('[data-action="relic"][data-id="' + id + '"]')?.focus();
      break;
    case 'start':
      if (run && run.phase !== 'ended') {
        modal = { type: 'restart' };
        render();
        break;
      }
      startRun();
      render({ focus: true });
      break;
    case 'restart': startRun(); render({ focus: true }); break;
    case 'choose': updateRun(choose(run, Number(index))); break;
    case 'advance': updateRun(advance(run)); break;
    case 'ask-settle': modal = { type: 'settle' }; render(); break;
    case 'settle': updateRun(settle(run)); break;
    case 'cancel': dismiss(); break;
    case 'gallery':
      if (screen !== 'gallery' && screen !== 'detail') galleryFrom = screen;
      go('gallery');
      break;
    case 'leave-gallery': go(galleryFrom); break;
    case 'gallery-back': go('gallery'); break;
    case 'filter':
      galleryGroup = id;
      render();
      [...document.querySelectorAll('[data-action="filter"]')].find((chip) => chip.dataset.id === id)?.focus();
      break;
    case 'detail': viewing = id; go('detail'); break;
    case 'share': void share(); break;
  }
});
