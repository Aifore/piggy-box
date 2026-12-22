import { animalIds, animals, type AnimalId } from '../../art/animals'
import { instrumentArt, type InstrumentId } from '../../art/instruments'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'
import { calls, instruments, type Sound } from '../../lib/synth'

export type VoiceId = AnimalId | InstrumentId

export interface Question {
  kind: 'animal' | 'instrument'
  answer: VoiceId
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

/** 每一局五六题：几个选项、猜动物还是乐器。all：声音相近的乐器也会出现 */
const plans: PerLevel<{ choices: number; kinds: Question['kind'][]; all?: boolean }> = [
  { choices: 2, kinds: ['animal', 'animal', 'animal', 'animal', 'animal'] },
  { choices: 3, kinds: ['animal', 'animal', 'instrument', 'animal', 'instrument'] },
  { choices: 4, kinds: ['animal', 'instrument', 'animal', 'instrument', 'animal'] },
  { choices: 4, kinds: ['instrument', 'instrument', 'animal', 'instrument', 'instrument'] },
  { choices: 6, kinds: ['animal', 'animal', 'instrument', 'animal', 'instrument', 'animal'], all: true },
  { choices: 6, kinds: ['instrument', 'animal', 'instrument', 'instrument', 'animal', 'instrument'], all: true },
]

export function makeRound(level: number, random: () => number = Math.random): Question[] {
  const { choices, kinds, all } = plans[level]
  const pools = { animal: shuffle(animalIds, random), instrument: shuffle(all ? allInstruments : distinct, random) }
  const next = { animal: 0, instrument: 0 }
  return kinds.map((kind) => {
    const answer: VoiceId = pools[kind][next[kind]++]
    const others = shuffle<VoiceId>(pools[kind], random).filter((id) => id !== answer)
    return { kind, answer, choices: shuffle([answer, ...others.slice(0, choices - 1)], random) }
  })
}
