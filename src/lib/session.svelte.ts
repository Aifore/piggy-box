import { isUsedUp, play, settle, type PlayTime } from './playtime'
import { changeSettings, settings } from './settings.svelte'

const KEY = 'piggy-box:playtime'

function load(): PlayTime {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (Number.isFinite(saved?.used) && Number.isFinite(saved?.last)) return saved
  } catch {
    // 当作没有记录
  }
  return { used: 0, last: Date.now() }
}

class Session {
  #time = $state.raw(settle(load(), Date.now()))
  asleep = $derived(isUsedUp(this.#time, settings.limitMinutes))

  /** 每秒调用一次；playing 表示此刻确实在玩游戏 */
  tick(playing: boolean, elapsed: number) {
    const now = Date.now()
    if (playing && !this.asleep) this.#save(play(this.#time, now, elapsed))
    else this.#time = settle(this.#time, now)
  }

  /** 家长改了每次玩多久：从现在重新计时，否则之前玩的时间会让小猪马上睡着 */
  setLimit(limitMinutes: number) {
    if (limitMinutes === settings.limitMinutes) return
    this.wake()
    changeSettings({ limitMinutes })
  }

  /** 家长唤醒：重新计时 */
  wake() {
    this.#save({ used: 0, last: Date.now() })
  }

  #save(time: PlayTime) {
    this.#time = time
    try {
      localStorage.setItem(KEY, JSON.stringify(time))
    } catch {
      // 存不了就只在本次有效
    }
  }
}

export const session = new Session()
