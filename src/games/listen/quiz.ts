import { animalIds, animals, type AnimalId } from '../../art/animals'
import { instrumentArt, type InstrumentId } from '../../art/instruments'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'
import { calls, instruments, type Sound } from '../../lib/synth'

export type VoiceId = AnimalId | InstrumentId

export interface Question {
  kind: 'animal' | 'instrument'
  /** 门后面依次叫的，要按顺序找出来。前七关都只有一个 */
  answers: VoiceId[]
  choices: VoiceId[]
}

export const voiceArt: Record<VoiceId, { name: string; image: string }> = { ...animals, ...instrumentArt }

/** 听起来差得远的几样，孩子能分辨 */
const distinct: InstrumentId[] = ['drum', 'flute', 'piano', 'trumpet', 'clapper']
const allInstruments = Object.keys(instrumentArt) as InstrumentId[]

/** 乐器吹打一小句，动物叫一声 */
export function voiceOf(id: VoiceId): Sound {
  if (id in calls) return calls[id as AnimalId]
  const play = instruments[id as InstrumentId]
  return (ctx, out, t) => [262, 330, 392].forEach((f, i) => play(f)(ctx, out, t + i * 0.42))
}

/** 每一局五六题：几个选项、猜动物还是乐器。all：声音相近的乐器也会出现；row：连着叫几个 */
const plans: PerLevel<{ choices: number; kinds: Question['kind'][]; all?: boolean; row?: number }> = [
  { choices: 2, kinds: ['animal', 'animal', 'animal', 'animal', 'animal'] },
  { choices: 3, kinds: ['animal', 'animal', 'instrument', 'animal', 'instrument'] },
  { choices: 4, kinds: ['animal', 'instrument', 'animal', 'instrument', 'animal'] },
  { choices: 4, kinds: ['instrument', 'instrument', 'animal', 'instrument', 'instrument'] },
  { choices: 6, kinds: ['animal', 'animal', 'instrument', 'animal', 'instrument', 'animal'], all: true },
  { choices: 6, kinds: ['instrument', 'animal', 'instrument', 'instrument', 'animal', 'instrument'], all: true },
  { choices: 8, kinds: ['animal', 'instrument', 'animal', 'instrument', 'animal', 'instrument'], all: true },
  { choices: 4, kinds: ['animal', 'animal', 'instrument', 'animal', 'instrument'], row: 2 },
  { choices: 6, kinds: ['animal', 'instrument', 'animal', 'instrument', 'animal'], all: true, row: 2 },
  { choices: 8, kinds: ['animal', 'instrument', 'animal', 'instrument', 'instrument'], all: true, row: 2 },
  { choices: 6, kinds: ['animal', 'instrument', 'animal', 'instrument', 'animal'], all: true, row: 3 },
  { choices: 8, kinds: ['animal', 'instrument', 'instrument', 'animal', 'instrument'], all: true, row: 3 },
]

export function makeRound(level: number, random: () => number = Math.random): Question[] {
  const { choices, kinds, all, row = 1 } = plans[level]
  const pools = { animal: shuffle(animalIds, random), instrument: shuffle(all ? allInstruments : distinct, random) }
  const next = { animal: 0, instrument: 0 }
  return kinds.map((kind) => {
    // 轮着来，一题里不会重复
    const pool: VoiceId[] = pools[kind]
    const answers = Array.from({ length: row }, () => pool[next[kind]++ % pool.length])
    const others = shuffle(pool, random).filter((id) => !answers.includes(id))
    return { kind, answers, choices: shuffle([...answers, ...others.slice(0, choices - row)], random) }
  })
}
