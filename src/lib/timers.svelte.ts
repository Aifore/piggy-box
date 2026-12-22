import { onDestroy, untrack } from 'svelte'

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

/**
 * 孩子停下来一会儿没动手时提醒。每次有动作就调用 restart。
 * remind 收到的是连续第几次提醒（从 0 开始），可以决定还要不要出声。
 */
export function createReminder(
  later: ReturnType<typeof createTimers>,
  remind: (count: number) => void,
  seconds = 8,
) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => clearTimeout(timer)
  function restart(count = 0) {
    stop()
    timer = later(seconds, () => {
      remind(count)
      restart(count + 1)
    })
  }
  return { restart, stop }
}

/** 开局和小猪睡醒时调用 wake，睡着时调用 sleep */
export function whileAwake(
  paused: () => boolean,
  wake: (first: boolean) => void,
  sleep: () => void,
) {
  let first = true
  $effect(() => {
    const asleep = paused()
    untrack(() => {
      if (asleep) sleep()
      else {
        wake(first)
        first = false
      }
    })
  })
}
