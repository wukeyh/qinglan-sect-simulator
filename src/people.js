import { assignPortrait, describePerson, discipleStage, founders } from './lineage.js';
export const heirs = { su: '苏晚晴', gu: '顾长风', lin: '林小满' };

const profiles = {
  su: { age: 23, limit: 86, role: '大师姐' },
  gu: { age: 29, limit: 105, role: '执剑长老' },
  lin: { age: 12, limit: 117, role: '雷灵根弟子' },
  junior: { age: 16, limit: 94, role: '后进弟子' },
};
const family = '沈孟陆程徐叶宋谢唐柳傅韩';
const names = ['问溪', '远山', '见月', '怀川', '行舟', '云舒', '知节', '望岚', '明照', '清和'];

export function remember(person, year, text) {
  // Copy on write: previews and superseded states may still refer to the old list.
  person.history = [...(person.history || []), { year, text }];
}

function addPerson(state, id, name, trainingPeriod = 1, foundingIndex) {
  const known = founders[foundingIndex];
  const profile = known
    ? { role: known[1], age: known[2], limit: known[3] }
    : profiles[id] || profiles.junior;
  // Late-realm disciples need enough time for three lessons and a term as heir.
  const remaining = Math.max(profile.limit - profile.age, trainingPeriod * 6);
  state.people[id] = {
    id,
    name,
    role: profile.role,
    met: state.year,
    expires: state.year + remaining,
    initialAge: profile.age,
    alive: true,
    present: true,
    progress: 0,
  };
  const person = state.people[id];
  if (!heirs[id]) person.avatar = assignPortrait(state.people, foundingIndex ?? 6 + Number(id.slice(6)));
  remember(
    person,
    state.year,
    known || id === 'su' ? (state.year ? '补录门籍' : '在山门迎你接印') : '拜入青岚宗',
  );
}

// Previous v2 saves counted six unnamed residents. Fill only those existing seats,
// without replaying an event, rolling a new seed or changing any resources.
export function completeRoster(state) {
  if (state?.version !== 2 || state.rosterVersion || state.outcome) return state;
  const people = {};
  for (const person of Object.values(state.people || {})) {
    const p = { ...person };
    if (!heirs[p.id] && !Number.isInteger(p.avatar))
      p.avatar = assignPortrait(people, 6 + (Number(p.id.slice(6)) || 0));
    people[p.id] = p;
  }
  const result = { ...state, people, rosterVersion: 1 };
  const unlisted = state.disciples - Object.values(people).filter((p) => p.present).length;
  let missing = unlisted;
  for (let i = 0; i < founders.length && missing > 0; i++) {
    if (people['founder' + i]) continue;
    addPerson(result, 'founder' + i, founders[i][0], 1, i);
    missing--;
  }
  return result;
}

export function recruit(state, trainingPeriod) {
  const seq = state.recruits++;
  const name = family[seq % family.length] + names[Math.floor(seq / family.length) % names.length];
  const id = 'junior' + seq;
  addPerson(state, id, name, trainingPeriod);
  state.disciples++;
  return name;
}

function eligibility(state, person) {
  if (!person.alive) return '已故';
  if (!person.present) return '已离宗';
  if (person.expires <= state.year) return '已至寿限';
  if (person.progress < 3) return '还需指点 ' + (3 - person.progress) + ' 次';
  if (person.id === 'su' && state.morale < 50) return '人心需达到 50';
  if (person.id === 'gu' && !state.flags.guTrusted) return '旧怨未解';
  if (person.id === 'lin' && !state.flags.linMentored) return '雷灵根隐患未解';
  return '';
}

export function getPeople(state) {
  return Object.values(state.people).map((person) => {
    const reason = eligibility(state, person);
    const description = describePerson(state, person);
    const succession = !person.present
      ? description.status
      : state.heir === person.id && state.retired
        ? '已接任掌门'
        : state.outcome
          ? state.heir === person.id
            ? '封卷时为首徒'
            : '封卷时在宗'
          : reason ||
            (state.heir === person.id ? '已立为首徒，可接掌门印' : '已可立为首徒，立后仍由你执掌。');
    return { ...person, ...description, eligible: !state.outcome && !reason, reason, succession };
  });
}

export function checkHeir(state) {
  const heir = state.people[state.heir];
  state.heirValid = !!heir && !eligibility(state, heir);
}

export function mentor(state, id) {
  const person = state.people[id];
  if (!person?.present || !person.alive || person.expires <= state.year) return;
  if (person.progress < 3) {
    person.progress++;
    remember(
      person,
      state.year,
      ['', '初受亲授', '可独当一面', '完成三次指点'][person.progress] + '，修至' + discipleStage(person),
    );
  }
  if (id === 'su') state.flags.suMentored = true;
}

function leave(state, person) {
  if (!person?.present) return;
  person.present = false;
  person.departed = state.year;
  if (person.id in heirs) state.flags[person.id] = false;
  state.disciples = Math.max(0, state.disciples - 1);
  if (state.heir === person.id) {
    state.heir = null;
    state.replaceHeir = true;
  }
}

// A closed sect has no active seats. Keep the register and the last known ages.
export function disband(state) {
  for (const person of Object.values(state.people)) {
    if (!person.present) continue;
    remember(person, state.year, state.flags.evacuated ? '携行囊下山，各奔前程' : '辞别山门，归入人间');
    leave(state, person);
  }
  state.replaceHeir = false;
  checkHeir(state);
}

// Events can introduce characters, send them away or release an apprentice.
// The registry retains departed disciples so that meeting them cannot reset their age.
export function applyPeople(state, effect) {
  for (const id of ['su', 'gu', 'lin']) {
    if (effect.flags?.[id] === true && !state.people[id]) {
      addPerson(state, id, heirs[id]);
      state.disciples++;
    }
    if (effect.flags?.[id] === false && state.people[id]?.present) {
      remember(state.people[id], state.year, '辞别山门');
      leave(state, state.people[id]);
    }
  }
  if (effect.mentor) mentor(state, effect.mentor);
  if (effect.heir && state.people[effect.heir] && !eligibility(state, state.people[effect.heir])) {
    if (state.heir && state.heir !== effect.heir)
      remember(state.people[state.heir], state.year, '交还首徒令');
    if (state.heir !== effect.heir) remember(state.people[effect.heir], state.year, '受命为首徒');
    state.heir = effect.heir;
    state.flags.namedHeir = true;
    state.replaceHeir = false;
  }
  if (effect.graduate) {
    const graduate = Object.values(state.people).find((p) => p.present && p.progress && p.id !== state.heir);
    if (graduate) {
      leave(state, graduate);
      graduate.graduated = true;
      remember(graduate, state.year, '携宗谱下山，自立门户');
      state.flags.alumni++;
      state.log.push({ year: state.year, title: '弟子出师', label: graduate.name + '自立门户' });
    }
  }
  if (effect.solo) {
    for (const person of Object.values(state.people))
      if (person.present) {
        remember(person, state.year, '拜别师门，随同门一同出师');
        person.graduated = true;
        leave(state, person);
      }
    state.flags.soloSince = state.year;
    state.disciples = 0;
    state.replaceHeir = false;
  }
  checkHeir(state);
}

export function nextExpiry(state) {
  let expiry = Infinity;
  for (const person of Object.values(state.people)) {
    // Routine duties do not interrupt a long action. Only story characters, apprentices
    // and the disciple receiving the current lesson can require a decision mid-action.
    if (person.present && (heirs[person.id] || person.progress || person.id === state.pending?.target)) {
      expiry = Math.min(expiry, person.expires);
    }
  }
  return expiry;
}

export function updateAges(state) {
  for (const person of Object.values(state.people)) {
    if (!person.present) continue;
    if (person.expires <= state.year) {
      leave(state, person);
      person.alive = false;
      person.departed = person.expires;
      remember(person, person.expires, '寿尽，葬于青岚山');
      if (person.progress > 0) state.flags.menteeDeaths++;
      let at = state.log.length;
      while (at && state.log[at - 1].year > person.expires) at--;
      state.log.splice(at, 0, {
        year: person.expires,
        title: '故人辞世',
        label: person.name + '寿尽，葬于青岚山',
      });
    } else if (person.expires - state.year <= 10 && !person.warned) {
      person.warned = true;
      remember(person, state.year, '已近寿限');
      state.log.push({ year: state.year, title: '故人暮年', label: person.name + '已近寿限' });
    }
  }
  checkHeir(state);
}
