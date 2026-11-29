/** A quiet, locally generated looping soundtrack. Playback starts only after a gesture. */
export class BackgroundMusic {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  private nextTime = 0
  private step = 0

  start(): void {
    if (this.timer !== null) return
    try {
      const ctx = (this.context ??= new AudioContext())
      if (ctx.state === 'suspended') void ctx.resume().catch(() => this.stop())
      const master = ctx.createGain()
      master.gain.setValueAtTime(0, ctx.currentTime)
      master.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.7)
      master.connect(ctx.destination)
      this.master = master
      this.nextTime = ctx.currentTime + 0.08
      this.step = 0
      this.schedule()
      this.timer = setInterval(() => this.schedule(), 160)
    } catch {
      this.stop()
    }
  }

  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer)
      this.timer = null
    }
    const ctx = this.context,
      master = this.master
    this.master = null
    if (ctx && master) {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime)
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.12)
        setTimeout(() => master.disconnect(), 800)
      } catch {
        master.disconnect()
      }
    }
  }

  private note(
    frequency: number,
    start: number,
    duration: number,
    volume: number,
    type: OscillatorType,
  ): void {
    const ctx = this.context,
      master = this.master
    if (!ctx || !master) return
    const oscillator = ctx.createOscillator(),
      envelope = ctx.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, start)
    envelope.gain.setValueAtTime(0.0001, start)
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.05)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    oscillator.connect(envelope)
    envelope.connect(master)
    oscillator.start(start)
    oscillator.stop(start + duration + 0.03)
    oscillator.onended = () => {
      oscillator.disconnect()
      envelope.disconnect()
    }
  }

  private schedule(): void {
    const ctx = this.context
    if (!ctx || !this.master) return
    // D-phrygian motif and a slow bass, leaving space for the duel effects.
    const melody = [
      293.66, 0, 349.23, 392, 0, 349.23, 311.13, 0, 293.66, 0, 440, 392, 349.23, 311.13, 0, 293.66,
    ]
    while (this.nextTime < ctx.currentTime + 0.45) {
      const index = this.step % melody.length,
        frequency = melody[index]
      if (frequency) this.note(frequency, this.nextTime, 0.55, 0.1, 'sine')
      if (index % 4 === 0)
        this.note(index < 8 ? 146.83 : 130.81, this.nextTime, 1.1, 0.08, 'triangle')
      if (index === 0 || index === 8)
        this.note(index === 0 ? 220 : 196, this.nextTime, 1.7, 0.035, 'sine')
      this.step++
      this.nextTime += 0.31
    }
  }
}
