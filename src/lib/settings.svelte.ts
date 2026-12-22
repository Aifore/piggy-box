const KEY = 'piggy-box:settings'

export interface Settings {
  sound: boolean
  voice: boolean
  /** 每次最多玩几分钟，0 表示不限 */
  limitMinutes: number
}

const defaults: Settings = { sound: true, voice: true, limitMinutes: 0 }

function load(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { ...defaults }
  }
}

export const settings = $state(load())

export function changeSettings(patch: Partial<Settings>) {
  Object.assign(settings, patch)
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    // 无痕模式等情况下存不了，本次仍然有效
  }
}
