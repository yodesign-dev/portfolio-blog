// Bộ phát âm thanh của trang /chill — chạy hoàn toàn trên trình duyệt.
//
// Sơ đồ:
//   bài mp3  → <audio> ─────────────────────────────┐
//   bài synth → trackBus → lọc lo-fi → saturate ────┼→ master (âm lượng) → analyser → loa
//                        ↘ reverb ──────────────────┘
//   ambience (mưa / tiếng phố / tiếng quán / mèo gừ gừ) → gain riêng từng kênh → loa
//   (âm lượng riêng, không theo nhạc — xem mix.ts)
//   "loa" ở trên = out: 1 gain chung để hẹn giờ tắt nhạc làm nhỏ dần cả nhạc lẫn tiếng nền

import type {SynthSpec, Track} from './tracks'
import type {Mix} from './mix'

export type Ambience = 'street' | 'rain' | 'quiet'
export type StreetSound = 'whoosh' | 'whoosh-big' | 'horn' | 'bark' | 'thunder' | 'train-horn' | 'train' | 'boat' | 'church-bell' | 'firework'

// Tiếng tàu thu sẵn (CassetteAI qua Figma Weave, đã cắt + cân âm lượng, mono):
// còi vọng xa và cả đoàn chạy qua (~30 giây: nhỏ lúc tới, to nhất khi đầu máy ngang
// cửa sổ, nhỏ dần khi toa cuối đi khỏi). Chỉ tải khi ở phố đường tàu; chưa tải xong
// thì phát tạm tiếng tổng hợp trong streetSound. `gain` cân với tiếng xe / còi xe máy
// Phố cổ: mái chèo lặp theo đò đi qua khung. Chưa tải xong thì bỏ qua lần đó
const SAMPLE_SFX = {
  'train-horn': {src: '/chill/sfx/train-horn.mp3', gain: 0.7},
  train: {src: '/chill/sfx/train-pass.mp3', gain: 0.9},
  boat: {src: '/chill/sfx/boat-oar.mp3', gain: 0.9},
} as const
type SampleSfx = keyof typeof SAMPLE_SFX

// Tiếng nền phố cổ, thay tiếng ồn xe cộ (nước vỗ bờ, người xa, CassetteAI, chỗ nối mờ dần).
// Chỉ tải khi ở phố cổ
const OLDTOWN_BED = {src: '/chill/sfx/oldtown-river.mp3', gain: 1.1}

// Tiếng quán lặp (CassetteAI qua Figma Weave: 2 bản 30 giây cân âm lượng rồi nối, chỗ nối
// mờ dần nên lặp liền mạch, ~56 giây, mono). Chỉ tải khi thanh "Tiếng quán" > 0.
// Hệ số cân với tiếng mưa tổng hợp ở cùng vị trí thanh trượt
const CAFE_SFX = {src: '/chill/sfx/cafe-room.mp3', gain: 1.6}

// Thời gian chồng mờ giữa 2 bài (giây)
const CROSSFADE = 5
// Đuôi vang dài nhất của delay (feedback 0.3) + reverb 2.6 giây
const FX_TAIL_MS = 6000

const midiToHz = (note: number) => 440 * Math.pow(2, (note - 69) / 12)

function noiseBuffer(ctx: AudioContext, seconds: number, color: 'white' | 'pink' | 'brown') {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    if (color === 'white') {
      data[i] = white
    } else if (color === 'brown') {
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    } else {
      b0 = 0.99765 * b0 + white * 0.099046
      b1 = 0.963 * b1 + white * 0.2965164
      b2 = 0.57 * b2 + white * 1.0526913
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2
    }
  }
  return buffer
}

// Tiếng "lạo xạo" của đĩa than: gần như im lặng, thỉnh thoảng 1 tiếng tách
function crackleBuffer(ctx: AudioContext) {
  const length = ctx.sampleRate * 4
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.015
    if (Math.random() < 0.0004) data[i] = (Math.random() * 2 - 1) * 0.8
  }
  return buffer
}

function impulseResponse(ctx: AudioContext, seconds: number) {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3)
    }
  }
  return buffer
}

export class ChillAudio {
  onEnded: (() => void) | null = null
  // Bài sắp hết (còn CROSSFADE giây) → nơi gọi chuyển bài để chồng mờ liền mạch
  onNearEnd: (() => void) | null = null

  private ctx: AudioContext | null = null
  private catCtx: AudioContext | null = null
  private master!: GainNode
  // Cổng ra chung của nhạc + tiếng nền (không gồm tiếng mèo / chuông phin) — hẹn giờ tắt nhạc
  private out!: GainNode
  private analyser!: AnalyserNode
  private tone!: BiquadFilterNode
  private reverb!: ConvolverNode
  private reverbGain!: GainNode
  private fxOn = false
  private fxTimer: ReturnType<typeof setTimeout> | null = null
  private delay!: DelayNode
  private wobble!: GainNode
  private crackle!: GainNode
  private white!: AudioBuffer
  private rainGain!: GainNode
  private streetGain!: GainNode
  private sfxGain!: GainNode
  private cafeGain!: GainNode
  private purrGain!: GainNode
  // Tiếng quán: đã bắt đầu tải / giải mã (1 lần), đang phát
  private cafeLoading = false
  private cafeOn = false
  // Bản trộn riêng của người xem; null = theo cảnh (ambienceLevel + ambience)
  private mix: Mix | null = null
  // 2 "đầu đĩa" luân phiên để bài mới to dần trong khi bài cũ nhỏ dần (crossfade)
  private decks: {el: HTMLAudioElement; gain: GainNode}[] = []
  private active = 0
  private nearEndFired = false
  private sfxIn: AudioNode | null = null
  // File tiếng tàu: đã tải (chưa cần AudioContext) · đã giải mã (null = đang giải mã)
  private sfxFiles = new Map<SampleSfx, Promise<ArrayBuffer | null>>()
  private sfxBuffers = new Map<SampleSfx, AudioBuffer | null>()
  private bedGain!: GainNode
  private oldtown = false
  private bedLoading = false

  private track: Track | null = null
  private trackBus: GainNode | null = null
  private playing = false
  private timer: ReturnType<typeof setInterval> | null = null
  private step = 0
  private nextTime = 0
  // Vị trí phát của bài synth = offset + (thời gian đã chạy từ lần resume)
  private offset = 0
  private resumedAt = 0

  private volume = 0.7
  private ambienceLevel = 0.35
  private ambience: Ambience = 'street'

  get isPlaying() {
    return this.playing
  }

  // AudioContext đang chạy (ra tiếng được). Treo (suspended) thì phần tử audio vẫn "phát" nhưng
  // không ra loa, vì tiếng đi qua đồ thị của context — gặp khi play() không nằm trong cú bấm (Safari)
  get contextRunning() {
    return this.ctx?.state === 'running'
  }

  // AudioContext chỉ được tạo sau thao tác của người dùng (chính sách autoplay)
  private ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return this.ctx
    }
    const ctx = new AudioContext()
    this.ctx = ctx

    this.analyser = ctx.createAnalyser()
    this.analyser.fftSize = 64
    this.analyser.smoothingTimeConstant = 0.8
    this.out = ctx.createGain()
    this.out.connect(ctx.destination)
    this.analyser.connect(this.out)

    this.master = ctx.createGain()
    this.master.gain.value = this.volume * this.volume
    this.master.connect(this.analyser)

    // Chuỗi lo-fi cho bài synth: lọc bớt treble + saturate nhẹ
    this.tone = ctx.createBiquadFilter()
    this.tone.type = 'lowpass'
    this.tone.frequency.value = 2400
    const shaper = ctx.createWaveShaper()
    const curve = new Float32Array(1024)
    for (let i = 0; i < curve.length; i++) {
      curve[i] = Math.tanh(((i / curve.length) * 2 - 1) * 1.6)
    }
    shaper.curve = curve
    this.tone.connect(shaper).connect(this.master)

    this.reverb = ctx.createConvolver()
    this.reverb.buffer = impulseResponse(ctx, 2.6)
    // Chưa nối vào master: convolver nối ra loa là chạy liên tục kể cả khi không có
    // tiếng vào (đo ~11% CPU), mà chỉ bài synth mới gửi tiếng qua đây → setFx()
    this.reverbGain = ctx.createGain()
    this.reverbGain.gain.value = 0.35
    this.reverb.connect(this.reverbGain)

    this.delay = ctx.createDelay(1)
    const feedback = ctx.createGain()
    feedback.gain.value = 0.3
    this.delay.connect(feedback).connect(this.delay)
    this.delay.connect(this.reverb)

    // "Wow & flutter" — băng cassette hơi chao, gắn vào detune của mọi nốt
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.45
    this.wobble = ctx.createGain()
    this.wobble.gain.value = 7
    lfo.connect(this.wobble)
    lfo.start()

    this.white = noiseBuffer(ctx, 2, 'white')

    const crackleSrc = ctx.createBufferSource()
    crackleSrc.buffer = crackleBuffer(ctx)
    crackleSrc.loop = true
    this.crackle = ctx.createGain()
    this.crackle.gain.value = 0
    crackleSrc.connect(this.crackle).connect(this.master)
    crackleSrc.start()

    // Ambience đi thẳng ra loa, không bị âm lượng nhạc ảnh hưởng
    const rain = ctx.createBufferSource()
    rain.buffer = noiseBuffer(ctx, 4, 'pink')
    rain.loop = true
    const rainHp = ctx.createBiquadFilter()
    rainHp.type = 'highpass'
    rainHp.frequency.value = 400
    const rainLp = ctx.createBiquadFilter()
    rainLp.type = 'lowpass'
    rainLp.frequency.value = 5000
    this.rainGain = ctx.createGain()
    this.rainGain.gain.value = 0
    rain.connect(rainHp).connect(rainLp).connect(this.rainGain).connect(this.out)
    rain.start()

    const street = ctx.createBufferSource()
    street.buffer = noiseBuffer(ctx, 5, 'brown')
    street.loop = true
    const streetLp = ctx.createBiquadFilter()
    streetLp.type = 'lowpass'
    streetLp.frequency.value = 500
    this.streetGain = ctx.createGain()
    this.streetGain.gain.value = 0
    street.connect(streetLp).connect(this.streetGain).connect(this.out)
    street.start()

    this.bedGain = ctx.createGain()
    this.bedGain.gain.value = 0
    this.bedGain.connect(this.out)

    // Âm thanh ngoài phố (xe chạy qua, còi, chó sủa): lọc bớt treble như nghe
    // vọng qua cửa kính, âm lượng đi theo thanh Ambience
    const sfxLp = ctx.createBiquadFilter()
    sfxLp.type = 'lowpass'
    sfxLp.frequency.value = 1800
    this.sfxGain = ctx.createGain()
    this.sfxGain.gain.value = 0
    sfxLp.connect(this.sfxGain).connect(this.out)
    this.sfxIn = sfxLp

    // Tiếng quán: nút gain có sẵn, file chỉ tải khi thanh trượt > 0 (startCafe)
    this.cafeGain = ctx.createGain()
    this.cafeGain.gain.value = 0
    this.cafeGain.connect(this.out)

    // Mèo gừ gừ liên tục (như catSound 'purr' nhưng lặp mãi): tiếng ồn trầm, nhịp ~25 lần/
    // giây, phập phồng theo hơi thở ~3 giây một nhịp
    const purr = ctx.createBufferSource()
    purr.buffer = noiseBuffer(ctx, 2, 'brown')
    purr.loop = true
    const purrLp = ctx.createBiquadFilter()
    purrLp.type = 'lowpass'
    purrLp.frequency.value = 280
    const rumble = ctx.createGain()
    rumble.gain.value = 0.5
    const rumbleLfo = ctx.createOscillator()
    rumbleLfo.frequency.value = 25
    const rumbleDepth = ctx.createGain()
    rumbleDepth.gain.value = 0.5
    rumbleLfo.connect(rumbleDepth).connect(rumble.gain)
    const breath = ctx.createGain()
    breath.gain.value = 0.6
    const breathLfo = ctx.createOscillator()
    breathLfo.frequency.value = 0.33
    const breathDepth = ctx.createGain()
    breathDepth.gain.value = 0.35
    breathLfo.connect(breathDepth).connect(breath.gain)
    this.purrGain = ctx.createGain()
    this.purrGain.gain.value = 0
    purr.connect(purrLp).connect(rumble).connect(breath).connect(this.purrGain).connect(this.out)
    purr.start()
    rumbleLfo.start()
    breathLfo.start()

    this.applyAmbience()

    return ctx
  }

  // ---------- Tiếng tàu thu sẵn ----------

  // Tải trước file tiếng tàu (vd khi vào phố đường tàu) — chưa cần AudioContext
  preloadTrain() {
    void this.fetchSample('train-horn')
    void this.fetchSample('train')
  }

  // Vào / rời phố cổ: đổi tiếng nền, tải sẵn tiếng đò
  setOldtown(on: boolean) {
    this.oldtown = on
    if (on) {
      void this.fetchSample('boat')
    }
    this.applyAmbience()
  }

  private startBed(ctx: AudioContext) {
    if (this.bedLoading) return
    this.bedLoading = true
    void fetch(OLDTOWN_BED.src)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => ctx.decodeAudioData(data))
      .then((buf) => {
        const src = ctx.createBufferSource()
        src.buffer = buf
        src.loop = true
        src.connect(this.bedGain)
        src.start()
      })
      .catch(() => {
        this.bedLoading = false
      })
  }

  private fetchSample(kind: SampleSfx) {
    let file = this.sfxFiles.get(kind)
    if (!file) {
      file = fetch(SAMPLE_SFX[kind].src)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null)
      this.sfxFiles.set(kind, file)
    }
    return file
  }

  // Bản đã giải mã; chưa có thì bắt đầu giải mã cho lần sau và trả null (phát tiếng
  // tổng hợp lần này). Còi kêu trước tàu ~4 giây nên tiếng chạy qua thường kịp có
  private sampleBuffer(kind: SampleSfx) {
    const ready = this.sfxBuffers.get(kind)
    if (ready || this.sfxBuffers.has(kind) || !this.ctx) return ready ?? null
    this.sfxBuffers.set(kind, null)
    const ctx = this.ctx
    void this.fetchSample(kind)
      // decodeAudioData lấy luôn ArrayBuffer → giải mã bản sao để còn thử lại khi lỗi
      .then((data) => (data ? ctx.decodeAudioData(data.slice(0)) : null))
      .then((buf) => (buf ? this.sfxBuffers.set(kind, buf) : this.sfxBuffers.delete(kind)))
      .catch(() => this.sfxBuffers.delete(kind))
    if (kind === 'train-horn') this.sampleBuffer('train')
    return null
  }

  // Còi: đứng yên ở phía tàu sắp tới. Tàu chạy qua: kéo giãn nhẹ cho khớp `len` (từ
  // lúc còi tới lúc toa cuối ra khỏi khung), quét từ loa phía tàu tới sang loa bên kia
  private playSample(kind: SampleSfx, buf: AudioBuffer, panner: StereoPannerNode, pan: number, dir: 1 | -1, len: number) {
    const ctx = this.ctx!
    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = buf
    const gain = ctx.createGain()
    gain.gain.value = SAMPLE_SFX[kind].gain
    if (kind === 'boat') {
      // Đò đi qua: lặp tiếng chèo, to dần rồi nhỏ dần, quét theo chiều đò
      src.loop = true
      const peak = SAMPLE_SFX.boat.gain
      gain.gain.setValueAtTime(0, now)
      gain.gain.linearRampToValueAtTime(peak, now + len * 0.4)
      gain.gain.setValueAtTime(peak, now + len * 0.6)
      gain.gain.linearRampToValueAtTime(0, now + len)
      panner.pan.setValueAtTime(-0.7 * dir, now)
      panner.pan.linearRampToValueAtTime(0.7 * dir, now + len)
    } else if (kind === 'train') {
      src.playbackRate.value = Math.min(1.2, Math.max(0.8, buf.duration / len))
      panner.pan.setValueAtTime(-0.7 * dir, now)
      panner.pan.linearRampToValueAtTime(0.7 * dir, now + len)
    } else {
      panner.pan.value = Math.max(-1, Math.min(1, pan))
    }
    src.connect(gain).connect(panner)
    src.start(now)
    if (kind === 'boat') src.stop(now + len)
  }

  // ---------- Điều khiển ----------

  // crossfade = true: bài đang phát nhỏ dần trong CROSSFADE giây, bài mới to dần.
  // Trả về promise play() của phần tử audio (xong = có tiếng, lỗi = bị chặn / tải lỗi);
  // bài synth thì null vì tiếng tạo ngay trong AudioContext
  play(track: Track, crossfade = false): Promise<void> | null {
    let started: Promise<void> | null = null
    const ctx = this.ensure()
    const prev = crossfade && this.playing && this.track?.src ? this.decks[this.active] : null
    this.stopCurrent(prev !== null)
    this.track = track
    this.offset = 0
    this.playing = true
    this.nearEndFired = false

    if (track.src) {
      const next = prev ? 1 - this.active : this.active
      const deck = this.getDeck(ctx, next)
      const now = ctx.currentTime
      const fade = prev ? CROSSFADE : 0.05
      deck.el.src = track.src
      started = deck.el.play()
      // Người gọi không đợi thì lỗi không được thành unhandled rejection
      started.catch(() => {})
      deck.gain.gain.cancelScheduledValues(now)
      deck.gain.gain.setValueAtTime(prev ? 0 : 1, now)
      deck.gain.gain.linearRampToValueAtTime(1, now + fade)
      if (prev) {
        prev.gain.gain.cancelScheduledValues(now)
        prev.gain.gain.setValueAtTime(prev.gain.gain.value, now)
        prev.gain.gain.linearRampToValueAtTime(0, now + fade)
        setTimeout(() => {
          if (this.decks[this.active] !== prev) prev.el.pause()
        }, fade * 1000 + 150)
      }
      this.active = next
    } else if (track.synth) {
      this.startSynth(ctx, track.synth)
    }
    return started
  }

  pause() {
    if (!this.playing || !this.ctx) return
    // Lấy vị trí trước khi tắt cờ: position() của bài synth chỉ cộng thời gian lúc đang phát
    const at = this.position()
    this.playing = false
    if (this.track?.src) {
      for (const d of this.decks) d.el.pause()
    } else {
      this.offset = at
      this.stopScheduler()
      this.setFx(false)
      this.crackle.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1)
    }
  }

  resume() {
    if (this.playing || !this.track) return
    const ctx = this.ensure()
    this.playing = true
    if (this.track.src) {
      void this.element?.play()
    } else if (this.track.synth) {
      this.setFx(true)
      this.resumedAt = ctx.currentTime
      this.nextTime = ctx.currentTime + 0.05
      this.startScheduler(this.track.synth)
      this.crackle.gain.setTargetAtTime(0.5, ctx.currentTime, 0.2)
    }
  }

  seek(seconds: number) {
    if (!this.track) return
    if (this.track.src && this.element) {
      this.element.currentTime = seconds
    } else {
      this.offset = seconds
      this.resumedAt = this.ctx?.currentTime ?? 0
    }
  }

  // Giây đã phát của bài hiện tại
  position() {
    if (!this.track || !this.ctx) return 0
    if (this.track.src) return this.element?.currentTime ?? 0
    return this.playing ? this.offset + (this.ctx.currentTime - this.resumedAt) : this.offset
  }

  duration() {
    if (!this.track) return 0
    const real = this.track.src ? this.element?.duration : undefined
    return real && Number.isFinite(real) ? real : this.track.duration
  }

  // `fade` = hằng số thời gian (giây): kéo thanh thì theo tay, vào giờ nghỉ thì nhỏ dần
  setVolume(value: number, fade = 0.05) {
    this.volume = value
    if (this.ctx) this.master.gain.setTargetAtTime(value * value, this.ctx.currentTime, fade)
  }

  // Hẹn giờ tắt nhạc: từ `fadeAt` giây nữa, nhạc + tiếng nền nhỏ dần trong `fade` giây tới
  // im hẳn. Lên lịch luôn trên Web Audio nên tab chạy nền (timer JS bị bóp) vẫn nhỏ dần đúng
  // giờ; nơi gọi tự dừng nhạc khi hết giờ. Im tới khi wake() (phát lại / huỷ hẹn giờ)
  sleep(fadeAt: number, fade: number) {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const g = this.out.gain
    g.cancelScheduledValues(now)
    g.setValueAtTime(g.value, now)
    g.setValueAtTime(g.value, now + Math.max(0, fadeAt))
    g.linearRampToValueAtTime(0, now + Math.max(0, fadeAt) + fade)
  }

  wake() {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.out.gain.cancelScheduledValues(now)
    this.out.gain.setTargetAtTime(1, now, 0.1)
  }

  setAmbience(level: number, kind: Ambience, start = false) {
    this.ambienceLevel = level
    this.ambience = kind
    if (start) this.ensure()
    this.applyAmbience()
  }

  // Bản trộn riêng (null = theo cảnh). `start` = kéo thanh / bấm nút là thao tác người dùng
  setMix(mix: Mix | null, start = false) {
    this.mix = mix
    if (start) this.ensure()
    this.applyAmbience()
  }

  // Tải + phát vòng lặp tiếng quán lần đầu thanh "Tiếng quán" > 0
  private startCafe(ctx: AudioContext) {
    if (this.cafeLoading) return
    this.cafeLoading = true
    void fetch(CAFE_SFX.src)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => ctx.decodeAudioData(data))
      .then((buf) => {
        const src = ctx.createBufferSource()
        src.buffer = buf
        src.loop = true
        src.connect(this.cafeGain)
        src.start()
        this.cafeOn = true
      })
      .catch(() => {
        // Lỗi mạng — cho thử lại lần kéo thanh sau
        this.cafeLoading = false
      })
  }

  // Âm thanh 1 sự kiện ngoài phố. pan -1…1 là vị trí trái/phải, dir là chiều
  // xe chạy (tiếng "vù" quét theo chiều đó). `len` = độ dài tiếng kéo dài theo cảnh
  // (tàu chạy qua). Chưa có AudioContext (người xem chưa bấm gì) thì bỏ qua — không
  // tự bật âm thanh.
  streetSound(kind: StreetSound, pan = 0, dir: 1 | -1 = 1, len = 30) {
    const ctx = this.ctx
    if (!ctx || !this.sfxIn || (this.mix ? this.mix.street : this.ambienceLevel) <= 0) return
    const now = ctx.currentTime
    const panner = ctx.createStereoPanner()
    panner.connect(this.sfxIn)

    if (kind === 'train' || kind === 'train-horn' || kind === 'boat') {
      const buf = this.sampleBuffer(kind)
      if (buf) {
        this.playSample(kind, buf, panner, pan, dir, len)
        return
      }
      if (kind === 'boat') return
    }

    if (kind === 'whoosh' || kind === 'whoosh-big') {
      const big = kind === 'whoosh-big'
      const len = big ? 1.8 : 1.2
      const src = ctx.createBufferSource()
      src.buffer = this.white
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(big ? 380 : 650, now)
      bp.frequency.linearRampToValueAtTime(big ? 300 : 480, now + len)
      bp.Q.value = 0.9
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, now)
      env.gain.linearRampToValueAtTime(big ? 0.5 : 0.3, now + len * 0.45)
      env.gain.linearRampToValueAtTime(0, now + len)
      panner.pan.setValueAtTime(-0.9 * dir, now)
      panner.pan.linearRampToValueAtTime(0.9 * dir, now + len)
      src.connect(bp).connect(env).connect(panner)
      src.start(now, Math.random())
      src.stop(now + len + 0.05)
      return
    }

    if (kind === 'train') {
      // Tàu chạy qua: tiếng rền trầm to dần khi đầu tàu tới giữa khung rồi nhỏ dần,
      // quét từ loa phía tàu tới sang loa bên kia; "xình xịch" mỗi lần bánh lăn qua mối ray
      const src = ctx.createBufferSource()
      src.buffer = this.white
      src.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 220
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, now)
      env.gain.linearRampToValueAtTime(0.5, now + len * 0.25)
      env.gain.setValueAtTime(0.5, now + len * 0.7)
      env.gain.linearRampToValueAtTime(0, now + len)
      panner.pan.setValueAtTime(-0.8 * dir, now)
      panner.pan.linearRampToValueAtTime(0.8 * dir, now + len)
      src.connect(lp).connect(env).connect(panner)
      src.start(now, Math.random())
      src.stop(now + len + 0.05)
      // Cặp "xình xịch" đều nhịp, to theo cùng đường bao với tiếng rền
      for (let at = 0.6; at < len - 0.4; at += 0.85) {
        const loud = Math.min(1, at / (len * 0.25), (len - at) / (len * 0.3))
        for (const dt of [0, 0.13]) {
          const hit = ctx.createBufferSource()
          hit.buffer = this.white
          const bp = ctx.createBiquadFilter()
          bp.type = 'bandpass'
          bp.frequency.value = 900
          bp.Q.value = 1.4
          const g = ctx.createGain()
          g.gain.setValueAtTime(0, now + at + dt)
          g.gain.linearRampToValueAtTime(0.16 * loud, now + at + dt + 0.005)
          g.gain.exponentialRampToValueAtTime(0.001, now + at + dt + 0.09)
          hit.connect(bp).connect(g).connect(panner)
          hit.start(now + at + dt, Math.random())
          hit.stop(now + at + dt + 0.1)
        }
      }
      return
    }

    if (kind === 'firework') {
      // Pháo hoa bên kia sông: tiếng "bùm" trầm, ngắn rồi lách tách lúc tàn, lọc bớt cho nghe như ở xa
      panner.pan.value = Math.max(-0.8, Math.min(0.8, pan * 0.8))
      const boom = ctx.createBufferSource()
      boom.buffer = this.white
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(700, now)
      lp.frequency.exponentialRampToValueAtTime(110, now + 0.5)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, now)
      env.gain.linearRampToValueAtTime(0.55, now + 0.012)
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.9)
      boom.connect(lp).connect(env).connect(panner)
      boom.start(now, Math.random())
      boom.stop(now + 1)
      const hp = ctx.createBiquadFilter()
      hp.type = 'bandpass'
      hp.frequency.value = 2600
      hp.Q.value = 0.8
      hp.connect(panner)
      const n = 10 + Math.floor(Math.random() * 12)
      for (let i = 0; i < n; i++) {
        const at = now + 0.25 + Math.random() * 0.9
        const c = ctx.createBufferSource()
        c.buffer = this.white
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, at)
        g.gain.linearRampToValueAtTime(0.06 + Math.random() * 0.08, at + 0.003)
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.03)
        c.connect(g).connect(hp)
        c.start(at, Math.random())
        c.stop(at + 0.04)
      }
      return
    }

    if (kind === 'thunder') {
      // Sấm xa: tiếng ì ầm trầm, nổ nhẹ rồi rền dài
      const len = 4.5
      const src = ctx.createBufferSource()
      src.buffer = this.white
      src.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(900, now)
      lp.frequency.exponentialRampToValueAtTime(120, now + 1.2)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, now)
      env.gain.linearRampToValueAtTime(0.9, now + 0.08)
      env.gain.exponentialRampToValueAtTime(0.35, now + 0.6)
      env.gain.linearRampToValueAtTime(0.5, now + 1.1)
      env.gain.exponentialRampToValueAtTime(0.001, now + len)
      src.connect(lp).connect(env).connect(panner)
      src.start(now, Math.random())
      src.stop(now + len)
      return
    }

    panner.pan.value = Math.max(-1, Math.min(1, pan))
    if (kind === 'train-horn') {
      // Còi tàu vọng từ xa "tuuu… tu": 2 hồi, hợp âm trầm, lọc bớt cho nghe như ở xa
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 700
      lp.connect(panner)
      for (const [start, dur] of [
        [0, 1.1],
        [1.35, 0.45],
      ]) {
        const env = ctx.createGain()
        env.gain.setValueAtTime(0, now + start)
        env.gain.linearRampToValueAtTime(0.09, now + start + 0.06)
        env.gain.setValueAtTime(0.09, now + start + dur - 0.12)
        env.gain.linearRampToValueAtTime(0, now + start + dur)
        env.connect(lp)
        for (const f of [233, 277, 349]) {
          const o = ctx.createOscillator()
          o.type = 'sawtooth'
          o.frequency.value = f
          o.connect(env)
          o.start(now + start)
          o.stop(now + start + dur + 0.02)
        }
      }
      return
    }
    if (kind === 'church-bell') {
      // Chuông nhà thờ cuối hẻm Xóm đạo: các hoạ âm của chuông đồng (hum, prime, tierce thứ,
      // quint, nominal…) tắt dần mỗi tầng một khác, hai dao động lệch nhẹ cho tiếng "ngân"
      const base = 196
      for (const [ratio, level, decay] of [
        [0.5, 0.05, 6.5],
        [1, 0.06, 4.5],
        [1.19, 0.035, 3.5],
        [1.5, 0.025, 3],
        [2, 0.04, 2.6],
        [2.52, 0.018, 1.8],
        [3, 0.012, 1.3],
      ]) {
        const env = ctx.createGain()
        env.gain.setValueAtTime(0, now)
        env.gain.linearRampToValueAtTime(level, now + 0.008)
        env.gain.exponentialRampToValueAtTime(0.0005, now + decay)
        env.connect(panner)
        for (const detune of [0, 0.7]) {
          const o = ctx.createOscillator()
          o.type = 'sine'
          o.frequency.value = base * ratio + detune
          o.connect(env)
          o.start(now)
          o.stop(now + decay + 0.05)
        }
      }
      panner.pan.value = pan
      return
    }
    if (kind === 'horn') {
      // Còi xe máy "bíp bíp": 2 tiếng ngắn, 2 nốt chồng
      for (const [start, dur] of [
        [0, 0.12],
        [0.18, 0.16],
      ]) {
        const env = ctx.createGain()
        env.gain.setValueAtTime(0, now + start)
        env.gain.linearRampToValueAtTime(0.07, now + start + 0.01)
        env.gain.setValueAtTime(0.07, now + start + dur - 0.02)
        env.gain.linearRampToValueAtTime(0, now + start + dur)
        env.connect(panner)
        for (const f of [415, 523]) {
          const o = ctx.createOscillator()
          o.type = 'square'
          o.frequency.value = f
          o.connect(env)
          o.start(now + start)
          o.stop(now + start + dur + 0.02)
        }
      }
      return
    }

    // Chó sủa "gâu gâu"
    for (const start of [0, 0.22]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(560, now + start)
      o.frequency.exponentialRampToValueAtTime(260, now + start + 0.11)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, now + start)
      env.gain.linearRampToValueAtTime(0.09, now + start + 0.01)
      env.gain.exponentialRampToValueAtTime(0.001, now + start + 0.14)
      o.connect(env).connect(panner)
      o.start(now + start)
      o.stop(now + start + 0.16)
    }
  }

  // Tiếng mèo khi người xem bấm vào: "meo" hoặc gừ gừ. Bấm chuột là thao tác của
  // người dùng nên tạo AudioContext riêng được, không bật nhạc / ambience theo
  catSound(kind: 'meow' | 'purr') {
    const ctx = this.ctx ?? (this.catCtx ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume()
    const now = ctx.currentTime
    const out = ctx.createGain()
    out.gain.value = 0.35 + this.volume * 0.4
    out.connect(ctx.destination)

    if (kind === 'meow') {
      // Dao động răng cưa qua 2 formant, cao độ vút lên rồi hạ: "mi-a-o"
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(520, now)
      o.frequency.linearRampToValueAtTime(820, now + 0.16)
      o.frequency.linearRampToValueAtTime(610, now + 0.5)
      const vib = ctx.createOscillator()
      vib.frequency.value = 7
      const vibGain = ctx.createGain()
      vibGain.gain.value = 12
      vib.connect(vibGain).connect(o.frequency)
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, now)
      env.gain.linearRampToValueAtTime(0.16, now + 0.05)
      env.gain.setValueAtTime(0.16, now + 0.34)
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.58)
      for (const [f0, f1, q, g] of [
        [900, 1500, 6, 1],
        [2600, 1800, 8, 0.5],
      ]) {
        const bp = ctx.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(f0, now)
        bp.frequency.linearRampToValueAtTime(f1, now + 0.22)
        bp.frequency.linearRampToValueAtTime(f0 * 0.8, now + 0.55)
        bp.Q.value = q
        const gain = ctx.createGain()
        gain.gain.value = g
        o.connect(bp).connect(gain).connect(env)
      }
      env.connect(out)
      o.start(now)
      vib.start(now)
      o.stop(now + 0.6)
      vib.stop(now + 0.6)
      return
    }

    // Gừ gừ: tiếng ồn trầm, nhịp ~25 lần/giây, hít vào / thở ra 2 nhịp
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx, 2, 'brown')
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 280
    const am = ctx.createGain()
    am.gain.value = 0.5
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 25
    const depth = ctx.createGain()
    depth.gain.value = 0.5
    lfo.connect(depth).connect(am.gain)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, now)
    for (const [start, peak] of [
      [0, 0.9],
      [0.8, 0.7],
      [1.5, 0.85],
    ]) {
      env.gain.linearRampToValueAtTime(peak, now + start + 0.25)
      env.gain.linearRampToValueAtTime(0.2, now + start + 0.7)
    }
    env.gain.linearRampToValueAtTime(0, now + 2.2)
    src.connect(lp).connect(am).connect(env).connect(out)
    src.start(now)
    lfo.start(now)
    src.stop(now + 2.3)
    lfo.stop(now + 2.3)
  }

  // Đồng hồ tập trung: gọi lúc bấm "Bắt đầu" (là thao tác của người dùng) để lúc hết
  // giờ — không có cú bấm nào — tiếng chuông vẫn phát được dù chưa bật nhạc
  prime() {
    const ctx = this.ctx ?? (this.catCtx ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume()
  }

  // Hết 1 phin: 3 nốt chuông nhỏ đi lên (thìa gõ nhẹ vào ly), không cắt ngang nhạc
  chime() {
    this.bell([784, 988, 1319], 0.22, 1)
  }

  // Hết giờ nghỉ: 2 nốt đi xuống, nhẹ hơn chuông xong phin — nghe là biết "vào lại việc"
  breakChime() {
    this.bell([1175, 880], 0.3, 0.7)
  }

  private bell(freqs: number[], gap: number, level: number) {
    const ctx = this.ctx ?? (this.catCtx ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume()
    const now = ctx.currentTime
    const out = ctx.createGain()
    out.gain.value = (0.25 + this.volume * 0.35) * level
    out.connect(ctx.destination)
    freqs.forEach((freq, i) => {
      const start = now + i * gap
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = freq
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, start)
      env.gain.linearRampToValueAtTime(0.22, start + 0.015)
      env.gain.exponentialRampToValueAtTime(0.001, start + 1.1)
      o.connect(env).connect(out)
      o.start(start)
      o.stop(start + 1.2)
    })
  }

  // Mức năng lượng theo dải tần cho thanh visualizer
  levels(out: Uint8Array<ArrayBuffer>) {
    if (!this.ctx) return out.fill(0)
    this.analyser.getByteFrequencyData(out)
    return out
  }

  destroy() {
    this.stopCurrent()
    void this.ctx?.close()
    void this.catCtx?.close()
    this.ctx = null
    this.catCtx = null
  }

  // ---------- Nội bộ ----------

  private applyAmbience() {
    if (!this.ctx) return
    if (this.oldtown) this.sampleBuffer('boat')
    const now = this.ctx.currentTime
    const m = this.mix
    if (m) {
      // Bản trộn riêng: mỗi thanh 1 kênh; sự kiện ngoài phố (xe, còi, tàu) theo thanh Phố
      this.rainGain.gain.setTargetAtTime(m.rain * 0.5, now, 0.4)
      this.streetGain.gain.setTargetAtTime(this.oldtown ? 0 : m.street * 0.6, now, 0.4)
      this.bedGain.gain.setTargetAtTime(this.oldtown ? m.street * OLDTOWN_BED.gain : 0, now, 0.4)
      if (this.oldtown && m.street > 0) this.startBed(this.ctx)
      this.sfxGain.gain.setTargetAtTime(m.street, now, 0.2)
      this.cafeGain.gain.setTargetAtTime(m.cafe * CAFE_SFX.gain, now, 0.4)
      this.purrGain.gain.setTargetAtTime(m.purr * 0.5, now, 0.4)
      if (m.cafe > 0 && !this.cafeOn) this.startCafe(this.ctx)
      return
    }
    const v = this.ambienceLevel
    const rain = this.ambience === 'rain' ? v * 0.5 : 0
    const street = this.ambience === 'street' ? v * 0.6 : this.ambience === 'rain' ? v * 0.15 : v * 0.25
    this.rainGain.gain.setTargetAtTime(rain, now, 0.4)
    this.streetGain.gain.setTargetAtTime(this.oldtown ? 0 : street, now, 0.4)
    this.bedGain.gain.setTargetAtTime(this.oldtown ? street * OLDTOWN_BED.gain : 0, now, 0.4)
    if (this.oldtown && street > 0) this.startBed(this.ctx)
    this.sfxGain.gain.setTargetAtTime(this.ambience === 'quiet' ? v * 0.4 : v, now, 0.2)
    this.cafeGain.gain.setTargetAtTime(0, now, 0.4)
    this.purrGain.gain.setTargetAtTime(0, now, 0.4)
  }

  private get element(): HTMLAudioElement | null {
    return this.decks[this.active]?.el ?? null
  }

  private getDeck(ctx: AudioContext, i: number) {
    if (!this.decks[i]) {
      const el = new Audio()
      el.crossOrigin = 'anonymous'
      el.preload = 'auto'
      const gain = ctx.createGain()
      ctx.createMediaElementSource(el).connect(gain).connect(this.master)
      const deck = {el, gain}
      // Chỉ đầu đĩa đang phát mới được báo hết bài
      el.addEventListener('ended', () => {
        if (this.decks[this.active] === deck) this.onEnded?.()
      })
      el.addEventListener('timeupdate', () => {
        if (this.decks[this.active] !== deck || this.nearEndFired || !Number.isFinite(el.duration)) return
        if (el.duration - el.currentTime <= CROSSFADE + 0.2) {
          this.nearEndFired = true
          this.onNearEnd?.()
        }
      })
      this.decks[i] = deck
    }
    return this.decks[i]
  }

  private stopCurrent(keepDecks = false) {
    this.playing = false
    this.stopScheduler()
    this.setFx(false)
    if (!keepDecks) for (const d of this.decks) d.el.pause()
    if (this.trackBus && this.ctx) {
      const bus = this.trackBus
      bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08)
      setTimeout(() => bus.disconnect(), 600)
      this.trackBus = null
    }
    if (this.ctx) this.crackle.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1)
  }

  // Reverb + delay chỉ nối ra loa khi đang có bài synth; tắt thì chờ hết đuôi vang
  private setFx(on: boolean) {
    if (this.fxTimer) clearTimeout(this.fxTimer)
    this.fxTimer = null
    if (on) {
      if (!this.fxOn) this.reverbGain.connect(this.master)
      this.fxOn = true
    } else if (this.fxOn) {
      this.fxTimer = setTimeout(() => {
        this.reverbGain.disconnect()
        this.fxOn = false
        this.fxTimer = null
      }, FX_TAIL_MS)
    }
  }

  private startSynth(ctx: AudioContext, spec: SynthSpec) {
    this.setFx(true)
    this.trackBus = ctx.createGain()
    this.trackBus.connect(this.tone)
    this.tone.frequency.setTargetAtTime(spec.tone, ctx.currentTime, 0.1)
    this.crackle.gain.setTargetAtTime(0.5, ctx.currentTime, 0.2)
    this.step = 0
    this.resumedAt = ctx.currentTime
    this.nextTime = ctx.currentTime + 0.05
    this.startScheduler(spec)
  }

  private startScheduler(spec: SynthSpec) {
    this.stopScheduler()
    const stepDur = 60 / spec.bpm / 4
    this.timer = setInterval(() => {
      const ctx = this.ctx
      if (!ctx || !this.playing) return
      if (this.position() >= this.duration()) {
        this.onEnded?.()
        return
      }
      // Tab chạy nền bị giảm tần suất setInterval → lên lịch xa hơn
      const ahead = document.hidden ? 1.5 : 0.15
      while (this.nextTime < ctx.currentTime + ahead) {
        this.scheduleStep(spec, this.step, this.nextTime, stepDur)
        this.nextTime += stepDur
        this.step++
      }
    }, 25)
  }

  private stopScheduler() {
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  // 1 ô nhịp = 16 step (nốt móc kép)
  private scheduleStep(spec: SynthSpec, step: number, time: number, stepDur: number) {
    const s = step % 16
    const chord = spec.chords[Math.floor(step / 16) % spec.chords.length]
    const t = s % 2 === 1 ? time + stepDur * 0.2 : time // swing
    const barDur = stepDur * 16

    if (s === 0) chord.forEach((n, i) => this.keys(n, t + i * 0.012, barDur * 0.95, 0.16))
    if (s === 10 && Math.random() < 0.5) chord.slice(1).forEach((n) => this.keys(n, t, stepDur * 5, 0.08))

    const root = chord[0] >= 48 ? chord[0] - 12 : chord[0]
    if (s === 0) this.bass(root, t, stepDur * 7)
    if (s === 10 && Math.random() < 0.6) this.bass(Math.random() < 0.5 ? root : root + 7, t, stepDur * 4)

    if (spec.drums === 'full') {
      if (s === 0 || s === 10 || (s === 7 && Math.random() < 0.3)) this.kick(t, 0.9)
      if (s === 4 || s === 12) this.snare(t, 0.35)
      if (s % 2 === 0) this.hat(t, s % 4 === 0 ? 0.1 : 0.06)
      else if (Math.random() < 0.12) this.hat(t, 0.035)
    } else if (spec.drums === 'soft') {
      if (s === 0 || s === 8) this.kick(t, 0.55)
      if (s === 12) this.snare(t, 0.15)
      if (s % 4 === 2) this.hat(t, 0.05)
    }

    const chance = spec.melody * (s % 4 === 0 ? 1 : 0.4)
    if (s % 2 === 0 && Math.random() < chance) {
      const tones = chord.slice(1)
      const note = tones[Math.floor(Math.random() * tones.length)] + 12
      this.lead(note, t, stepDur * (2 + Math.floor(Math.random() * 3)))
    }
  }

  private voice(type: OscillatorType, freq: number) {
    const osc = this.ctx!.createOscillator()
    osc.type = type
    osc.frequency.value = freq
    this.wobble.connect(osc.detune)
    // Gỡ LFO khi nốt tắt, không thì node cũ không được giải phóng
    osc.onended = () => this.wobble.disconnect(osc.detune)
    return osc
  }

  // Electric piano: sine + triangle hơi lệch + 1 tine sáng tắt nhanh
  private keys(note: number, time: number, dur: number, vel: number) {
    const ctx = this.ctx!
    const bus = this.trackBus
    if (!bus) return
    const f = midiToHz(note)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(vel, time + 0.015)
    env.gain.setTargetAtTime(vel * 0.45, time + 0.02, 0.5)
    env.gain.setTargetAtTime(0, time + dur, 0.25)
    env.connect(bus)
    env.connect(this.reverb)

    const a = this.voice('sine', f)
    const b = this.voice('triangle', f * 1.002)
    const bGain = ctx.createGain()
    bGain.gain.value = 0.35
    a.connect(env)
    b.connect(bGain).connect(env)

    const tine = this.voice('sine', f * 4)
    const tineEnv = ctx.createGain()
    tineEnv.gain.setValueAtTime(vel * 0.25, time)
    tineEnv.gain.exponentialRampToValueAtTime(0.0001, time + 0.3)
    tine.connect(tineEnv).connect(env)

    const end = time + dur + 1.5
    ;[a, b, tine].forEach((o) => {
      o.start(time)
      o.stop(end)
    })
  }

  private bass(note: number, time: number, dur: number) {
    const ctx = this.ctx!
    const bus = this.trackBus
    if (!bus) return
    const osc = this.voice('sine', midiToHz(note))
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(0.32, time + 0.02)
    env.gain.setTargetAtTime(0.2, time + 0.05, 0.3)
    env.gain.setTargetAtTime(0, time + dur, 0.08)
    osc.connect(env).connect(bus)
    osc.start(time)
    osc.stop(time + dur + 0.5)
  }

  private lead(note: number, time: number, dur: number) {
    const ctx = this.ctx!
    const bus = this.trackBus
    if (!bus) return
    const osc = this.voice('triangle', midiToHz(note))
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(0.06, time + 0.03)
    env.gain.setTargetAtTime(0, time + dur * 0.6, 0.2)
    osc.connect(env)
    env.connect(bus)
    env.connect(this.delay)
    osc.start(time)
    osc.stop(time + dur + 1.2)
  }

  private kick(time: number, vel: number) {
    const ctx = this.ctx!
    const bus = this.trackBus
    if (!bus) return
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(115, time)
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.12)
    const env = ctx.createGain()
    env.gain.setValueAtTime(vel * 0.7, time)
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.35)
    osc.connect(env).connect(bus)
    osc.start(time)
    osc.stop(time + 0.4)
  }

  private noiseHit(time: number, vel: number, filter: BiquadFilterType, freq: number, decay: number, send: boolean) {
    const ctx = this.ctx!
    const bus = this.trackBus
    if (!bus) return
    const src = ctx.createBufferSource()
    src.buffer = this.white
    const f = ctx.createBiquadFilter()
    f.type = filter
    f.frequency.value = freq
    const env = ctx.createGain()
    env.gain.setValueAtTime(vel, time)
    env.gain.exponentialRampToValueAtTime(0.001, time + decay)
    src.connect(f).connect(env).connect(bus)
    if (send) env.connect(this.reverb)
    src.start(time, Math.random() * 1.5)
    src.stop(time + decay + 0.05)
  }

  private snare(time: number, vel: number) {
    this.noiseHit(time, vel, 'bandpass', 1800, 0.18, true)
  }

  private hat(time: number, vel: number) {
    this.noiseHit(time, vel, 'highpass', 7000, 0.05, false)
  }
}
