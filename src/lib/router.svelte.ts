import { isIOS } from './platform'

const read = () => location.hash.match(/^#\/([\w-]+)$/)?.[1] ?? null

/** 记在浏览器历史里的东西 */
interface Entry {
  /** 上一条历史就是首页 */
  fromHome?: boolean
  /** 上一条历史就是选关 */
  fromLevels?: boolean
  /** 正在玩第几关，从 0 数起。没有就是在选关 */
  level?: number
}

const entry = () => (history.state ?? {}) as Entry

/**
 * 地址形如 #/bubbles，玩到第几关记在 history.state 里。
 * 安卓上进游戏、进关卡各留一条历史记录，这样按返回键是一层一层往回退，而不是退出应用；
 * iOS 上刻意不留，否则孩子从屏幕边缘一划就退出游戏了。
 */
class Router {
  game = $state(read())
  /** 还没选关时是 null */
  level = $state(entry().level ?? null)
  /** 开了几局，重玩同一关时也要从头来 */
  turn = $state(0)

  constructor() {
    addEventListener('popstate', () => {
      this.game = read()
      this.level = entry().level ?? null
      this.turn++
    })
  }

  open(id: string) {
    const url = `#/${id}`
    if (isIOS) history.replaceState(null, '', url)
    else history.pushState({ fromHome: true } satisfies Entry, '', url)
    this.game = id
    this.level = null
  }

  /** 开始一关。玩完接着换关时不再多留历史，返回键还是直接回选关 */
  play(level: number) {
    if (this.level === null && !isIOS) history.pushState({ fromLevels: true, level } satisfies Entry, '')
    else history.replaceState({ ...entry(), level } satisfies Entry, '')
    this.level = level
    this.turn++
  }

  /** 从游戏里回到选关 */
  levels() {
    if (entry().fromLevels) history.back()
    else history.replaceState({ ...entry(), level: undefined } satisfies Entry, '')
    this.level = null
  }

  home() {
    if (entry().fromHome) history.back()
    else history.replaceState(null, '', '#/')
    this.game = null
  }
}

export const router = new Router()
