import type { Card, Duel, Meta, Unit } from './types'

export function playRestriction(d: Duel, c: Card, meta: Meta): string | null {
  if (c.type === 'monster') {
    if (d.summoned) return 'Beschwörung in diesem Zug bereits genutzt.'
    if (c.level >= 5 && !d.field.length) return 'Benötigt ein eigenes Monster als Tribut.'
    if (c.level < 5 && d.field.length >= 3) return 'Alle Monsterzonen sind belegt.'
  } else {
    if (c.effect === 'heal' && d.playerLP >= 4000 + meta.upgrades.life * 500)
      return 'Deine Life Points sind bereits voll.'
    if ((c.effect === 'wipe' || c.effect === 'destroy') && !d.enemy.length)
      return 'Kein gegnerisches Monster auf dem Spielfeld.'
    if (c.effect === 'draw' && d.deck.length < 2) return 'Benötigt mindestens zwei Karten im Deck.'
  }
  return null
}
export const isDefense = (u: Unit) => u.position === 'defense'

export function activateEffect(d: Duel, c: Card, meta: Meta) {
  if (c.effect === 'heal') d.playerLP = Math.min(4000 + meta.upgrades.life * 500, d.playerLP + 1000)
  if (c.effect === 'draw') d.hand.push(...d.deck.splice(0, 2))
  if (c.effect === 'wipe') d.enemy = []
  if (c.effect === 'destroy' && d.enemy.length) {
    const strongest = d.enemy.reduce((a, b) => (a.card.atk > b.card.atk ? a : b))
    d.enemy.splice(d.enemy.indexOf(strongest), 1)
  }
  d.log = `${c.name} wurde aktiviert. ${c.desc}`
}
