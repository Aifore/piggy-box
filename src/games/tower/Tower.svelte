<script lang="ts">
  import { untrack } from 'svelte'
  import { animals } from '../../art/animals'
  import { playSound, sayHello, speak } from '../../lib/audio'
  import { atRest, centerOf, Drags, flyTo, type DragItem } from '../../lib/drags'
  import { bloop, calls, fanfare, hum, pop } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { makeRound } from './order'

  let { paused, level, ...ending }: GameProps = $props()

  interface Item extends DragItem {
    /** 应该第几个放 */
    at: number
  }

  const paints = ['#ec4141', '#ff8a26', '#ffd033', '#5cb856', '#4a9bee', '#b06fd8']

  const round = untrack(() => makeRound(level))
  let index = $state(0)
  let items = $state<Item[]>(lay(0))
  let hint = $state(false)
  let shaking = $state(false)
  let party = $state(false)
  let mistakes = 0
  let stage = $state<HTMLElement>()
  const slots: HTMLElement[] = $state([])
  const elements: HTMLElement[] = $state([])

  const task = $derived(round[index])
  const rings = $derived(task.kind === 'rings')
  /** 这一题要先找大的 */
  const shrinking = $derived(task.kind !== 'line')
  const count = $derived(items.filter((item) => item.state === 'done').length)
  const complete = $derived(count === items.length)

  function lay(at: number): Item[] {
    return round[at].tray.map((at) => ({ at, ...atRest() }))
  }

  const later = createTimers()
  const reminder = createReminder(later, (times) => {
    if (complete || items.some((item) => item.state === 'held')) return
    hint = times > 0 || level === 0
    if (times < 2) speak(which())
  })

  const which = () =>
    shrinking
      ? count === 0
        ? rings
          ? '先找最大的圈圈！'
          : '先找最大的那个！'
        : '剩下的里面，哪个最大呀？'
      : count === 0
        ? '先找最小的那个！'
        : '剩下的里面，哪个最小呀？'

  whileAwake(
    () => paused,
    (first) => {
      if (party || complete) return
      ask(first ? 1.3 : 0.5)
    },
    () => {
      reminder.stop()
      drags.cancelAll()
    },
  )

  function ask(delay: number) {
    speak(
      rings
        ? '叠一座高高的塔！大的放下面，小的放上面！'
        : `${animals[task.animal].name}们来排队啦！${shrinking ? '大的站前面，从大到小站好！' : '从小到大站好！'}`,
      delay,
    )
    reminder.restart()
  }

  const drags = new Drags<Item>({
    grab() {
      hint = false
      playSound(bloop)
      reminder.restart()
    },
    drop(item, at, element) {
      const box = stage!.getBoundingClientRect()
      const inside =
        at.x > box.left - 30 && at.x < box.right + 30 && at.y > box.top - 30 && at.y < box.bottom + 20
      return inside && put(item, element)
    },
    tap: (item) => put(item, elements[item.at]),
  })

  function put(item: Item, element: HTMLElement) {
    if (complete || item.state === 'done') return false
    if (item.at !== count) {
      playSound(hum)
      item.hops++
      shaking = true
      later(0.6, () => (shaking = false))
      if (++mistakes >= 2) hint = true
      speak(which(), 0.4)
      reminder.restart()
      return false
    }
    flyTo(item, element, centerOf(slots[item.at]))
    item.state = 'done'
    mistakes = 0
    hint = false
    // 越叠越高，声音也越高
    playSound(pop(count - 1))
    if (!complete) {
      reminder.restart()
      return true
    }
    finish()
    return true
  }

  function finish() {
    reminder.stop()
    drags.cancelAll()
    later(0.8, () => {
      if (rings) playSound(pop(7))
      else playSound(calls[task.animal])
      speak(rings ? '哇，叠得好高呀！' : `排得真整齐！一个比一个${shrinking ? '小' : '大'}！`, rings ? 0.3 : 0.9)
    })
    if (index < round.length - 1) later(4, () => start(index + 1))
    else
      later(4, () => {
        party = true
        playSound(fanfare)
        if (!paused) speak('太棒啦！大大小小都分得清！', 1.2)
      })
  }

  function start(at: number) {
    index = at
    items = lay(at)
    mistakes = 0
    hint = false
    playSound(pop(at))
    if (!paused) ask(0.5)
  }

  function onclick(event: MouseEvent, item: Item) {
    if (event.detail === 0 && !paused) put(item, event.currentTarget as HTMLElement)
  }
</script>

{#snippet thing(at: number)}
  {#if rings}
    <i class="ring" style="width:{task.sizes[at] * 100}%;--paint:{paints[at % paints.length]}"></i>
  {:else}
    <img src={animals[task.animal].image} alt="" draggable="false" style="width:{task.sizes[at] * 100}%" />
  {/if}
{/snippet}

<div class={['game', rings ? 'rings' : 'line']} style="--n:{items.length}">
  {#key index}
    <div class={['stage', { shaking, complete }]} bind:this={stage}>
      {#if rings}<b class="pole"></b>{/if}
      {#each task.sizes as size, at (size)}
        <span
          class={['slot', { filled: at < count, next: at === count }]}
          style="--at:{at}"
          data-slot={at}
          bind:this={slots[at]}
        >
          {@render thing(at)}
        </span>
      {/each}
      {#if rings && complete}
        <svg class="top" viewBox="0 0 100 100"><path d="M50 4 64 34 97 38 73 61 79 94 50 78 21 94 27 61 3 38 36 34Z" /></svg>
      {/if}
    </div>

    <div class="tray">
      {#each items as item, i (item.at)}
        <button
          class={['item', item.state, { hint: hint && item.at === count }]}
          style="--x:{item.x}px;--y:{item.y}px;--i:{i}"
          data-at={item.at}
          aria-label="第 {i + 1} 个"
          disabled={item.state === 'done'}
          bind:this={elements[item.at]}
          onpointerdown={(event) => !paused && !complete && drags.down(event, item)}
          onpointermove={(event) => drags.move(event)}
          onpointerup={(event) => drags.up(event)}
          onpointercancel={(event) => drags.cancel(event.pointerId)}
          onclick={(event) => onclick(event, item)}
        >
          {#key item.hops}
            <span class={['inner', { hop: item.hops > 0 }]}>{@render thing(item.at)}</span>
          {/key}
        </button>
      {/each}
    </div>
  {/key}
</div>

{#if party}
  <Party
    friends={round.map((t) => animals[t.animal])}
    onpoke={(i) => sayHello(round[i].animal, animals[round[i].animal].name)}
    {level}
    {...ending}
  />
{/if}

<style>
  .game {
    /* 一格的宽度；圈圈的高度是宽度的三分之一 */
    --cell: min(29vw, 154vh / (var(--n) + 1.4), 24vh, 240px);
    --ring: calc(var(--cell) * 0.34);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    padding: calc(var(--safe-top) + 78px) calc(var(--safe-right) + 8px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 8px);
    touch-action: none;
  }

  .line {
    --cell: min((100vw - 30px) / max(var(--n), 4), 24vh, 210px);
  }

  .ring {
    display: block;
    height: var(--ring);
    border-radius: 99px;
    background: linear-gradient(#ffffff59 0 28%, transparent 28%) var(--paint);
    box-shadow: inset 0 calc(var(--ring) * -0.16) 0 #4a344026;
  }

  .stage {
    position: relative;
    display: flex;
    justify-content: center;
  }

  .rings .stage {
    flex-direction: column-reverse;
    align-items: center;
    width: calc(var(--cell) * 1.35);
    height: calc(var(--ring) * (var(--n) + 1.4));
    padding-bottom: calc(var(--ring) * 0.55);
  }

  /* 底座和杆子 */
  .rings .stage::after {
    content: '';
    position: absolute;
    inset: auto 0 0;
    height: calc(var(--ring) * 0.55);
    border-radius: 99px;
    background: #a8693d;
    box-shadow: 0 6px 0 #4a344026;
  }

  .pole {
    position: absolute;
    inset: calc(var(--ring) * 0.15) 0 0;
    width: calc(var(--ring) * 0.4);
    margin: auto;
    border-radius: 99px 99px 0 0;
    background: #c98b56;
  }

  .slot {
    position: relative;
    display: flex;
    justify-content: center;
    width: var(--cell);
  }

  .slot > :global(*) {
    visibility: hidden;
  }

  .slot.filled > :global(*) {
    visibility: visible;
    transition: visibility 0s 0.2s;
  }

  .line .stage {
    align-items: flex-end;
    padding-bottom: 14px;
  }

  .line .slot {
    height: var(--cell);
    align-items: flex-end;
  }

  /* 每人脚下一个小台子 */
  .line .slot::after {
    content: '';
    position: absolute;
    inset: 100% 4% auto;
    height: 14px;
    border-radius: 99px;
    background: #e9bd86;
    box-shadow: 0 5px 0 #c98b56;
  }

  .line .slot.next::after {
    background: #ffd033;
  }

  .stage.shaking {
    animation: shake 0.5s;
  }

  .rings .stage.complete {
    animation: sway 0.9s 0.5s ease-in-out 3;
    transform-origin: bottom;
  }

  .line .complete .slot {
    animation: jump 0.5s calc(0.6s + var(--at) * 0.14s) ease-in-out 3;
  }

  .top {
    position: absolute;
    top: calc(var(--ring) * -0.55);
    width: calc(var(--ring) * 1.2);
    fill: #ffd033;
    stroke: #fff;
    stroke-width: 5;
    stroke-linejoin: round;
    animation: appear 0.6s 0.4s cubic-bezier(0.3, 1.8, 0.5, 1) backwards;
  }

  .tray {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 8px 6px;
    max-width: calc(var(--cell) * 3 + 60px);
    padding: 10px;
    border-radius: 34px;
    background: #fff6e3;
    border: 6px solid #e9bd86;
    box-shadow: 0 7px 0 #c98b56;
  }

  .line .tray {
    flex-wrap: nowrap;
    max-width: none;
    gap: 0;
    padding: 6px;
  }

  .item {
    width: var(--cell);
    height: calc(var(--ring) + 22px);
    min-height: 58px;
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1);
    animation: appear 0.4s calc(var(--i) * 0.07s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .line .item {
    width: calc(var(--cell) * 0.96);
    height: var(--cell);
  }

  .inner {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .line .inner {
    align-items: flex-end;
  }

  .inner.hop {
    animation: hop 0.45s ease-out;
  }

  .item.held {
    position: relative;
    z-index: 3;
    transform: translate(var(--x), var(--y)) scale(1.08);
    transition: none;
  }

  .item.done {
    position: relative;
    z-index: 3;
    opacity: 0;
    pointer-events: none;
    transition:
      transform 0.2s ease-out,
      opacity 0s 0.22s;
  }

  /* 保留原来的 appear，去掉提示时才不会重新冒一次 */
  .item.hint {
    animation:
      appear 0.4s calc(var(--i) * 0.07s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards,
      beckon 0.9s ease-in-out infinite;
  }

  @media (orientation: landscape) {
    .game {
      --cell: min(23vw, 256vh / (var(--n) + 1.4), 40vh, 280px);
      padding-top: calc(var(--safe-top) + 12px);
    }

    .rings {
      flex-direction: row;
      padding-left: calc(var(--safe-left) + 80px);
    }

    .rings .tray {
      max-width: calc(var(--cell) * 2 + 60px);
    }

    .line {
      --cell: min((100vw - 200px) / max(var(--n), 5), 34vh, 220px);
    }
  }

  @keyframes appear {
    from {
      scale: 0;
    }
  }

  @keyframes hop {
    40% {
      translate: 0 -18%;
    }
  }

  @keyframes shake {
    25%,
    75% {
      transform: translateX(-3%);
    }
    50% {
      transform: translateX(3%);
    }
  }

  @keyframes sway {
    25% {
      transform: rotate(-3deg);
    }
    75% {
      transform: rotate(3deg);
    }
  }

  @keyframes jump {
    50% {
      transform: translateY(-16%);
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.1;
    }
  }
</style>
