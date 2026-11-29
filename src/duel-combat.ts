import { isDefense } from './duel-rules'
import type { Duel, Meta } from './types'

export function performAttack(
  duel: Duel,
  selectedField: number,
  action: 'attack' | 'direct',
  targetIndex: number,
  meta: Meta,
): boolean {
  const unit = duel.field[selectedField]
  if (duel.turn === 1 || !unit || unit.attacked || isDefense(unit)) return false
  const atk = unit.card.atk + meta.upgrades.power * 100
  unit.attacked = true
  if (action === 'direct' && duel.enemy.length === 0) {
    duel.enemyLP -= atk
    duel.log = `${unit.card.name} verursacht ${atk} direkten Schaden!`
  } else if (action === 'attack') {
    const enemy = duel.enemy[targetIndex]
    if (!enemy) return false
    const wasHidden = enemy.faceDown
    enemy.faceDown = false
    const defense = isDefense(enemy),
      diff = atk - (defense ? enemy.card.def : enemy.card.atk)
    if (defense) {
      if (diff > 0) duel.enemy.splice(targetIndex, 1)
      else if (diff < 0) duel.playerLP += diff
      duel.log = `${wasHidden ? 'Aufgedeckt: ' : ''}${enemy.card.name} verteidigt mit ${enemy.card.def} DEF. ${diff > 0 ? 'Das Monster wird zerstört.' : diff < 0 ? `Du verlierst ${-diff} LP.` : 'Kein Monster wird zerstört.'}`
    } else {
      if (diff >= 0) {
        duel.enemyLP -= diff
        duel.enemy.splice(targetIndex, 1)
      }
      if (diff <= 0) {
        duel.playerLP += diff
        duel.field.splice(selectedField, 1)
      }
      duel.log = `${unit.card.name} kämpft gegen ${enemy.card.name}. ${Math.abs(diff)} Schaden!`
    }
  }
  return true
}
