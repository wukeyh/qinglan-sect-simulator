import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { newGame, getEvent, advance, choose, act, nominate, retire, settle, canSettle } from '../src/engine.js'
import { story } from '../src/story.js'
import { endings } from '../src/endings.js'

// Every step uses public engine operations. Event indices are zero-based, as on the card.
// Feedback advances automatically, except for an immediate seal after a milestone.
const finalTrial = `ledger:2 train manuscript:0 train beasts:0 break train train review:1 afterReview:2 train tournament:0
    travel swordsman:0 travel crossroads:0 break business drought:2 train ruins:0 train ebb:2 business business
    inheritance:0 break train schism:1 train alchemist:1 train centenary:0 business business winterTown:2 break
    peakPass:0 repair train train cataclysm:2 train innerDemon:1 business business business mistPass:0 business
    homecoming:0 break beastGate:0 business ark:1 train train compact:1 train business severance:0 business
    business business break homecoming:0 business repair business compact:1 train train river:0 train
    homecoming:0 train eternity:1 business business business river:0 business business break homecoming:0
    business train compact:1 train river:0 train homecoming:0 train compact:1 train river:0 business
    homecoming:0 business business compact:1 business business river:0 business recruit homecoming:0 business break
    compact:1`

export const endingRoutes = [
  { id: 'ascend-together', sect: 'beast', seed: 62, year: 2213,
    steps: finalTrial + ' tribulation:0' },
  { id: 'heavens-gate', sect: 'beast', seed: 62, year: 2213,
    steps: finalTrial + ' tribulation:1' },
  { id: 'ashes-of-thunder', sect: 'beast', seed: 62, year: 2213,
    steps: finalTrial + ' tribulation:2' },
  { id: 'master-returns', sect: 'pill', seed: 112, year: 106,
    steps: `ledger:2 train alchemist:0 train break train oreLease:1 train review:1 afterReview:1 travel train
    tournament:0 travel break crossroads:1 travel ruins:2 train ebb:1 train council:0 train inheritance:0 travel
    travel schism:1 travel centenary:1 break rescue:0` },
  { id: 'everlasting', sect: 'pill', seed: 76, year: 1000,
    steps: `ledger:2 train sealFragment:2 train break train market:0 train review:1 afterReview:1 train travel
    tournament:0 break thunderTrial:0 train crossroads:1 train ruins:0 travel ebb:1 travel inheritance:0 travel
    pillFire:0 break schism:1 train innerDemon:1 train centenary:0 train business alchemist:1 break business
    winterTown:2 repair legacy:0 train cataclysm:2 train beastGate:1 train ancestorVault:1 travel homecoming:0
    travel mistPass:2 travel travel compact:1 break travel severance:0 repair drought:2 travel homecoming:0
    travel compact:1 travel recruit river:0 travel peakPass:2 travel homecoming:0 recruit travel
    eternity:0` },
  { id: 'old-friends', sect: 'beast', seed: 53, year: 79,
    steps: `ledger:0 train swordsman:0 train oldSect:2 break train beastGate:0 business teaching:1 train review:0
    afterReview:1 train business break tournament:0 travel crossroads:0 travel ruins:0 travel ebb:2 travel
    inheritance:0 travel graves:0` },
  { id: 'many-schools', sect: 'sword', seed: 96, year: 52,
    steps: `ledger:0 recruit swordArray:1 teach:junior0 teach:su prodigy:0 alchemy business teach:junior0 traitor:0
    business oreLease:1 travel review:1 afterReview:2 alchemy teach:lin alchemy tournament:0 alchemy drought:1
    travel branches:0 recruit beastGate:2 alchemy business winterTown:2 train crossroads:0 teach:junior1 train
    teach:junior0 council:0 break peakPass:1 business alchemy ruins:2 teach:junior1 travel ebb:1 teach:junior1
    branches:0 orchard:0` },
  { id: 'one-sect', sect: 'beast', seed: 32, year: 160,
    steps: `ledger:2 train sealFragment:2 train break train innerDemon:1 train review:1 afterReview:2 train tournament:0
    travel travel crossroads:1 break beasts:0 train ruins:0 train ebb:1 travel inheritance:1 travel travel break
    travel train train train soloEnd:0` },
  { id: 'last-cultivator', sect: 'pill', seed: 76, year: 500,
    steps: `ledger:2 train sealFragment:2 train break train market:0 train review:1 afterReview:1 train travel
    tournament:0 break thunderTrial:0 train crossroads:1 train ruins:0 travel ebb:1 travel inheritance:0 travel
    pillFire:0 break schism:1 train innerDemon:1 train centenary:0 train business alchemist:1 break business
    winterTown:2 repair legacy:0 train cataclysm:2 train beastGate:1 train ancestorVault:1 travel homecoming:0
    travel mistPass:2 travel travel compact:1 break travel severance:1` },
  { id: 'body-borrower', sect: 'beast', seed: 2, year: 7,
    steps: 'ledger:2 travel mistPass:0 travel ancestorVault:2' },
  { id: 'borrowed-banner', sect: 'sword', seed: 60, year: 11,
    steps: 'ledger:1 travel alliance:3 train repair travel review:0 afterReview:1 debtDay:1' },
  { id: 'wandering-disciples', sect: 'sword', seed: 57, year: 4,
    steps: 'ledger:0 travel mistPass:2 legacy:1' },
  { id: 'burnt-vow', sect: 'pill', seed: 121, year: 8,
    steps: 'ledger:1 teach:su mistPass:0 business travel oreLease:0 train winterTown:1 life:0' },
  { id: 'incense-after-death', sect: 'pill', seed: 37, year: 14,
    steps: `ledger:0 travel alliance:2 travel market:0 travel review:0 afterReview:1 train mistPass:0 train
    life:0` },
  { id: 'deep-retreat', sect: 'beast', seed: 95, year: 30,
    steps: `ledger:0 train manuscript:0 train break peakPass:0 train train review:0 afterReview:1 travel winterTown:2
    break tournament:0 business train legacy:2` },
  { id: 'last-immortal', sect: 'beast', seed: 98, year: 8,
    steps: 'ledger:1 alchemy swordsman:0 train train traitor:2 break legacy:2' },
  { id: 'debt-bound', sect: 'sword', seed: 96, year: 6,
    steps: 'ledger:2 train swordArray:0 train break thunderTrial:0 treasury:2' },
  { id: 'eternal-founder', sect: 'beast', seed: 41, year: 528,
    steps: `ledger:0 train beasts:0 train break peakPass:0 train oreLease:1 train review:0 afterReview:1 break
    alchemist:1 train tournament:0 train crossroads:1 train travel ruins:0 ebb:1 travel inheritance:0 break
    travel schism:0 repair travel centenary:0 train innerDemon:1 train train train beastGate:1 business business
    cataclysm:2 travel travel winterTown:2 break train ark:1 train homecoming:0 train business business
    drought:1 business repair compact:1 business business mistPass:1 business repair repair recruit
    teach:junior0 severance:0 teach:junior0 branches:1 nominate:junior0 retire` },
  { id: 'thunder-heir', sect: 'beast', seed: 113, year: 4,
    steps: 'ledger:0 train thunderTrial:0 teach:lin lanterns:1 nominate:lin retire' },
  { id: 'ancestral-inheritance', sect: 'beast', seed: 59, year: 4,
    steps: 'ledger:0 teach:su alliance:2 teach:su ancestorVault:1 teach:su nominate:su retire' },
  { id: 'century-lineage', sect: 'beast', seed: 17, year: 4,
    steps: 'ledger:0 teach:su council:0 teach:su teach:su teaching:0 nominate:su retire' },
  { id: 'shared-seal', sect: 'sword', seed: 3, year: 3,
    steps: 'ledger:0 teach:su teaching:1 teach:su nominate:su retire' },
  { id: 'first-sect', sect: 'beast', seed: 38, year: 80,
    steps: `ledger:2 train council:0 train break innerDemon:1 train peakPass:0 train review:0 afterReview:1 travel
    business tournament:0 break travel crossroads:1 travel ruins:0 travel ebb:1 travel inheritance:0 travel
    schism:0 settle` },
  { id: 'hidden-valley', sect: 'beast', seed: 38, year: 10,
    steps: 'ledger:0 travel receipt:1 travel travel review:2 settle' },
  { id: 'black-robe', sect: 'sword', seed: 69, year: 32,
    steps: `ledger:0 train traitor:0 train sealFragment:2 break train swordsman:0 train review:1 afterReview:1 travel
    train tournament:0 travel business crossroads:0 break swordOath:0 settle` },
  { id: 'red-cloud-exposed', sect: 'pill', seed: 49, year: 10,
    steps: 'ledger:0 travel traitor:0 travel travel review:2 settle' },
  { id: 'alliance-seat', sect: 'sword', seed: 75, year: 10,
    steps: 'ledger:0 train swordsman:0 train alliance:0 break travel train review:1 settle' },
  { id: 'sword-bastion', sect: 'sword', seed: 15, year: 14,
    steps: `ledger:0 alchemy teaching:0 alchemy swordsman:1 alchemy business train review:0 afterReview:2 business
    letter:0 settle` },
  { id: 'reborn-pill-hall', sect: 'pill', seed: 91, year: 7,
    steps: 'ledger:1 train prodigy:2 alchemy market:0 train linAfter:2 settle' },
  { id: 'beasts-bow', sect: 'beast', seed: 38, year: 6,
    steps: 'ledger:2 business alliance:2 travel teach:su whiteHair:0 settle' },
  { id: 'warding-the-vein', sect: 'sword', seed: 78, year: 5,
    steps: 'ledger:2 train mistPass:0 train council:0 settle' },
  { id: 'trade-sect', sect: 'pill', seed: 7, year: 7,
    steps: 'ledger:0 travel receipt:1 travel settle' },
  { id: 'long-lived-sect', sect: 'beast', seed: 38, year: 6,
    steps: 'ledger:2 train council:0 train break innerDemon:1 settle' },
  { id: 'green-peaks-reborn', sect: 'sword', seed: 39, year: 7,
    steps: 'ledger:0 travel council:0 travel settle' },
  { id: 'barely-nine', sect: 'pill', seed: 1, year: 7,
    steps: 'ledger:0 travel mistPass:0 travel settle' },
  { id: 'last-sect', sect: 'sword', seed: 57, year: 4,
    steps: 'ledger:0 travel mistPass:2 legacy:2' },
]

export function replayRoute(route, capture, restore = state => state) {
  let game = restore(newGame({ sect: route.sect, seed: route.seed }))
  function nextFeedback() {
    while (game.phase === 'feedback') game = restore(advance(game))
  }
  for (const step of route.steps.split(/\s+/)) {
    if (step !== 'settle' || !canSettle(game)) nextFeedback()
    const before = game
    const [verb, arg] = step.split(':')
    const event = getEvent(game)
    capture?.(game, step)
    if (verb === 'settle') game = settle(game)
    else if (verb === 'retire') game = retire(game)
    else if (verb === 'nominate') game = nominate(game, arg)
    else if (event) {
      assert.equal(verb, event.id, route.id + ' at year ' + game.year)
      game = choose(game, Number(arg))
    } else game = act(game, verb, arg)
    assert.notEqual(game, before, route.id + ' rejected ' + step + ' at year ' + game.year)
    game = restore(game)
  }
  nextFeedback()
  assert.equal(game.outcome?.endingId, route.id, 'Unexpected ending for ' + route.id)
  assert.equal(game.year, route.year, route.id + ' duration')
  return game
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.deepEqual(endingRoutes.map(r => r.id).sort(), endings.map(e => e.id).sort())
  const seen = new Set()
  for (const route of endingRoutes) {
    replayRoute(route, game => {
      if (game.eventId) seen.add(game.eventId)
    })
  }
  assert.deepEqual([...seen].filter(id => story[id]).sort(), Object.keys(story).sort())
  console.log('Verified ' + endingRoutes.length + ' endings across ' + seen.size + ' events')
}
