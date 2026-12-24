<script module lang="ts">
  import type { FigureId } from './figures'

  /** 上一局连过的，这一局尽量不重复 */
  let last: readonly FigureId[] = []
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { playSound } from '../../lib/audio'
  import { patience } from '../../lib/levels.svelte'
  import { ding, fanfare, hum, pop } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { figureImage, figures, fromOne, makeRound, numbersOf } from './figures'

  let { paused, level, ...ending }: GameProps = $props()

  const sky = Array.from({ length: 46 }, () => ({
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: 2 + Math.random() * 4,
    delay: Math.random() * -4,
  }))

  const round = untrack(() => makeRound(level, Math.random, last))
  last = round
  let index = $state(0)
  /** 已经连上几颗 */
  let lit = $state(0)
  let shown = $state(false)
  let hint = $state(false)
  let party = $state(false)
  let wrong = $state<number | null>(null)
  /** 还没连上的线头跟着手指走 */
  let tip = $state<{ x: number; y: number } | null>(null)
  let board = $state<SVGSVGElement>()
  let finger: number | null = null

  const figure = $derived(figures[round[index]])
  const points = $derived(figure.points)
  const numbers = $derived(numbersOf(level, points.length))
  const complete = $derived(lit === points.length)
  const line = $derived(
    points
      .slice(0, lit)
      .map((p) => p.join(' '))
      .join('L'),
  )

  const later = createTimers()
  const reminder = createReminder(later, () => {
    if (!complete) hint = true
  }, untrack(() => patience(level)))

  whileAwake(
    () => paused,
    () => {
      if (!party && !complete) reminder.restart()
    },
    () => {
      reminder.stop()
      release()
    },
  )

  function release() {
    finger = null
    tip = null
  }

  /** 屏幕上的位置换成画面里的 */
  function locate(event: PointerEvent) {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(board!.getScreenCTM()!.inverse())
    return { x: p.x, y: p.y }
  }

  const near = (at: { x: number; y: number }, i: number, reach: number) =>
    Math.hypot(points[i][0] - at.x, points[i][1] - at.y) < reach

  function ondown(event: PointerEvent) {
    if (paused || party || complete || event.button !== 0) return
    const at = locate(event)
    finger = event.pointerId
    board!.setPointerCapture(event.pointerId)
    reminder.restart()
    if (near(at, lit, 46)) {
      light()
      return
    }
    // 点到了后面的星星：它晃一晃，该找的那颗亮起来
    const other = points.findIndex((_, i) => i > lit && near(at, i, 40))
    if (other < 0) return
    playSound(hum)
    wrong = other
    later(0.6, () => (wrong = null))
    hint = true
  }

  function onmove(event: PointerEvent) {
    if (event.pointerId !== finger || paused || complete) return
    const at = locate(event)
    if (lit > 0) tip = at
    if (near(at, lit, 40)) light()
  }

  function light() {
    lit++
    hint = false
    playSound(pop(lit - 1))
    if (!complete) {
      reminder.restart()
      return
    }
    release()
    reminder.stop()
    later(0.8, () => {
      shown = true
      playSound(ding)
    })
    if (index < round.length - 1) later(3.6, () => start(index + 1))
    else
      later(3.6, () => {
        party = true
        playSound(fanfare)
      })
  }

  function start(at: number) {
    index = at
    lit = 0
    shown = false
    hint = false
    if (!paused) reminder.restart()
  }
</script>

<div class="game">
  <div class="sky" aria-hidden="true">
    {#each sky as s}
      <i style="left:{s.x}%;top:{s.y}%;width:{s.size}px;height:{s.size}px;animation-delay:{s.delay}s"></i>
    {/each}
  </div>

  {#key index}
    <svg
      class="board"
      bind:this={board}
      viewBox="0 0 400 400"
      role="application"
      aria-label="星星连线，按 {numbers.join('、')} 的顺序连"
      data-lit={lit}
      data-count={points.length}
      onpointerdown={ondown}
      onpointermove={onmove}
      onpointerup={release}
      onpointercancel={release}
    >
      {#if shown}
        <image class="picture" href={figureImage(round[index])} width="400" height="400" />
      {/if}
      {#if lit > 0}
        <path class={['line', { shown }]} d="M{line}{complete ? 'Z' : ''}" />
        {#if tip && !complete}
          <path class="line loose" d="M{points[lit - 1].join(' ')}L{tip.x} {tip.y}" />
        {/if}
      {/if}
      {#each points as [x, y], i (i)}
        <!-- 键盘：选中下一颗后按回车 -->
        <g
          class={['star', { lit: i < lit, next: i === lit && (hint || level === 0 || (lit === 0 && !fromOne(level))), wrong: wrong === i, shown }]}
          style="translate: {x}px {y}px; --i:{i}"
          data-star={i + 1}
          role="button"
          tabindex={i === lit ? 0 : -1}
          aria-label="{numbers[i]} 号星星"
          onkeydown={(event) => (event.key === 'Enter' || event.key === ' ') && !paused && i === lit && light()}
        >
          <g class="body">
            <path d="M0-36 11-14 35-10 18 8 22 32 0 21-22 32-18 8-35-10-11-14Z" />
            <text y="13">{numbers[i]}</text>
          </g>
        </g>
      {/each}
    </svg>
  {/key}
</div>

{#if party}
  <Party
    friends={round.map((id) => ({ name: figures[id].name, image: figureImage(id) }))}
    onpoke={(i) => playSound(pop(i + 2))}
    {level}
    {...ending}
  />
{/if}

<style>
  .game {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: calc(var(--safe-top) + 80px) 0 calc(var(--safe-bottom) + 14px);
    background: linear-gradient(#232b5c, #46539c 70%, #7a78b8);
    touch-action: none;
  }

  .sky i {
    position: absolute;
    border-radius: 50%;
    background: #fff;
    animation: glint 3s ease-in-out infinite alternate;
  }

  .board {
    position: relative;
    width: min(100vw - 20px, 100vh - 130px, 800px);
    aspect-ratio: 1;
    overflow: visible;
    touch-action: none;
    cursor: pointer;
  }

  .line {
    fill: none;
    stroke: #ffe99a;
    stroke-width: 9;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: opacity 0.6s;
  }

  .line.shown {
    opacity: 0;
  }

  .loose {
    opacity: 0.55;
    stroke-dasharray: 2 16;
  }

  .star {
    outline: none;
  }

  .body {
    animation: appear 0.4s calc(var(--i) * 0.07s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
    transition: 0.3s;
  }

  .star path {
    fill: #f4f1ff;
    stroke: #8f9be8;
    stroke-width: 5;
    stroke-linejoin: round;
    transition: 0.3s;
  }

  .star text {
    font-size: 31px;
    font-weight: 800;
    text-anchor: middle;
    fill: #3c4688;
  }

  .star.lit path {
    fill: #ffd033;
    stroke: #fff3b8;
  }

  .star:focus-visible path {
    stroke: #ff8fb1;
  }

  .star.next {
    animation: beckon 0.9s ease-in-out infinite;
  }

  .star.wrong {
    animation: shake 0.5s;
  }

  .star.shown .body {
    transform: scale(0);
  }

  .picture {
    transform-origin: 200px 200px;
    animation: reveal 0.9s cubic-bezier(0.3, 1.5, 0.5, 1);
  }

  @media (orientation: landscape) {
    .game {
      padding-top: calc(var(--safe-top) + 14px);
    }

    .board {
      width: min(100vw - 180px, 100vh - 36px, 860px);
    }
  }

  @keyframes glint {
    from {
      opacity: 0.2;
    }
  }

  @keyframes appear {
    from {
      transform: scale(0);
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.25;
    }
  }

  @keyframes shake {
    25%,
    75% {
      rotate: -14deg;
    }
    50% {
      rotate: 14deg;
    }
  }

  @keyframes reveal {
    from {
      transform: scale(0.8);
      opacity: 0;
    }
  }
</style>
