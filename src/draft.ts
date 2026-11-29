import { shuffle, yugiAutoDeck, yugiDraftPools } from './cards'
import { btn, card } from './components'
import type { Card, Run } from './types'

export const DRAFT_SIZE = 15

function poolFor(index: number): Card[] {
  return index < 10 ? yugiDraftPools.low : index < 12 ? yugiDraftPools.high : yugiDraftPools.support
}
function hasRoom(deck: Card[], candidate: Card): boolean {
  return deck.filter((c) => c.id === candidate.id).length < 2
}

export function makeDraftOffers(deck: Card[]): Card[] {
  if (deck.length >= DRAFT_SIZE) return []
  return shuffle(poolFor(deck.length).filter((c) => hasRoom(deck, c))).slice(0, 3)
}

export function finishDraftAutomatically(deck: Card[]): Card[] {
  const result = [...deck]
  while (result.length < DRAFT_SIZE) {
    const pool = poolFor(result.length)
    const available = [...yugiAutoDeck, ...pool].filter(
      (c) => pool.some((option) => option.id === c.id) && hasRoom(result, c),
    )
    const candidate =
      available.find((c) => !result.some((chosen) => chosen.id === c.id)) ?? available[0]
    if (!candidate)
      throw new Error('Nicht genügend Karten für die automatische Deckzusammenstellung.')
    result.push(candidate)
  }
  return result
}

export function draftView(run: Run): string {
  const count = run.deck.length
  const phase =
    count < 10 ? 'Monster ohne Tribut' : count < 12 ? 'Tributmonster' : 'Zauber und Fallen'
  return /* HTML */ `<main class="draft-page">
    <header class="draft-heading">
      <div>
        <span class="section-kicker">DEIN YUGI-DECK</span>
        <h1>Stelle dein Deck zusammen</h1>
        <p>
          Wähle bei jeder Runde eine von drei Karten aus Yugis Deck. Dein Fortschritt wird
          gespeichert.
        </p>
      </div>
      <div class="draft-progress">
        <strong>${count} / ${DRAFT_SIZE}</strong><span>KARTEN GEWÄHLT</span>
      </div>
    </header>
    <div class="draft-phase">
      <span class="section-kicker">WAHL ${count + 1} / ${DRAFT_SIZE}</span>
      <h2>${phase}</h2>
      <p>Wähle eine Karte. Jede Karte kann höchstens zweimal im Startdeck sein.</p>
    </div>
    <div class="draft-options" aria-label="Drei Kartenvorschläge">
      ${(run.draftOffers ?? []).map((c, i) => `<div class="draft-option">${card(c, '', 'draft-card')}<p>${c.desc}</p>${btn(`draft-pick:${i}`, 'KARTE WÄHLEN', 'primary draft-pick')}</div>`).join('')}
    </div>
    <div class="draft-actions">
      ${btn('draft-auto', 'DECK AUTOMATISCH VERVOLLSTÄNDIGEN', 'secondary')}
      <p>Deine bisherigen Entscheidungen bleiben erhalten.</p>
    </div>
    <section class="draft-summary" aria-label="Bereits gewählte Karten">
      <h2>Dein Deck <small>${count} / ${DRAFT_SIZE}</small></h2>
      <p>
        ${run.deck.length ? run.deck.map((c) => c.name).join(' · ') : 'Noch keine Karten gewählt.'}
      </p>
    </section>
  </main>`
}
