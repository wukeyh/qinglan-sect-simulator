import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newGame,
  act,
  choose,
  advance,
  nominate,
  retire,
  getPeople,
  getRoster,
  getLesson,
  faceOf,
  masterPortrait,
  sprite,
} from '../src/game.js';
import { completeRoster, applyPeople, updateAges } from '../src/people.js';
import { readProfile, saveProfile, commitProfile } from '../src/profile.js';

const open = () => advance(choose(newGame({ seed: 73, randomEvents: false }), 0));
const member = (g, id) => getPeople(g).find((p) => p.id === id);

test('七名初始门人有独立门籍，十二名普通门人依次使用不同画像，存档后不换脸', () => {
  let g = open();
  assert.equal(g.disciples, 7);
  const people = getRoster(g).active;
  assert.equal(people.length, 7);
  assert.equal(new Set(people.map((p) => p.name)).size, 7);
  assert.equal(new Set(people.map((p) => p.portrait)).size, 7);
  assert.ok(people.every((p) => p.bio && p.root && p.trait && p.history.length === 1 && p.remaining > 0));
  g.treasury = 100;
  for (let i = 0; i < 6; i++) {
    const report = act(g, 'recruit');
    assert.equal(report.feedback.personId, 'junior' + i);
    g = advance(report);
  }
  const others = getPeople(g).slice(1);
  assert.equal(new Set(others.map((p) => p.portrait)).size, 12);
  assert.ok(others.every((p) => sprite(p.portrait).source === 'young'));
  assert.equal(sprite('young12'), null);
  const storage = new Map();
  saveProfile(storage, commitProfile(readProfile(storage), g));
  assert.deepEqual(getRoster(readProfile(storage).run), getRoster(g));
});

test('普通弟子获指点、被提名、正式接印，旧状态及下一世互不串档', () => {
  let g = open();
  const initial = structuredClone(g);
  const original = g;
  for (let i = 0; i < 3; i++) {
    const lesson = getLesson(g, member(g, 'founder1'));
    assert.match(lesson.label, /许南枝/);
    const report = act(g, 'teach', 'founder1');
    assert.equal(report.feedback.personId, 'founder1');
    assert.deepEqual(report.feedback.changes, lesson.change);
    g = advance(report);
  }
  assert.deepEqual(original, initial);
  assert.equal(getRoster(g).active[0].id, 'founder1');
  assert.equal(member(g, 'founder1').stage, '筑基初期');
  const promoted = nominate(g, 'founder1');
  assert.equal(promoted.feedback.personId, 'founder1');
  const ended = retire(advance(promoted));
  const p = member(ended, 'founder1');
  assert.equal(p.status, '继任掌门');
  assert.equal(p.history.length, 6);
  assert.equal(getLesson(ended, p), null);
  assert.equal(p.history.at(-1).text, '正式接掌青岚宗');
  assert.equal(faceOf(ended, ended.heir), 'young1');
  assert.deepEqual(getRoster(open()), getRoster(initial));
});

test('门人年满六十换同一人的老年画像，出师时定格年龄，寿尽在当年登记', () => {
  const g = open();
  assert.equal(faceOf({ ...g, year: 38 }, 'founder0'), 'young0');
  assert.equal(faceOf({ ...g, year: 39 }, 'founder0'), 'elder0');
  assert.equal(faceOf({ ...g, year: 37 }, 'su'), 'seniorsu');
  assert.equal(sprite('seniorlin').position, '100% 100%');
  assert.deepEqual(
    [0, 25, 80].map((year) => masterPortrait({ ...g, year })),
    ['master0', 'master1', 'master2'],
  );
  const student = advance(act(g, 'teach', 'founder3'));
  applyPeople(student, { graduate: true });
  const past = getRoster({ ...student, year: 100 }).past[0];
  assert.equal(past.age, 20);
  assert.equal(past.status, '已出师');
  assert.equal(past.remaining, null);
  assert.equal(getLesson(student, past), null);
  const later = { ...g, year: 107 };
  updateAges(later);
  assert.equal(later.disciples, 0);
  assert.equal(getRoster(later).past.length, 7);
  assert.equal(later.log.find((e) => e.label.includes('石砺寿尽')).year, 69);
  assert.equal(member(later, 'founder4').age, 91);
  assert.equal(member(later, 'founder4').remaining, 0);
  assert.equal(act(later, 'teach', 'founder4'), later);
  assert.deepEqual(
    later.log.map((e) => e.year),
    later.log.map((e) => e.year).sort((a, b) => a - b),
  );
});

test('寿限提醒针对选中的人，当年已故不能再晋升或计入结局人数', () => {
  const g = open();
  g.people.founder2.expires = g.year + 1;
  assert.match(getLesson(g, member(g, 'founder2')).warning, /温行简/);
  assert.equal(getLesson(g, member(g, 'su')).warning, '');
  const end = act({ ...g, life: 1 }, 'teach', 'founder2');
  assert.equal(end.disciples, 6);
  assert.equal(getRoster(end).past[0].progress, 0);
  assert.equal(advance(end).crisis, 'life');
});

test('旧版在途存档只补未命名门籍，保留数值、人物、待办和种子，终局原样保留', () => {
  const legacy = advance(act(open(), 'recruit'));
  for (const id of Object.keys(legacy.people)) {
    if (id.startsWith('founder')) delete legacy.people[id];
    else {
      delete legacy.people[id].avatar;
      delete legacy.people[id].history;
    }
  }
  delete legacy.rosterVersion;
  legacy.pending = { id: 'teach', target: 'junior0', remaining: 1 };
  const before = structuredClone(legacy);
  const store = new Map();
  saveProfile(store, commitProfile(readProfile(store), legacy));
  const next = readProfile(store).run;
  assert.deepEqual(legacy, before);
  assert.deepEqual(
    { ...next, people: legacy.people, rosterVersion: undefined },
    { ...legacy, rosterVersion: undefined },
  );
  assert.equal(getRoster(next).active.length, 8);
  assert.equal(member(next, 'junior0').portrait, 'young6');
  assert.equal(completeRoster(next), next);
  const finished = { ...legacy, outcome: { endingId: 'last-sect' } };
  assert.equal(completeRoster(finished), finished);
});
