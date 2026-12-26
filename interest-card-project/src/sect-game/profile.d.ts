import type { GameState, Outcome } from './game.js'

export interface Storage {
  get(key: string): string | object | null
  set(key: string, value: string): void
}

// Migrated journals may only contain the outcome and three decisions.
export type RecordEntry = Partial<GameState> & {
  outcome: Outcome
  count?: number
  latest?: Pick<GameState, 'runId' | 'year' | 'realm' | 'sect'> & { outcome: Outcome }
}

export interface Profile {
  version: 2
  run: GameState | null
  records: Record<string, RecordEntry>
  completed: number
  best: { years: number; realm: number; legacy: number }
  feedEntry: string
}

export function readProfile(storage: Storage): Profile
export function commitProfile(profile: Profile, run: GameState, feedEntry?: string): Profile
export function saveProfile(storage: Storage, profile: Profile): boolean
export function storageWarning(profile: Profile): string
export function persistProfile(storage: Storage, profile: Profile): { profile: Profile; warning: string }
