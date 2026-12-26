// Both front ends dispatch by the rules of the saved run. Only v2 can start a new run.
import * as current from './engine.js';
import * as classic from './v1/engine.js';

export { newGame, formatChanges, stats, realms, heirs, startAge } from './engine.js';
export const outcomeReasons = { ...classic.outcomeReasons, ...current.outcomeReasons };
const rules = (state) => (state.version === 2 ? current : classic);
export const advance = (state) => rules(state).advance(state);
export const choose = (state, index) => rules(state).choose(state, index);
export const canSettle = (state) => rules(state).canSettle(state);
export const settle = (state) => rules(state).settle(state);
export const getProgress = (state) =>
  state.version === 2 ? current.getProgress(state) : { nextYear: 10, nextTitle: '仙盟重审', required: 0 };
export const getActions = (state) => (state.version === 2 ? current.getActions(state) : []);
export const getPeople = (state) => (state.version === 2 ? current.getPeople(state) : []);
export const act = (state, id, target) => (state.version === 2 ? current.act(state, id, target) : state);
export const nominate = (state, id) => (state.version === 2 ? current.nominate(state, id) : state);
export const retire = (state) => (state.version === 2 ? current.retire(state) : state);

export function getEvent(state) {
  if (state.version === 2) return current.getEvent(state);
  const event = classic.getEvent(state);
  if (!event) return null;
  // v1 listed gross effects. Use its own resolver for the actual change, including elapsed time.
  return {
    ...event,
    options: event.options.map((option, i) => ({
      ...option,
      years: event.years,
      disabled: option.disabled ? '财库不足' : '',
      change: option.disabled ? option.change : classic.choose(state, i).feedback.changes,
    })),
  };
}

import { personPortrait } from './lineage.js';
export { masterPortrait, sprite } from './lineage.js';

export function faceOf(state, id) {
  const person = state?.people?.[id];
  return person ? personPortrait(person, state.year) : current.heirs[id] ? id : '';
}
export function sceneFace(state, event) {
  const roles = {
    ledger: 'su',
    swordsman: 'gu',
    prodigy: 'lin',
    thunderTrial: 'lin',
    whiteHair: 'su',
    linAfter: 'lin',
    oldSect: 'gu',
    teaching: 'su',
    traitor: 'gu',
  };
  const id =
    roles[event.id] ||
    (event.id === 'life' && state.heir) ||
    Object.keys(current.heirs).find((id) => event.text.includes(current.heirs[id]));
  return faceOf(state, id);
}

export function getRoster(state) {
  const people = getPeople(state);
  const priority = (p) => (p.id === state.heir ? 10 : p.eligible ? 9 : p.progress);
  const active = people.filter((p) => p.present).sort((a, b) => priority(b) - priority(a) || b.met - a.met);
  const past = people.filter((p) => !p.present).sort((a, b) => b.departed - a.departed);
  return { active, past };
}

export function getLesson(state, person) {
  if (state.phase !== 'manage' || !person?.present || !person.alive) return null;
  const lesson = getActions(state).find((a) => a.id === 'teach');
  if (!lesson || lesson.disabled) return null;
  const warning = [lesson.warning];
  if (person.remaining <= lesson.years) warning.push(person.name + '会在指点完成前寿尽，无法提升境界');
  return {
    ...lesson,
    label: '指点' + person.name,
    warning: warning.filter(Boolean).join('。'),
    text: person.progress === 3 ? '亲授已满，继续指点不再提升境界。' : lesson.text,
  };
}
