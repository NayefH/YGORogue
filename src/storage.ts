import { cards } from './cards'
import type { Card, Meta, Run } from './types'

const CURRENT_CARD_VERSION = 2

export const key = 'duel-chronicles-meta-v1'
export const slotKey = (slot: number) => `duel-chronicles-slot-${slot}`
export const defaultMeta = (): Meta => ({
  shards: 0,
  wins: 0,
  runs: 0,
  upgrades: { life: 0, gold: 0, power: 0 },
})
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || '') as T
  } catch {
    return fallback
  }
}
const legacyIds: Record<number, number> = {
  70781052: 91152256,
  24094653: 40737112,
  44519536: 3643300,
  40640057: 70781052,
  53129443: 38033121,
  70095154: 12580477,
  12580477: 53129443,
  5318639: 40640057,
  25551951: 28279543,
  43040603: 6368038,
  19613556: 97590747,
  77411244: 15025844,
  73915051: 13039848,
  36468556: 41392891,
  4031928: 23771716,
  33396948: 14898066,
  19159413: 50930991,
  57116033: 93013676,
}
export function migrateRun(saved: Run): Run {
  const legacy = saved.cardVersion !== CURRENT_CARD_VERSION
  const fix = (c: Card): Card =>
    cards.find((x) => x.id === (legacy ? (legacyIds[c.id] ?? c.id) : c.id)) ?? c
  saved.deck = saved.deck.map(fix)
  if (saved.draftOffers) saved.draftOffers = saved.draftOffers.map(fix)
  if (saved.offers) saved.offers = saved.offers.map(fix)
  if (saved.duel) {
    const d = saved.duel
    d.hand = d.hand.map(fix)
    d.deck = d.deck.map(fix)
    d.enemyDeck = d.enemyDeck.map(fix)
    if (d.enemyHand) d.enemyHand = d.enemyHand.map(fix)
    if (d.setCards) d.setCards.forEach((x) => (x.card = fix(x.card)))
    d.field.forEach((u) => (u.card = fix(u.card)))
    d.enemy.forEach((u) => (u.card = fix(u.card)))
  }
  if (saved.world?.stock) saved.world.stock = saved.world.stock.map(fix)
  if (saved.world?.shops)
    for (const key of Object.keys(saved.world.shops))
      saved.world.shops[key] = saved.world.shops[key].map(fix)
  saved.cardVersion = CURRENT_CARD_VERSION
  return saved
}

export function saveGame(meta: Meta, run: Run | null): void {
  localStorage.setItem(key, JSON.stringify(meta))
  if (run) {
    run.cardVersion = CURRENT_CARD_VERSION
    localStorage.setItem(slotKey(run.slot), JSON.stringify(run))
  }
}
