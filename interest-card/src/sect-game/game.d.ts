export type Stat = 'life' | 'legacy' | 'treasury' | 'power' | 'fame' | 'morale'
type ChangeKey = Stat | 'cultivation'
export type Changes = Partial<Record<ChangeKey, number>>
export type Phase = 'event' | 'crisis' | 'manage' | 'feedback' | 'ended'

export interface Decision {
  year: number
  title: string
  label: string
}

export interface Outcome {
  endingId: string
  reason: string
  age: number
  legacy: number
  total?: number
  details?: { label: string; years: number }[]
}

export interface Person {
  id: string
  name: string
  role: string
  root: string
  trait: string
  bio: string
  stage: string
  portrait: string
  status: string
  succession: string
  remaining: number | null
  history: { year: number; text: string }[]
  age: number
  expires: number
  present: boolean
  alive: boolean
  progress: number
  eligible: boolean
  reason: string
}

export interface GameState extends Record<Stat, number> {
  version?: number
  runId?: string
  sect: string
  phase: Phase
  crisis?: Stat | null
  year: number
  realm: number
  actions: number
  turn?: number
  cultivation: number
  heir: string | null
  heirValid?: boolean
  people?: Record<string, Pick<Person, 'name' | 'present' | 'alive'>>
  disciples?: number
  rosterVersion?: number
  retired?: boolean
  flags: Record<string, boolean | string | number>
  debtDue?: number | null
  log: Decision[]
  pending?: { label: string; remaining: number; paid: number } | null
  outcome: Outcome | null
  finishReason?: string | null
  feedback: {
    title: string
    text: string
    changes: Changes
    years: number
    realm?: string
    heir?: string
    personId?: string | null
    milestone?: boolean
  } | null
}

export interface Option {
  effect?: { end?: string | boolean }
  label: string
  text?: string
  change?: Changes
  failureChange?: Changes
  disabled?: boolean | string
  warning?: string
  years?: number
}

export interface Action extends Option {
  id: string
  group: string
  years: number
  risky?: Action
}

export interface Event {
  id: string
  title: string
  text: string
  years?: number
  options: Option[]
}

export const stats: Record<Stat, string>
export const realms: string[]
export const heirs: Record<string, string>
export const outcomeReasons: Record<string, string>
export const startAge: number
export function newGame(options?: { sect?: string; seed?: number }): GameState
export function getEvent(state: GameState): Event | null
export function getActions(state: GameState): Action[]
export function getPeople(state: GameState): Person[]
export function getProgress(state: GameState): { nextYear: number; nextTitle: string; required: number }
export function act(state: GameState, actionId: string, targetId?: string): GameState
export function nominate(state: GameState, personId: string): GameState
export function retire(state: GameState): GameState
export function choose(state: GameState, index: number): GameState
export function advance(state: GameState): GameState
export function settle(state: GameState): GameState
export function canSettle(state: GameState): boolean
export function formatChanges(changes?: Changes): { key: ChangeKey; label: string; value: number; unit: string }[]
export function masterPortrait(state: GameState): string
export function faceOf(state: Partial<GameState>, id?: string | null): string
export function sceneFace(state: GameState, event: Event): string
export function getRoster(state: GameState): { active: Person[]; past: Person[] }
export function getLesson(state: GameState, person: Person): Action | null
export function sprite(
  kind: string,
): { source: 'young' | 'elder' | 'master'; size: string; position: string } | null
