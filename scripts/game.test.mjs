import test from 'node:test';
import assert from 'node:assert/strict';
import {
  act,
  advance,
  canSettle,
  choose,
  getActions,
  getEvent,
  getPeople,
  newGame,
  settle,
  stats,
} from '../src/game.js';
import { newGame as legacyGame } from '../src/v1/engine.js';
import { readProfile, saveProfile, commitProfile } from '../src/profile.js';
import { sects, story } from '../src/story.js';
import { endings } from '../src/endings.js';

function archive() {
  const data = new Map();
  return { get: (k) => data.get(k), set: (k, v) => data.set(k, v) };
}
function fixed(seed) {
  let s = advance(choose(newGame({ seed, randomEvents: false }), 0));
  for (const id of ['train', 'repair']) s = advance(act(s, id));
  return settle(s);
}
test('封卷幂等，重复结局保留首卷和最近简报，三次重开均从零开始', () => {
  const storage = archive();
  let profile = readProfile(storage);
  const first = fixed(1);
  const id = first.outcome.endingId;
  const again = fixed(1);
  assert.notEqual(again.runId, first.runId);
  for (const game of [first, first, again, again]) profile = commitProfile(profile, game);
  assert.equal(profile.completed, 2);
  assert.equal(profile.records[id].count, 2);
  assert.equal(profile.records[id].runId, first.runId);
  assert.equal(profile.records[id].latest.runId, again.runId);
  for (const { id: sect } of sects) {
    const previous = profile.run;
    const clean = newGame({ sect, seed: 57 });
    const fresh = newGame({ sect, seed: 57, first: false, relic: 'seal' });
    profile = commitProfile(profile, fresh);
    assert.notEqual(profile.run.runId, previous.runId);
    assert.deepEqual({ ...profile.run, runId: null }, { ...clean, runId: null });
    assert.equal(fresh.year, 0);
    assert.equal(fresh.cultivation, 0);
    assert.equal(fresh.heir, null);
    assert.equal(fresh.debtDue, null);
    assert.equal(fresh.relic, undefined);
    assert.equal(fresh.life, 42);
    assert.equal(fresh.legacy, 30);
    assert.equal(getEvent(fresh).id, 'ledger');
    assert.equal(profile.completed, 2);
    assert.equal(profile.records[id].count, 2);
    assert.ok(saveProfile(storage, profile));
    assert.deepEqual(readProfile(storage), profile);
  }
});
test('两种旧版存档保留原规则和历史摘要，迁移失败可重试', () => {
  let run = legacyGame({ sect: 'sword', seed: 5 });
  for (let i = 0; i < 3; i++) run = advance(choose(run, 0));
  const archived = settle(run);
  const { outcome, realm, heir, log } = archived;
  const id = outcome.endingId;
  for (const [key, contents] of [
    ['qinglan-sect-v1', { version: 1, run, completed: 4, records: { [id]: archived } }],
    [
      'qinglan_sect_journal_v1',
      { game: run, feedEntry: 'old', unlocked: { [id]: { outcome, realm, heir, decisions: log } } },
    ],
  ]) {
    const storage = archive();
    storage.set(key, key.includes('_') ? contents : JSON.stringify(contents));
    const profile = readProfile(storage);
    assert.equal(profile.run.version, 1);
    assert.deepEqual(profile.records[id].log, log);
    assert.equal(
      saveProfile(
        {
          ...storage,
          set() {
            throw new Error('quota');
          },
        },
        profile,
      ),
      false,
    );
    assert.deepEqual(readProfile(storage), profile);
    let s = profile.run;
    for (let n = 0; n < 20 && !s.outcome; n++) {
      if (s.phase === 'feedback') s = advance(s);
      else
        s = choose(
          s,
          getEvent(s).options.findIndex((x) => !x.disabled),
        );
    }
    assert.equal(s.year, 10);
    assert.equal(s.outcome.reason, 'review');
    const updated = commitProfile(profile, s);
    assert.ok(saveProfile(storage, updated));
    assert.equal(readProfile(storage).completed, (contents.completed || 1) + 1);
    assert.ok(storage.get(key));
  }
});
test('53 幕与 36 个独立结局均有文案，旧卷编号仍存在', async () => {
  const old = await import('../src/v1/endings.js');
  assert.ok(Object.keys(story).length >= 48);
  assert.equal(new Set(endings.map((e) => e.id)).size, 36);
  for (const { id } of old.endings) assert.ok(endings.some((e) => e.id === id));
  for (const e of endings) assert.ok(e.hint && e.text && e.title);
});

test('一万局随机经营，所有在途事件可选，数值合法，每局只结算一次', () => {
  const reached = new Set();
  for (let seed = 0; seed < 10000; seed++) {
    let s = newGame({ sect: sects[seed % 3].id, seed });
    let rng = (seed + 1) >>> 0;
    const draw = (n) => {
      rng = (Math.imul(rng, 1103515245) + 12345) >>> 0;
      return Math.floor((rng / 4294967296) * n);
    };
    for (let i = 0; i < 600 && s.phase !== 'ended'; i++) {
      const old = s;
      if (s.phase === 'feedback') s = advance(s);
      else if (canSettle(s) && draw(40) === 0) s = settle(s);
      else if (s.phase === 'manage') {
        const plans = getActions(s)
          .flatMap((a) => (a.risky ? [a, a.risky] : [a]))
          .filter((a) => !a.disabled);
        assert.ok(plans.length, 'no action seed ' + seed);
        const a = plans[draw(plans.length)];
        const people = getPeople(s).filter((p) => p.present && p.alive);
        s = act(s, a.id, a.id === 'teach' ? people[draw(people.length)].id : null);
      } else {
        const e = getEvent(s);
        const choices = e.options.flatMap((a, i) => (a.disabled ? [] : [i]));
        assert.ok(choices.length, 'seed ' + seed + ' blocked at ' + e.id);
        s = choose(s, choices[draw(choices.length)]);
      }
      assert.notEqual(s, old);
      for (const key of Object.keys(stats)) {
        assert.ok(Number.isInteger(s[key]) && s[key] >= 0, seed + ' ' + key);
        if (['power', 'fame', 'morale'].includes(key)) assert.ok(s[key] <= 100);
      }
    }
    assert.equal(s.phase, 'ended', 'seed ' + seed + ' did not end');
    reached.add(s.outcome.endingId);
    assert.equal(s.outcome.total, s.year + s.outcome.legacy);
    assert.equal(settle(s), s);
    assert.equal(advance(s), s);
  }
  assert.ok(reached.size > 10);
});

test('读档后拒绝过期步骤，结算后的点击不能重开旧局', () => {
  const storage = archive();
  const start = newGame({ sect: 'pill', randomEvents: false });
  const stage = choose(start, 0);
  let profile = commitProfile(readProfile(storage), stage, 'entry-id');
  assert.ok(saveProfile(storage, profile));
  profile = readProfile(storage);
  assert.equal(commitProfile(profile, start), profile);
  const done = settle(advance(act(advance(act(advance(stage), 'train')), 'repair')));
  assert.ok(done.outcome);
  const journal = commitProfile(profile, done);
  assert.equal(journal.feedEntry, 'entry-id');
  assert.equal(commitProfile(journal, stage), journal);
  assert.equal(commitProfile(journal, done).completed, 1);
});
