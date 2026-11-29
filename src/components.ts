import type { Card } from './types'

const image = (id: number) => `https://images.ygoprodeck.com/images/cards/${id}.jpg`
export const btn = (action: string, label: string, cls = '', disabled = false) =>
  `<button class="${cls}" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`
export const cardImage = (c: Card) =>
  `<img data-card-id="${c.id}" data-image-kind="art" src="/cards/${c.id}.jpg" alt="" loading="lazy" onerror="if(!this.dataset.fallback){this.dataset.fallback='1';this.src='${image(c.id)}'}else{this.hidden=true}">`
export const fullCardImage = (c: Card) =>
  `<img class="full-card-image" data-card-id="${c.id}" data-image-kind="full" src="/cards/${c.id}.jpg" alt="" loading="lazy" onerror="if(!this.dataset.fallback){this.dataset.fallback='1';this.src='${image(c.id)}'}else{this.hidden=true}">`
export function card(c: Card, action = '', extra = '', boost = 0) {
  const toggle = action.startsWith('hand:') || action.startsWith('selectfield:')
  const label =
    c.type === 'monster'
      ? `${c.name}, Stufe ${c.level}, ${c.atk + boost} ATK, ${c.def} DEF. ${c.desc}`
      : `${c.name}, ${c.type === 'trap' ? 'Falle' : 'Zauber'}. ${c.desc}`
  return /* HTML */ `<button
    class="game-card ${c.type} ${extra}"
    ${action ? `data-action="${action}"` : 'tabindex="-1" aria-disabled="true"'}
    ${toggle ? `aria-pressed="${extra.includes('chosen')}"` : ''}
    aria-label="${label}"
    title="${c.desc}"
  >
    <div class="card-art">
      <span class="art-fallback" aria-hidden="true"></span>${fullCardImage(c)}
    </div>
    <div class="card-info">
      <strong>${c.name}</strong
      ><span
        >${c.type === 'monster' ? `ATK <b>${c.atk + boost}</b> <i>/</i> DEF ${c.def}` : c.desc}</span
      >
    </div>
  </button>`
}
