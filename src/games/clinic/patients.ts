import { animalIds, animals, type AnimalId } from '../../art/animals'
import { careIds, type CareId } from '../../art/care'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 每种不舒服正好用药箱里的一样东西 */
const ailments: Record<CareId, string> = {
  bandage: '摔了一跤，擦破皮了',
  patch: '发烧了，头好烫呀',
  tissue: '流鼻涕了',
  cup: '一直咳嗽',
  scarf: '冷得发抖',
  brush: '忘记刷牙，牙齿好难受',
  sponge: '满脸都是泥巴，痒痒的',
}

export interface Patient {
  animal: AnimalId
  /** 一样一样地治 */
  needs: CareId[]
  tools: CareId[]
}

/** needs：每位病人有几处不舒服；tools：药箱里有几样；kinds：一共会得几种毛病；brief：症状只露一会儿，要记住 */
const plans: PerLevel<{ needs: number[]; tools: number; kinds: number; brief?: true }> = [
  { needs: [1, 1, 1], tools: 3, kinds: 5 },
  { needs: [1, 2, 2], tools: 4, kinds: 5 },
  { needs: [2, 2, 3], tools: 5, kinds: 5 },
  { needs: [2, 2, 3], tools: 6, kinds: 7 },
  { needs: [2, 3, 3, 3], tools: 6, kinds: 7 },
  { needs: [3, 3, 4, 4], tools: 6, kinds: 7 },
  { needs: [3, 4, 4, 5], tools: 7, kinds: 7 },
  { needs: [4, 4, 5, 5], tools: 7, kinds: 7 },
  { needs: [4, 5, 5, 5, 6], tools: 7, kinds: 7 },
  { needs: [2, 3, 3, 4], tools: 7, kinds: 7, brief: true },
  { needs: [3, 4, 4, 5], tools: 7, kinds: 7, brief: true },
  { needs: [4, 4, 5, 5, 6], tools: 7, kinds: 7, brief: true },
]

/** 症状只露一会儿的关 */
export const isBrief = (level: number) => plans[level].brief === true

export function makeRound(level: number, random: () => number = Math.random): Patient[] {
  const { needs, tools, kinds } = plans[level]
  const known = careIds.slice(0, kinds)
  const visitors = shuffle(animalIds, random)
  // 轮着来，几位病人的毛病尽量不一样
  const queue: CareId[] = []
  return needs.map((count, i) => {
    const picked: CareId[] = []
    while (picked.length < count) {
      let at = queue.findIndex((id) => !picked.includes(id))
      if (at < 0) {
        at = queue.length
        queue.push(...shuffle(known, random).sort((a, b) => Number(picked.includes(a)) - Number(picked.includes(b))))
      }
      picked.push(...queue.splice(at, 1))
    }
    const others = shuffle(known, random).filter((id) => !picked.includes(id))
    return {
      animal: visitors[i],
      needs: picked,
      tools: shuffle([...picked, ...others.slice(0, tools - count)], random),
    }
  })
}

export const complain = (animal: AnimalId, need: CareId) => `${animals[animal].name}${ailments[need]}`
