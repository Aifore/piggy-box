<script lang="ts">
  import { baking, bakingIds, type BakingId } from '../../art/baking'
  import { playSound, speak } from '../../lib/audio'
  import { atRest, centerOf, Drags, flyTo, type DragItem } from '../../lib/drags'
  import { shuffle } from '../../lib/shuffle'
  import { bloop, ding, pop, scrub } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'

  /** 把材料放进大碗，搅一搅，送进烤箱 */
  let { paused, ondone }: { paused: boolean; ondone: () => void } = $props()

  interface Item extends DragItem {
    id: BakingId
  }
  type Step = 'add' | 'stir' | 'bake' | 'baking' | 'baked'

  const asks: Partial<Record<Step, string>> = {
    add: '来做蛋糕吧！把材料放进大碗里！',
    stir: '搅一搅，搅一搅，转圈圈！',
    bake: '按一下按钮，把蛋糕烤熟吧！',
  }

  let step = $state<Step>('add')
  let items = $state<Item[]>(shuffle(bakingIds).map((id) => ({ id, ...atRest() })))
  /** 0 到 1，搅匀了多少 */
  let mixed = $state(0)
  let spoon = $state({ x: 0, y: 0 })
  let hint = $state(false)
  let bowl = $state<HTMLElement>()

  const added = $derived(items.filter((item) => item.state === 'done').map((item) => item.id))

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    hint = true
    if (count < 2) speak(asks[step] ?? '')
  })

  function enter(next: Step, delay: number) {
    step = next
    hint = false
    if (paused || !asks[next]) {
      reminder.stop()
      return
    }
    speak(asks[next], delay)
    reminder.restart()
  }

  whileAwake(
    () => paused,
    (first) => enter(step, first ? 1.2 : 0.5),
    () => {
      reminder.stop()
      drags.cancelAll()
      last = null
    },
  )

  const drags = new Drags<Item>({
    grab() {
      hint = false
      playSound(bloop)
      reminder.restart()
    },
    drop(item, at, element) {
      const spot = centerOf(bowl!)
      if (Math.hypot(at.x - spot.x, at.y - spot.y) > spot.size * 0.95) return false
      add(item, element)
      return true
    },
    tap: (item, ) => add(item, elements[item.id]!),
  })
  const elements: Partial<Record<BakingId, HTMLElement>> = $state({})

  function add(item: Item, element: HTMLElement) {
    if (step !== 'add' || item.state === 'done') return
    flyTo(item, element, centerOf(bowl!))
    item.state = 'done'
    playSound(pop(added.length))
    speak(baking[item.id].name)
    reminder.restart()
    if (added.length === items.length) enter('stir', 1.2)
  }

  let last: { x: number; y: number } | null = null
  let travel = 0

  function stir(event: PointerEvent) {
    const spot = centerOf(bowl!)
    const x = (event.clientX - spot.x) / spot.size
    const y = (event.clientY - spot.y) / spot.size
    // 勺子留在碗里
    const far = Math.max(1, Math.hypot(x, y) / 0.34)
    const now = { x: x / far, y: y / far }
    const distance = last ? Math.hypot(now.x - last.x, now.y - last.y) : 0
    last = now
    spoon = now
    mixed = Math.min(1, mixed + distance / 9)
    travel += distance
    if (travel > 0.55) {
      travel = 0
      hint = false
      playSound(scrub)
      reminder.restart()
    }
    if (mixed < 1) return
    last = null
    spoon = { x: 0, y: 0 }
    playSound(pop(6))
    speak('搅得真匀！')
    enter('bake', 1.6)
  }

  function onpointerdown(event: PointerEvent) {
    if (paused || step !== 'stir' || event.button !== 0) return
    bowl!.setPointerCapture(event.pointerId)
    last = null
    stir(event)
  }

  function bake() {
    if (paused || step !== 'bake') return
    enter('baking', 0)
    playSound(pop(3))
    speak('蛋糕慢慢长高啦！', 0.6)
    later(3.6, () => {
      step = 'baked'
      playSound(ding)
      speak('叮！蛋糕烤好啦，真香！', 0.6)
    })
    later(6.6, ondone)
  }
</script>

<div class="mix" data-step={step}>
  {#if step === 'add' || step === 'stir'}
    <div
      class={['bowl', { hint: hint && step === 'stir' }]}
      bind:this={bowl}
      role="application"
      aria-label="大碗，转圈搅拌"
      {onpointerdown}
      onpointermove={(event) => last && !paused && step === 'stir' && stir(event)}
      onpointerup={() => (last = null)}
      onpointercancel={() => (last = null)}
    >
      <svg viewBox="0 0 300 300" aria-hidden="true">
        <circle cx="150" cy="158" r="138" fill="#4a344022" />
        <circle cx="150" cy="150" r="140" fill="#7ab5f0" />
        <circle cx="150" cy="150" r="118" fill="#dff0ff" />
        {#if added.length > 0}
          <circle class="batter" cx="150" cy="150" r={60 + added.length * 12} fill="#ffe3a8" />
        {/if}
        <!-- 没搅匀时一块一块的，搅着搅着就化开了 -->
        <g class="lumps" style="transform: rotate({mixed * 900}deg); opacity: {1 - mixed}">
          {#if added.includes('flour')}<path d="M92 118q30-40 66-14t-10 50-56-36Z" fill="#fff" />{/if}
          {#if added.includes('milk')}<path d="M150 180q50-30 70 6t-40 40-30-46Z" fill="#fffaf0" />{/if}
          {#if added.includes('butter')}<rect x="96" y="172" width="42" height="34" rx="7" fill="#ffd033" />{/if}
          {#if added.includes('egg')}<g><circle cx="196" cy="118" r="33" fill="#fff" /><circle cx="196" cy="118" r="17" fill="#ff9d1f" /></g>{/if}
        </g>
        {#if mixed > 0}
          <path
            d="M150 150q20-26 42 0t-42 44-66-44 66-66 90 66"
            fill="none"
            stroke="#fff3cf"
            stroke-width="9"
            stroke-linecap="round"
            style="transform-origin:150px 150px; transform: rotate({mixed * 1400}deg)"
          />
        {/if}
        {#if step === 'stir'}
          <g class="spoon" style="transform: translate({spoon.x * 300}px, {spoon.y * 300}px)">
            <path d="M156 144 236 26" stroke="#a8693d" stroke-width="17" stroke-linecap="round" />
            <ellipse cx="150" cy="152" rx="23" ry="30" fill="#c98b56" transform="rotate(34 150 152)" />
          </g>
        {/if}
      </svg>
    </div>

    <div class="shelf">
      {#each items as item, i (item.id)}
        <button
          class={['item', item.state, { hint: hint && step === 'add' }]}
          style="--x:{item.x}px;--y:{item.y}px;--i:{i}"
          data-item={item.id}
          aria-label={baking[item.id].name}
          disabled={item.state === 'done'}
          bind:this={elements[item.id]}
          onpointerdown={(event) => !paused && drags.down(event, item)}
          onpointermove={(event) => drags.move(event)}
          onpointerup={(event) => drags.up(event)}
          onpointercancel={(event) => drags.cancel(event.pointerId)}
          onclick={(event) => event.detail === 0 && !paused && add(item, event.currentTarget)}
        >
          <img src={baking[item.id].image} alt="" draggable="false" />
        </button>
      {/each}
    </div>
  {:else}
    <button class={['oven', step, { hint }]} aria-label="烤箱" onpointerdown={bake} onclick={bake}>
      <svg viewBox="0 0 400 380">
        <ellipse cx="200" cy="362" rx="180" ry="14" fill="#4a344022" />
        <rect x="20" y="14" width="360" height="344" rx="36" fill="#ff8fa3" />
        <rect x="44" y="108" width="312" height="218" rx="24" fill="#d9607a" />
        <rect class="window" x="66" y="130" width="268" height="174" rx="16" />
        <path d="M80 286H320" stroke="#8a7480" stroke-width="7" />
        <g class="rise">
          <path d="M112 236q0-30 88-30t88 30v46H112Z" fill="#e8b06f" />
          <path d="M112 236q0-30 88-30t88 30q-88 16-176 0Z" fill="#f6cf92" />
        </g>
        <g fill="#fff"><circle cx="82" cy="62" r="19" /><circle cx="136" cy="62" r="19" /></g>
        <g stroke="#d9607a" stroke-width="6" stroke-linecap="round"><path d="M82 62V48M136 62l10-10" /></g>
        <circle class="start" cx="304" cy="62" r="36" />
        <path d="M294 44v36l30-18Z" fill="#fff" />
      </svg>
    </button>
  {/if}
</div>

<style>
  .mix {
    --bowl: min(82vw, 46vh, 520px);
    --item: min(20vw, 15vh, 170px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    padding: calc(var(--safe-top) + 80px) calc(var(--safe-right) + 10px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 10px);
    touch-action: none;
  }

  .bowl {
    width: var(--bowl);
    height: var(--bowl);
    touch-action: none;
  }

  .bowl svg {
    display: block;
    overflow: visible;
  }

  .batter {
    transition: r 0.4s 0.2s;
  }

  .lumps {
    transform-origin: 150px 150px;
  }

  .shelf {
    display: flex;
    gap: min(2vw, 20px);
    padding: 10px min(2.5vw, 22px);
    border-radius: 30px;
    background: #fff6e3;
    border: 6px solid #e9bd86;
    box-shadow: 0 7px 0 #c98b56;
  }

  .item {
    width: var(--item);
    height: var(--item);
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1);
    animation: appear 0.4s calc(var(--i) * 0.08s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .item img {
    display: block;
    width: 100%;
  }

  .item.held {
    position: relative;
    z-index: 3;
    transition: none;
  }

  .item.done {
    position: relative;
    z-index: 3;
    opacity: 0;
    pointer-events: none;
    transition:
      transform 0.28s ease-in,
      opacity 0s 0.28s;
  }

  .oven {
    width: min(88vw, 66vh, 640px);
  }

  .oven svg {
    display: block;
    width: 100%;
  }

  .window {
    fill: #5a3a48;
    transition: fill 0.8s;
  }

  .start {
    fill: #5cb856;
    stroke: #fff;
    stroke-width: 6;
  }

  .bake .start {
    transform-origin: 304px 62px;
    animation: press 0.9s ease-in-out infinite;
  }

  .baking .window,
  .baked .window {
    fill: #ffb347;
  }

  .rise {
    transform-origin: 200px 282px;
    transform: scaleY(0.4);
  }

  .baking .rise,
  .baked .rise {
    transform: none;
    transition: transform 3.2s ease-out;
  }

  .baking svg {
    animation: rumble 0.25s linear infinite;
  }

  .hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  @media (orientation: landscape) {
    .mix {
      --bowl: min(46vw, 82vh, 620px);
      --item: min(17vw, 34vh, 210px);
      flex-direction: row;
      padding-top: calc(var(--safe-top) + 14px);
      padding-left: calc(var(--safe-left) + 60px);
    }

    .shelf {
      display: grid;
      grid-template-columns: repeat(2, var(--item));
    }

    .oven {
      width: min(80vw, 88vh, 700px);
    }
  }

  @keyframes appear {
    from {
      scale: 0;
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.06;
    }
  }

  @keyframes press {
    50% {
      transform: scale(1.18);
    }
  }

  @keyframes rumble {
    50% {
      transform: translateX(1.5px) rotate(0.4deg);
    }
  }
</style>
