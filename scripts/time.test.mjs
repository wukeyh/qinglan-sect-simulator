import test from 'node:test'
import assert from 'node:assert/strict'
import {
  act, advance, canSettle, choose, getActions, getEvent, getPeople, getProgress,
  newGame, nominate, retire, settle,
} from '../src/engine.js'

const restore = state => JSON.parse(JSON.stringify(state))
const opening = (choice = 0) => advance(choose(newGame({ sect: 'sword', seed: 0, randomEvents: false }), choice))
const resources = s => [s.year, s.life, s.legacy, s.treasury, s.power, s.fame, s.morale, s.realm, s.cultivation]
const prepared = overrides => ({ ...opening(), year: 11, actions: 6, realm: 1, ...overrides })
const optionIndex = (s, text) => {
  const index = getEvent(s).options.findIndex(o => o.label.includes(text) && !o.disabled)
  assert.ok(index >= 0, text)
  return index
}

test('六次主行动样局、仙盟重审、封卷及三条继续经营路线', () => {
  let s = opening()
  const expected = [
    ['train', [3, 39, 27, 42, 50, 43, 50, 0, 20]],
    ['repair', [4, 38, 41, 27, 50, 43, 50, 0, 20]],
    ['train', [6, 36, 39, 27, 50, 43, 50, 0, 40]],
    ['travel', [9, 33, 36, 39, 58, 43, 50, 0, 40]],
    ['break', [10, 62, 35, 19, 58, 43, 50, 1, 0]],
  ]
  assert.deepEqual(resources(s), [1, 41, 29, 42, 50, 43, 50, 0, 0])
  assert.equal(s.disciples, 7)
  for (const [id, expectedStats] of expected) {
    assert.equal(canSettle(s), s.actions >= 3)
    const preview = getActions(s).find(item => item.id === id)
    const previous = restore(s)
    const step = act(s, id)
    assert.deepEqual(s, previous)
    assert.deepEqual(step.feedback.changes, preview.change)
    assert.deepEqual(resources(step), expectedStats)
    s = advance(restore(step))
  }
  assert.equal(s.eventId, 'review')
  assert.equal(getProgress(s).nextYear, 10)
  assert.equal(s.actions, 6)
  assert.match(s.log.find(row => row.title === '十年纪事').label, /筑基/)
  assert.equal(canSettle(s), false)
  const verdict = choose(s, 0)
  assert.equal(getProgress(verdict).nextYear, 20)
  assert.equal(verdict.fame, 55)
  assert.equal(verdict.year, 10)
  assert.equal(verdict.feedback.milestone, true)
  assert.equal(canSettle(verdict), true)
  assert.equal(settle(verdict).phase, 'ended')
  assert.equal(choose(verdict, 0), verdict)
  const next = advance(restore(verdict))
  assert.equal(next.eventId, 'afterReview')
  const branches = [
    ['repair', [12, 60, 63, 4]],
    ['aid', [12, 60, 33, 9]],
    ['travel', [16, 56, 29, 31]],
  ]
  for (const [id, stats] of branches) {
    const index = getEvent(next).options.findIndex(o => o.plan?.id === id)
    const outcome = advance(choose(next, index))
    assert.deepEqual(resources(outcome).slice(0, 4), stats)
    assert.equal(outcome.phase, 'manage')
    assert.equal(outcome.seen.review, 1)
  }
})

test('15 年修缮跨越两个节点，读档不重复收费，途中封卷不领取收益', () => {
  const start = prepared({ year: 18, realm: 4, life: 300, legacy: 100, treasury: 100 })
  let s = act(start, 'repair')
  assert.equal(s.treasury, 85)
  for (const year of [20, 30]) {
    assert.equal(s.year, year)
    assert.equal(s.pending.remaining, 33 - year)
    assert.equal(s.pending.paid, 15)
    assert.equal(s.actions, start.actions)
    const event = advance(restore(s))
    assert.deepEqual(event, advance(s))
    assert.equal(getEvent(event).milestone, true)
    const option = getEvent(event).options.findIndex(o => !o.disabled && !o.effect.end && !o.warning)
    assert.ok(option >= 0)
    const feedback = choose(event, option)
    const sealed = settle(feedback)
    assert.equal(sealed.phase, 'ended')
    assert.equal(sealed.legacy, feedback.legacy)
    assert.equal(sealed.pending, null)
    s = advance(restore(feedback))
    assert.equal(s.treasury, feedback.treasury)
    assert.equal(s.legacy, feedback.legacy - (s.year - year) + (year === 30 ? 225 : 0))
  }
  assert.equal(s.year, 33)
  assert.equal(s.actions, start.actions + 1)
  assert.equal(s.pending, null)
  assert.equal(advance(s).phase, 'manage')
})

test('到期日突破可以延寿，提前寿尽取消突破；冒险失败后同境保底', () => {
  const base = prepared({ realm: 2, life: 4, treasury: 130, cultivation: 60 })
  const safe = act(base, 'break')
  assert.equal(safe.life, 150)
  assert.equal(safe.realm, 3)
  const early = act({ ...base, life: 3 }, 'break')
  assert.equal(early.life, 0)
  assert.equal(early.realm, 2)
  assert.equal(early.pending.remaining, 1)
  assert.equal(advance(early).crisis, 'life')
  const risky = getActions(base).find(o => o.id === 'break').risky
  assert.match(risky.warning, /耗尽寿元/)
  const fail = act(base, 'risk')
  assert.deepEqual(fail.feedback.changes, risky.failureChange)
  assert.equal(fail.cultivation, 30)
  assert.equal(fail.treasury, 95)
  assert.equal(fail.life, 0)
  const retry = prepared({ realm: 2, life: 10, treasury: 95, cultivation: 60, failedRealm: 2 })
  const success = act(retry, 'risk')
  assert.equal(success.realm, 3)
  assert.equal(success.failedRealm, null)
  assert.equal(success.treasury, 60)
})

test('同年多项归零按寿元优先，危机补救会连锁，护宗死因仅认最后一击', () => {
  const simultaneous = advance(act(prepared({ life: 1, legacy: 1 }), 'train'))
  assert.equal(simultaneous.crisis, 'life')
  assert.equal(simultaneous.legacy, 0)
  const end = advance(choose(simultaneous, optionIndex(simultaneous, '剑意')))
  assert.equal(end.phase, 'ended')
  assert.equal(end.outcome.future, 0)
  assert.equal(advance(end), end)

  const first = advance(act(prepared({ treasury: 15, legacy: 10, life: 5 }), 'repair'))
  assert.equal(first.crisis, 'treasury')
  assert.equal(first.year, 11)
  assert.equal(canSettle(first), false)
  const second = advance(choose(first, optionIndex(first, '抵押')))
  assert.equal(second.crisis, 'legacy')
  assert.equal(second.pending.paid, 15)
  const sacrifice = optionIndex(second, '寿元')
  assert.match(getEvent(second).options[sacrifice].warning, /归零/)
  const death = advance(choose(second, sacrifice))
  assert.equal(death.crisis, 'life')
  assert.equal(death.flags.fatalSacrifice, true)
  const saved = advance(choose({ ...second, life: 17 }, sacrifice))
  assert.equal(saved.life, 1)
  assert.equal(saved.treasury, 22)
  assert.equal(saved.flags.fatalSacrifice, undefined)
  const natural = advance(act(advance(saved), 'train'))
  assert.equal(natural.crisis, 'life')
  assert.equal(natural.flags.fatalSacrifice, undefined)
})

test('签债十年准时追讨；还清后无重复追债', () => {
  const debt = opening(1)
  assert.equal(debt.debtDue, 11)
  const near = { ...debt, year: 10, treasury: 80, realm: 1 }
  assert.equal(getProgress(near).nextYear, 11)
  const due = advance(act(near, 'travel'))
  assert.equal(due.eventId, 'debtDay')
  assert.equal(due.year, 11)
  assert.equal(due.pending.remaining, 5)
  const receipt = choose(due, optionIndex(due, '付清'))
  assert.equal(receipt.debtDue, null)
  const resumed = advance(receipt)
  assert.equal(resumed.year, 16)
  assert.equal(resumed.treasury, 60)
  assert.equal(advance(resumed).phase, 'manage')
})

test('立储后仍能经营，交印直接收束，首徒身故则补选后进', () => {
  let s = opening()
  assert.equal(nominate(s, 'su'), s)
  for (let i = 0; i < 3; i++) s = advance(act(s, 'teach', 'su'))
  assert.equal(getPeople(s)[0].eligible, true)
  s = advance(nominate(s, 'su'))
  assert.equal(s.phase, 'manage')
  assert.equal(s.retired, false)
  const retired = retire(s)
  assert.equal(retired.phase, 'ended')
  assert.equal(retired.outcome.reason, 'retire')
  assert.equal(retired.heir, 'su')
  assert.equal(act(retired, 'business'), retired)
  const later = { ...s, year: s.people.su.expires - 1, realm: 1, life: 100, legacy: 100 }
  const vacancy = advance(act(later, 'recruit'))
  assert.equal(vacancy.eventId, 'replaceVacancy')
  assert.equal(vacancy.heir, null)
  assert.equal(vacancy.people.su.alive, false)
  assert.equal(vacancy.flags.menteeDeaths, 1)
  const resumed = advance(choose(vacancy, 0))
  assert.equal(resumed.pending, null)
  const back = advance(resumed)
  assert.equal(act(back, 'teach', 'su'), back)
  const newcomer = getPeople(back).find(p => p.id === 'junior0' && p.present)
  assert.ok(newcomer)
  assert.equal(newcomer.age, 16)
})

test('重审失利要再选迁宗或被收编，六类危机都有不花灵石的出口', () => {
  const weak = prepared({ year: 9, power: 42, realm: 0 })
  const review = advance(act(weak, 'business'))
  const rejected = choose(review, 0)
  assert.equal(rejected.flags.reviewFailed, true)
  assert.equal(canSettle(rejected), false)
  const offer = advance(rejected)
  assert.equal(offer.eventId, 'relocate')
  const move = choose(offer, 0)
  assert.equal(move.legacy, rejected.legacy - 10)
  assert.equal(advance(move).phase, 'manage')
  assert.equal(advance(choose(offer, 1)).outcome.endingId, 'borrowed-banner')
  for (const stat of ['life', 'legacy', 'morale', 'power', 'treasury', 'fame']) {
    const critical = advance({ ...weak, phase: 'feedback', [stat]: 0 })
    assert.equal(critical.crisis, stat)
    const available = getEvent(critical).options.filter(o => !o.disabled)
    assert.ok(available.some(o => o.effect.end && !(o.change.treasury < 0)), stat)
  }
})

test('延寿丹每境一次，满值不虚报，突破后重新获得药效', () => {
  let s = { ...opening(), power: 99, morale: 99, treasury: 70, cultivation: 40 }
  const dose = () => getActions(s).find(a => a.id === 'alchemy')
  assert.equal(dose().change.life, 3)
  s = advance(act(s, 'alchemy'))
  assert.equal(dose().change.life, -2)
  assert.equal(dose().change.power, 1)
  assert.equal(dose().change.morale, 1)
  s = advance(act(s, 'alchemy'))
  assert.equal(s.power, 100)
  assert.equal(s.morale, 100)
  s = advance(act(s, 'break'))
  assert.equal(s.realm, 1)
  assert.equal(dose().change.life, 3)
  const late = prepared({ year: 901, people: {}, realm: 7, life: 2000, legacy: 2200 })
  const options = getActions(late)
  assert.ok(options.every(a => a.years <= 100))
  assert.ok(options.find(a => a.id === 'repair').disabled)
  assert.equal(options.find(a => a.id === 'alchemy').change.life, 150)
})

test('六十年送弟子出师，跨年未完成的收徒不能打破独守誓约', () => {
  const before = prepared({ year: 59, morale: 70, life: 300, legacy: 300 })
  const council = advance(act(before, 'recruit'))
  assert.equal(council.eventId, 'inheritance')
  const resumed = advance(choose(council, optionIndex(council, '独守')))
  assert.equal(resumed.disciples, 0)
  assert.equal(resumed.heir, null)
  assert.equal(getPeople(resumed).some(p => p.present), false)
  const s = advance(resumed)
  assert.equal(getProgress(s).nextYear, 160)
  assert.equal(act(s, 'recruit'), s)
  const vow = advance(act({ ...s, year: 159 }, 'travel'))
  assert.equal(vow.eventId, 'soloEnd')
  assert.equal(advance(choose(vow, 0)).outcome.endingId, 'one-sect')
})

test('千年并非终点，最后一道劫雷继续分岔，三种结局互斥', () => {
  const long = prepared({
    year: 999, realm: 7, cultivation: 100, life: 2000, legacy: 1500, people: {},
    power: 80, morale: 80, treasury: 150, flags: { ark: true },
  })
  const millennium = advance(act(long, 'break'))
  assert.equal(millennium.eventId, 'eternity')
  const continued = advance(choose(millennium, optionIndex(millennium, '继续修行')))
  assert.equal(continued.year, 1049)
  assert.equal(continued.treasury, 20)
  assert.equal(continued.realm, 8)
  assert.equal(canSettle(continued), false)
  const trial = advance(continued)
  assert.equal(trial.eventId, 'tribulation')
  const results = getEvent(trial).options.map((_, i) => advance(choose(trial, i)).outcome.endingId)
  assert.deepEqual(results, ['ascend-together', 'heavens-gate', 'ashes-of-thunder'])
})

test('大乘掌门仍可培养后进首徒，长行动前提示首徒寿限', () => {
  let s = prepared({ year: 1101, realm: 7, people: {}, life: 2000, legacy: 1600, treasury: 100 })
  function complete(id, target) {
    s = act(s, id, target)
    while (s.phase === 'feedback' || s.phase === 'event') {
      if (s.phase === 'feedback') s = advance(restore(s))
      else {
        const i = getEvent(s).options.findIndex(o => !o.disabled && !o.effect.end && !o.warning)
        assert.ok(i >= 0)
        s = choose(s, i)
      }
    }
    assert.equal(s.phase, 'manage')
  }
  complete('recruit')
  const disciple = getPeople(s)[0]
  assert.equal(disciple.expires - s.year, 300)
  for (let n = 0; n < 3; n++) complete('teach', disciple.id)
  s = advance(nominate(s, disciple.id))
  assert.equal(s.heirValid, true)
  const later = { ...s, year: disciple.expires - 80 }
  assert.match(getActions(later).find(a => a.id === 'travel').warning, /将至寿限/)
  assert.equal(retire(s).outcome.reason, 'retire')
})
