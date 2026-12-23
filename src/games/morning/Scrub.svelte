<script lang="ts">
  import { untrack, type Snippet } from 'svelte'
  import { playSound } from '../../lib/audio'
  import { ding, pop, scrub } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'

  /** 拿着工具来回擦，把脏东西擦干净。刷牙和洗澡都用它。 */
  let {
    paused,
    width,
    height,
    spots,
    color,
    tool,
    toolSize,
    tip = { x: 0.5, y: 0.5 },
    label,
    ondone,
    children,
  }: {
    paused: boolean
    /** 画面坐标的大小 */
    width: number
    height: number
    spots: readonly { x: number; y: number; r: number }[]
    color: string
    tool: string
    toolSize: number
    /** 工具图上真正擦到东西的位置，0 到 1 */
    tip?: { x: number; y: number }
    /** 读屏软件念的 */
    label: string
    ondone: () => void
    children: Snippet<[done: boolean]>
  } = $props()

  /** 每块脏东西还剩多少，1 到 0 */
  let left = $state(untrack(() => spots.map(() => 1)))
  const home = untrack(() => ({ x: width * 0.84, y: height * 0.86 }))
  let hand = $state({ ...home })
  let holding = $state(false)
  /** 好一会儿没动手，工具晃得更明显 */
  let urging = $state(false)
  let foam = $state<{ id: number; x: number; y: number; r: number }[]>([])
  let nextId = 0
  let travel = 0
  let last: { x: number; y: number } | null = null
  let finger: number | null = null
  let svg: SVGSVGElement

  const done = $derived(left.every((amount) => amount <= 0))

  const later = createTimers()
  const reminder = createReminder(later, () => (urging = true))

  whileAwake(
    () => paused,
    () => {
      if (!done) reminder.restart()
    },
    () => {
      reminder.stop()
      release()
    },
  )

  function release() {
    finger = null
    last = null
    holding = false
  }

  function point(event: PointerEvent) {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
    return { x: p.x, y: p.y }
  }

  function ondown(event: PointerEvent) {
    if (paused || done || event.button !== 0) return
    finger = event.pointerId
    svg.setPointerCapture(event.pointerId)
    holding = true
    urging = false
    last = hand = point(event)
    // 只是点一下也能擦掉一些
    rub(hand, toolSize * 0.35)
    playSound(scrub)
    reminder.restart()
  }

  function onmove(event: PointerEvent) {
    if (event.pointerId !== finger || !last || paused) return
    const now = point(event)
    const from = last
    const distance = Math.hypot(now.x - from.x, now.y - from.y)
    // 划得很快时中间也要擦到
    const steps = Math.max(1, Math.ceil(distance / 12))
    for (let i = 1; i <= steps && !done; i++)
      rub(
        { x: from.x + ((now.x - from.x) * i) / steps, y: from.y + ((now.y - from.y) * i) / steps },
        distance / steps,
      )
    last = hand = now
    travel += distance
    if (travel > 36) {
      travel = 0
      playSound(scrub)
      reminder.restart()
    }
  }

  function rub(at: { x: number; y: number }, distance: number) {
    if (Math.random() < distance / 16) {
      foam.push({
        id: nextId++,
        x: at.x + (Math.random() - 0.5) * toolSize * 0.7,
        y: at.y + (Math.random() - 0.5) * toolSize * 0.5,
        r: 5 + Math.random() * 11,
      })
      if (foam.length > 45) foam.shift()
    }
    spots.forEach((spot, i) => {
      if (left[i] <= 0) return
      if (Math.hypot(spot.x - at.x, spot.y - at.y) > spot.r + toolSize * 0.3) return
      left[i] -= distance / (spot.r * 5)
      if (left[i] <= 0) playSound(pop(spots.length - left.filter((amount) => amount > 0).length))
    })
    if (done) finish()
  }

  function finish() {
    release()
    reminder.stop()
    hand = { ...home }
    playSound(ding, 0.3)
    later(2.2, ondone)
  }
</script>

<svg
  class="scrub"
  bind:this={svg}
  viewBox="0 0 {width} {height}"
  role="application"
  aria-label={label}
  data-left={left.filter((amount) => amount > 0).length}
  onpointerdown={ondown}
  onpointermove={onmove}
  onpointerup={release}
  onpointercancel={release}
>
  {@render children(done)}
  {#each spots as spot, i (i)}
    {#if left[i] > 0}
      <g
        class="spot"
        fill={color}
        opacity={0.35 + left[i] * 0.6}
        style="transform: translate({spot.x}px, {spot.y}px) scale({0.55 + left[i] * 0.45})"
      >
        <circle r={spot.r} /><circle cx={spot.r * 0.8} cy={-spot.r * 0.4} r={spot.r * 0.5} />
        <circle cx={-spot.r * 0.7} cy={spot.r * 0.5} r={spot.r * 0.55} />
      </g>
    {/if}
  {/each}
  {#each foam as bubble (bubble.id)}
    <circle
      class="foam"
      cx={bubble.x}
      cy={bubble.y}
      r={bubble.r}
      onanimationend={() => (foam = foam.filter((b) => b.id !== bubble.id))}
    />
  {/each}
  {#if done}
    {#each spots as spot, i (i)}
      <path
        class="sparkle"
        style="translate: {spot.x}px {spot.y}px; animation-delay:{i * 0.12}s"
        d="M0-20Q3-3 20 0 3 3 0 20-3 3-20 0-3-3 0-20Z"
      />
    {/each}
  {/if}
  <image
    class={['tool', { holding, idle: !holding && !done, urging }]}
    href={tool}
    x={hand.x - toolSize * tip.x}
    y={hand.y - toolSize * tip.y}
    width={toolSize}
    height={toolSize}
  />
</svg>

<style>
  .scrub {
    position: absolute;
    inset: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 12px);
    width: calc(100% - var(--safe-left) - var(--safe-right) - 24px);
    height: calc(100% - var(--safe-top) - var(--safe-bottom) - 24px);
    overflow: visible;
    touch-action: none;
    cursor: grab;
  }

  .spot {
    pointer-events: none;
  }

  .foam {
    fill: #fff;
    stroke: #bfe6f5;
    stroke-width: 1.5;
    transform-box: fill-box;
    transform-origin: center;
    animation: burst 1.5s ease-in forwards;
  }

  .sparkle {
    fill: #ffd84a;
    animation: twinkle 0.9s infinite alternate backwards;
  }

  .tool {
    pointer-events: none;
    transform-box: fill-box;
    transform-origin: center;
  }

  .tool.idle {
    animation: wave 1s ease-in-out infinite alternate;
  }

  .tool.idle.urging {
    animation-duration: 0.35s;
  }

  @keyframes burst {
    30% {
      transform: scale(1.15);
    }
    75% {
      opacity: 1;
    }
    to {
      transform: translateY(14px) scale(0.6);
      opacity: 0;
    }
  }

  @keyframes twinkle {
    from {
      scale: 0;
    }
  }

  @keyframes wave {
    from {
      transform: rotate(-9deg);
    }
    to {
      transform: rotate(9deg) scale(1.08);
    }
  }
</style>
