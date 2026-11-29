import { activateEffect, playRestriction } from './duel-rules'
import type { Duel, Meta } from './types'

function offerWeakestAsTribute(duel: Duel): void {
  const weakest = duel.field.reduce((first, second) =>
    first.card.atk <= second.card.atk ? first : second,
  )
  duel.field.splice(duel.field.indexOf(weakest), 1)
}

export function setSelectedCard(duel: Duel, meta: Meta): boolean {
  const selectedIndex = duel.selected
  if (selectedIndex === null) return false
  const selectedCard = duel.hand[selectedIndex]
  if (!selectedCard) return false
  if (selectedCard.type === 'monster') {
    if (playRestriction(duel, selectedCard, meta)) return false
    if (selectedCard.level >= 5) {
      offerWeakestAsTribute(duel)
    }
    duel.field.push({
      card: selectedCard,
      attacked: false,
      position: 'defense',
      faceDown: true,
      changedTurn: duel.turn,
    })
    duel.summoned = true
    duel.log = 'Ein Monster wurde verdeckt in Verteidigung gesetzt.'
  } else {
    const set = (duel.setCards ??= [])
    if (set.length >= 3) return false
    set.push({ card: selectedCard, setTurn: duel.turn })
    duel.log =
      'Eine Karte wurde verdeckt gesetzt. Sie kann ab deinem nächsten Zug aktiviert werden.'
  }
  duel.hand.splice(selectedIndex, 1)
  duel.selected = null
  return true
}

export function activateSetCard(
  duel: Duel,
  meta: Meta,
  index: number,
  message: (text: string) => void,
): boolean {
  const entry = duel.setCards?.[index]
  if (!entry || entry.setTurn === duel.turn) return false
  const restriction = playRestriction(duel, entry.card, meta)
  if (restriction) {
    message(restriction)
    return false
  }
  activateEffect(duel, entry.card, meta)
  duel.setCards!.splice(index, 1)
  return true
}

export function playSelectedCard(duel: Duel, meta: Meta, message: (text: string) => void): boolean {
  const selectedIndex = duel.selected
  if (selectedIndex === null) return false
  const selectedCard = duel.hand[selectedIndex]
  if (selectedCard.type === 'monster') {
    if (duel.summoned) {
      message('Du hast in diesem Zug bereits ein Monster beschworen.')
      return false
    }
    if (selectedCard.level >= 5 && !duel.field.length) {
      message('Dieses Monster benötigt ein eigenes Monster als Tribut.')
      return false
    }
    if (duel.field.length >= 3 && selectedCard.level < 5) {
      message('Deine Monsterzonen sind voll.')
      return false
    }
    if (selectedCard.level >= 5) {
      offerWeakestAsTribute(duel)
    }
    duel.field.push({
      card: selectedCard,
      attacked: false,
      position: 'attack',
      changedTurn: duel.turn,
    })
    duel.summoned = true
    duel.log =
      duel.turn === 1
        ? `${selectedCard.name} wurde beschworen. Angriffe sind ab deinem nächsten Zug möglich.`
        : `${selectedCard.name} wurde beschworen! Wähle es zum Angreifen.`
  } else {
    const restriction = playRestriction(duel, selectedCard, meta)
    if (restriction) {
      message(restriction)
      return false
    }
    activateEffect(duel, selectedCard, meta)
  }
  duel.hand.splice(selectedIndex, 1)
  duel.selected = null
  return true
}
