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
    if (document.hidden) {
      stopSpeaking()
      // playback 模式下切到后台还会继续响，要主动停
      void ctx?.suspend().catch(() => {})
    } else void ctx?.resume().catch(() => {})
  })
}

export function playSound(sound: Sound, delay = 0) {
  // 没在运行时不排队，否则恢复的一瞬间会把积压的声音一起放出来
  if (!settings.sound || !ctx || !master || ctx.state !== 'running') return
  sound(ctx, master, ctx.currentTime + delay)
}

/** 声音时钟（秒），打拍子用。还不能出声时返回 null */
export const audioClock = () => (ctx?.state === 'running' ? ctx.currentTime : null)

let pending: ReturnType<typeof setTimeout> | undefined

/** 用系统的中文语音说一句话。新的一句会打断旧的，连续点击时只说最后一个。 */
export function speak(text: string, delay = 0) {
  if (!settings.voice || !('speechSynthesis' in window)) return
  stopSpeaking()
  const say = () => {
    const voices = speechSynthesis.getVoices()
    const chinese =
      voices.find((v) => /^zh[-_](CN|Hans)/i.test(v.lang)) ?? voices.find((v) => /^zh/i.test(v.lang))
    // 设备上没有中文语音时宁可不说，也不要用外语腔念
    if (voices.length > 0 && !chinese) return
    const words = new SpeechSynthesisUtterance(text)
    words.lang = 'zh-CN'
    if (chinese) words.voice = chinese
    words.rate = 0.9
    words.pitch = 1.2
    speechSynthesis.speak(words)
  }
  // 不延迟时必须同步调用：iOS 要求第一次说话发生在点击事件里
  if (delay > 0) pending = setTimeout(say, delay * 1000)
  else say()
}

/** 说名字；是动物的话先叫一声 */
export function sayHello(id: string, name: string) {
  const call = (calls as Partial<Record<string, Sound>>)[id]
  if (call) playSound(call)
  speak(name, call ? 0.8 : 0)
}

export function stopSpeaking() {
  clearTimeout(pending)
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}
