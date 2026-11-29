import { animate, stagger, utils } from 'animejs'

export function animateAction(app: HTMLElement, action: string) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const animateIf = (selector: string, params: Parameters<typeof animate>[1]) => {
    const targets = app.querySelectorAll(selector)
    if (targets.length) animate(targets, params)
  }
  if (action === 'duel')
    animateIf('.hand .game-card', {
      opacity: [0, 1],
      translateY: [24, 0],
      delay: stagger(45),
      duration: 320,
      ease: 'outQuad',
    })
  if (action === 'summon')
    animateIf('.field-row:not(.enemy-field) .field-card:last-of-type', {
      translateY: [10, 0],
      opacity: [0.7, 1],
      duration: 360,
      ease: 'outQuad',
    })
  if (action === 'attack' || action === 'direct') {
    const strike = app.querySelector<HTMLElement>('.duel-strike')
    if (strike) {
      utils.remove(strike)
      animate(strike, {
        opacity: [0, 0.85, 0],
        scaleX: [0.5, 1, 1.12],
        duration: 560,
        ease: 'outQuad',
      })
    }
  }
  if (action === 'position')
    animateIf('.field-row:not(.enemy-field) .field-card.chosen', {
      rotateY: [0, 80, 0],
      duration: 440,
      ease: 'inOutQuad',
    })
  if (action === 'endturn')
    animateIf('.turn-pill', { opacity: [0.65, 1], duration: 420, ease: 'outQuad' })
  if (action === 'buy' || action === 'heal' || action === 'upgrade')
    animateIf('.resources, .meta-balance', { scale: [1, 1.04, 1], duration: 300, ease: 'outQuad' })
  if (action === 'hand' || action === 'selectfield')
    animateIf('.selected-card-detail', { opacity: [0.82, 1], duration: 200, ease: 'outQuad' })
}
export function animateHome(app: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const portraits = app.querySelectorAll('.home-portrait')
  if (portraits.length)
    animate(portraits, {
      opacity: [0.8, 1],
      translateY: [12, 0],
      delay: stagger(75),
      duration: 650,
      ease: 'outQuad',
    })
}

export function animateScene(app: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const dialogue = app.querySelector('.scene-dialogue')
  if (dialogue)
    animate(dialogue, { opacity: [0, 1], translateY: [8, 0], duration: 260, ease: 'outQuad' })
}

export type DuelLifePoints = { player: number; enemy: number }

export function animateLifeChange(app: HTMLElement, before: DuelLifePoints, after: DuelLifePoints) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const side of ['player', 'enemy'] as const) {
    const difference = after[side] - before[side]
    if (!difference) continue
    const panel = app.querySelector<HTMLElement>(
      side === 'enemy' ? '.enemy-bar .lp' : '.player-bar:not(.enemy-bar) .lp',
    )
    const delta = panel?.querySelector<HTMLElement>('.lp-delta')
    const value = panel?.querySelector<HTMLElement>('b')
    if (delta) {
      utils.remove(delta)
      delta.textContent = `${difference > 0 ? '+' : ''}${difference}`
      delta.classList.toggle('is-heal', difference > 0)
      animate(delta, {
        opacity: [0, 1, 1, 0],
        translateY: [8, -8, -20, -30],
        duration: 1100,
        ease: 'outQuad',
      })
    }
    if (value) {
      utils.remove(value)
      animate(value, { scale: [1, 1.13, 1], duration: 500, ease: 'outQuad' })
    }
  }
}

export function animateEnemySummon(app: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const cards = app.querySelectorAll<HTMLElement>('.enemy-field .field-card')
  const card = cards[cards.length - 1]
  if (card) {
    utils.remove(card)
    animate(card, {
      translateY: [-16, 0],
      opacity: [0.55, 1],
      scale: [0.94, 1],
      duration: 460,
      ease: 'outQuad',
    })
  }
}
