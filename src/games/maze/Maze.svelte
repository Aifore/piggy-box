<script lang="ts">
  import { untrack } from 'svelte'
  import { animals } from '../../art/animals'
  import { foodIds, foods } from '../../art/foods'
  import { shapes } from '../../art/shapes'
  import { playSound } from '../../lib/audio'
  import { patience } from '../../lib/levels.svelte'
  import { shuffle } from '../../lib/shuffle'
  import { calls, fanfare, hum, munch, pop, twinkle } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { makeMaze, route, sizes, stars } from './maze'

  let { paused, level, ...ending }: GameProps = $props()

  const STEP = 0.14

  const round = untrack(() => makeRound(level))
  let index = $state(0)
  // 所有迷宫都从左下角出发，开局的位置和 round[0] 一致
  let here = $state(untrack(() => round[0].maze.start))
  /** 接下来要走的格子 */
  let plan: number[] = []
  let walking = false
  let facing = $state(1)
  let eaten = $state(false)
  /** 已经捡到的星星 */
  let picked = $state<number[]>([])
  let hinting = $state(false)
  let party = $state(false)
  let board = $state<SVGSVGElement>()
  let finger: number | null = null

  const maze = $derived(round[index].maze)
  const food = $derived(foods[round[index].food])

  function makeRound(level: number) {
    const treats = shuffle(foodIds)
    return sizes[level].map((size, i) => ({
      maze: makeMaze(size, Math.random, stars[level]),
      food: treats[i],
    }))
  }

  const center = (cell: number) => ({
    x: (cell % maze.size) + 0.5,
    y: Math.floor(cell / maze.size) + 0.5,
  })
  const line = (cells: number[]) =>
    cells.map((cell, i) => `${i ? 'L' : 'M'}${center(cell).x} ${center(cell).y}`).join('')

  /** 所有的路，画成粗线就是走廊 */
  const roads = $derived(
    maze.links
      .flatMap((next, cell) => next.filter((n) => n > cell).map((n) => line([cell, n])))
      .join(''),
  )
  const missing = $derived(maze.stars.filter((cell) => !picked.includes(cell)))
  /** 提示去哪里：先去最近的星星，都捡到了再去吃东西 */
  const target = $derived(
    missing.length > 0
      ? missing.reduce((a, b) => (route(maze, here, b).length < route(maze, here, a).length ? b : a))
      : maze.goal,
  )
  const trail = $derived(line(route(maze, maze.start, here)))
  const ahead = $derived(route(maze, here, target).slice(1, 5))

  const later = createTimers()
  const reminder = createReminder(later, () => {
    if (!eaten) hinting = true
  }, untrack(() => patience(level)))

  whileAwake(
    () => paused,
    () => !party && !eaten && reminder.restart(),
    () => {
      reminder.stop()
      finger = null
      plan = []
    },
  )

  function cellAt(event: PointerEvent) {
    const box = board!.getBoundingClientRect()
    const x = Math.floor(((event.clientX - box.left) / box.width) * maze.size)
    const y = Math.floor(((event.clientY - box.top) / box.height) * maze.size)
    return x < 0 || y < 0 || x >= maze.size || y >= maze.size ? null : y * maze.size + x
  }

  /** 手指到了哪一格，小猪就沿着路跟过去；隔着墙很远的不去，免得变成“点终点” */
  function follow(event: PointerEvent) {
    const target = cellAt(event)
    if (target === null || eaten) return
    const end = plan.length > 0 ? plan[plan.length - 1] : here
    if (target === end) return
    if (route(maze, end, target).length > 4) return
    plan = route(maze, here, target).slice(1)
    hinting = false
    reminder.restart()
    if (!walking) walk()
  }

  function ondown(event: PointerEvent) {
    if (paused || party || event.button !== 0) return
    finger = event.pointerId
    board!.setPointerCapture(event.pointerId)
    follow(event)
  }

  function walk() {
    const next = plan.shift()
    walking = next !== undefined
    if (next === undefined) return
    const turn = center(next).x - center(here).x
    if (turn !== 0) facing = Math.sign(turn)
    here = next
    playSound(twinkle(1 - Math.floor(here / maze.size) / maze.size))
    if (missing.includes(here)) {
      picked.push(here)
      playSound(pop(picked.length * 2 + 2))
    }
    // 星星没捡齐，还不能吃
    if (here === maze.goal && missing.length > 0) playSound(hum)
    if (here === maze.goal && missing.length === 0) {
      walking = false
      plan = []
      arrive()
    } else later(STEP, walk)
  }

  function arrive() {
    eaten = true
    finger = null
    reminder.stop()
    playSound(munch, 0.25)
    playSound(calls.pig, 0.95)
    if (index < round.length - 1) later(2.4, () => start(index + 1))
    else
      later(2.4, () => {
        party = true
        playSound(fanfare)
      })
  }

  function start(at: number) {
    index = at
    here = round[at].maze.start
    plan = []
    facing = 1
    eaten = false
    picked = []
    hinting = false
    playSound(pop(at))
    if (!paused) reminder.restart()
  }

  function onkeydown(event: KeyboardEvent) {
    if (paused || party || eaten || walking) return
    const move = {
      ArrowUp: -maze.size,
      ArrowDown: maze.size,
      ArrowLeft: -1,
      ArrowRight: 1,
    }[event.key]
    if (move === undefined || !maze.links[here].includes(here + move)) return
    event.preventDefault()
    plan = [here + move]
    hinting = false
    reminder.restart()
    walk()
  }
</script>

<svelte:window {onkeydown} />

<div class="game">
  {#key index}
    <svg
      class="board"
      bind:this={board}
      viewBox="0 0 {maze.size} {maze.size}"
      role="application"
      aria-label="迷宫，用手指或方向键带小猪去找{food.name}"
      data-size={maze.size}
      data-here={here}
      onpointerdown={ondown}
      onpointermove={(event) => event.pointerId === finger && !paused && follow(event)}
      onpointerup={() => (finger = null)}
      onpointercancel={() => (finger = null)}
    >
      <rect x="-0.08" y="-0.08" width={maze.size + 0.16} height={maze.size + 0.16} rx="0.32" fill="#4fae48" />
      <!-- 树篱上的小花 -->
      {#each { length: maze.size - 1 }, x}
        {#each { length: maze.size - 1 }, y}
          <circle cx={x + 1} cy={y + 1} r="0.07" fill={(x + y) % 2 ? '#ff9fbd' : '#ffe27a'} />
        {/each}
      {/each}
      <path class="road" d={roads} />
      <path class="trail" d={trail} />
      {#if hinting}
        {#each ahead as cell, i (cell)}
          <g class="step" style="animation-delay:{i * 0.15}s">
            <ellipse cx={center(cell).x - 0.08} cy={center(cell).y} rx="0.06" ry="0.1" />
            <ellipse cx={center(cell).x + 0.08} cy={center(cell).y - 0.06} rx="0.06" ry="0.1" />
          </g>
        {/each}
      {/if}
      {#each missing as cell (cell)}
        <image
          class="gem"
          href={shapes.star.image}
          x={center(cell).x - 0.26}
          y={center(cell).y - 0.26}
          width="0.52"
          height="0.52"
        />
      {/each}
      <image
        class={['food', { eaten, locked: missing.length > 0 }]}
        href={food.image}
        x={center(maze.goal).x - 0.31}
        y={center(maze.goal).y - 0.31}
        width="0.62"
        height="0.62"
      />
      <g class="pig" style="transform: translate({center(here).x}px, {center(here).y}px)">
        <g class={{ happy: eaten }}>
          <image
            href={animals.pig.image}
            x="-0.36"
            y="-0.38"
            width="0.72"
            height="0.72"
            style="transform: rotate({facing * 4}deg)"
          />
        </g>
      </g>
    </svg>
  {/key}
</div>

{#if party}
  <Party
    friends={round.map((r) => foods[r.food])}
    onpoke={() => playSound(munch)}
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
    padding: calc(var(--safe-top) + 84px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 12px);
    touch-action: none;
  }

  .board {
    width: min(100vw - 32px, 100vh - 130px, 780px);
    aspect-ratio: 1;
    overflow: visible;
    touch-action: none;
    cursor: pointer;
    animation: show 0.4s;
  }

  .road {
    fill: none;
    stroke: #fff1d0;
    stroke-width: 0.74;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .trail {
    fill: none;
    stroke: #ffb3c4;
    stroke-width: 0.16;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .step {
    fill: #f08ba6;
    animation: step 1.2s infinite;
  }

  .food {
    transform-box: fill-box;
    transform-origin: center;
    animation: beckon 1s ease-in-out infinite alternate;
  }

  /* 星星没捡齐时，吃的是灰灰的 */
  .food.locked {
    animation: none;
    filter: grayscale(1);
    opacity: 0.45;
  }

  .gem {
    transform-box: fill-box;
    transform-origin: center;
    animation: beckon 1s ease-in-out infinite alternate;
    pointer-events: none;
  }

  .food.eaten {
    animation: gone 0.3s 0.2s forwards;
  }

  .pig {
    transition: transform 0.14s linear;
    pointer-events: none;
  }

  .happy {
    animation: jump 0.5s 0.5s ease-in-out 4;
  }

  @media (orientation: landscape) {
    .game {
      padding-top: calc(var(--safe-top) + 14px);
    }

    .board {
      width: min(100vw - 180px, 100vh - 36px, 860px);
    }
  }

  @keyframes show {
    from {
      transform: scale(0.8);
      opacity: 0;
    }
  }

  @keyframes step {
    0%,
    100% {
      opacity: 0.2;
    }
    40% {
      opacity: 1;
    }
  }

  @keyframes beckon {
    to {
      transform: scale(1.18);
    }
  }

  @keyframes gone {
    to {
      transform: scale(0);
    }
  }

  @keyframes jump {
    50% {
      transform: translateY(-0.2px) scale(1.1);
    }
  }
</style>
