import { byId } from './cards'
import { btn, card, cardImage, fullCardImage } from './components'
import { isDefense, playRestriction } from './duel-rules'
import { portraits, rivals } from './story'
import type { Duel, Meta, Run, Unit } from './types'
import { worldNpcs } from './world'

export function duelView(run: Run | null, meta: Meta, selectedField: number | null): string {
  function faceDownCard(action: string, extra = '', label = 'Verdecktes Monster') {
    return /* HTML */ `<button
      class="game-card field-card face-down ${extra}"
      ${action ? `data-action="${action}"` : 'tabindex="-1" aria-disabled="true"'}
      aria-label="${label}"
    >
      <span class="card-back"><span>VERDECKT</span></span>
    </button>`
  }
  function fieldUnit(u: Unit, index: number, enemy: boolean, d: Duel) {
    const attacker = selectedField === null ? null : d.field[selectedField]
    const action = enemy
      ? d.turn > 1 && attacker && !isDefense(attacker) && !attacker.attacked
        ? `attack:${index}`
        : ''
      : `selectfield:${index}`
    const state = `${u.attacked ? 'exhausted' : ''} ${!enemy && selectedField === index ? 'chosen' : ''} ${enemy && action ? 'target' : ''} ${isDefense(u) ? 'in-defense' : ''}`
    if (u.faceDown && enemy)
      return faceDownCard(action, state, 'Verdecktes gegnerisches Monster in Verteidigung')
    return card(
      u.card,
      action,
      `field-card ${state}`,
      enemy ? 0 : meta.upgrades.power * 100,
    ).replace(
      '</button>',
      `<span class="position-label">${u.faceDown ? 'VERDECKT · ' : ''}${isDefense(u) ? 'DEF' : 'ATK'}</span></button>`,
    )
  }
  function selectedCardDetail(d: Duel): string {
    const fromHand = d.selected !== null ? d.hand[d.selected] : null,
      unit = selectedField !== null ? d.field[selectedField] : null,
      c = fromHand ?? unit?.card
    if (!c)
      return /* HTML */ `<section class="selected-card-detail is-empty" aria-label="Kartendetails">
        <div class="detail-preview is-empty" aria-hidden="true"><span></span></div>
        <div class="detail-copy"><p>Wähle eine Karte für Details.</p></div>
      </section>`
    let hint = ''
    if (fromHand)
      hint =
        playRestriction(d, c, meta) ??
        (c.type === 'monster'
          ? c.level >= 5
            ? 'Das schwächste eigene Monster wird als Tribut angeboten.'
            : 'Kann beschworen werden.'
          : 'Kann aktiviert werden.')
    else if (unit)
      hint = isDefense(unit)
        ? 'Verteidigung: Dieses Monster kann nicht angreifen.'
        : unit.attacked
          ? 'Dieses Monster hat bereits angegriffen.'
          : d.enemy.length
            ? 'Wähle ein gegnerisches Monster als Ziel.'
            : 'Das gegnerische Feld ist leer. Ein direkter Angriff ist möglich.'
    const type =
      c.type === 'monster'
        ? `MONSTER · STUFE ${c.level} · ${c.atk + (unit ? meta.upgrades.power * 100 : 0)} ATK · ${c.def} DEF`
        : c.type === 'trap'
          ? 'FALLE'
          : 'ZAUBER'
    return /* HTML */ `<section class="selected-card-detail" aria-label="Kartendetails">
      <div class="detail-preview">
        <span class="art-fallback" aria-hidden="true"></span>${fullCardImage(c)}
      </div>
      <div class="detail-copy">
        <span class="section-kicker">${type}</span>
        <h3>${c.name}</h3>
        <p>${c.desc}</p>
        ${hint ? `<span class="card-detail-hint">${hint}</span>` : ''}
      </div>
    </section>`
  }
  if (!run?.duel) return ''
  const d = run.duel,
    r = run.sideDuel
      ? { name: worldNpcs[run.sideDuel].name, card: worldNpcs[run.sideDuel].card! }
      : rivals[run.stage],
    sel = d.selected !== null ? d.hand[d.selected] : null
  const rivalPortrait = run.sideDuel ? null : portraits[run.stage]
  return /* HTML */ `<main class="duel-page">
    <div class="duel-top">
      <div>
        <span class="section-kicker"
          >${run.sideDuel ? 'FREIES DUELL' : `DUELL ${run.stage + 1} / 5`}</span
        >
        <h2>DU <span>VS</span> ${r.name.toUpperCase()}</h2>
      </div>
      <div class="turn-pill">DEIN ZUG &nbsp; · &nbsp; RUNDE ${d.turn}</div>
      ${btn('rules', '? SPIELREGELN', 'ghost small')}
    </div>
    <div class="arena">
      <div class="duel-strike" aria-hidden="true"></div>
      <div class="player-bar enemy-bar">
        <div class="avatar">
          <span class="avatar-fallback" aria-hidden="true">${r.name.slice(0, 1)}</span
          >${rivalPortrait ? `<img class="duelist-portrait" src="${rivalPortrait}" alt="" onerror="this.hidden=true">` : cardImage(byId(r.card))}
        </div>
        <div><small>GEGNER</small><strong>${r.name}</strong></div>
        <div class="lp">
          <small>LIFE POINTS</small><b>${Math.max(0, d.enemyLP)}</b
          ><span class="lp-delta" aria-hidden="true"></span>
          <div>
            <i
              style="width:${(Math.max(0, d.enemyLP) / (d.enemyMaxLP ?? 4000 + run.stage * 400)) * 100}%"
            ></i>
          </div>
        </div>
      </div>
      <div class="battlefield">
        <div class="field-row enemy-field">
          ${Array.from({ length: 3 }, (_, i) => (d.enemy[i] ? fieldUnit(d.enemy[i], i, true, d) : `<div class="empty-zone">GEGNERZONE</div>`)).join('')}
        </div>
        <div class="battle-line" aria-hidden="true"></div>
        <div class="field-row">
          ${Array.from({ length: 3 }, (_, i) => (d.field[i] ? fieldUnit(d.field[i], i, false, d) : `<div class="empty-zone">MONSTERZONE</div>`)).join('')}
        </div>
      </div>
      <div class="player-bar">
        <div class="avatar player-avatar" aria-hidden="true">DU</div>
        <div><small>DUELLANT</small><strong>Du</strong></div>
        <div class="lp">
          <small>LIFE POINTS</small><b>${Math.max(0, d.playerLP)}</b
          ><span class="lp-delta" aria-hidden="true"></span>
          <div>
            <i
              style="width:${Math.max(0, Math.min(100, (d.playerLP / (4000 + meta.upgrades.life * 500)) * 100))}%"
            ></i>
          </div>
        </div>
        <div class="deck-count">▤ <b>${d.deck.length}</b><small>DECK</small></div>
      </div>
    </div>
    <div class="duel-message" role="status" aria-live="polite">${d.log}</div>
    <div class="hand-header">
      <div>
        <span class="section-kicker">DEINE HAND</span>
        <h3>Wähle deine nächste Karte <small>${d.hand.length} KARTEN</small></h3>
      </div>
      <div class="duel-actions">
        ${btn('play', sel?.type === 'monster' ? 'ANGRIFF' : 'AKTIVIEREN', 'secondary small', !sel || !!playRestriction(d, sel, meta))}${btn('set', 'VERDECKT SETZEN', 'secondary small', !sel || (sel.type === 'monster' ? !!playRestriction(d, sel, meta) : (d.setCards ?? []).length >= 3))}${btn('position', 'POSITION WECHSELN', 'secondary small', selectedField === null || !d.field[selectedField] || d.field[selectedField].changedTurn === d.turn || d.field[selectedField].attacked)}${btn('direct', 'DIREKT ANGREIFEN', 'secondary small', selectedField === null || !d.field[selectedField] || isDefense(d.field[selectedField]) || d.field[selectedField].attacked || d.turn <= 1 || d.enemy.length !== 0)}${btn('endturn', 'ZUG BEENDEN', 'primary small')}
      </div>
    </div>
    ${selectedCardDetail(d)}
    <div class="set-zone">
      <span>GESETZTE ZAUBER / FALLEN</span>
      <div>
        ${Array.from({ length: 3 }, (_, i) => (d.setCards?.[i] ? `<button class="set-slot occupied" data-action="activate-set:${i}" ${d.setCards[i].setTurn === d.turn ? 'disabled' : ''} title="${d.setCards[i].card.name}">${d.setCards[i].card.name}<small>${d.setCards[i].setTurn === d.turn ? 'AB NÄCHSTEM ZUG' : 'AKTIVIEREN'}</small></button>` : '<span class="set-slot">FREI</span>')).join('')}
      </div>
    </div>
    <div class="hand">
      ${d.hand.map((c, i) => card(c, `hand:${i}`, d.selected === i ? 'chosen' : '')).join('') || '<p class="hint">Deine Hand ist leer.</p>'}
    </div>
    <p class="duel-help">
      Monster setzen oder beschwören. Eigenes Monster wählen, um seine Position zu wechseln oder
      anzugreifen. Gesetzte Zauber und Fallen sind ab dem nächsten Zug aktivierbar.
    </p>
  </main>`
}
