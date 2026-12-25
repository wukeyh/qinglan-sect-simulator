export type Stat = 'life' | 'legacy' | 'treasury' | 'power' | 'fame' | 'morale'
export type Changes = Partial<Record<Stat, number>>
export type Heir = 'su' | 'gu' | 'lin'
export type Phase = 'event' | 'crisis' | 'feedback' | 'ended'
export type Reason = Stat | 'review' | 'voluntary'

export interface Decision {
  year: number
  title: string
  label: string
}

export interface Outcome {
  endingId: string
  reason: Reason
  age: number
  legacy: number
}

export interface GameState extends Record<Stat, number> {
  phase: Phase
  year: number
  realm: number
  heir: Heir | null
  log: Decision[]
  outcome: Outcome | null
  feedback: {
    title: string
    text: string
    changes: Changes
    realm: string
    heir: string
  } | null
}

export interface Event {
  title: string
  text: string
  options: {
    label: string
    text?: string
    change?: Changes
    disabled: boolean
  }[]
}

export const stats: Record<Stat, string>
export const realms: string[]
export const heirs: Record<Heir, string>
export const outcomeReasons: Record<Reason, string>

export function newGame(options?: { sect?: string; first?: boolean; relic?: string | null; seed?: number }): GameState
export function getEvent(state: GameState): Event | null
export function choose(state: GameState, index: number): GameState
export function advance(state: GameState): GameState
export function settle(state: GameState): GameState
export function canSettle(state: GameState): boolean
export function formatChanges(changes?: Changes): { key: Stat; label: string; value: number; unit: string }[]
