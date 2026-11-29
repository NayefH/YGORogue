import { btn } from './components'
import { read, slotKey } from './storage'
import type { Meta, Run } from './types'

export function shell(
  content: string,
  meta: Meta,
  musicEnabled: boolean,
  soundEnabled: boolean,
  seriesOpen: boolean,
  run: Run | null,
) {
  return /* HTML */ `<div class="app-shell">
    <header class="topbar">
      <a class="brand" href="#" data-action="home" aria-label="Duel Chronicles – Hauptmenü"
        ><span>DUEL <b>CHRONICLES</b></span></a
      >
      <div class="top-right">
        <span class="shards"><b>${meta.shards}</b> <small>SEELEN</small></span
        ><button
          class="sound-toggle ghost small"
          data-action="music"
          aria-label="${musicEnabled ? 'Musik ausschalten' : 'Musik einschalten'}"
          aria-pressed="${musicEnabled}"
        >
          MUSIK ${musicEnabled ? 'AN' : 'AUS'}</button
        ><button
          class="sound-toggle ghost small"
          data-action="sound"
          aria-label="${soundEnabled ? 'Effekte ausschalten' : 'Effekte einschalten'}"
          aria-pressed="${soundEnabled}"
        >
          EFFEKTE ${soundEnabled ? 'AN' : 'AUS'}</button
        >${btn('seriesmusic', seriesOpen ? 'PLAYER SCHLIESSEN' : 'SERIENMUSIK', 'ghost small')}${run ? btn('catalog', 'KARTENARCHIV', 'ghost small') + btn('savehome', 'MENÜ', 'ghost small') : ''}
      </div>
    </header>
    ${content}
    <footer>
      Inoffizielles Fanprojekt · Kartenbilder: YGOPRODeck · Yu-Gi-Oh! gehört den jeweiligen
      Rechteinhabern.
    </footer>
    ${seriesOpen ? `<aside class="series-player" aria-label="Serienmusik"><div><strong>Duel Madness</strong><button data-action="seriesmusic" aria-label="Serienmusik schließen">SCHLIESSEN</button></div><iframe width="320" height="180" src="https://www.youtube-nocookie.com/embed/yjy3wGmHUnY" title="Yu-Gi-Oh! Music to Duel By - Duel Madness" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe><small>Official Yu-Gi-Oh! / YouTube</small></aside>` : ''}
  </div>`
}
export function home(meta: Meta) {
  return /* HTML */ `<main class="home-main">
    <section class="hero">
      <div class="hero-content">
        <span class="home-label">DAS TURNIER BEGINNT</span>
        <h1>Dein nächstes<br /><em>Duell.</em></h1>
        <p>Fünf Gegner. Ein Deck. Dein Weg zum Titel.</p>
        <div class="hero-actions">
          ${btn('slots', 'SPIELEN <span>→</span>', 'primary')}${btn('meta', 'SEELENKAMMER', 'secondary')}${btn('catalog', 'KARTENARCHIV', 'secondary')}
        </div>
        <div class="home-record">
          <span>TURNIERSIEGE</span><b>${String(meta.wins).padStart(2, '0')}</b>
        </div>
      </div>
      <div class="home-visual">
        <div class="home-portrait home-joey">
          <img src="/home/joey-wheeler.png" alt="Joey Wheeler" />
        </div>
        <div class="home-portrait home-kaiba">
          <img src="/home/seto-kaiba.png" alt="Seto Kaiba" />
        </div>
        <div class="home-portrait home-yugi"><img src="/home/yami-yugi.png" alt="Yami Yugi" /></div>
      </div>
    </section>
  </main>`
}
export function slots() {
  return /* HTML */ `<main class="page narrow">
    <div class="page-heading">
      <div>
        <h1>Spielstand wählen</h1>
        <p>Dein Seelenfortschritt gilt für alle Spielstände.</p>
      </div>
      ${btn('home', '← ZURÜCK', 'ghost')}
    </div>
    <div class="slots">
      ${[0, 1, 2]
        .map((i) => {
          const s = read<Run | null>(slotKey(i), null)
          return /* HTML */ `<div class="slot">
            <span class="slot-number">0${i + 1}</span>
            <div>
              <h3>
                ${s ? `Runde ${Math.min(s.stage + 1, 5)} · ${s.gold} Münzen` : 'Leerer Spielstand'}
              </h3>
              <p>
                ${s ? `${s.deck.length} Karten · ${s.screen === 'end' ? 'Lauf beendet' : 'Gespeichert'}` : 'Bereit für einen neuen Lauf'}
              </p>
            </div>
            <div class="slot-actions">
              ${btn(`slot:${i}`, s && s.screen !== 'end' ? 'FORTSETZEN →' : 'STARTEN →', 'primary small')}${s ? btn(`delete:${i}`, 'LÖSCHEN', 'text-btn') : ''}
            </div>
          </div>`
        })
        .join('')}
    </div>
  </main>`
}
export function metaPage(meta: Meta) {
  const upgrades = [
    ['life', 'Lebensenergie', 'Starte jeden Lauf mit 500 zusätzlichen LP.'],
    ['gold', 'Goldsucher', 'Starte jeden Lauf mit 30 zusätzlichen Münzen.'],
    ['power', 'Kampfinstinkt', 'Deine Monster erhalten dauerhaft 100 ATK.'],
  ] as const
  return /* HTML */ `<main class="page narrow">
    <div class="page-heading">
      <div>
        <h1>Seelenkammer</h1>
        <p>Dauerhafte Verbesserungen für alle Spielstände.</p>
      </div>
      ${btn('home', '← ZURÜCK', 'ghost')}
    </div>
    <div class="meta-balance"><strong>${meta.shards}</strong> SEELEN VERFÜGBAR</div>
    <div class="upgrade-list">
      ${upgrades
        .map(([id, name, desc]) => {
          const lv = meta.upgrades[id],
            cost = (lv + 1) * 3
          return /* HTML */ `<div class="upgrade">
            <div class="upgrade-icon">${id === 'life' ? '♡' : id === 'gold' ? '◈' : '⚔'}</div>
            <div>
              <span class="section-kicker">STUFE ${lv} / 3</span>
              <h3>${name}</h3>
              <p>${desc}</p>
            </div>
            ${btn(`upgrade:${id}`, lv >= 3 ? 'MAXIMUM' : `${cost} SEELEN`, 'secondary small', lv >= 3 || meta.shards < cost)}
          </div>`
        })
        .join('')}
    </div>
    <p class="hint">Du erhältst 2 Seelen pro Sieg und 3 weitere für einen Turniersieg.</p>
  </main>`
}
