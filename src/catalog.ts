import { cards } from './cards'
import { btn, fullCardImage } from './components'
import './catalog.css'

export function catalog(): string {
  const entries = [...cards].sort((a, b) => a.name.localeCompare(b.name, 'de'))
  return /* HTML */ `<main class="catalog-page">
    <div class="catalog-heading">
      <div>
        <span class="section-kicker">KARTENARCHIV</span>
        <h1>Alle Karten</h1>
        <p>
          Der Kartenbestand umfasst TCG-Veröffentlichungen bis Ende 2002 und weitere Spielkarten.
          Nicht spielbare Karten sind gekennzeichnet.
        </p>
      </div>
      ${btn('catalog-back', '← ZURÜCK', 'ghost small')}
    </div>
    <div class="catalog-filters">
      <label
        >Suche
        <input
          type="search"
          id="catalog-search"
          placeholder="Name oder Karten-ID"
          autocomplete="off"
      /></label>
      <label
        >Kartentyp
        <select id="catalog-type">
          <option value="all">Alle Typen</option>
          <option value="monster">Monster</option>
          <option value="spell">Zauber</option>
          <option value="trap">Fallen</option>
        </select></label
      >
      <p id="catalog-count" role="status" aria-live="polite">${entries.length} Karten</p>
    </div>
    <div class="catalog-grid">
      ${entries
        .map(
          (
            c,
          ) => `<article class="catalog-entry" data-catalog-name="${c.name.toLocaleLowerCase('de')} ${c.id}" data-catalog-type="${c.type}">
        <div class="catalog-art"><span class="art-fallback" aria-hidden="true"></span>${fullCardImage(c)}</div>
        <div class="catalog-copy"><span class="catalog-type">${c.type === 'monster' ? `MONSTER · STUFE ${c.level}` : c.type === 'spell' ? 'ZAUBER' : 'FALLE'}</span>
        <h2>${c.name}</h2>${c.catalogOnly ? '<p class="catalog-unavailable">Nur im Archiv · noch nicht spielbar</p>' : ''}${c.type === 'monster' ? `<p class="catalog-stats">ATK ${c.atk} <span>·</span> DEF ${c.def}</p>` : ''}<p>${c.desc}</p></div>
      </article>`,
        )
        .join('')}
    </div>
    <p class="catalog-empty" hidden>Keine Karten gefunden. Versuche einen anderen Suchbegriff.</p>
  </main>`
}

export function filterCatalog(root: ParentNode): void {
  const search = root.querySelector<HTMLInputElement>('#catalog-search')
  const type = root.querySelector<HTMLSelectElement>('#catalog-type')
  if (!search || !type) return
  const query = search.value.trim().toLocaleLowerCase('de')
  const entries = Array.from(root.querySelectorAll<HTMLElement>('.catalog-entry'))
  let count = 0
  for (const entry of entries) {
    const visible =
      (entry.dataset.catalogName ?? '').includes(query) &&
      (type.value === 'all' || entry.dataset.catalogType === type.value)
    entry.hidden = !visible
    if (visible) count++
  }
  root.querySelector<HTMLElement>('#catalog-count')!.textContent =
    `${count} ${count === 1 ? 'Karte' : 'Karten'}`
  root.querySelector<HTMLElement>('.catalog-empty')!.hidden = count > 0
}
