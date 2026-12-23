import { animalIds, animals, type AnimalId } from '../../art/animals'
import { careIds, type CareId } from '../../art/care'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

/** 每种不舒服正好用药箱里的一样东西 */
export const ailments: Record<CareId, { tell: string; help: string; done: string }> = {
  bandage: { tell: '摔了一跤，擦破皮了', help: '给它贴上创可贴吧！', done: '贴好啦，不疼了！' },
  patch: { tell: '发烧了，头好烫呀', help: '给它贴上退热贴吧！', done: '凉凉的，好舒服！' },
  tissue: { tell: '流鼻涕了', help: '用纸巾帮它擦一擦吧！', done: '擦干净啦！' },
  cup: { tell: '一直咳嗽', help: '喂它喝点温水吧！', done: '咕嘟咕嘟，喉咙舒服啦！' },
  scarf: { tell: '冷得发抖', help: '给它围上围巾吧！', done: '暖和和的！' },
  brush: { tell: '忘记刷牙，牙齿好难受', help: '帮它刷刷牙吧！', done: '刷刷刷，牙齿白白的！' },
  sponge: { tell: '满脸都是泥巴，痒痒的', help: '用海绵帮它洗一洗吧！', done: '洗得干干净净！' },
}

export interface Patient {
  animal: AnimalId
  /** 一样一样地治 */
  needs: CareId[]
  tools: CareId[]
}

/** needs：每位病人有几处不舒服；tools：药箱里有几样；kinds：一共会得几种毛病 */
const plans: PerLevel<{ needs: number[]; tools: number; kinds: number }> = [
  { needs: [1, 1, 1], tools: 3, kinds: 5 },
  { needs: [1, 2, 2], tools: 4, kinds: 5 },
  { needs: [2, 2, 3], tools: 5, kinds: 5 },
  { needs: [2, 2, 3], tools: 6, kinds: 7 },
  { needs: [2, 3, 3, 3], tools: 6, kinds: 7 },
  { needs: [3, 3, 4, 4], tools: 6, kinds: 7 },
]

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

export const complain = (animal: AnimalId, need: CareId) => `${animals[animal].name}${ailments[need].tell}`
