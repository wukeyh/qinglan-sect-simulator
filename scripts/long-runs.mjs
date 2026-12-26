// Stress late-game scheduling and succession, including saves after interrupted actions.
import assert from 'node:assert/strict';
import {
  act,
  advance,
  choose,
  getActions,
  getEvent,
  getPeople,
  getProgress,
  newGame,
  nominate,
  retire,
  stats,
} from '../src/game.js';
import { readProfile, saveProfile, commitProfile, storageWarning } from '../src/profile.js';
import { endingRoutes, replayRoute } from './ending-routes.mjs';

const longRoutes = endingRoutes
  .filter((r) => r.year > 300)
  .map((route) => {
    const choices = [];
    replayRoute(route, (game) => {
      if (game.year > 150 && game.phase === 'manage') choices.push(game);
    });
    return choices;
  });
assert.ok(longRoutes.length > 0);
const totals = { runs: 0, centuries: 0, millennia: 0, longest: 0, states: 0, restores: 0 };

function select(state, present, draw) {
  if (state.phase === 'feedback') return advance(state);
  if (state.phase !== 'manage') {
    const options = getEvent(state)
      .options.map((o, i) => ({ ...o, i }))
      .filter((o) => !o.disabled);
    const safe = options.filter((o) => !o.effect.end && !o.warning);
    const pool = safe.length && draw(12) !== 0 ? safe : options;
    assert.ok(pool.length);
    return choose(state, pool[draw(pool.length)].i);
  }
  if (state.heirValid && draw(18) === 0) return retire(state);
  const candidate = present.find((p) => p.eligible && p.id !== state.heir);
  if (candidate && draw(3) === 0) return nominate(state, candidate.id);

  // Favour survival and breakthroughs. Keep random alternatives for crises and interruptions.
  const actions = getActions(state)
    .flatMap((a) => (a.risky ? [a, a.risky] : [a]))
    .filter((a) => !a.disabled);
  assert.ok(actions.length);
  let preferred = [];
  if (state.treasury < 25) preferred = ['travel', 'business'];
  else if (state.legacy < actions[0].years * 2.5) preferred = ['repair', 'break', 'alchemy'];
  else if (state.life < actions[0].years * 2 || draw(4) !== 0)
    preferred = ['break', 'risk', ...(!state.pills[state.realm] ? ['alchemy'] : []), 'train'];
  const step =
    preferred.map((id) => actions.find((a) => a.id === id)).find(Boolean) || actions[draw(actions.length)];
  return act(state, step.id, step.id === 'teach' ? present[draw(present.length)].id : null);
}

function chronological(rows, year) {
  return rows.every((row, i) => row.year <= year && (!i || rows[i - 1].year <= row.year));
}

function exercise(seed) {
  let sequence = seed + 3;
  const draw = (n) => {
    sequence = (Math.imul(sequence, 1664525) + 1013904223) >>> 0;
    return Math.floor((sequence / 4294967296) * n);
  };
  // Half of the games start at an already reachable late-game decision, with a fresh event sequence.
  const starts = longRoutes[(seed >> 1) % longRoutes.length];
  let game =
    seed % 2 === 0 && starts.length
      ? { ...starts[draw(starts.length)], rng: (sequence * 17) >>> 0 }
      : newGame({ seed: seed * 21 + 3, sect: ['sword', 'pill', 'beast'][seed % 3] });
  const storage = new Map();
  let profile = readProfile(storage);
  for (let turn = 0; turn < 900; turn++) {
    const context = 'seed=' + seed + ' year=' + game.year + ' phase=' + game.phase;
    totals.states++;
    const all = getPeople(game);
    const present = all.filter((p) => p.present);
    assert.equal(present.length, game.disciples, context);
    assert.ok(!game.heir || present.some((p) => p.id === game.heir), context);
    assert.ok(
      present.every((p) => p.remaining > 0 && p.bio && p.age > 0 && p.stage && p.portrait && p.alive),
      context,
    );
    assert.ok(
      all.every((p) => chronological(p.history, game.year)),
      context,
    );
    assert.ok(chronological(game.log, game.year), context);
    assert.ok(game.flags.soloSince == null || game.disciples === 0, context);
    assert.ok(
      Object.keys(stats).every((k) => Number.isInteger(game[k]) && game[k] >= 0),
      context,
    );
    if (seed < 150 || game.outcome || game.phase === 'crisis' || turn % 28 === 0) {
      assert.ok(saveProfile(storage, commitProfile(profile, game)), context);
      profile = readProfile(storage);
      assert.equal(storageWarning(profile), '', context);
      assert.deepEqual(profile.run, JSON.parse(JSON.stringify(game)), context);
      game = profile.run;
      totals.restores++;
    }
    if (game.outcome) {
      assert.equal(profile.completed, 1, context);
      totals.runs++;
      if (game.year >= 100) totals.centuries++;
      if (game.year >= 1000) totals.millennia++;
      totals.longest = Math.max(totals.longest, game.year);
      return;
    }
    assert.ok(getProgress(game).nextYear >= game.year, context);
    assert.equal(
      game.heirValid,
      present.some((p) => p.id === game.heir && p.eligible),
      context,
    );
    const next = select(game, present, draw);
    assert.equal(next.revision, game.revision + 1, context);
    assert.ok(next.year >= game.year, context);
    game = next;
  }
  assert.fail('No ending for seed ' + seed);
}

for (let seed = 0; seed < 1350; seed++) exercise(seed);
assert.ok(totals.millennia > 0);
console.log(totals);
