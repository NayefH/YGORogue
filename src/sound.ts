export type SoundKind = 'select' | 'summon' | 'attack' | 'spell' | 'win' | 'lose' | 'buy'

let audioContext: AudioContext | null = null
export function playSound(kind: SoundKind, enabled: boolean) {
  if (!enabled) return
  try {
    audioContext ??= new AudioContext()
    if (audioContext.state === 'suspended') void audioContext.resume()
    const ctx = audioContext,
      now = ctx.currentTime
    const notes: Record<typeof kind, number[]> = {
      select: [480],
      summon: [260, 390, 560],
      attack: [210, 110],
      spell: [450, 620, 820],
      win: [392, 494, 587, 784],
      lose: [300, 240, 180],
      buy: [660, 880],
    }
    notes[kind].forEach((freq, i) => {
      const oscillator = ctx.createOscillator(),
        gain = ctx.createGain(),
        start = now + i * (kind === 'attack' ? 0.045 : 0.075)
      oscillator.type = kind === 'attack' ? 'sawtooth' : kind === 'summon' ? 'triangle' : 'sine'
      oscillator.frequency.setValueAtTime(freq, start)
      if (kind === 'attack')
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(50, freq / 2), start + 0.14)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.045, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.17)
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.start(start)
      oscillator.stop(start + 0.18)
    })
  } catch {
    /* Audio is optional if the browser cannot create a context. */
  }
}
