import assert from 'node:assert/strict';
import test from 'node:test';
import { advance, canSettle, choose, formatChanges, getEvent, newGame, settle, stats } from '../src/v1/engine.js';
import { endings, getEnding, relics } from '../src/v1/endings.js';
import { sects, stages, story } from '../src/v1/story.js';

test('the introduction follows the fixed ten-year timeline', () => {
  let state = newGame({ sect: 'sword', seed: 17 });
  assert.equal(state.treasury, 25);
  assert.equal(state.power, 50);
  assert.equal(state.life, 42);
  assert.equal(settle(state), state);
  for (const [index, stage] of stages.entries()) {
    assert.equal(getEvent(state).id, stage[0]);
    assert.equal(canSettle(state), index >= 3);
    const choiceIndex = getEvent(state).options.findIndex((option) => !option.disabled);
    const feedback = choose(state, choiceIndex);
    assert.equal(feedback.phase, 'feedback');
    assert.ok(feedback.feedback.text);
    state = advance(feedback);
  }
  assert.equal(state.year, 10);
  assert.equal(state.phase, 'ended');
  assert.equal(state.outcome.reason, 'review');
});

test('a saved run resumes with the same choices and can finish voluntarily', () => {
  let state = newGame({ sect: 'beast', first: false, seed: 41, relic: 'sword' });
  assert.equal(state.power, 46);
  for (let step = 0; step < 3; step++) {
    const event = getEvent(state);
    state = advance(choose(state, event.options.findIndex((option) => !option.disabled)));
  }
  const restored = JSON.parse(JSON.stringify(state));
  assert.equal(getEvent(restored).id, getEvent(state).id);
  assert.deepEqual(getEvent(restored).options.map((option) => option.label),
    getEvent(state).options.map((option) => option.label));
  assert.equal(settle(restored).outcome.reason, 'voluntary');
});

test('all six zero values have crisis exits and no unaffordable action commits', () => {
  const state = newGame({ sect: 'pill', seed: 0 });
  const afterMove = choose(state, 0);
  for (const key of Object.keys(stats)) {
    const crisis = advance({ ...afterMove, [key]: 0 });
    assert.equal(crisis.phase, 'crisis');
    assert.equal(crisis.crisis, key);
    const options = getEvent(crisis).options;
    assert.ok(options.some((option) => option.end && !option.disabled), key);
    const ending = advance(choose(crisis, options.findIndex((option) => option.end && !option.disabled)));
    assert.equal(ending.outcome.reason, key);
  }
  const fameCrisis = advance({ ...afterMove, fame: 0, treasury: 3 });
  const cost = getEvent(fameCrisis).options.findIndex((option) => option.change?.treasury < 0);
  assert.equal(cost, 0);
  assert.equal(getEvent(fameCrisis).options[cost].disabled, true);
  assert.equal(choose(fameCrisis, cost), fameCrisis);
});

test('all scripted events and all collectible endings can occur', () => {
  assert.equal(new Set(endings.map((ending) => ending.id)).size, endings.length);
  assert.ok(endings.every((ending) => ending.hint && (!ending.relic || relics.some((item) => item.id === ending.relic))));
  const seen = new Set();
  const finished = new Set();
  const limits = 7200;
  for (let seed = 0; seed < limits; seed++) {
    let state = newGame({ sect: sects[seed % sects.length].id, first: seed % 5 === 0, seed });
    let rng = (seed + 1) >>> 0;
    const random = (size) => {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
      return Math.floor(rng / 0x100000000 * size);
    };
    for (let step = 0; state.phase !== 'ended' && step < 48; step++) {
      if (state.phase === 'feedback') {
        state = advance(state);
      } else if (canSettle(state) && random(11) === 0) {
        state = settle(state);
      } else {
        const event = getEvent(state);
        if (state.phase !== 'crisis') seen.add(event.id);
        const indices = event.options.flatMap((option, index) => option.disabled ? [] : [index]);
        assert.ok(indices.length, event.id);
        state = choose(state, indices[random(indices.length)]);
        assert.ok(state.feedback.text, event.id);
        assert.ok(formatChanges(state.feedback.changes).every((change) => Number.isInteger(change.value)));
      }
    }
    assert.equal(state.phase, 'ended', 'unfinished seed ' + seed);
    const ending = getEnding(state, state.outcome.reason);
    assert.equal(state.outcome.endingId, ending.id);
    finished.add(ending.id);
  }
  assert.deepEqual(Object.keys(story).filter((id) => !seen.has(id)), []);
  assert.deepEqual(endings.map((ending) => ending.id).filter((id) => !finished.has(id)), []);
});
