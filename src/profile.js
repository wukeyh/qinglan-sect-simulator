// Storage adapters use get(key), set(key, json). Retain the v1 source on disk even after migration.
import { completeRoster, disband } from './people.js';
import { dispersesDisciples, endings } from './endings.js';
import { getEvent, realms, stats } from './game.js';
import { portraitCount } from './lineage.js';
import { sects } from './sects.js';
import { endings as classicEndings } from './v1/endings.js';
const storageKey = 'qinglan-sect-v2';
const validId = (id) => endings.some((ending) => ending.id === id);
const empty = () => ({
  version: 2,
  run: null,
  records: {},
  completed: 0,
  best: { years: 0, realm: 0, legacy: 0 },
  feedEntry: '',
});

// A profile remembers the exact slot it was read from, outside the save data.
// If another tab has since advanced, its journal must not be replaced.
const snapshots = new WeakMap();
const unreadable = Symbol('unreadable');
const readWarning = '存档异常，已保护原存档。本页进度不会保存。';
function rawSlot(storage, key = storageKey) {
  const value = storage.get(key);
  if (value == null || value === '') return null;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const rows = (value) => Array.isArray(value) && value.every(isObject);
const whole = (value) => Number.isSafeInteger(value) && value >= 0;

function validRoster(run) {
  if (!isObject(run.people) || !whole(run.disciples)) return false;
  if (run.heir && !run.people[run.heir]?.present) return false;
  if (run.pending?.id === 'teach' && !run.people[run.pending.target]) return false;
  let present = 0;
  for (const [id, p] of Object.entries(run.people)) {
    if (
      p?.id !== id ||
      typeof p.name !== 'string' ||
      !whole(p.expires) ||
      !whole(p.met) ||
      !whole(p.initialAge) ||
      !whole(p.progress) ||
      p.progress > 3 ||
      (p.avatar != null && (!whole(p.avatar) || p.avatar >= portraitCount)) ||
      (p.history != null && !rows(p.history))
    )
      return false;
    if (p.present) present++;
  }
  // Earlier v2 runs kept some disciples as a headcount only. completeRoster fills those seats.
  return !run.rosterVersion || run.disciples === present;
}

function validEnding(run) {
  const { outcome } = run;
  const list = run.version === 1 ? classicEndings : endings;
  return list.some((e) => e.id === outcome?.endingId) && (outcome.details == null || rows(outcome.details));
}

function validRun(run) {
  if (run === null) return true;
  if (
    !run ||
    ![1, 2].includes(run.version) ||
    !sects.some((item) => item.id === run.sect) ||
    !isObject(run.flags) ||
    !rows(run.log) ||
    !whole(run.year) ||
    !whole(run.realm) ||
    run.realm >= realms.length ||
    !Object.keys(stats).every((k) => whole(run[k]))
  )
    return false;
  if (run.version === 2) {
    if (
      !validRoster(run) ||
      !isObject(run.pills) ||
      !isObject(run.milestones) ||
      !isObject(run.seen) ||
      !Array.isArray(run.recent) ||
      !whole(run.revision) ||
      !whole(run.cultivation) ||
      !whole(run.actions) ||
      !whole(run.recruits)
    )
      return false;
    if (run.pending && (!whole(run.pending.remaining) || !run.pending.remaining)) return false;
  }
  if (run.phase === 'ended') return validEnding(run);
  if (run.outcome) return false;
  if (run.phase === 'feedback') return isObject(run.feedback?.changes);
  if (run.phase === 'manage') return run.version === 2;
  try {
    return !!getEvent(run)?.options?.some((o) => !o.disabled);
  } catch {
    // Some choices reference a specific disciple or another event in the save.
    return false;
  }
}

function validRecord(id, record) {
  if (record?.outcome?.endingId !== id) return false;
  return record.version === 1 ? rows(record.log) && validEnding(record) : validRun(record);
}

// Only touch the freshly parsed copy. Earlier v2 builds left residents in closed sects.
function restoreRun(run) {
  if (run?.version === 2 && run.rosterVersion && run.outcome && run.disciples) {
    const ending = endings.find((e) => e.id === run.outcome.endingId);
    if (dispersesDisciples(ending)) disband(run);
  }
  return completeRoster(run);
}

function historic(s) {
  if (!s) return null;
  const year = s.year ?? Math.max(0, (s.outcome?.age || 36) - 36);
  return {
    ...s,
    version: 1,
    runId: 'v1-' + s.seed + '-' + (s.sect || s.outcome?.endingId),
    year,
    phase: s.phase || 'ended',
    log: s.log || s.decisions || [],
    flags: s.flags || {},
  };
}
function maxima(best, game) {
  return {
    years: Math.max(best.years, game.year),
    realm: Math.max(best.realm, game.realm || 0),
    legacy: Math.max(best.legacy, game.outcome.total ?? game.year + game.outcome.legacy),
  };
}

export function readProfile(storage) {
  const profile = empty();
  let snapshot = unreadable;
  try {
    const raw = rawSlot(storage);
    const loaded = raw == null ? migrate(storage) : JSON.parse(raw);
    if (loaded?.version !== 2) throw new Error('无法识别的存档');
    // A damaged run must not hide the rest of the journal, or vice versa.
    let intact = isObject(loaded.best) && whole(loaded.completed) && isObject(loaded.records);
    if (validRun(loaded.run)) {
      profile.run = restoreRun(loaded.run);
      profile.feedEntry = loaded.feedEntry || '';
    } else intact = false;
    for (const [id, record] of Object.entries(loaded.records || {})) {
      if (validRecord(id, record)) profile.records[id] = restoreRun(record);
      else intact = false;
    }
    if (intact) {
      profile.completed = loaded.completed;
      profile.best = { ...profile.best, ...loaded.best };
      snapshot = raw;
    } else {
      for (const record of Object.values(profile.records)) {
        profile.completed += whole(record.count) ? record.count : 1;
        profile.best = maxima(profile.best, record);
        if (record.latest?.outcome) profile.best = maxima(profile.best, record.latest);
      }
    }
  } catch {
    // Keep the original slot untouched, including after subsequent in-memory actions.
  }
  snapshots.set(profile, snapshot);
  return profile;
}

export function storageWarning(profile) {
  return snapshots.get(profile) === unreadable ? readWarning : '';
}

function migrate(storage) {
  const raw = rawSlot(storage, 'qinglan-sect-v1') || rawSlot(storage, 'qinglan_sect_journal_v1');
  const previous = raw == null ? null : JSON.parse(raw);
  const profile = empty();
  if (!previous) return profile;
  profile.feedEntry = previous.feedEntry || '';
  const run = historic(previous.run || previous.game);
  if (run?.sect && Array.isArray(run.log) && (run.phase !== 'ended' || validId(run.outcome?.endingId)))
    profile.run = run;
  const records = { ...previous.records, ...previous.unlocked };
  if (run?.outcome) records[run.outcome.endingId] ??= run;
  for (const [id, s] of Object.entries(records)) {
    if (!validId(id) || s?.outcome?.endingId !== id) continue;
    const record = historic(s);
    profile.records[id] = { ...record, count: 1 };
    profile.best = maxima(profile.best, record);
  }
  profile.completed = Math.max(Object.keys(profile.records).length, Number(previous.completed) || 0);
  return profile;
}

export function commitProfile(
  profile,
  run,
  feedEntry = run?.runId === profile.run?.runId ? profile.feedEntry : '',
) {
  const active = profile.run;
  if (
    run?.runId &&
    run.runId === active?.runId &&
    (run.revision < active.revision || (active.outcome && !run.outcome))
  )
    return profile;
  const next = { ...profile, run, feedEntry };
  snapshots.set(next, snapshots.get(profile));
  if (run?.phase !== 'ended' || !run.outcome) return next;
  const id = run.outcome.endingId;
  if (!validId(id)) throw new Error('未知结局 ' + id);
  const old = profile.records[id];
  if (old && [old.runId, old.latest?.runId, profile.run?.outcome && profile.run.runId].includes(run.runId))
    return next;
  const { runId, year, realm, outcome, sect } = run;
  const record = old
    ? { ...old, count: old.count + 1, latest: { runId, year, realm, outcome, sect } }
    : { ...run, count: 1 };
  next.records = { ...profile.records, [id]: record };
  next.completed++;
  next.best = maxima(profile.best, run);
  return next;
}

export function saveProfile(storage, profile) {
  return !persistProfile(storage, profile).warning;
}

export function persistProfile(storage, profile) {
  const known = snapshots.get(profile);
  if (known === unreadable) return { profile, warning: readWarning };
  try {
    const current = rawSlot(storage);
    if (current !== (known ?? null)) {
      const latest = readProfile(storage);
      if (storageWarning(latest)) return { profile, warning: readWarning };
      return { profile: latest, warning: '存档已在别处更新，已载入最新进度。刚才的操作未执行。' };
    }
    const data = JSON.stringify(profile);
    storage.set(storageKey, data);
    snapshots.set(profile, data);
    return { profile, warning: '' };
  } catch {
    return { profile, warning: '未能保存进度，请勿关闭页面。下次操作会重试。' };
  }
}
