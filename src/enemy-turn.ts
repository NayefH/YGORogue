import { isDefense } from './duel-rules'
import type { Duel } from './types'

export function resolveEnemyTurn(d: Duel, powerBonus: number): 'win' | 'loss' | 'continue' {
  const drawn = d.enemyDeck.shift()
  if (!drawn) {
    d.enemyLP = 0
    return 'win'
  }
  const hand = (d.enemyHand ??= [])
  hand.push(drawn)
  const low = hand
    .filter((c) => c.type === 'monster' && c.level < 5)
    .sort((a, b) => b.atk - a.atk)[0]
  const high = hand
    .filter((c) => c.type === 'monster' && c.level >= 5)
    .sort((a, b) => b.atk - a.atk)[0]
  const weakest = d.enemy.length
    ? d.enemy.reduce((a, b) => (a.card.atk <= b.card.atk ? a : b))
    : null
  // A tribute must improve the field; otherwise use an available empty zone.
  const tribute =
    high &&
    weakest &&
    high.atk >= weakest.card.atk + 400 &&
    (!low || d.enemy.length === 3 || high.atk >= low.atk + 600)
      ? high
      : null
  const summoned = tribute ?? (d.enemy.length < 3 ? low : null)
  const events: string[] = []
  if (summoned) {
    if (tribute && weakest) {
      d.enemy.splice(d.enemy.indexOf(weakest), 1)
      events.push(`${weakest.card.name} wird als Tribut angeboten.`)
    }
    hand.splice(hand.indexOf(summoned), 1)
    const defend = summoned.def > summoned.atk && d.field.some((u) => u.card.atk > summoned.atk)
    d.enemy.push({
      card: summoned,
      attacked: false,
      position: defend ? 'defense' : 'attack',
      faceDown: defend,
      changedTurn: d.turn,
    })
    events.push(
      defend ? 'Der Gegner setzt ein Monster verdeckt.' : `Der Gegner beschwört ${summoned.name}.`,
    )
  } else events.push('Der Gegner beschwört kein Monster.')
  let attacks = 0
  for (const unit of [...d.enemy]) {
    if (
      isDefense(unit) &&
      unit.changedTurn !== d.turn &&
      (!d.field.length ||
        d.field.some(
          (target) =>
            !target.faceDown && !isDefense(target) && unit.card.atk > target.card.atk + powerBonus,
        ))
    ) {
      unit.position = 'attack'
      unit.faceDown = false
      events.push(`${unit.card.name} wechselt in Angriffsposition.`)
    }
    if (isDefense(unit)) continue
    if (!d.field.length) {
      attacks++
      d.playerLP -= unit.card.atk
      events.push(`${unit.card.name} greift direkt an: −${unit.card.atk} LP.`)
      d.log = events.join(' ')
      if (d.enemyLP <= 0) return 'win'
      if (d.playerLP <= 0) return 'loss'
      continue
    }
    const target = d.field.reduce((a, b) =>
        (a.faceDown ? 0 : isDefense(a) ? a.card.def : a.card.atk) <=
        (b.faceDown ? 0 : isDefense(b) ? b.card.def : b.card.atk)
          ? a
          : b,
      ),
      attack = unit.card.atk,
      defending = isDefense(target),
      defense = defending ? target.card.def : target.card.atk + powerBonus
    if (target.faceDown || attack >= defense) {
      attacks++
      target.faceDown = false
      const diff = attack - defense
      if (defending) {
        if (diff > 0) {
          d.field.splice(d.field.indexOf(target), 1)
          events.push(`${unit.card.name} zerstört ${target.card.name} in Verteidigung.`)
        } else if (diff < 0) {
          d.enemyLP += diff
          events.push(`${target.card.name} verteidigt. Der Gegner verliert ${-diff} LP.`)
        } else events.push(`${target.card.name} verteidigt erfolgreich.`)
      } else {
        d.playerLP -= diff
        d.field.splice(d.field.indexOf(target), 1)
        if (diff === 0) {
          d.enemy.splice(d.enemy.indexOf(unit), 1)
          events.push(`${unit.card.name} und ${target.card.name} zerstören sich gegenseitig.`)
        } else events.push(`${unit.card.name} besiegt ${target.card.name}: −${diff} LP.`)
      }
      d.log = events.join(' ')
      if (d.enemyLP <= 0) return 'win'
      if (d.playerLP <= 0) return 'loss'
    }
  }
  if (!attacks) events.push('Der Gegner greift nicht an.')
  d.turn++
  d.summoned = false
  d.field.forEach((x) => (x.attacked = false))
  if (!d.deck.length) {
    d.playerLP = 0
    return 'loss'
  }
  const drawnCard = d.deck.shift()!
  d.hand.push(drawnCard)
  events.push(`Du ziehst ${drawnCard.name}.`)
  d.log = events.join(' ')
  return 'continue'
}
