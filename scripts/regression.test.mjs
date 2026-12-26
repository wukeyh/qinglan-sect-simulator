import test from 'node:test';
import assert from 'node:assert/strict';
import {
  act,
  advance,
  choose,
  getActions,
  getEvent,
  getLesson,
  getProgress,
  getRoster,
  newGame,
  settle,
} from '../src/game.js';
import { commitProfile, persistProfile, readProfile, saveProfile, storageWarning } from '../src/profile.js';
import { endingRoutes, replayRoute } from './ending-routes.mjs';

const slot = 'qinglan-sect-v2';
const open = () => advance(choose(newGame({ seed: 71, randomEvents: false }), 0));
const journal = (run) => commitProfile(readProfile(new Map()), run);
const asJSON = (value) => JSON.parse(JSON.stringify(value));
const routeTo = (id) => replayRoute(endingRoutes.find((r) => r.id === id));

test('两个页面从同一步分叉，旧操作不能覆盖新分支或图鉴', () => {
  const store = new Map();
  const run = open();
  const start = commitProfile(readProfile(store), run, 'sword-a');
  assert.ok(saveProfile(store, start));
  const old = readProfile(store);
  const first = commitProfile(start, advance(act(run, 'train')));
  const second = commitProfile(old, advance(act(run, 'business')));
  assert.equal(second.run.revision, first.run.revision);
  assert.ok(saveProfile(store, first));
  const conflict = persistProfile(store, second);
  assert.match(conflict.warning, /别处更新/);
  assert.deepEqual(conflict.profile, first);
  const done = settle(advance(act(first.run, 'repair')));
  assert.ok(saveProfile(store, commitProfile(first, done)));
  const stale = persistProfile(store, commitProfile(conflict.profile, newGame()));
  assert.match(stale.warning, /别处更新/);
  assert.equal(stale.profile.completed, 1);
  assert.equal(stale.profile.records[done.outcome.endingId].count, 1);
  assert.equal(stale.profile.feedEntry, 'sword-a');
  const fresh = commitProfile(stale.profile, newGame());
  assert.equal(fresh.feedEntry, '');
  assert.ok(saveProfile(store, fresh));
  assert.equal(readProfile(store).completed, 1);
});

test('读档异常和破损存档不被新局覆盖，正常空槽与限额重试仍可保存', () => {
  const broken = [
    '{"version":2,"run":',
    { ...journal(open()), run: { version: 2, phase: 'manage' } },
    journal({ ...open(), phase: 'event', eventId: 'gone' }),
    journal({ ...open(), realm: 99 }),
    journal({ ...open(), pending: { id: 'teach', target: 'missing', remaining: 2 } }),
    journal({ ...open(), log: [null] }),
    journal({ ...open(), people: { su: null } }),
    journal({ ...routeTo('last-sect'), people: { su: null } }),
  ];
  for (const data of broken) {
    const raw = typeof data === 'string' ? data : JSON.stringify(data);
    const store = new Map([[slot, raw]]);
    const profile = readProfile(store);
    assert.match(storageWarning(profile), /保护原存档/);
    assert.equal(saveProfile(store, commitProfile(profile, open())), false);
    assert.equal(store.get(slot), raw);
  }
  const blocked = {
    get() {
      throw new Error('unavailable');
    },
  };
  assert.match(storageWarning(readProfile(blocked)), /保护/);
  let raw = '',
    full = true;
  const store = {
    get: (key) => (key === slot ? raw : ''),
    set: (key, value) => {
      assert.equal(key, slot);
      if (full) throw new Error('quota');
      raw = value;
    },
  };
  const attempted = persistProfile(store, commitProfile(readProfile(store), open()));
  assert.match(attempted.warning, /重试/);
  assert.equal(raw, '');
  full = false;
  const updated = commitProfile(attempted.profile, act(attempted.profile.run, 'train'));
  assert.ok(saveProfile(store, updated));
  assert.deepEqual(readProfile(store), updated);
});

test('一条坏记录不影响其他结局和正常在途局，保护状态下不回写原槽', () => {
  const done = routeTo('shared-seal');
  const next = commitProfile(journal(done), open());
  const corrupted = { ...next, run: { ...next.run, people: null } };
  const store = new Map([[slot, JSON.stringify(corrupted)]]);
  const recovered = readProfile(store);
  assert.match(storageWarning(recovered), /保护原存档/);
  assert.equal(recovered.run, null);
  assert.equal(recovered.completed, 1);
  assert.deepEqual(recovered.records, asJSON(next.records));
  assert.equal(saveProfile(store, commitProfile(recovered, open())), false);
  assert.equal(store.get(slot), JSON.stringify(corrupted));
  const damagedRecord = { ...next, records: { ...next.records, 'last-sect': { log: null } } };
  store.set(slot, damagedRecord);
  const playable = readProfile(store);
  assert.match(storageWarning(playable), /保护原存档/);
  assert.deepEqual(playable.run, asJSON(next.run));
  assert.deepEqual(playable.records, asJSON(next.records));
  assert.equal(saveProfile(store, playable), false);
  assert.equal(store.get(slot), damagedRecord);
});

test('旧版已封卷的解散名册也能查看正确去向，原始结局和存档仍保留', () => {
  const closed = routeTo('wandering-disciples');
  const { people, disciples } = open();
  const prior = journal({ ...closed, people, disciples });
  const store = new Map([[slot, prior]]);
  const recovered = readProfile(store);
  assert.equal(storageWarning(recovered), '');
  assert.equal(prior.run.disciples, 7);
  for (const run of [recovered.run, recovered.records['wandering-disciples']]) {
    assert.deepEqual(run.outcome, closed.outcome);
    assert.equal(getRoster(run).active.length, 0);
    assert.equal(getRoster(run).past.length, 7);
  }
  assert.ok(saveProfile(store, recovered));
  assert.deepEqual(readProfile(store), recovered);
});

test('逐步回放所有结局，存档读回不改变数值、随机序列、在途行动和门人', () => {
  const store = new Map();
  let states = 0;
  function roundtrip(run) {
    const snapshot = journal(run);
    const storage = new Map();
    assert.ok(saveProfile(storage, snapshot));
    const restored = readProfile(storage);
    assert.equal(storageWarning(restored), '', run.phase + ' ' + run.year);
    assert.deepEqual(restored, asJSON(snapshot));
    const { active, past } = getRoster(restored.run);
    assert.equal(active.length, run.disciples);
    assert.equal(active.length + past.length, Object.keys(run.people).length);
    if (run.heir) assert.ok(active.some((p) => p.id === run.heir));
    states++;
    return restored.run;
  }
  for (const route of endingRoutes) {
    const done = replayRoute(route, undefined, roundtrip);
    assert.ok(saveProfile(store, commitProfile(readProfile(store), done)));
  }
  assert.equal(readProfile(store).completed, endingRoutes.length);
  assert.equal(Object.keys(readProfile(store).records).length, endingRoutes.length);
  assert.ok(states > 1000);
  console.log('已逐步读档并继续游戏，共 ' + states + ' 个存档节点');
});

test('刚好用尽灵石的行动只预扣一次，读档化解危机后才结算', () => {
  const start = { ...open(), treasury: 15 };
  const estimate = getActions(start).find((a) => a.id === 'repair');
  assert.deepEqual(estimate.change, { treasury: -15 });
  assert.match(estimate.warning, /暂缓/);
  const paused = act(start, 'repair');
  assert.deepEqual(paused.feedback.changes, estimate.change);
  assert.equal(paused.pending.remaining, 1);
  assert.equal(paused.year, start.year);
  const store = new Map();
  saveProfile(store, journal(advance(paused)));
  const crisis = readProfile(store).run;
  assert.equal(crisis.crisis, 'treasury');
  const rescued = advance(choose(crisis, 0));
  assert.equal(rescued.pending, null);
  assert.equal(rescued.treasury, 22);
  assert.equal(rescued.year, start.year + 1);
  assert.equal(rescued.legacy, start.legacy - 10 + 14);
  const close = advance(choose(crisis, getEvent(crisis).options.length - 1));
  assert.equal(close.outcome.endingId, 'debt-bound');
  assert.equal(close.legacy, start.legacy);
  const risk = getActions({ ...start, year: 14, realm: 2, cultivation: 60, treasury: 35 })[1].risky;
  assert.deepEqual(risk.change, { treasury: -35 });
  assert.equal(risk.failureChange, undefined);
});

test('跨年独守后收徒与指点失效，保留已付灵石和耗时', () => {
  for (const id of ['recruit', 'teach']) {
    const state = { ...open(), year: 59, realm: 1, morale: 70, legacy: 180, life: 180 };
    const choice = advance(act(state, id, 'su'));
    assert.equal(choice.eventId, 'inheritance');
    const index = getEvent(choice).options.findIndex((o) => o.effect.solo);
    const vow = choose(choice, index);
    const result = advance(asJSON(vow));
    assert.equal(result.year, 61);
    assert.equal(result.treasury, state.treasury - (id === 'recruit' ? 10 : 0));
    assert.equal(result.disciples, 0);
    assert.equal(result.recruits, 0);
    assert.deepEqual(result.feedback.changes, { life: -1, legacy: -1 });
    assert.equal(result.people.su.progress, 0);
    assert.equal(result.pending, null);
    assert.equal(getProgress(result).nextYear, 160);
  }
});

test('最后一位弟子在授课当年寿尽，预告和实际均无亲授与人心奖励', () => {
  const state = open();
  state.people = { su: { ...state.people.su, expires: state.year + 1 } };
  state.disciples = 1;
  const info = getLesson(state, getRoster(state).active[0]);
  assert.match(info.warning, /寿尽/);
  assert.equal(info.change.morale, undefined);
  const result = act(state, 'teach', 'su');
  assert.deepEqual(result.feedback.changes, info.change);
  assert.equal(result.people.su.progress, 0);
  assert.equal(result.disciples, 0);
  assert.equal(getRoster(result).past[0].status, '已故');
});

test('封卷后全宗下山和正常交印使用不同的门人记录', () => {
  for (const id of ['wandering-disciples', 'last-sect', 'last-cultivator', 'deep-retreat', 'last-immortal']) {
    const ended = routeTo(id);
    const roster = getRoster(ended);
    assert.equal(roster.active.length, 0);
    assert.equal(ended.heir, null);
    assert.equal(ended.heirValid, false);
    assert.equal(roster.past.length, Object.keys(ended.people).length);
    assert.ok(roster.past.every((p) => p.departed <= ended.year && !p.eligible));
    if (id === 'wandering-disciples')
      assert.ok(roster.past.every((p) => p.history.at(-1).text.includes('下山')));
  }
  const sealed = routeTo('shared-seal');
  const active = getRoster(sealed).active;
  assert.equal(active.find((p) => p.id === sealed.heir).succession, '已接任掌门');
  assert.ok(active.every((p) => !p.eligible && !p.succession.includes('可立')));
});

test('重审与危机同年时，危机结束后不跳过到期大事', () => {
  const s = { ...open(), year: 9, morale: 3 };
  const crisis = advance(act(s, 'business'));
  assert.equal(crisis.crisis, 'morale');
  assert.equal(getProgress(crisis).nextYear, 10);
  const broke = advance(act({ ...s, morale: 50, legacy: 1 }, 'business'));
  assert.equal(broke.crisis, 'legacy');
  assert.equal(getProgress(broke).nextYear, 10);
  const review = advance(choose(broke, 0));
  assert.equal(review.eventId, 'review');
  assert.equal(getProgress(review).nextYear, 10);
});
