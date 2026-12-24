import { settings } from './settings.svelte'
import { calls, type Sound } from './synth'

let ctx: AudioContext | undefined
let master: AudioNode | undefined

/**
 * iOS 只有在手指点过屏幕之后才允许出声，切到后台回来还会再次被挂起，
 * 所以每次触碰都检查一下。应用启动时调用一次即可，游戏里不用管。
 */
export function initAudio() {
  // 让 iPhone 拨到静音时游戏仍有声音（iOS 16.4+）
  const audioSession = (navigator as { audioSession?: { type: string } }).audioSession
  if (audioSession) audioSession.type = 'playback'

  const wake = () => {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      // 几根手指同时点也不会爆音
      const limiter = ctx.createDynamicsCompressor()
      limiter.connect(ctx.destination)
      master = limiter
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  }
  for (const type of ['pointerup', 'touchend', 'click', 'keydown'])
    addEventListener(type, wake, { capture: true, passive: true })

  document.addEventListener('visibilitychange', () => {
    // playback 模式下切到后台还会继续响，要主动停
    if (document.hidden) void ctx?.suspend().catch(() => {})
    else void ctx?.resume().catch(() => {})
  })
}

export function playSound(sound: Sound, delay = 0) {
  // 没在运行时不排队，否则恢复的一瞬间会把积压的声音一起放出来
  if (!settings.sound || !ctx || !master || ctx.state !== 'running') return
  sound(ctx, master, ctx.currentTime + delay)
}

/** 声音时钟（秒），打拍子用。还不能出声时返回 null */
export const audioClock = () => (ctx?.state === 'running' ? ctx.currentTime : null)

/** 是动物就叫一声；不是的话放 otherwise */
export function sayHello(id: string, otherwise?: Sound) {
  const sound = (calls as Partial<Record<string, Sound>>)[id] ?? otherwise
  if (sound) playSound(sound)
}
