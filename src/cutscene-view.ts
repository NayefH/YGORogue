import { btn } from './components'
import { portraits, rivals, story } from './story'
import { worldNpcs } from './world'
import type { Line, Run } from './types'

export function sceneLines(run: Run): Line[] {
  if (run.cutscene?.kind === 'before' && run.sideDuel && worldNpcs[run.sideDuel])
    return [
      {
        speaker: 'rival',
        text: run.sideRepeat
          ? `${worldNpcs[run.sideDuel].used} Lass uns noch einmal duellieren!`
          : worldNpcs[run.sideDuel].dialogue,
      },
    ]
  return story[run.cutscene!.kind][run.stage]
}

export function cutsceneView(run: Run | null) {
  if (!run?.cutscene) return ''
  const scene = run.cutscene,
    side = scene.kind === 'before' && run.sideDuel ? worldNpcs[run.sideDuel] : null,
    r = side ?? rivals[run.stage],
    lines = sceneLines(run),
    line = lines[scene.index],
    isRival = line.speaker === 'rival',
    speaker = isRival ? r.name : line.speaker === 'player' ? 'Du' : 'Erzählung',
    label =
      scene.kind === 'before'
        ? 'VOR DEM DUELL'
        : scene.kind === 'victory'
          ? 'NACH DEM SIEG'
          : 'NACH DEM DUELL'
  return /* HTML */ `<main class="cutscene-page">
    <div class="scene-header">
      <div>
        <span class="section-kicker">${label} · RUNDE ${run.stage + 1} / 5</span>
        <h1>${r.name}</h1>
      </div>
      ${btn('scene-skip', 'ÜBERSPRINGEN →', 'ghost small')}
    </div>
    <section class="scene-stage scene-${run.stage}">
      <div class="scene-landscape"></div>
      <div class="scene-portrait ${isRival ? 'speaking' : ''}">
        <div class="portrait-fallback" aria-hidden="true">
          ${r.name
            .split(' ')
            .map((n) => n[0])
            .join('')}
        </div>
        ${side ? `<div class="scene-npc-portrait portrait-${run.sideDuel}" role="img" aria-label="${r.name}"></div>` : `<img src="${portraits[run.stage]}" alt="${r.name}" onerror="this.hidden=true" />`}
      </div>
      <div class="scene-dialogue" aria-live="polite">
        <div class="speaker-label">${speaker}</div>
        <p>${line.text}</p>
        <div class="scene-bottom">
          <span>${scene.index + 1} / ${lines.length}</span
          >${btn('scene-next', scene.index === lines.length - 1 ? (scene.next === 'duel' ? 'ZUM DUELL →' : 'WEITER →') : 'WEITER →', 'primary small')}
        </div>
      </div>
    </section>
  </main>`
}
