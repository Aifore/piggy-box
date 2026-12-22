import { isIOS } from './platform'

const read = () => location.hash.match(/^#\/([\w-]+)$/)?.[1] ?? null

/**
 * 地址形如 #/bubbles。
 * 安卓上进游戏会留一条历史记录，这样按返回键是回首页而不是退出应用；
 * iOS 上刻意不留，否则孩子从屏幕边缘一划就退出游戏了。
 */
class Router {
  game = $state(read())

  constructor() {
    addEventListener('popstate', () => (this.game = read()))
  }

  open(id: string) {
    const url = `#/${id}`
    if (isIOS) history.replaceState(null, '', url)
    else history.pushState({ fromHome: true }, '', url)
    this.game = id
  }

  home() {
    if (history.state?.fromHome) history.back()
    else history.replaceState(null, '', '#/')
    this.game = null
  }
}

export const router = new Router()
