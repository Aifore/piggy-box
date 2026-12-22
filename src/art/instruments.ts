import clapper from './instruments/clapper.svg'
import drum from './instruments/drum.svg'
import flute from './instruments/flute.svg'
import harp from './instruments/harp.svg'
import piano from './instruments/piano.svg'
import trumpet from './instruments/trumpet.svg'
import tuba from './instruments/tuba.svg'
import xylophone from './instruments/xylophone.svg'

/** 与 synth.ts 里的 instruments 一一对应 */
export const instrumentArt = {
  piano: { name: '钢琴', image: piano },
  trumpet: { name: '小号', image: trumpet },
  tuba: { name: '大号', image: tuba },
  flute: { name: '笛子', image: flute },
  harp: { name: '竖琴', image: harp },
  xylophone: { name: '木琴', image: xylophone },
  drum: { name: '大鼓', image: drum },
  clapper: { name: '响板', image: clapper },
} as const

export type InstrumentId = keyof typeof instrumentArt
