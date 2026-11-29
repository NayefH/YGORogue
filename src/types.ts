export type Card = {
  id: number
  name: string
  atk: number
  def: number
  level: number
  type: 'monster' | 'spell' | 'trap'
  effect?: string
  catalogOnly?: boolean
  desc: string
}
export type Unit = {
  card: Card
  attacked: boolean
  position?: 'attack' | 'defense'
  faceDown?: boolean
  changedTurn?: number
}
export type SetCard = { card: Card; setTurn: number }
export type Duel = {
  playerLP: number
  enemyLP: number
  enemyMaxLP?: number
  hand: Card[]
  deck: Card[]
  enemyDeck: Card[]
  enemyHand?: Card[]
  field: Unit[]
  enemy: Unit[]
  summoned: boolean
  turn: number
  log: string
  selected: number | null
  setCards?: SetCard[]
}
export type Run = {
  cardVersion?: number
  slot: number
  stage: number
  gold: number
  starChips?: number
  deck: Card[]
  hp: number
  screen: 'draft' | 'map' | 'duel' | 'reward' | 'shop' | 'rest' | 'end' | 'cutscene'
  draftOffers?: Card[]
  duel?: Duel
  offers?: Card[]
  soldOffers?: number[]
  won?: boolean
  world?: WorldState
  worldShop?: boolean
  cutscene?: CutsceneState
  sideDuel?: string
  sideRepeat?: boolean
  rewardKind?: 'side' | 'tournament'
}
export type CutsceneState = {
  kind: 'before' | 'victory' | 'defeat'
  index: number
  next: 'duel' | 'reward' | 'end'
}
export type Line = { speaker: 'rival' | 'player' | 'narrator'; text: string }
export type WorldState = {
  x: number
  y: number
  facing: 'up' | 'down' | 'left' | 'right'
  claimed: number[]
  stock: Card[]
  stockStage: number
  region: number
  visited: number[]
  claims: string[]
  sideWins: string[]
  shops: Record<string, Card[]>
  soldByShop?: Record<string, number[]>
  healed?: string[]
  worldVersion: number
  encounterSteps?: number
}
export type Meta = {
  shards: number
  wins: number
  runs: number
  upgrades: { life: number; gold: number; power: number }
}
