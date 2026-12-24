/** 每个游戏都是十二关，从易到难。后六关是给已经玩熟的孩子准备的 */
export const LEVELS = 12

/** 每一关一份安排。少写一关或多写一关，类型检查都通不过 */
export type PerLevel<T> = readonly [T, T, T, T, T, T, T, T, T, T, T, T]

const KEY = 'piggy-box:levels'

/** 每个游戏玩过哪几关，从 0 数起 */
type Finished = Record<string, number[]>

function load(): Finished {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    if (typeof saved !== 'object' || saved === null) return {}
    return Object.fromEntries(Object.entries(saved).filter(([, levels]) => Array.isArray(levels)))
  } catch {
    return {}
  }
}

const finished = $state(load())

export const isFinished = (game: string, level: number) => finished[game]?.includes(level) ?? false

export function finishLevel(game: string, level: number) {
  if (isFinished(game, level)) return
  finished[game] = [...(finished[game] ?? []), level]
  try {
    localStorage.setItem(KEY, JSON.stringify(finished))
  } catch {
    // 存不了就只在这次有效
  }
}

/** 建议玩哪一关：第一个还没玩过的。全玩过了就不特别推荐，返回 -1 */
export function suggestLevel(game: string) {
  for (let level = 0; level < LEVELS; level++) if (!isFinished(game, level)) return level
  return -1
}

const numerals = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
export const levelName = (level: number) => `第${numerals[level]}关`

/** 孩子停下来几秒后提示。后面的关多留点时间自己想 */
export const patience = (level: number) => (level < 6 ? 8 : level < 9 ? 12 : 16)
