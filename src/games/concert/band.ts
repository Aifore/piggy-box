import type { AnimalId } from '../../art/animals'
import type { InstrumentId } from '../../art/instruments'
import type { PerLevel } from '../../lib/levels.svelte'

export interface Player {
  animal: AnimalId
  instrument: InstrumentId
  /** 负责哪个音，1 到 6 是 do 到 la；0 是打击乐 */
  note: number
}

/** 每只动物固定一种乐器、一个音，孩子玩久了能记住谁是什么声音 */
export const band: Player[] = [
  { animal: 'cow', instrument: 'tuba', note: 1 },
  { animal: 'cat', instrument: 'piano', note: 2 },
  { animal: 'duck', instrument: 'trumpet', note: 3 },
  { animal: 'sheep', instrument: 'harp', note: 4 },
  { animal: 'pig', instrument: 'xylophone', note: 5 },
  { animal: 'bird', instrument: 'flute', note: 6 },
  { animal: 'dog', instrument: 'drum', note: 0 },
  { animal: 'frog', instrument: 'clapper', note: 0 },
]

/** F 大调的 do re mi fa sol la，平板的小喇叭也放得清楚 */
export const pitches = [0, 349.2, 392, 440, 466.2, 523.3, 587.3]

const twinkle = [1, 1, 5, 5, 6, 6, 5, 4, 4, 3, 3, 2, 2, 1]
const twinkleMiddle = [5, 5, 4, 4, 3, 3, 2]

/** 一关一首传统曲子，越来越长。跟着亮光点就能弹出来 */
export const songs: PerLevel<{ name: string; notes: number[] }> = [
  { name: '玛丽有只小羊羔', notes: [3, 2, 1, 2, 3, 3, 3, 2, 2, 2, 3, 5, 5] },
  { name: '小星星', notes: twinkle },
  { name: '两只老虎', notes: [1, 2, 3, 1, 1, 2, 3, 1, 3, 4, 5, 3, 4, 5] },
  {
    name: '伦敦桥',
    notes: [5, 6, 5, 4, 3, 4, 5, 2, 3, 4, 3, 4, 5, 5, 6, 5, 4, 3, 4, 5, 2, 5, 3, 1],
  },
  {
    name: '欢乐颂',
    notes: [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2, 3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 2, 1, 1],
  },
  { name: '一整首小星星', notes: [...twinkle, ...twinkleMiddle, ...twinkleMiddle, ...twinkle] },
]
