import { onDestroy } from 'svelte'

/** 离开游戏时会自动取消的定时器，在组件里调用 */
export function createTimers() {
  const timers = new Set<ReturnType<typeof setTimeout>>()
  onDestroy(() => timers.forEach(clearTimeout))
  return function later(seconds: number, action: () => void) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      action()
    }, seconds * 1000)
    timers.add(timer)
    return timer
  }
}
