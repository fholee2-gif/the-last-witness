import type { Settings } from './types'

export type AmbienceMood = 'menu' | 'rain' | 'tension' | 'room' | 'docks' | 'none'
export type SfxName =
  | 'click'
  | 'select'
  | 'evidence'
  | 'objective'
  | 'fail'
  | 'success'
  | 'suspense'
  | 'door'
  | 'thunder'
  | 'page'

/* Every sound is generated at runtime with the Web Audio API.
   No samples, no licences and no paid audio libraries. */
class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private musicGain: GainNode | null = null
  private sfxGain: GainNode | null = null
  private ambientNodes: AudioNode[] = []
  private ambientTimers: number[] = []
  private noiseBuffer: AudioBuffer | null = null
  private settings: Settings | null = null

  configure(settings: Settings): void {
    this.settings = settings
    if (this.musicGain && this.sfxGain) {
      const now = this.ctx?.currentTime ?? 0
      this.musicGain.gain.setTargetAtTime(settings.music * 0.5, now, 0.1)
      this.sfxGain.gain.setTargetAtTime(settings.sfx * 0.8, now, 0.1)
    }
  }

  /** Must be called from a user gesture the first time. */
  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0.9
    this.master.connect(ctx.destination)
    this.musicGain = ctx.createGain()
    this.musicGain.connect(this.master)
    this.sfxGain = ctx.createGain()
    this.sfxGain.connect(this.master)
    if (this.settings) this.configure(this.settings)
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.noiseBuffer = buffer
  }

  private now(): number {
    return this.ctx?.currentTime ?? 0
  }

  private noiseSource(): AudioBufferSourceNode | null {
    if (!this.ctx || !this.noiseBuffer) return null
    const source = this.ctx.createBufferSource()
    source.buffer = this.noiseBuffer
    source.loop = true
    return source
  }

  private clearAmbience(): void {
    for (const timer of this.ambientTimers) window.clearTimeout(timer)
    this.ambientTimers = []
    for (const node of this.ambientNodes) {
      try {
        if (node instanceof AudioBufferSourceNode) node.stop()
        node.disconnect()
      } catch {
        /* already stopped */
      }
    }
    this.ambientNodes = []
  }

  setAmbience(mood: AmbienceMood): void {
    if (!this.ctx || !this.musicGain) return
    this.clearAmbience()
    if (mood === 'none') return
    const ctx = this.ctx
    const target = this.musicGain

    if (mood === 'rain' || mood === 'docks') {
      const noise = this.noiseSource()
      if (noise) {
        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = mood === 'docks' ? 700 : 1500
        const gain = ctx.createGain()
        gain.gain.value = mood === 'docks' ? 0.1 : 0.07
        noise.connect(filter).connect(gain).connect(target)
        noise.start()
        this.ambientNodes.push(noise, filter, gain)
      }
      const wind = this.noiseSource()
      if (wind) {
        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = 400
        filter.Q.value = 0.6
        const gain = ctx.createGain()
        gain.gain.value = 0.02
        const lfo = ctx.createOscillator()
        lfo.frequency.value = 0.08
        const lfoGain = ctx.createGain()
        lfoGain.gain.value = 180
        lfo.connect(lfoGain).connect(filter.frequency)
        lfo.start()
        wind.connect(filter).connect(gain).connect(target)
        wind.start()
        this.ambientNodes.push(wind, filter, gain, lfo, lfoGain)
      }
    }

    if (mood === 'menu' || mood === 'tension' || mood === 'room') {
      const base = mood === 'tension' ? 48 : 55
      const oscA = ctx.createOscillator()
      oscA.type = 'sine'
      oscA.frequency.value = base
      const oscB = ctx.createOscillator()
      oscB.type = 'triangle'
      oscB.frequency.value = base * 1.5
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 320
      const gain = ctx.createGain()
      gain.gain.value = mood === 'tension' ? 0.05 : 0.035
      oscA.connect(filter)
      oscB.connect(filter)
      filter.connect(gain).connect(target)
      oscA.start()
      oscB.start()
      this.ambientNodes.push(oscA, oscB, filter, gain)

      if (mood === 'tension') {
        const pulse = ctx.createOscillator()
        pulse.frequency.value = 0.5
        const pulseGain = ctx.createGain()
        pulseGain.gain.value = 0.02
        pulse.connect(pulseGain).connect(gain.gain)
        pulse.start()
        this.ambientNodes.push(pulse, pulseGain)
      }
    }

    if (mood === 'room') {
      const hum = ctx.createOscillator()
      hum.type = 'sawtooth'
      hum.frequency.value = 100
      const humFilter = ctx.createBiquadFilter()
      humFilter.type = 'lowpass'
      humFilter.frequency.value = 200
      const humGain = ctx.createGain()
      humGain.gain.value = 0.012
      hum.connect(humFilter).connect(humGain).connect(target)
      hum.start()
      this.ambientNodes.push(hum, humFilter, humGain)
    }
  }

  private envelope(gain: GainNode, peak: number, attack: number, decay: number): void {
    const t = this.now()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  }

  private tone(freq: number, type: OscillatorType, peak: number, attack: number, decay: number, bendTo?: number): void {
    if (!this.ctx || !this.sfxGain) return
    const ctx = this.ctx
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq, this.now())
    if (bendTo) osc.frequency.exponentialRampToValueAtTime(bendTo, this.now() + attack + decay)
    const gain = ctx.createGain()
    this.envelope(gain, peak, attack, decay)
    osc.connect(gain).connect(this.sfxGain)
    osc.start()
    osc.stop(this.now() + attack + decay + 0.05)
  }

  private hiss(peak: number, frequency: number, decay: number): void {
    if (!this.ctx || !this.sfxGain) return
    const source = this.noiseSource()
    if (!source) return
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    const gain = this.ctx.createGain()
    this.envelope(gain, peak, 0.01, decay)
    source.connect(filter).connect(gain).connect(this.sfxGain)
    source.start()
    source.stop(this.now() + decay + 0.1)
  }

  sfx(name: SfxName): void {
    if (!this.ctx) return
    switch (name) {
      case 'click':
        this.tone(420, 'triangle', 0.06, 0.005, 0.06)
        break
      case 'select':
        this.tone(520, 'sine', 0.07, 0.005, 0.1, 660)
        break
      case 'page':
        this.hiss(0.05, 2400, 0.12)
        break
      case 'evidence':
        this.tone(392, 'sine', 0.1, 0.01, 0.35, 587)
        this.tone(587, 'sine', 0.05, 0.12, 0.4)
        break
      case 'objective':
        this.tone(523, 'triangle', 0.06, 0.01, 0.2, 659)
        break
      case 'door':
        this.tone(90, 'sawtooth', 0.08, 0.01, 0.3, 55)
        this.hiss(0.03, 300, 0.3)
        break
      case 'suspense':
        this.tone(60, 'sine', 0.12, 0.3, 1.4)
        this.tone(90, 'triangle', 0.04, 0.5, 1.2)
        break
      case 'thunder':
        this.hiss(0.18, 120, 1.6)
        this.tone(45, 'sine', 0.14, 0.05, 1.8)
        break
      case 'fail':
        this.tone(220, 'sawtooth', 0.08, 0.01, 0.5, 110)
        this.tone(110, 'sine', 0.12, 0.15, 1.0)
        break
      case 'success':
        this.tone(392, 'sine', 0.08, 0.01, 0.5)
        this.tone(523, 'sine', 0.07, 0.15, 0.6)
        this.tone(659, 'sine', 0.06, 0.3, 0.9)
        break
    }
  }

  speak(text: string, voice?: { pitch: number; rate: number }): void {
    if (!this.settings?.voice || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.pitch = voice?.pitch ?? 1
      utterance.rate = voice?.rate ?? 1
      utterance.volume = 0.6
      window.speechSynthesis.speak(utterance)
    } catch {
      /* voice is a bonus; never block the game */
    }
  }

  stopSpeaking(): void {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  }
}

export const audio = new AudioEngine()
