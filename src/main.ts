import { animate } from 'animejs'
import {
  animateAction,
  animateEnemySummon,
  animateHome,
  animateLifeChange,
  animateScene,
} from './animations'
import { BackgroundMusic } from './music'
import { landmarks, regions, worldNpcs, type WorldObject } from './world'
import { byId, randomCards, shuffle } from './cards'
import { btn, card, fullCardImage } from './components'
import { isDefense } from './duel-rules'
import { activateSetCard, playSelectedCard, setSelectedCard } from './duel-actions'
import { performAttack } from './duel-combat'
import { duelView } from './duel-view'
import { patchChildren } from './dom'
import { resolveEnemyTurn } from './enemy-turn'
import { enemyDeckIds } from './enemy-decks'
import { catalog, filterCatalog } from './catalog'
import { DRAFT_SIZE, draftView, finishDraftAutomatically, makeDraftOffers } from './draft'
import { playSound, type SoundKind } from './sound'
import { defaultMeta, key, migrateRun, read, saveGame, slotKey } from './storage'
import { rivals } from './story'
import { home, metaPage, shell, slots } from './pages'
import { cutsceneView, sceneLines } from './cutscene-view'
import type { CutsceneState, Meta, Run, WorldState } from './types'
import './style.css'

let meta = read<Meta>(key, defaultMeta()),
  run: Run | null = null,
  screen = 'home',
  selectedSlot = 0,
  notice = ''
let catalogReturnScreen = 'home'
const app = document.querySelector<HTMLDivElement>('#app')!
let soundEnabled = read<boolean>('duel-chronicles-sound', true)
let musicEnabled = read<boolean>('duel-chronicles-music', true)
let audioUnlocked = false,
  seriesOpen = false
const backgroundMusic = new BackgroundMusic()
function syncMusic() {
  if (musicEnabled && audioUnlocked && !document.hidden && !seriesOpen) backgroundMusic.start()
  else backgroundMusic.stop()
}
function unlockMusic(e: Event) {
  if (!e.isTrusted) return
  audioUnlocked = true
  syncMusic()
}
document.addEventListener('click', unlockMusic)
document.addEventListener('keydown', unlockMusic)
document.addEventListener('visibilitychange', syncMusic)
window.addEventListener('pagehide', () => backgroundMusic.stop())
window.addEventListener('pageshow', syncMusic)
const sound = (kind: SoundKind) => playSound(kind, soundEnabled)
const save = () => saveGame(meta, run)
const worldWidth = 15,
  worldHeight = 11
const chipsNeeded = [0, 2, 4, 6, 8]
const encounterDelay = () => 12 + Math.floor(Math.random() * 9)
const priorStarChips = (r: Run) => Math.max(r.stage * 2, r.stage + (r.world?.sideWins?.length ?? 0))
let worldStep = 0
let walking = false
let walkingTimer: ReturnType<typeof setTimeout> | undefined
function ensureWorld(): WorldState {
  if (!run) throw new Error('Kein Lauf')
  run.starChips ??= priorStarChips(run)
  const w = (run.world ??= {
    x: 7,
    y: 9,
    facing: 'up',
    claimed: [],
    stock: [],
    stockStage: -1,
    region: Math.min(run.stage * 2, 8),
    visited: [],
    claims: [],
    sideWins: [],
    shops: {},
    worldVersion: 1,
  })
  if (!w.worldVersion) {
    w.region = Math.min(run.stage * 2, 8)
    w.visited = [w.region]
    w.claims = (w.claimed ?? []).map((stage) => `chest-${stage * 2}`)
    w.sideWins = []
    w.shops = {}
    if (w.stockStage === run.stage && w.stock?.length) w.shops[`${w.region}-${run.stage}`] = w.stock
    w.worldVersion = 1
  }
  if (!w.visited.length) w.visited.push(w.region)
  w.healed ??= []
  w.soldByShop ??= {}
  w.encounterSteps ??= encounterDelay()
  return w
}
function areaObjects(): WorldObject[] {
  return regions[ensureWorld().region].objects
}
function neighbor(direction: WorldState['facing']): number | null {
  const index = ensureWorld().region,
    row = Math.floor(index / 3),
    col = index % 3
  if (direction === 'up') return row > 0 ? index - 3 : null
  if (direction === 'down') return row < 2 ? index + 3 : null
  if (direction === 'left') return col > 0 ? index - 1 : null
  return col < 2 ? index + 1 : null
}
function worldTarget() {
  if (!run) return null
  const w = ensureWorld(),
    delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[w.facing]
  return (
    areaObjects().find((o) => o.x === w.x + delta[0] && o.y === w.y + delta[1]) ??
    areaObjects().find((o) => Math.abs(o.x - w.x) + Math.abs(o.y - w.y) === 1) ??
    null
  )
}
function moveWorld(direction: WorldState['facing']) {
  if (screen !== 'run' || run?.screen !== 'map' || modal) return
  const w = ensureWorld()
  w.facing = direction
  const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[direction]
  const crossing =
    (direction === 'left' && w.x === 1 && w.y === 5) ||
    (direction === 'right' && w.x === 13 && w.y === 5) ||
    (direction === 'up' && w.y === 1 && w.x === 7) ||
    (direction === 'down' && w.y === 9 && w.x === 7)
  if (crossing) {
    const next = neighbor(direction)
    if (next !== null) {
      w.region = next
      if (!w.visited.includes(next)) w.visited.push(next)
      if (direction === 'left') w.x = 13
      if (direction === 'right') w.x = 1
      if (direction === 'up') w.y = 9
      if (direction === 'down') w.y = 1
      walking = false
      save()
      render()
      return
    }
  }
  const x = w.x + delta[0],
    y = w.y + delta[1],
    moved =
      x > 0 &&
      x < worldWidth - 1 &&
      y > 0 &&
      y < worldHeight - 1 &&
      !areaObjects().some((o) => o.x === x && o.y === y)
  if (moved) {
    w.x = x
    w.y = y
    worldStep++
    walking = true
    w.encounterSteps!--
    if (w.encounterSteps! <= 0) {
      const opponents = Object.keys(worldNpcs).filter((id) => worldNpcs[id].kind === 'side')
      const unbeaten = opponents.filter((id) => !w.sideWins.includes(id))
      const pool = unbeaten.length ? unbeaten : opponents
      if (pool.length) modal = `encounter:${pool[Math.floor(Math.random() * pool.length)]}`
      w.encounterSteps = encounterDelay()
    }
  } else walking = false
  save()
  render()
  clearTimeout(walkingTimer)
  if (moved) {
    const sprite = app.querySelector<HTMLElement>('.player-sprite')
    if (sprite && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const tile = sprite.parentElement!.getBoundingClientRect()
      animate(sprite, {
        translateX: [-delta[0] * tile.width, 0],
        translateY: [-delta[1] * tile.height, 0],
        duration: 135,
        ease: 'outQuad',
      })
    }
    walkingTimer = setTimeout(() => {
      walking = false
      app.querySelector('.player-sprite .sprite-art')?.setAttribute('style', '--frame: 0%')
    }, 180)
  }
}
function walkToWorldTile(targetX: number, targetY: number) {
  if (screen !== 'run' || run?.screen !== 'map' || modal) return
  const w = ensureWorld()
  if (targetX < 1 || targetX >= worldWidth - 1 || targetY < 1 || targetY >= worldHeight - 1) return
  const blocked = new Set(areaObjects().map((o) => `${o.x},${o.y}`))
  if (blocked.has(`${targetX},${targetY}`)) return
  const directions = [
    ['up', 0, -1], ['right', 1, 0], ['down', 0, 1], ['left', -1, 0],
  ] as const
  const queue: { x: number; y: number; path: WorldState['facing'][] }[] = [{ x: w.x, y: w.y, path: [] }]
  const seen = new Set([`${w.x},${w.y}`])
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i]
    if (current.x === targetX && current.y === targetY) {
      const region = w.region
      for (const direction of current.path) {
        if (modal || w.region !== region || run?.screen !== 'map') break
        moveWorld(direction)
      }
      return
    }
    for (const [direction, dx, dy] of directions) {
      const x = current.x + dx, y = current.y + dy, key = `${x},${y}`
      if (x < 1 || x >= worldWidth - 1 || y < 1 || y >= worldHeight - 1 || blocked.has(key) || seen.has(key)) continue
      seen.add(key)
      queue.push({ x, y, path: [...current.path, direction] })
    }
  }
}
function interactWorld() {
  if (!run || run.screen !== 'map') return
  const target = worldTarget(),
    w = ensureWorld(),
    area = regions[w.region]
  if (!target) {
    message('Stelle dich neben eine Person oder Truhe und drücke Leertaste.')
    return
  }
  if (target.type === 'rival') {
    if (area.rival !== run.stage) {
      message(
        area.rival! < run.stage
          ? 'Diesen Duellanten hast du bereits besiegt.'
          : `Dieser Gegner wartet in Runde ${area.rival! + 1}.`,
      )
      return
    }
    modal = 'rival'
    sound('select')
  } else if (target.type === 'npc') {
    modal = `npc:${target.id}`
    sound('select')
  } else if (target.type === 'shop') {
    const shopKey = `${w.region}-${run.stage}`
    if (!w.shops[shopKey]) w.shops[shopKey] = randomCards(3)
    run.offers = w.shops[shopKey]
    run.soldOffers = [...(w.soldByShop![shopKey] ?? [])]
    run.worldShop = true
    run.screen = 'shop'
    sound('select')
  } else if (target.type === 'landmark') {
    const landmark = landmarks[target.id!],
      claim = `landmark-${target.id}`
    if (w.claims.includes(claim)) {
      message(`${landmark.name}: Hier hast du bereits alles entdeckt.`)
      return
    }
    if (landmark.kind === 'heal') {
      const max = 4000 + meta.upgrades.life * 500
      if (run.hp >= max) {
        message('Deine Life Points sind bereits voll. Der Brunnen wartet auf dich.')
        return
      }
      run.hp = Math.min(max, run.hp + landmark.amount!)
    } else if (landmark.kind === 'gold') run.gold += landmark.amount!
    else run.deck.push(byId(landmark.card!))
    w.claims.push(claim)
    sound('buy')
    message(landmark.reward)
  } else if (w.claims.includes(`chest-${w.region}`)) {
    message('Diese Truhe hast du bereits geöffnet.')
    return
  } else {
    const found = randomCards(1)[0]
    w.claims.push(`chest-${w.region}`)
    run.deck.push(found)
    run.gold += 20
    sound('buy')
    message(`Du findest ${found.name} und 20 Münzen!`)
  }
  save()
  render()
}
function npcAction(id: string) {
  if (!run || !worldNpcs[id]) return
  const w = ensureWorld(),
    npc = worldNpcs[id]
  if (npc.kind === 'side') {
    const repeat = w.sideWins.includes(id)
    if (repeat && modal !== `encounter:${id}`) return
    run.sideDuel = id
    run.sideRepeat = repeat
    modal = ''
    selectedField = null
    startCutscene('before', 'duel')
    return
  }
  if (w.claims.includes(`npc-${id}`)) return
  if (npc.kind === 'heal') {
    const max = 4000 + meta.upgrades.life * 500
    if (run.hp >= max) {
      message('Deine Life Points sind bereits voll.')
      return
    }
    run.hp = Math.min(max, run.hp + 1500)
  } else if (npc.kind === 'coins') run.gold += npc.amount ?? 0
  else if (npc.card) run.deck.push(byId(npc.card))
  w.claims.push(`npc-${id}`)
  sound('buy')
  save()
  render()
}
const npcSpriteIds = [
  'solomon',
  'tea',
  'tristan',
  'serenity',
  'ishizu',
  'bakura',
  'rex',
  'mako',
  'keith',
  'pegasus',
]
const landmarkSymbols: Record<string, string> = {
  grove: '✿',
  fountain: '≈',
  wreck: '⚓',
  tablet: '◈',
}
function worldTile(x: number, y: number) {
  const w = ensureWorld(),
    area = regions[w.region],
    object = area.objects.find((o) => o.x === x && o.y === y),
    player = w.x === x && w.y === y,
    frame = walking ? [0, 33.333, 0, 100][worldStep % 4] : 0
  const exit =
    x === 7 && y === 0
      ? 'up'
      : x === 7 && y === 10
        ? 'down'
        : x === 0 && y === 5
          ? 'left'
          : x === 14 && y === 5
            ? 'right'
            : null
  const destination = exit ? neighbor(exit) : null
  const rivalIndex = area.rival ?? 0
  const spriteIndex =
    object?.id === 'bonz'
      ? 6
      : object?.id === 'odion'
        ? 9
        : object?.id === 'espa'
          ? 8
          : object?.id === 'lumis'
            ? 5
            : npcSpriteIds.indexOf(object?.id ?? '')
  const walkway = x > 0 && x < 14 && y > 0 && y < 10
  const route =
    walkway && (x === 7 || y === 5 || area.objects.some((o) => o.x === x && Math.abs(o.y - y) <= 1))
  return /* HTML */ `<div
    data-action="${walkway && !object ? `walk:${x},${y}` : ''}"
    class="world-tile ${walkway ? 'walkable' : 'map-edge'} ${route ? 'route' : ''} ${object ? 'has-object' : ''}"
    aria-hidden="true"
  >
    ${exit && destination !== null ? `<span class="world-exit ${exit}">${exit === 'up' ? '▲' : exit === 'down' ? '▼' : exit === 'left' ? '◀' : '▶'}</span>` : ''}${object?.type === 'rival' ? `<span class="world-character rival-sprite rival-${rivalIndex}"><span class="sprite-art"></span></span><span class="npc-tag">${rivals[rivalIndex].name.split(' ')[0]}</span>` : ''}${object?.type === 'npc' ? `<span class="world-character npc-sprite npc-index-${spriteIndex}"><span class="sprite-art"></span></span><span class="npc-tag">${worldNpcs[object.id!].name.split(' ')[0]}</span>` : ''}${object?.type === 'shop' ? '<span class="market-stall"><i></i><b>◈</b></span><span class="npc-tag">Händler</span>' : ''}${object?.type === 'chest' ? `<span class="treasure ${w.claims.includes(`chest-${w.region}`) ? 'opened' : ''}"><i></i></span><span class="npc-tag">${w.claims.includes(`chest-${w.region}`) ? 'Leer' : 'Beute'}</span>` : ''}${object?.type === 'landmark' ? `<span class="landmark-marker ${w.claims.includes(`landmark-${object.id}`) ? 'discovered' : ''}">${landmarkSymbols[object.id!] ?? '◆'}</span><span class="npc-tag">${landmarks[object.id!].name}</span>` : ''}${player ? `<span class="world-character player-sprite facing-${w.facing}"><span class="sprite-art" style="--frame:${frame}%"></span></span>` : ''}
  </div>`
}
function map() {
  if (!run) return ''
  const w = ensureWorld(),
    area = regions[w.region],
    target = worldTarget(),
    nextRegion = regions.findIndex((a) => a.rival === run!.stage)
  const hint =
    target?.type === 'rival'
      ? `${rivals[area.rival!].name} wartet hier.`
      : target?.type === 'shop'
        ? 'Karten kaufen oder Life Points auffüllen.'
        : target?.type === 'npc'
          ? `Sprich mit ${worldNpcs[target.id!].name}.`
          : target?.type === 'landmark'
            ? `${landmarks[target.id!].name}: ${w.claims.includes(`landmark-${target.id}`) ? 'Bereits entdeckt.' : landmarks[target.id!].description}`
            : target?.type === 'chest'
              ? w.claims.includes(`chest-${w.region}`)
                ? 'Diese Truhe ist leer.'
                : 'Eine Truhe wartet auf dich.'
              : 'Helle Flächen sind begehbar. Folge den Pfeilen zu anderen Gebieten.'
  const exits = (['up', 'right', 'down', 'left'] as const)
    .map((d) => ({ direction: d, index: neighbor(d) }))
    .filter((e) => e.index !== null)
  const labels = { up: 'Norden', right: 'Osten', down: 'Süden', left: 'Westen' }
  const sights = area.objects.map((object) => {
    if (object.type === 'rival') return `⚔ ${rivals[area.rival!].name}`
    if (object.type === 'shop') return '◈ Händler'
    if (object.type === 'chest')
      return w.claims.includes(`chest-${w.region}`) ? '✓ Truhe geöffnet' : '◇ Schatztruhe'
    if (object.type === 'landmark')
      return `${w.claims.includes(`landmark-${object.id}`) ? '✓' : '✦'} ${landmarks[object.id!].name}`
    const person = worldNpcs[object.id!]
    return `${person.kind === 'side' ? (w.sideWins.includes(object.id!) ? '✓' : '⚔') : '●'} ${person.name}`
  })
  return /* HTML */ `<main class="world-page">
    <div class="world-heading">
      <div>
        <span class="section-kicker">RUNDE ${run.stage + 1} / 5</span>
        <h1>${area.name}</h1>
      </div>
      <div class="resources">
        <span class="star-chip-stat"><b>${run.starChips}</b> STERNENCHIPS</span
        ><span><b>${run.hp}</b> LP</span><span><b>${run.gold}</b> MÜNZEN</span
        ><span><b>${run.deck.length}</b> KARTEN</span>
      </div>
    </div>
    <div class="world-layout">
      <div class="world-frame">
        <div
          class="world-map ${area.theme}"
          role="img"
          aria-label="${area.name}. Position ${w.x + 1}, ${w.y + 1}. Ausgänge an den Pfeilen in der Mitte der Kartenränder."
        >
          ${Array.from({ length: worldHeight }, (_, y) => Array.from({ length: worldWidth }, (_, x) => worldTile(x, y)).join('')).join('')}
        </div>
        <div class="world-status"><span>${hint}</span></div>
        <div class="star-chip-goal">
          Nächstes Turnierduell: ${run.starChips} / ${chipsNeeded[run.stage]} Sternenchips · Beim
          Erkunden triffst du Duellanten. Jeder erste Duellsieg bringt 1 Chip.
        </div>
        <div class="world-sights" aria-label="Orte und Begegnungen in diesem Gebiet">
          <strong>IN DIESEM GEBIET</strong>
          <div>${sights.map((sight) => `<span>${sight}</span>`).join('')}</div>
        </div>
      </div>
      <aside class="world-sidebar">
        <div class="world-rival">
          <span class="section-kicker">NÄCHSTES DUELL</span>
          <h2>${rivals[run.stage].name}</h2>
          <p class="world-destination">${regions[nextRegion].name}</p>
          <p class="star-chip-goal">
            ${run.starChips} / ${chipsNeeded[run.stage]} Sternenchips für dieses Duell
          </p>
        </div>
        <div class="world-objectives">
          ${exits.map((e) => `<div><span>${{ up: '↑', right: '→', down: '↓', left: '←' }[e.direction]} ${labels[e.direction]}</span><small>${regions[e.index!].name}</small></div>`).join('')}
        </div>
        ${btn('worldmap', 'INSELKARTE →', 'text-btn')}${btn('deck', 'DECK ANSEHEN →', 'text-btn')}
        <div class="controls-help">
          <p>Pfeiltasten / WASD zum Gehen<br />Leertaste / Enter zum Interagieren</p>
        </div>
        <div class="world-controls" aria-label="Bewegungssteuerung">
          <button data-action="move:up" aria-label="Nach oben">▲</button
          ><button data-action="move:left" aria-label="Nach links">◀</button
          ><button data-action="move:down" aria-label="Nach unten">▼</button
          ><button data-action="move:right" aria-label="Nach rechts">▶</button>
        </div>
        ${btn('interact', 'INTERAGIEREN', 'primary interact-button')}
      </aside>
    </div>
  </main>`
}

function startDuel() {
  if (!run) return
  const opponent = run.sideDuel ? worldNpcs[run.sideDuel] : null
  const deck = shuffle(run.deck),
    enemyDeck = shuffle(enemyDeckIds(run.stage, run.sideDuel).map(byId)),
    enemyMaxLP = opponent ? 3200 + run.stage * 300 : 4000 + run.stage * 400
  run.duel = {
    playerLP: run.hp,
    enemyLP: enemyMaxLP,
    enemyMaxLP,
    hand: deck.splice(0, 5),
    deck,
    enemyHand: enemyDeck.splice(0, 3),
    enemyDeck,
    field: [],
    enemy: [],
    summoned: false,
    turn: 1,
    log: 'Dein erster Zug. Angriffe sind ab deinem zweiten Zug möglich.',
    selected: null,
  }
  run.screen = 'duel'
  save()
}
let selectedField: number | null = null,
  modal = ''
let inspectedOffer: { source: 'shop' | 'reward'; index: number } | null = null
function reward() {
  if (!run) return ''
  return /* HTML */ `<main class="page narrow center-page">
    <span class="section-kicker"
      >DUELL GEWONNEN &nbsp; · &nbsp;
      ${run.rewardKind === 'side' ? '+1 STERNENCHIP &nbsp; · &nbsp; +1 SEELE &nbsp; · &nbsp; +40 MÜNZEN' : '+1 STERNENCHIP &nbsp; · &nbsp; +2 SEELEN &nbsp; · &nbsp; +60 MÜNZEN &nbsp; · &nbsp; bis zu 500 LP'}</span
    >
    <h1>Eine Karte für dein Deck</h1>
    <p>Wähle eine Belohnung für deinen Lauf. Tippe auf eine Karte für Details.</p>
    <div class="offer-grid">
      ${run.offers!.map((c, i) => `<div>${card(c, `inspect-reward:${i}`)}${btn(`reward:${i}`, 'KARTE WÄHLEN →', 'secondary small')}</div>`).join('')}
    </div>
  </main>`
}
function shop() {
  if (!run) return ''
  const w = ensureWorld(),
    healed = w.healed!.includes(`${w.region}-${run.stage}`),
    sold = run.soldOffers ?? []
  return /* HTML */ `<main class="page">
    <div class="page-heading">
      <div><h1>Kartenhändler</h1></div>
      <div class="resources">
        <span><b>${run.gold}</b> MÜNZEN</span><span><b>${run.hp}</b> LP</span>
      </div>
    </div>
    <div class="shop-layout">
      <div>
        <div class="shop-title"><h3>Karten</h3></div>
        <div class="offer-grid">
          ${run.offers!.map((c, i) => `<div class="offer-entry ${sold.includes(i) ? 'is-sold' : ''}">${card(c, `inspect-shop:${i}`)}${btn(`buy:${i}`, sold.includes(i) ? 'VERKAUFT' : '50 MÜNZEN · KAUFEN', 'secondary small', sold.includes(i) || run!.gold < 50)}</div>`).join('') || '<p>Der Händler hat keine Karten mehr.</p>'}
        </div>
      </div>
      <aside class="rest-panel">
        <h2>Erholen</h2>
        <p>800 LP für 40 Münzen, einmal pro Händler und Turnierrunde.</p>
        ${btn('heal', healed ? 'DIESE RUNDE BEREITS GENUTZT' : 'HEILEN · 40 MÜNZEN', 'secondary', healed || run.gold < 40 || run.hp >= 4000 + meta.upgrades.life * 500)}
        <hr />
        ${btn('next', run.worldShop ? 'ZURÜCK ZUR WELT →' : 'WEITER ZUM TURNIER →', 'primary')}
      </aside>
    </div>
  </main>`
}
function buyOffer(index: number): boolean {
  if (
    !run ||
    run.screen !== 'shop' ||
    !Number.isInteger(index) ||
    !run.offers?.[index] ||
    run.gold < 50
  )
    return false
  const sold = (run.soldOffers ??= [])
  if (sold.includes(index)) return false
  run.deck.push(run.offers[index])
  run.gold -= 50
  sold.push(index)
  if (run.worldShop) {
    const w = ensureWorld(),
      key = `${w.region}-${run.stage}`
    w.shops[key] = run.offers
    w.soldByShop![key] = [...sold]
  }
  return true
}
function end() {
  if (!run) return ''
  return /* HTML */ `<main class="page narrow center-page ending">
    <div class="end-symbol">${run.won ? '♛' : '✦'}</div>
    <span class="section-kicker"
      >${run.won ? 'TURNIER ABGESCHLOSSEN' : 'DEIN ABENTEUER ENDET HIER'}</span
    >
    <h1>${run.won ? 'König der Spiele.' : 'Bis zum nächsten Duell.'}</h1>
    <p>
      ${run.won ? 'Du hast alle Rivalen besiegt und deinen Platz unter den Legenden verdient.' : 'Jedes Duell ist eine Erfahrung. Deine verdienten Seelen bleiben dir erhalten.'}
    </p>
    <div class="hero-actions center">
      ${btn('slots', 'SPIELSTÄNDE', 'primary')}${btn('meta', 'SEELENKAMMER', 'secondary')}
    </div>
  </main>`
}
const deckMinimum = 12,
  removalCost = 20
function deckModal(): string {
  if (!run) return ''
  const count = run.deck.filter((c) => c.type === 'monster').length,
    canEdit = run.screen === 'map',
    canRemove = run.gold >= removalCost && run.deck.length > deckMinimum
  return /* HTML */ `<div class="modal-backdrop">
    <div class="modal deck-modal">
      <h2>Dein Deck · ${run.deck.length} Karten</h2>
      <p>
        ${count} Monster · ${run.deck.length - count} Zauber und
        Fallen${canEdit ? ` · ${run.gold} Münzen` : ''}
      </p>
      ${canEdit ? `<p class="deck-removal-note">Entfernen: ${removalCost} Münzen pro Karte · mindestens ${deckMinimum} Karten</p>` : ''}
      <div class="deck-list">
        ${run.deck.map((c, i) => `<div><span title="${c.desc}">${c.name}</span><b>${c.type === 'monster' ? c.atk + ' ATK' : c.type === 'trap' ? 'FALLE' : 'ZAUBER'}</b>${canEdit ? `<button class="text-btn remove-card" data-action="trim:${i}" aria-label="${c.name} für ${removalCost} Münzen entfernen" ${canRemove ? '' : 'disabled'}>ENTFERNEN</button>` : ''}</div>`).join('')}
      </div>
      ${btn('close', 'SCHLIESSEN', 'primary')}
    </div>
  </div>`
}
function offerModal(): string {
  if (!run || !inspectedOffer) return ''
  const { source, index } = inspectedOffer,
    c = run.offers?.[index]
  if (!c) return ''
  const stats =
    c.type === 'monster'
      ? `STUFE ${c.level} · ${c.atk} ATK · ${c.def} DEF`
      : c.type === 'trap'
        ? 'FALLE'
        : 'ZAUBER'
  const sold = source === 'shop' && (run.soldOffers ?? []).includes(index)
  return /* HTML */ `<div class="modal-backdrop">
    <div class="modal offer-modal">
      <div class="offer-preview">
        <span class="art-fallback" aria-hidden="true"></span>${fullCardImage(c)}
      </div>
      <div class="offer-copy">
        <span class="section-kicker">${stats}</span>
        <h2>${c.name}</h2>
        <p>${c.desc}</p>
        <div class="dialog-actions">
          ${btn('close', 'ZURÜCK', 'ghost')}${source === 'shop' ? btn(`buy:${index}`, sold ? 'VERKAUFT' : '50 MÜNZEN · KAUFEN', 'primary', sold || run.gold < 50) : btn(`reward:${index}`, 'KARTE WÄHLEN', 'primary')}
        </div>
      </div>
    </div>
  </div>`
}
function worldModal(): string {
  if (!run) return ''
  const w = ensureWorld()
  if (modal === 'worldmap')
    return /* HTML */ `<div class="modal-backdrop">
      <div class="modal island-modal">
        <h2>Inselkarte</h2>
        <p>Gehe an einem Pfeil über den Kartenrand, um das benachbarte Gebiet zu erreichen.</p>
        <div class="island-grid">
          ${regions.map((area, i) => `<div class="island-cell ${i === w.region ? 'here' : ''} ${w.visited.includes(i) ? 'visited' : ''}"><span>${i === w.region ? 'HIER' : w.visited.includes(i) ? 'BESUCHT' : 'UNENTDECKT'}</span><strong>${area.name}</strong>${area.rival !== undefined ? `<small>${area.rival < run!.stage ? '✓' : area.rival === run!.stage ? 'NÄCHSTES DUELL' : 'SPÄTER'} · ${rivals[area.rival].name}</small>` : ''}</div>`).join('')}
        </div>
        ${btn('close', 'SCHLIESSEN', 'primary')}
      </div>
    </div>`
  const isEncounter = modal.startsWith('encounter:')
  const id = modal.slice(isEncounter ? 10 : 4),
    npc = worldNpcs[id]
  if (!npc) return ''
  const used = npc.kind === 'side' ? w.sideWins.includes(id) : w.claims.includes(`npc-${id}`)
  const rematch = isEncounter && used && npc.kind === 'side'
  const label =
    npc.kind === 'side'
      ? 'DUELLIEREN'
      : npc.kind === 'heal'
        ? '1500 LP ERHALTEN'
        : npc.kind === 'coins'
          ? `${npc.amount} MÜNZEN ERHALTEN`
          : 'KARTE ERHALTEN'
  return /* HTML */ `<div class="modal-backdrop">
    <div class="modal npc-dialog">
      <span class="section-kicker">${isEncounter ? 'ZUFALLSBEGEGNUNG' : 'BEGEGNUNG'}</span>
      <h2>${npc.name}</h2>
      <p>„${used ? npc.used : npc.dialogue}“</p>
      <p class="npc-risk ${npc.kind === 'side' && !used ? '' : 'is-muted'}">
        ${rematch ? 'Erneutes Duell ohne weitere Sternenchips oder Belohnungen. Eine Niederlage beendet deinen Turnierlauf.' : npc.kind === 'side' && !used ? 'Ein Sieg bringt 1 Sternenchip. Eine Niederlage beendet deinen Turnierlauf.' : ' '}
      </p>
      <div class="dialog-actions">
        ${btn('close', used && !rematch ? 'SCHLIESSEN' : 'SPÄTER', 'ghost')}${btn(`npc-action:${id}`, rematch ? 'ERNEUT DUELLIEREN' : used ? 'BEREITS ERHALTEN' : label, 'primary', used && !rematch)}
      </div>
    </div>
  </div>`
}
function modalView() {
  if (!modal) return ''
  if (modal === 'inspect') return offerModal()
  if ((modal === 'worldmap' || modal.startsWith('npc:') || modal.startsWith('encounter:')) && run)
    return worldModal()
  if (modal === 'rival' && run) {
    const r = rivals[run.stage]
    return /* HTML */ `<div class="modal-backdrop">
      <div class="modal rival-dialog">
        <span class="section-kicker">${r.title}</span>
        <h2>${r.name}</h2>
        <p>„${r.quote}“</p>
        <p class="star-chip-goal">
          Sternenchips: ${run.starChips ?? run.stage * 2} / ${chipsNeeded[run.stage]}. Jeder erste
          Duellsieg bringt einen Chip.
        </p>
        <div class="dialog-actions">
          ${btn('close', 'NOCH NICHT', 'ghost')}${btn('duel', 'DUELLIEREN ⚔', 'primary', (run.starChips ?? run.stage * 2) < chipsNeeded[run.stage])}
        </div>
      </div>
    </div>`
  }
  if (modal === 'rules')
    return /* HTML */ `<div class="modal-backdrop">
      <div class="modal">
        <span class="section-kicker">SCHNELL ERKLÄRT</span>
        <h2>Die Regeln des Duells</h2>
        <p>
          Dies ist eine vereinfachte Roguelike-Variante, kein vollständiges Yu-Gi-Oh!-Regelwerk.
        </p>
        <ul>
          <li>
            Du beginnst mit fünf Karten und ziehst ab deinem zweiten Zug je eine Karte. Du darfst
            pro Zug ein Monster beschwören.
          </li>
          <li>
            Monster ab Stufe 5 benötigen ein eigenes Monster als Tribut. Das eigene Monster mit dem
            niedrigsten ATK wird automatisch als Tribut gewählt.
          </li>
          <li>
            Ab deinem zweiten Zug wählst du ein eigenes Monster und dann ein gegnerisches Ziel.
            Jedes Monster greift einmal pro Zug an.
          </li>
          <li>
            Angriff gegen Angriff: Die ATK-Differenz wird als Schaden abgezogen; bei Gleichstand
            werden beide Monster zerstört.
          </li>
          <li>
            Gegen Verteidigung zählt ATK gegen DEF: Bei höherer ATK wird der Verteidiger zerstört,
            bei niedrigerer ATK erhält der Angreifer die Differenz als Schaden. Verdeckte Monster
            werden aufgedeckt.
          </li>
          <li>
            Monster lassen sich verdeckt in Verteidigung setzen und ab dem nächsten Zug einmal pro
            Zug in ihrer Position ändern. Verteidiger greifen nicht an.
          </li>
          <li>
            Zauber und Fallen können verdeckt gesetzt und ab dem nächsten eigenen Zug manuell
            aktiviert werden. Ihre Effekte bleiben vereinfacht.
          </li>
          <li>
            Ist das gegnerische Feld leer, kannst du direkt angreifen. Zauber sind sofort
            einsetzbar.
          </li>
          <li>Wer keine LP mehr hat oder zu Zugbeginn nicht ziehen kann, verliert.</li>
        </ul>
        ${btn('close', 'VERSTANDEN', 'primary')}
      </div>
    </div>`
  return deckModal()
}
function startCutscene(kind: CutsceneState['kind'], next: CutsceneState['next']) {
  if (!run) return
  run.cutscene = { kind, index: 0, next }
  run.screen = 'cutscene'
  save()
}
function advanceCutscene(skip = false) {
  if (!run?.cutscene || run.screen !== 'cutscene') return
  const scene = run.cutscene,
    lines = sceneLines(run)
  if (!skip && scene.index < lines.length - 1) {
    scene.index++
    save()
    render()
    animateScene(app)
    return
  }
  const next = scene.next
  delete run.cutscene
  if (next === 'duel') {
    selectedField = null
    startDuel()
  } else {
    run.screen = next
    save()
  }
  render()
  animateAction(app, next)
}
let renderedModal = '',
  renderedView = '',
  modalReturnAction: string | null = null
function render() {
  const active =
    document.activeElement instanceof HTMLElement && app.contains(document.activeElement)
      ? document.activeElement
      : null
  const activeAction = active?.dataset.action ?? null,
    handScroll = app.querySelector<HTMLElement>('.hand')?.scrollLeft ?? 0
  const opening = !!modal && !renderedModal,
    closing = !modal && !!renderedModal
  const view = screen === 'run' ? `run:${run?.screen ?? ''}` : screen,
    viewChanged = view !== renderedView
  if (opening) modalReturnAction = activeAction
  const content =
    screen === 'home'
      ? home(meta)
      : screen === 'slots'
        ? slots()
        : screen === 'catalog'
          ? catalog()
          : screen === 'meta'
            ? metaPage(meta)
            : run?.screen === 'draft'
              ? draftView(run)
              : run?.screen === 'map'
                ? map()
                : run?.screen === 'duel'
                  ? duelView(run, meta, selectedField)
                  : run?.screen === 'cutscene'
                    ? cutsceneView(run)
                    : run?.screen === 'reward'
                      ? reward()
                      : run?.screen === 'shop'
                        ? shop()
                        : end()
  const template = document.createElement('template')
  template.innerHTML =
    shell(content, meta, musicEnabled, soundEnabled, seriesOpen, run) +
    `<div class="modal-layer">${modalView()}</div><div class="toast ${notice ? 'is-visible' : ''}" role="status" aria-live="polite" aria-hidden="${!notice}">${notice}</div>`
  patchChildren(app, template.content, !viewChanged)
  const hand = app.querySelector<HTMLElement>('.hand')
  if (hand) hand.scrollLeft = handScroll
  const dialog = app.querySelector<HTMLElement>('.modal')
  if (dialog) {
    dialog.setAttribute('role', 'dialog')
    dialog.setAttribute('aria-modal', 'true')
    const title = dialog.querySelector('h2')
    if (title) dialog.setAttribute('aria-label', title.textContent ?? 'Dialog')
  }
  const action = closing ? modalReturnAction : activeAction
  const scope = dialog ?? app
  const matching = action
    ? Array.from(scope.querySelectorAll<HTMLElement>('[data-action]')).find(
        (el) => el.dataset.action === action && !el.hasAttribute('disabled'),
      )
    : null
  const focusTarget = opening
    ? dialog?.querySelector<HTMLElement>('button:not([disabled])')
    : (matching ??
      (dialog && active ? dialog.querySelector<HTMLElement>('button:not([disabled])') : null))
  focusTarget?.focus({ preventScroll: true })
  if (closing) modalReturnAction = null
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const main = app.querySelector('main')
    if (viewChanged && renderedView && main)
      animate(main, { opacity: [0.82, 1], translateY: [5, 0], duration: 240, ease: 'outQuad' })
    if (opening && dialog)
      animate(dialog, { opacity: [0.8, 1], translateY: [7, 0], duration: 220, ease: 'outQuad' })
    if (viewChanged && view === 'home') animateHome(app)
  }
  renderedView = view
  renderedModal = modal
}
let noticeTimer: ReturnType<typeof setTimeout> | undefined
function message(s: string) {
  notice = s
  render()
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    notice = ''
    render()
  }, 2600)
}
function finish(won: boolean) {
  if (!run?.duel) return
  run.hp = Math.max(0, run.duel.playerLP)
  delete run.duel
  sound(won ? 'win' : 'lose')
  if (run.sideDuel) {
    const id = run.sideDuel
    const repeat = run.sideRepeat
    delete run.sideDuel
    delete run.sideRepeat
    if (won) {
      const w = ensureWorld()
      if (repeat) {
        run.screen = 'map'
        save()
        message(
          'Du hast das Rückduell gewonnen! Für Rückkämpfe gibt es keine weiteren Belohnungen.',
        )
        return
      }
      if (!w.sideWins.includes(id)) w.sideWins.push(id)
      run.starChips!++
      meta.shards++
      run.gold += 40
      const signature = byId(worldNpcs[id].card!)
      run.offers = [
        signature,
        ...randomCards(3)
          .filter((c) => c.id !== signature.id)
          .slice(0, 2),
      ]
      run.rewardKind = 'side'
      run.screen = 'reward'
    } else {
      run.won = false
      run.screen = 'end'
    }
    save()
    return
  }
  let next: CutsceneState['next'] = 'end'
  if (won) {
    run.starChips = (run.starChips ?? priorStarChips(run)) + 1
    run.hp = Math.min(4000 + meta.upgrades.life * 500, run.hp + 500)
    meta.shards += 2
    run.gold += 60
    if (run.stage === 4) {
      meta.shards += 3
      meta.wins++
      run.won = true
    } else {
      run.offers = randomCards(3)
      run.rewardKind = 'tournament'
      next = 'reward'
    }
  } else run.won = false
  startCutscene(won ? 'victory' : 'defeat', next)
}
function check() {
  if (!run?.duel) return true
  if (run.duel.enemyLP <= 0) {
    finish(true)
    return true
  }
  if (run.duel.playerLP <= 0) {
    finish(false)
    return true
  }
  return false
}
function enemyTurn() {
  if (!run?.duel) return
  const outcome = resolveEnemyTurn(run.duel, meta.upgrades.power * 100)
  if (outcome === 'continue') selectedField = null
  else finish(outcome === 'win')
}
app.addEventListener('input', (e) => {
  if (e.target instanceof HTMLElement && e.target.id === 'catalog-search') filterCatalog(app)
})
app.addEventListener('change', (e) => {
  if (e.target instanceof HTMLElement && e.target.id === 'catalog-type') filterCatalog(app)
})
app.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action]')
  if (!el) return
  e.preventDefault()
  const [action, arg] = el.dataset.action!.split(':')
  const previousEnemies =
    action === 'endturn' ? run?.duel?.enemy.map((unit) => unit.card.id) : undefined
  const beforeLife = run?.duel ? { player: run.duel.playerLP, enemy: run.duel.enemyLP } : null
  const selection = run?.duel?.selected
  const summonsMonster =
    (action === 'play' || action === 'set') &&
    selection !== null &&
    selection !== undefined &&
    run?.duel?.hand[selection]?.type === 'monster'
  if (action === 'music') {
    musicEnabled = !musicEnabled
    localStorage.setItem('duel-chronicles-music', JSON.stringify(musicEnabled))
    syncMusic()
    render()
    return
  }
  if (action === 'sound') {
    soundEnabled = !soundEnabled
    localStorage.setItem('duel-chronicles-sound', JSON.stringify(soundEnabled))
    if (soundEnabled) sound('select')
    render()
    return
  }
  if (action === 'play')
    sound(
      run?.duel?.selected !== null && run?.duel?.hand[run.duel.selected!]?.type === 'monster'
        ? 'summon'
        : 'spell',
    )
  else if (action === 'attack' || action === 'direct') sound('attack')
  else if (action === 'buy' || action === 'heal' || action === 'upgrade' || action === 'reward')
    sound('buy')
  else sound('select')
  if (action === 'home' || action === 'savehome') {
    save()
    screen = 'home'
    run = null
    modal = ''
    inspectedOffer = null
    selectedField = null
  } else if (action === 'catalog') {
    if (screen !== 'catalog') catalogReturnScreen = screen
    modal = ''
    screen = 'catalog'
  } else if (action === 'catalog-back') {
    screen = catalogReturnScreen
  } else if (action === 'slots') {
    screen = 'slots'
    run = null
  } else if (action === 'meta') {
    screen = 'meta'
    run = null
  } else if (action === 'slot') {
    selectedField = null
    selectedSlot = Number(arg)
    run = read<Run | null>(slotKey(selectedSlot), null)
    if (run) {
      run = migrateRun(run)
      run.starChips ??= priorStarChips(run)
    }
    if (!run || run.screen === 'end') {
      run = {
        slot: selectedSlot,
        stage: 0,
        gold: 60 + meta.upgrades.gold * 30,
        starChips: 0,
        deck: [],
        hp: 4000 + meta.upgrades.life * 500,
        screen: 'draft',
      }
      run.draftOffers = makeDraftOffers(run.deck)
      meta.runs++
      save()
    }
    screen = 'run'
  } else if (action === 'draft-pick') {
    if (!run || run.screen !== 'draft') return
    const index = Number(arg)
    if (!Number.isInteger(index) || index < 0 || index >= (run.draftOffers?.length ?? 0)) return
    run.deck.push(run.draftOffers![index])
    if (run.deck.length >= DRAFT_SIZE) {
      delete run.draftOffers
      run.screen = 'map'
    } else run.draftOffers = makeDraftOffers(run.deck)
    save()
  } else if (action === 'draft-auto') {
    if (!run || run.screen !== 'draft') return
    run.deck = finishDraftAutomatically(run.deck)
    delete run.draftOffers
    run.screen = 'map'
    save()
  } else if (action === 'delete') {
    if (confirm('Diesen Spielstand wirklich löschen?')) {
      localStorage.removeItem(slotKey(Number(arg)))
    }
  } else if (action === 'upgrade') {
    const id = arg as keyof Meta['upgrades']
    const lv = meta.upgrades[id],
      cost = (lv + 1) * 3
    if (lv < 3 && meta.shards >= cost) {
      meta.shards -= cost
      meta.upgrades[id]++
      save()
    }
  } else if (action === 'duel') {
    if (!run || modal !== 'rival' || (run.starChips ?? run.stage * 2) < chipsNeeded[run.stage])
      return
    modal = ''
    startCutscene('before', 'duel')
  } else if (action === 'scene-next') {
    advanceCutscene()
    return
  } else if (action === 'scene-skip') {
    advanceCutscene(true)
    return
  } else if (action === 'move') {
    moveWorld(arg as WorldState['facing'])
    return
  } else if (action === 'walk') {
    const [x, y] = arg.split(',').map(Number)
    if (Number.isInteger(x) && Number.isInteger(y)) walkToWorldTile(x, y)
    return
  } else if (action === 'interact') {
    interactWorld()
    return
  } else if (action === 'inspect-shop' || action === 'inspect-reward') {
    const source = action === 'inspect-shop' ? 'shop' : 'reward',
      index = Number(arg)
    if (run?.screen === source && Number.isInteger(index) && run.offers?.[index]) {
      inspectedOffer = { source, index }
      modal = 'inspect'
    }
  } else if (action === 'seriesmusic') {
    seriesOpen = !seriesOpen
    syncMusic()
    render()
    return
  } else if (action === 'rules' || action === 'deck' || action === 'worldmap') {
    modal = action
  } else if (action === 'npc-action') {
    npcAction(arg)
    render()
    return
  } else if (action === 'close') {
    modal = ''
    inspectedOffer = null
    syncMusic()
  } else if (action === 'trim' && run) {
    const index = Number(arg)
    if (
      run.screen === 'map' &&
      Number.isInteger(index) &&
      index >= 0 &&
      index < run.deck.length &&
      run.deck.length > deckMinimum &&
      run.gold >= removalCost
    ) {
      const removed = run.deck.splice(index, 1)[0]
      run.gold -= removalCost
      message(`${removed.name} wurde aus dem Deck entfernt.`)
    }
  } else if (action === 'hand' && run?.duel) {
    run.duel.selected = Number(arg)
    selectedField = null
  } else if (action === 'selectfield' && run?.duel) {
    const i = Number(arg),
      d = run.duel,
      u = d.field[i]
    if (!u) return
    selectedField = i
    d.selected = null
    d.log = isDefense(u)
      ? 'Monster in Verteidigung gewählt. Du kannst seine Position wechseln.'
      : u.attacked
        ? 'Dieses Monster hat bereits angegriffen.'
        : d.turn === 1
          ? 'Im ersten Zug sind keine Angriffe erlaubt.'
          : 'Wähle ein gegnerisches Monster als Angriffsziel.'
  } else if (action === 'position' && run?.duel && selectedField !== null) {
    const d = run.duel,
      u = d.field[selectedField]
    if (!u || u.changedTurn === d.turn || u.attacked) return
    u.position = isDefense(u) ? 'attack' : 'defense'
    u.faceDown = false
    u.changedTurn = d.turn
    d.log = `${u.card.name} wechselt in ${isDefense(u) ? 'Verteidigung' : 'Angriffsposition'}.`
  } else if (action === 'set' && run?.duel) {
    if (!setSelectedCard(run.duel, meta)) return
  } else if (action === 'activate-set' && run?.duel) {
    if (!activateSetCard(run.duel, meta, Number(arg), message)) return
  } else if (action === 'play' && run?.duel) {
    if (!playSelectedCard(run.duel, meta, message)) return
  } else if ((action === 'attack' || action === 'direct') && run?.duel && selectedField !== null) {
    if (!performAttack(run.duel, selectedField, action, Number(arg), meta)) return
    selectedField = null
    if (check()) {
      render()
      return
    }
  } else if (action === 'endturn' && run?.duel) {
    enemyTurn()
  } else if (action === 'reward' && run && run.offers?.[Number(arg)]) {
    modal = ''
    inspectedOffer = null
    ensureWorld()
    run.deck.push(run.offers[Number(arg)])
    if (run.rewardKind !== 'side') run.stage++
    run.screen = 'map'
    delete run.offers
    delete run.rewardKind
    run.worldShop = false
  } else if (action === 'buy' && run) {
    if (buyOffer(Number(arg))) {
      modal = ''
      inspectedOffer = null
    }
  } else if (action === 'heal' && run && run.gold >= 40) {
    const w = ensureWorld(),
      healKey = `${w.region}-${run.stage}`
    if (!w.healed!.includes(healKey) && run.hp < 4000 + meta.upgrades.life * 500) {
      run.hp = Math.min(4000 + meta.upgrades.life * 500, run.hp + 800)
      run.gold -= 40
      w.healed!.push(healKey)
    }
  } else if (action === 'next' && run) {
    if (!run.worldShop) run.stage++
    run.screen = 'map'
    delete run.offers
    delete run.soldOffers
    run.worldShop = false
  }
  save()
  render()
  animateAction(app, summonsMonster ? 'summon' : action)
  if (previousEnemies && run?.screen === 'duel' && run.duel?.enemy.length) {
    const enemies = run.duel.enemy
    const last = enemies[enemies.length - 1].card.id
    const previousCount = previousEnemies.filter((id) => id === last).length
    const currentCount = enemies.filter((unit) => unit.card.id === last).length
    if (currentCount > previousCount) animateEnemySummon(app)
  }
  if (beforeLife && run?.screen === 'duel' && run.duel) {
    animateLifeChange(app, beforeLife, { player: run.duel.playerLP, enemy: run.duel.enemyLP })
  }
})
render()

window.addEventListener('keydown', (e) => {
  if (screen !== 'run' || run?.screen !== 'map' || modal) return
  const directions: Record<string, WorldState['facing']> = {
    arrowup: 'up',
    w: 'up',
    arrowdown: 'down',
    s: 'down',
    arrowleft: 'left',
    a: 'left',
    arrowright: 'right',
    d: 'right',
  }
  const key = e.key.toLowerCase()
  if (directions[key]) {
    e.preventDefault()
    moveWorld(directions[key])
  } else if ((key === ' ' || key === 'enter') && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    interactWorld()
  }
})

window.addEventListener('keydown', (e) => {
  if (screen !== 'run' || run?.screen !== 'cutscene' || modal || e.repeat) return
  if (e.key === 'Escape') {
    e.preventDefault()
    advanceCutscene(true)
  } else if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    advanceCutscene()
  }
})
window.addEventListener('keydown', (e) => {
  if (!modal) return
  if (e.key === 'Escape') {
    e.preventDefault()
    modal = ''
    inspectedOffer = null
    syncMusic()
    render()
    return
  }
  if (e.key !== 'Tab') return
  const buttons = Array.from(
    app.querySelectorAll<HTMLElement>(
      '.modal button:not([disabled]), .modal a[href], .modal iframe',
    ),
  )
  if (!buttons.length) return
  const first = buttons[0],
    last = buttons[buttons.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
})
