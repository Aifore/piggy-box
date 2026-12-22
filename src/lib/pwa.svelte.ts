import { registerSW } from 'virtual:pwa-register'

class Pwa {
  /** 全部资源已经下载到本机，断网也能玩 */
  offlineReady = $state(false)
  /** 新版本已经下载好，等下次启动生效 */
  updateReady = $state(false)
  #update?: (reload?: boolean) => Promise<void>

  start() {
    if (!('serviceWorker' in navigator)) return
    this.#update = registerSW({
      onNeedRefresh: () => (this.updateReady = true),
      onRegisteredSW: (_url, registration) => {
        // 桌面应用常常只是切到后台而不会重启，所以每次回到前台都查一下新版本
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden && navigator.onLine) registration?.update().catch(() => {})
        })
      },
    })
    // Service Worker 只有把资源全部缓存完才会激活
    navigator.serviceWorker.ready.then(() => (this.offlineReady = true))
    navigator.storage?.persist?.().catch(() => {})
  }

  applyUpdate() {
    void this.#update?.(true)
  }
}

export const pwa = new Pwa()
