import { onDestroy } from 'svelte'

/** 按住一会儿才生效，挡住孩子的随手一点。在组件里调用，把 on 展开到按钮上 */
export function createHold(seconds: () => number, action: () => void) {
  let holding = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  function start() {
    if (holding) return
    holding = true
    timer = setTimeout(() => {
      holding = false
      action()
    }, seconds() * 1000)
  }

  function cancel() {
    clearTimeout(timer)
    holding = false
  }

  onDestroy(cancel)

  const isPress = (event: KeyboardEvent) => event.key === ' ' || event.key === 'Enter'

  return {
    get holding() {
      return holding
    },
    on: {
      onpointerdown: start,
      onpointerup: cancel,
      onpointerleave: cancel,
      onpointercancel: cancel,
      onblur: cancel,
      onkeydown: (event: KeyboardEvent) => isPress(event) && start(),
      onkeyup: (event: KeyboardEvent) => isPress(event) && cancel(),
    },
  }
}
