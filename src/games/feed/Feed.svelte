<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import { colors, foods, type FoodId } from '../../art/foods'
  import { playSound, speak, stopSpeaking } from '../../lib/audio'
  import { bloop, burp, calls, fanfare, hum, munch, pop } from '../../lib/synth'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import HungryPig, { type Mood } from './HungryPig.svelte'
  import { accepts, askFor, describe, makeRound, praise, redirect } from './menu'

  let { paused, onexit }: GameProps = $props()

  interface Item {
    food: FoodId
    state: 'ready' | 'held' | 'eaten'
    /** 离开自己位置的距离 */
    x: number
    y: number
    /** 被点或者被退回来的次数，用来重放小跳动画 */
    hops: number
  }

  /** 移动小于这个距离算“点一下”，不算拖 */
  const TAP = 12
  const HINT_AFTER = 8

  let level = $state(0)
  let round = $state.raw(makeRound(0))
  let index = $state(0)
  let items = $state<Item[]>(lay(0))
  /** 这一道已经吃下的 */
  let fed = $state<FoodId[]>([])
  /** 这一局吃过的所有种类，庆祝时展示 */
  let tasted = $state<FoodId[]>([])
  let total = $state(0)
  let feeling = $state<Mood>('idle')
  let look = $state({ x: 0, y: 0 })
  let hinting = $state(false)
  let party = $state(false)
  let mistakes = 0

  let pig: HTMLElement
  let mouth = $state<SVGGElement>()

  const wish = $derived(round[index].wish)
  const full = $derived(fed.length === wish.count)
  const roundTotal = $derived(round.reduce((sum, course) => sum + course.wish.count, 0))
  const holding = $derived(items.some((item) => item.state === 'held'))
  // 还在嚼就又递过来，也马上张嘴
  const mood = $derived<Mood>(
    holding && (feeling === 'idle' || feeling === 'chew') ? 'open' : feeling,
  )

  /** 每根手指各自拖着哪一个 */
  const fingers = new Map<number, { item: Item; startX: number; startY: number; moved: boolean }>()

  function lay(at: number): Item[] {
    return round[at].table.map((food) => ({ food, state: 'ready', x: 0, y: 0, hops: 0 }))
  }

  const timers = new Set<ReturnType<typeof setTimeout>>()
  function later(seconds: number, action: () => void) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      action()
    }, seconds * 1000)
    timers.add(timer)
    return timer
  }
  onDestroy(() => timers.forEach(clearTimeout))

  let feelingTimer: ReturnType<typeof setTimeout> | undefined
  function feel(next: Mood, seconds: number) {
    clearTimeout(feelingTimer)
    feeling = next
    feelingTimer = later(seconds, () => (feeling = 'idle'))
  }

  // 停一会儿没动手，就再说一遍，并让对的食物晃一晃
  let idleTimer: ReturnType<typeof setTimeout> | undefined
  function waitForChild(reminders = 2) {
    clearTimeout(idleTimer)
    idleTimer = later(HINT_AFTER, () => {
      if (paused || party || full || holding) return
      hinting = true
      if (reminders > 0) speak(askFor(wish))
      waitForChild(reminders - 1)
    })
  }

  function ask(delay: number) {
    speak(askFor(wish), delay)
    waitForChild()
  }

  // 开局，以及小猪睡醒之后，说一遍想吃什么
  let started = false
  $effect(() => {
    const asleep = paused
    untrack(() => {
      if (asleep) {
        clearTimeout(idleTimer)
        for (const id of [...fingers.keys()]) letGo(id)
      } else {
        if (!party && !full) ask(started ? 0.5 : 1.3)
        started = true
      }
    })
  })

  function letGo(pointerId: number) {
    const finger = fingers.get(pointerId)
    if (!finger) return
    fingers.delete(pointerId)
    if (finger.item.state === 'held') putBack(finger.item)
  }

  function putBack(item: Item) {
    item.state = 'ready'
    item.x = item.y = 0
  }

  function ondown(event: PointerEvent, item: Item) {
    if (paused || full || item.state !== 'ready' || event.button !== 0) return
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    fingers.set(event.pointerId, { item, startX: event.clientX, startY: event.clientY, moved: false })
    item.state = 'held'
    hinting = false
    playSound(bloop)
    waitForChild()
  }

  function onmove(event: PointerEvent, element: HTMLElement) {
    const finger = fingers.get(event.pointerId)
    if (!finger) return
    const { item } = finger
    item.x = event.clientX - finger.startX
    item.y = event.clientY - finger.startY
    if (Math.hypot(item.x, item.y) > TAP) finger.moved = true

    const { x, y, size } = mouthSpot()
    const dx = event.clientX - x
    const dy = event.clientY - y
    const distance = Math.hypot(dx, dy) || 1
    look = { x: dx / Math.max(distance, 60), y: dy / Math.max(distance, 60) }
    // 送到嘴边就直接吃掉，不要求孩子准确松手
    if (finger.moved && distance < size * 0.2) {
      fingers.delete(event.pointerId)
      feed(item, element)
    }
  }

  function onup(event: PointerEvent, element: HTMLElement) {
    const finger = fingers.get(event.pointerId)
    if (!finger) return
    look = { x: 0, y: 0 }
    const { item, moved } = finger
    if (!moved) {
      fingers.delete(event.pointerId)
      putBack(item)
      item.hops++
      speak(describe(item.food))
      return
    }
    const { x, y, size } = mouthSpot()
    if (Math.hypot(event.clientX - x, event.clientY - y) < size * 0.62) {
      fingers.delete(event.pointerId)
      feed(item, element)
    } else letGo(event.pointerId)
  }

  function mouthSpot() {
    const box = mouth!.getBoundingClientRect()
    const body = pig.getBoundingClientRect()
    return {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      size: Math.min(body.width, body.height),
    }
  }

  function feed(item: Item, element: HTMLElement) {
    if (full || item.state === 'eaten') return putBack(item)
    look = { x: 0, y: 0 }

    if (!accepts(wish, item.food)) {
      putBack(item)
      item.hops++
      feel('no', 0.8)
      playSound(hum)
      speak(redirect(wish, item.food), 0.4)
      if (++mistakes >= 2) hinting = true
      waitForChild()
      return
    }

    // 从现在的位置飞进嘴里
    const box = element.getBoundingClientRect()
    const target = mouthSpot()
    item.x += target.x - (box.left + box.width / 2)
    item.y += target.y - (box.top + box.height / 2)
    item.state = 'eaten'
    fed.push(item.food)
    if (!tasted.includes(item.food)) tasted.push(item.food)
    total++
    hinting = false
    feel('chew', 0.9)
    playSound(munch, 0.15)
    playSound(pop(fed.length * 2), 0.1)
    speak(praise(wish, item.food, fed.length), 0.45)
    if (full) finishCourse()
    else waitForChild()
  }

  function finishCourse() {
    clearTimeout(idleTimer)
    for (const id of [...fingers.keys()]) letGo(id)
    later(1, () => {
      feel('yay', 1.7)
      playSound(calls.pig)
    })
    if (index < round.length - 1) later(3.2, nextCourse)
    else {
      // 吃饱了，打个嗝
      later(3.2, () => {
        feel('open', 0.7)
        playSound(burp)
      })
      later(4.3, () => {
        party = true
        playSound(fanfare)
        if (!paused) speak('小猪吃饱啦！谢谢你！', 1.2)
      })
    }
  }

  function nextCourse() {
    index++
    startCourse()
  }

  function startCourse() {
    fed = []
    mistakes = 0
    hinting = false
    items = lay(index)
    playSound(pop(index))
    if (!paused) ask(0.4)
  }

  function again() {
    stopSpeaking()
    round = makeRound(++level)
    index = 0
    tasted = []
    total = 0
    party = false
    startCourse()
  }

  function pokePig() {
    if (paused || full) return
    playSound(calls.pig)
    ask(0.5)
  }

  // 键盘操作：选中食物按回车就喂过去（detail 为 0 表示不是鼠标或手指点的）
  function onclick(event: MouseEvent, item: Item) {
    if (event.detail === 0 && !paused && item.state === 'ready')
      feed(item, event.currentTarget as HTMLElement)
  }
</script>

<div class="game">
  <button class="wish" onclick={() => !paused && !full && ask(0)} aria-label={askFor(wish)}>
    {#key index + level * 10}
      <span class={['slots', { many: wish.count > 3 }]}>
        {#if wish.kind === 'food'}<b>{wish.count}</b>{/if}
        {#each { length: wish.count }, i}
          <span class="slot">
            {#if fed[i]}
              <img class="got" src={foods[fed[i]].image} alt="" draggable="false" />
            {:else if wish.kind === 'food'}
              <img src={foods[wish.food].image} alt="" draggable="false" />
            {:else}
              <!-- 一团颜料 -->
              <svg viewBox="0 0 100 100" fill={colors[wish.color].paint}>
                <path d="M50 8Q66 4 70 18Q90 16 88 36Q102 50 88 62Q92 84 72 82Q62 98 48 88Q30 98 24 80Q4 78 12 58Q0 44 14 34Q14 14 34 18Q40 6 50 8Z" />
              </svg>
            {/if}
          </span>
        {/each}
      </span>
    {/key}
  </button>

  <button class="pig" bind:this={pig} onpointerdown={pokePig} aria-label="小猪">
    <HungryPig {mood} {look} belly={total / roundTotal} bind:mouth />
  </button>

  <div class="table" style="--columns:{items.length === 4 ? 2 : 3}">
    {#each items as item, i (item)}
      <button
        class={['food', item.state, { hint: hinting && item.state === 'ready' && accepts(wish, item.food) }]}
        style="--x:{item.x}px;--y:{item.y}px;--i:{i}"
        aria-label={describe(item.food)}
        disabled={item.state === 'eaten'}
        onpointerdown={(event) => ondown(event, item)}
        onpointermove={(event) => onmove(event, event.currentTarget)}
        onpointerup={(event) => onup(event, event.currentTarget)}
        onpointercancel={(event) => letGo(event.pointerId)}
        onclick={(event) => onclick(event, item)}
      >
        {#key item.hops}
          <img class={{ hop: item.hops > 0 }} src={foods[item.food].image} alt="" draggable="false" />
        {/key}
      </button>
    {/each}
  </div>
</div>

{#if party}
  <Party
    friends={tasted.map((food) => foods[food])}
    onpoke={(i) => speak(describe(tasted[i]))}
    {onexit}
    onagain={again}
  />
{/if}

<style>
  .game {
    --food: min(27vw, 14.5vh, 170px);
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
    justify-items: center;
    gap: min(2vh, 18px);
    padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 12px);
    touch-action: none;
  }

  .wish {
    position: relative;
    justify-self: center;
    /* 左边给“回家”按钮让出位置 */
    margin-left: 76px;
    padding: 10px 18px;
    border-radius: 32px;
    background: #fff;
    box-shadow: 0 5px 0 #4a344026;
  }

  /* 气泡的小尾巴，指向小猪 */
  .wish::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -11px;
    width: 26px;
    height: 26px;
    border-radius: 6px;
    background: #fff;
    transform: translateX(-50%) rotate(45deg);
  }

  .slots {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 6px;
    animation: appear 0.45s cubic-bezier(0.3, 1.7, 0.5, 1);
  }

  .slots b {
    margin-right: 6px;
    font-size: min(11vw, 9vh, 72px);
    line-height: 1;
    color: #d3542c;
  }

  .slot {
    width: min(11vw, 10vh, 84px);
    aspect-ratio: 1;
  }

  /* 四五个也要在手机竖屏的一行里放得下 */
  .many .slot {
    width: min(8vw, 10vh, 84px);
  }

  .slot > * {
    display: block;
    width: 100%;
    height: 100%;
  }

  /* 还没吃到的是淡淡的影子，吃到一个亮一个 */
  .slot img {
    opacity: 0.28;
  }

  .slot img.got {
    opacity: 1;
    animation: appear 0.5s 0.3s cubic-bezier(0.3, 1.9, 0.5, 1) backwards;
  }

  .pig {
    align-self: stretch;
    height: 100%;
    max-height: 560px;
    max-width: 100%;
    aspect-ratio: 300 / 330;
    margin: auto 0;
    touch-action: none;
  }

  .table {
    display: grid;
    grid-template-columns: repeat(var(--columns), var(--food));
    justify-content: center;
    align-content: center;
    gap: min(1.5vh, 14px) min(3vw, 22px);
    /* 食物有多有少，桌子大小保持不变，小猪就不会跟着忽大忽小 */
    width: calc(var(--food) * 3 + min(3vw, 22px) * 2 + 28px);
    height: calc(var(--food) * 2 + min(1.5vh, 14px) + 24px);
    border-radius: 34px;
    background: #fff6e3;
    border: 6px solid #e9bd86;
    box-shadow: 0 7px 0 #c98b56;
  }

  .food {
    width: var(--food);
    height: var(--food);
    padding: 7%;
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition:
      transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1),
      opacity 0.1s 0.25s;
  }

  .food img {
    display: block;
    width: 100%;
    animation: appear 0.4s calc(var(--i) * 0.07s) cubic-bezier(0.3, 1.7, 0.5, 1) backwards;
  }

  .food img.hop {
    animation: hop 0.45s ease-out;
  }

  .food.held {
    z-index: 3;
    transform: translate(var(--x), var(--y)) scale(1.2);
    transition: none;
  }

  .food.eaten {
    z-index: 3;
    opacity: 0;
    pointer-events: none;
    transform: translate(var(--x), var(--y)) scale(0.25);
    transition:
      transform 0.3s ease-in,
      opacity 0.05s 0.27s;
  }

  .food.hint {
    animation: wiggle 0.9s ease-in-out infinite;
  }

  /* 横屏：小猪在左，气泡和桌子在右 */
  @media (orientation: landscape) {
    .game {
      --food: min(14vw, 26vh, 190px);
      grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) auto;
      column-gap: 3vw;
      padding-right: calc(var(--safe-right) + 3vw);
    }

    .wish {
      margin-left: 0;
      grid-area: 1 / 2;
    }

    .wish::after {
      left: -7px;
      bottom: 26%;
      transform: rotate(45deg);
    }

    .slots b {
      font-size: min(7vw, 11vh, 72px);
    }

    .slot {
      width: min(6vw, 12vh, 84px);
    }

    .many .slot {
      width: min(5vw, 12vh, 84px);
    }

    .pig {
      grid-area: 1 / 1 / 3 / 2;
      max-height: 640px;
      padding-top: 6vh;
    }

    .table {
      grid-area: 2 / 2;
      align-self: center;
    }
  }

  @keyframes appear {
    from {
      transform: scale(0);
    }
  }

  @keyframes hop {
    40% {
      transform: translateY(-20%) rotate(-8deg);
    }
  }

  @keyframes wiggle {
    0%,
    60%,
    100% {
      rotate: 0deg;
    }
    15%,
    45% {
      rotate: -10deg;
    }
    30% {
      rotate: 10deg;
      scale: 1.1;
    }
  }
</style>
