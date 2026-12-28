import type { AnimalId } from '../art/animals'

/**
 * 全部声音都由代码合成，不依赖音频文件。
 * 每个函数把声音接到 out，从 t 时刻开始播放。
 */
type Ctx = BaseAudioContext
type Curve = [seconds: number, value: number][]
export type Sound = (ctx: Ctx, out: AudioNode, t: number) => void

function follow(param: AudioParam, t: number, curve: Curve) {
  curve.forEach(([at, value], i) => {
    if (i === 0) param.setValueAtTime(value, t + at)
    else param.linearRampToValueAtTime(value, t + at)
  })
}

const noiseCache = new WeakMap<Ctx, AudioBuffer>()
function noise(ctx: Ctx) {
  let buffer = noiseCache.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    noiseCache.set(ctx, buffer)
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.loop = true
  return source
}

interface Voice {
  wave: OscillatorType | 'noise'
  pitch?: Curve
  volume: Curve
  filter?: { type: BiquadFilterType; freq: Curve; q?: number }
  /** 音量抖动，用来做“咩”和“呱”的颤声 */
  tremolo?: { rate: number; depth: number }
}

function voice(ctx: Ctx, out: AudioNode, t: number, v: Voice) {
  const end = t + v.volume[v.volume.length - 1][0]
  let source: AudioScheduledSourceNode
  if (v.wave === 'noise') {
    source = noise(ctx)
  } else {
    const osc = ctx.createOscillator()
    osc.type = v.wave
    follow(osc.frequency, t, v.pitch ?? [[0, 440]])
    source = osc
  }
  let node: AudioNode = source
  if (v.filter) {
    const filter = ctx.createBiquadFilter()
    filter.type = v.filter.type
    filter.Q.value = v.filter.q ?? 1
    follow(filter.frequency, t, v.filter.freq)
    node = node.connect(filter)
  }
  if (v.tremolo) {
    const gain = ctx.createGain()
    gain.gain.value = 1 - v.tremolo.depth / 2
    const lfo = ctx.createOscillator()
    lfo.frequency.value = v.tremolo.rate
    const depth = ctx.createGain()
    depth.gain.value = v.tremolo.depth / 2
    lfo.connect(depth).connect(gain.gain)
    lfo.start(t)
    lfo.stop(end)
    node = node.connect(gain)
  }
  const volume = ctx.createGain()
  volume.gain.value = 0
  follow(volume.gain, t, v.volume)
  node.connect(volume).connect(out)
  source.start(t)
  source.stop(end + 0.02)
}

/** 五声音阶：随便怎么连着点都好听 */
const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319]

export const pop = (step: number): Sound => (ctx, out, t) => {
  const f = scale[step % scale.length]
  voice(ctx, out, t, { wave: 'sine', pitch: [[0, 300], [0.06, 1100]], volume: [[0, 0.5], [0.07, 0]] })
  voice(ctx, out, t + 0.03, { wave: 'triangle', pitch: [[0, f]], volume: [[0, 0], [0.01, 0.3], [0.35, 0]] })
}

export const bloop: Sound = (ctx, out, t) =>
  voice(ctx, out, t, { wave: 'sine', pitch: [[0, 260], [0.12, 420]], volume: [[0, 0], [0.02, 0.18], [0.14, 0]] })

export const fanfare: Sound = (ctx, out, t) =>
  [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
    voice(ctx, out, t + i * 0.13, {
      wave: 'triangle',
      pitch: [[0, f]],
      volume: [[0, 0], [0.02, 0.4], [i === 6 ? 0.9 : 0.25, 0]],
    }),
  )

/** 喂错时小猪的“嗯——”，软软的，不是警报 */
export const hum: Sound = (ctx, out, t) =>
  [330, 270].forEach((f, i) =>
    voice(ctx, out, t + i * 0.2, {
      wave: 'triangle',
      pitch: [[0, f], [0.18, f * 0.94]],
      volume: [[0, 0], [0.03, 0.4], [0.2, 0]],
    }),
  )

const repeat = (times: number, gap: number, sound: Sound): Sound => (ctx, out, t) => {
  for (let i = 0; i < times; i++) sound(ctx, out, t + i * gap)
}

export const munch: Sound = repeat(3, 0.2, (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'bandpass', freq: [[0, 2200], [0.1, 900]], q: 1.2 },
    volume: [[0, 0], [0.01, 1.4], [0.05, 0.45], [0.11, 0]],
  }),
)

export const burp: Sound = (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'sawtooth',
    pitch: [[0, 95], [0.2, 130], [0.6, 80]],
    filter: { type: 'lowpass', freq: [[0, 500], [0.2, 1100], [0.6, 400]], q: 3 },
    tremolo: { rate: 26, depth: 0.6 },
    volume: [[0, 0], [0.04, 0.6], [0.4, 0.5], [0.6, 0]],
  })

export const calls: Record<AnimalId, Sound> = {
  cat: (ctx, out, t) =>
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, 480], [0.18, 740], [0.7, 430]],
      filter: { type: 'bandpass', freq: [[0, 700], [0.22, 2000], [0.7, 800]], q: 1.6 },
      volume: [[0, 0], [0.09, 0.7], [0.4, 0.6], [0.7, 0]],
    }),
  dog: repeat(2, 0.27, (ctx, out, t) => {
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, 260], [0.04, 430], [0.16, 170]],
      filter: { type: 'lowpass', freq: [[0, 700], [0.05, 1700], [0.16, 500]], q: 2 },
      volume: [[0, 0], [0.015, 0.7], [0.08, 0.5], [0.17, 0]],
    })
    voice(ctx, out, t, {
      wave: 'noise',
      filter: { type: 'bandpass', freq: [[0, 1000]], q: 1 },
      volume: [[0, 0], [0.01, 0.35], [0.09, 0]],
    })
  }),
  duck: repeat(3, 0.21, (ctx, out, t) =>
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, 310], [0.15, 220]],
      filter: { type: 'bandpass', freq: [[0, 1500], [0.15, 1050]], q: 3 },
      volume: [[0, 0], [0.015, 1.7], [0.1, 1.4], [0.16, 0]],
    }),
  ),
  cow: (ctx, out, t) =>
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, 135], [0.35, 175], [0.9, 165], [1.2, 115]],
      filter: { type: 'lowpass', freq: [[0, 260], [0.4, 950], [0.9, 800], [1.2, 300]], q: 3 },
      volume: [[0, 0], [0.15, 0.6], [0.9, 0.55], [1.2, 0]],
    }),
  frog: repeat(2, 0.34, (ctx, out, t) =>
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, 140], [0.12, 125], [0.26, 190]],
      filter: { type: 'bandpass', freq: [[0, 700], [0.26, 1500]], q: 2 },
      tremolo: { rate: 32, depth: 0.9 },
      volume: [[0, 0], [0.03, 1.7], [0.2, 1.7], [0.27, 0]],
    }),
  ),
  sheep: (ctx, out, t) =>
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, 340], [0.1, 390], [0.85, 330]],
      filter: { type: 'bandpass', freq: [[0, 600], [0.12, 1400], [0.85, 1200]], q: 1.5 },
      tremolo: { rate: 9, depth: 0.7 },
      volume: [[0, 0], [0.08, 1.3], [0.65, 1.1], [0.85, 0]],
    }),
  bird: repeat(4, 0.14, (ctx, out, t) =>
    voice(ctx, out, t, {
      wave: 'sine',
      pitch: [[0, 2300], [0.04, 3300], [0.09, 2600]],
      volume: [[0, 0], [0.015, 0.3], [0.06, 0.25], [0.1, 0]],
    }),
  ),
  pig: repeat(2, 0.3, (ctx, out, t) => {
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, 150], [0.12, 290], [0.2, 200]],
      filter: { type: 'bandpass', freq: [[0, 500], [0.12, 1200], [0.2, 700]], q: 1.4 },
      tremolo: { rate: 42, depth: 0.7 },
      volume: [[0, 0], [0.03, 1.4], [0.14, 1.1], [0.21, 0]],
    })
    voice(ctx, out, t, {
      wave: 'noise',
      filter: { type: 'bandpass', freq: [[0, 450], [0.2, 900]], q: 1.5 },
      volume: [[0, 0], [0.04, 0.35], [0.2, 0]],
    })
  }),
}

/** 一段细小的拨弦，画画时随线条响起 */
export const twinkle = (height: number): Sound => (ctx, out, t) => {
  const f = scale[Math.min(scale.length - 1, Math.max(0, Math.floor(height * scale.length)))]
  voice(ctx, out, t, { wave: 'triangle', pitch: [[0, f]], volume: [[0, 0], [0.01, 0.13], [0.22, 0]] })
}

/** 刷牙、擦洗的沙沙声 */
export const scrub: Sound = (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'bandpass', freq: [[0, 2600], [0.09, 3800]], q: 1.5 },
    volume: [[0, 0], [0.03, 0.45], [0.1, 0]],
  })

export const swoosh: Sound = (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'bandpass', freq: [[0, 500], [0.18, 2600], [0.35, 900]], q: 1 },
    volume: [[0, 0], [0.12, 0.5], [0.35, 0]],
  })

/** 火车汽笛：呜——呜—— */
export const whistle: Sound = (ctx, out, t) =>
  [[0, 0.32], [0.42, 0.8]].forEach(([at, length]) =>
    [622, 740, 932].forEach((f) =>
      voice(ctx, out, t + at, {
        wave: 'triangle',
        pitch: [[0, f * 0.96], [0.06, f], [length, f * 0.98]],
        volume: [[0, 0], [0.05, 0.17], [length - 0.12, 0.15], [length, 0]],
      }),
    ),
  )

/** 车轮声：库嚓库嚓 */
export const chug: Sound = repeat(8, 0.2, (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'bandpass', freq: [[0, 900], [0.12, 500]], q: 1 },
    volume: [[0, 0], [0.02, 0.5], [0.13, 0]],
  }),
)

/** 一小阵水声 */
export const sprinkle: Sound = (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'bandpass', freq: [[0, 3200], [0.1, 4600], [0.24, 3400]], q: 0.9 },
    volume: [[0, 0], [0.06, 0.24], [0.16, 0.2], [0.26, 0]],
  })

/** 烤箱好了：叮！ */
export const ding: Sound = (ctx, out, t) =>
  [1568, 3136].forEach((f, i) =>
    voice(ctx, out, t, { wave: 'sine', pitch: [[0, f]], volume: [[0, 0], [0.004, i ? 0.14 : 0.45], [1.2, 0]] }),
  )

/** 吹蜡烛 */
export const puff: Sound = (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'lowpass', freq: [[0, 1800], [0.25, 500]], q: 1 },
    volume: [[0, 0], [0.04, 0.5], [0.28, 0]],
  })

/** 扑通一声水花 */
export const splash: Sound = (ctx, out, t) => {
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'bandpass', freq: [[0, 700], [0.1, 2400], [0.4, 900]], q: 0.8 },
    volume: [[0, 0], [0.02, 0.5], [0.4, 0]],
  })
  voice(ctx, out, t, { wave: 'sine', pitch: [[0, 520], [0.16, 180]], volume: [[0, 0], [0.01, 0.4], [0.18, 0]] })
}

/** 咳咳 */
export const cough: Sound = repeat(2, 0.26, (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'bandpass', freq: [[0, 1100], [0.14, 500]], q: 1.4 },
    volume: [[0, 0], [0.012, 0.9], [0.06, 0.4], [0.16, 0]],
  }),
)

/** 乌鸦“嘎”一声，傻乎乎的，不吓人 */
export const caw: Sound = repeat(2, 0.24, (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'sawtooth',
    pitch: [[0, 420], [0.04, 520], [0.17, 330]],
    filter: { type: 'bandpass', freq: [[0, 900], [0.05, 1500], [0.17, 900]], q: 2 },
    tremolo: { rate: 38, depth: 0.5 },
    volume: [[0, 0], [0.03, 0.8], [0.12, 0.6], [0.18, 0]],
  }),
)

/** 小汽车嘀嘀 */
export const honk: Sound = repeat(2, 0.2, (ctx, out, t) =>
  [494, 622].forEach((f) =>
    voice(ctx, out, t, { wave: 'triangle', pitch: [[0, f]], volume: [[0, 0], [0.01, 0.2], [0.12, 0.18], [0.15, 0]] }),
  ),
)

/** 乐器。f 是音高，打击乐不用 */
type Instrument = (f: number) => Sound
export const instruments = {
  piano: (f) => (ctx, out, t) => {
    voice(ctx, out, t, { wave: 'triangle', pitch: [[0, f]], volume: [[0, 0], [0.008, 0.6], [0.25, 0.25], [1, 0]] })
    voice(ctx, out, t, { wave: 'sine', pitch: [[0, f * 2]], volume: [[0, 0], [0.008, 0.2], [0.4, 0]] })
  },
  trumpet: (f) => (ctx, out, t) =>
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, f * 0.97], [0.05, f]],
      filter: { type: 'lowpass', freq: [[0, 800], [0.08, 2600], [0.5, 1500]], q: 1 },
      volume: [[0, 0], [0.04, 0.42], [0.35, 0.34], [0.55, 0]],
    }),
  tuba: (f) => (ctx, out, t) => {
    voice(ctx, out, t, {
      wave: 'sawtooth',
      pitch: [[0, f * 0.96], [0.06, f]],
      filter: { type: 'lowpass', freq: [[0, 400], [0.1, 1100], [0.6, 600]], q: 1 },
      volume: [[0, 0], [0.05, 0.42], [0.4, 0.36], [0.65, 0]],
    })
    voice(ctx, out, t, { wave: 'sine', pitch: [[0, f / 2]], volume: [[0, 0], [0.05, 0.35], [0.65, 0]] })
  },
  flute: (f) => (ctx, out, t) => {
    voice(ctx, out, t, {
      wave: 'sine',
      pitch: [[0, f], [0.2, f], [0.28, f * 1.008], [0.36, f * 0.994], [0.44, f * 1.008], [0.52, f]],
      volume: [[0, 0], [0.07, 0.5], [0.45, 0.42], [0.65, 0]],
    })
    voice(ctx, out, t, {
      wave: 'noise',
      filter: { type: 'bandpass', freq: [[0, f * 2]], q: 6 },
      volume: [[0, 0], [0.04, 0.2], [0.14, 0.05], [0.5, 0]],
    })
  },
  harp: (f) => (ctx, out, t) => {
    voice(ctx, out, t, { wave: 'triangle', pitch: [[0, f]], volume: [[0, 0], [0.004, 0.6], [0.12, 0.3], [1.4, 0]] })
    voice(ctx, out, t, { wave: 'sine', pitch: [[0, f * 3]], volume: [[0, 0], [0.004, 0.16], [0.2, 0]] })
  },
  xylophone: (f) => (ctx, out, t) => {
    voice(ctx, out, t, { wave: 'sine', pitch: [[0, f * 2]], volume: [[0, 0], [0.003, 0.6], [0.1, 0.2], [0.4, 0]] })
    voice(ctx, out, t, { wave: 'sine', pitch: [[0, f * 6]], volume: [[0, 0], [0.003, 0.22], [0.06, 0]] })
  },
  drum: () => (ctx, out, t) => {
    voice(ctx, out, t, { wave: 'sine', pitch: [[0, 190], [0.07, 90], [0.3, 62]], volume: [[0, 0], [0.004, 0.95], [0.3, 0]] })
    voice(ctx, out, t, {
      wave: 'noise',
      filter: { type: 'lowpass', freq: [[0, 1800]], q: 1 },
      volume: [[0, 0.3], [0.05, 0]],
    })
  },
  clapper: () => (ctx, out, t) =>
    [0, 0.09].forEach((gap) =>
      voice(ctx, out, t + gap, {
        wave: 'square',
        pitch: [[0, 1250], [0.04, 950]],
        filter: { type: 'bandpass', freq: [[0, 1500]], q: 3 },
        volume: [[0, 0], [0.003, 0.8], [0.05, 0]],
      }),
    ),
} satisfies Record<string, Instrument>

/** 伴奏里的沙锤 */
export const shaker: Sound = (ctx, out, t) =>
  voice(ctx, out, t, {
    wave: 'noise',
    filter: { type: 'highpass', freq: [[0, 5000]], q: 1 },
    volume: [[0, 0], [0.015, 0.16], [0.06, 0]],
  })

/** 伴奏里的低音 */
export const bass = (f: number): Sound => (ctx, out, t) =>
  voice(ctx, out, t, { wave: 'triangle', pitch: [[0, f]], volume: [[0, 0], [0.01, 0.4], [0.35, 0]] })
