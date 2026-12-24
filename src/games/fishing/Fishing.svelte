<script lang="ts">
  import { untrack } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import { animals } from '../../art/animals'
  import { playSound } from '../../lib/audio'
  import { patience } from '../../lib/levels.svelte'
  import { bloop, calls, fanfare, hum, pop, splash } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { fishImage, fishName, makeRound, matches, paceOf, wants, wishName, type Kind } from './pond'

  let { paused, level, ...ending }: GameProps = $props()

  interface Fish extends Kind {
    id: number
    /** 在水里的位置，0 到 1，可以游出去一点再从另一边回来 */
    x: number
    y: number
    row: number
    /** 上钩后过了几秒；没上钩是 null */
    hooked: { time: number; x: number; y: number } | null
  }

  /** 鱼线放下去、拉上来各用几秒 */
  const DOWN = 0.35
  const UP = 0.8
  const EDGE = 0.2
  const pace = untrack(() => paceOf(level))

  const portrait = new MediaQuery('orientation: portrait')

  const round = untrack(() => makeRound(level))
  let index = $state(0)
  let nextId = 0
  let school = $state<Fish[]>(stock(0))
  let caught = $state<Kind[]>([])
  /** 这一题已经钓上来的 */
  let landed = $state<Kind[]>([])
  let wiggling = $state<number | null>(null)
  let hint = $state(false)
  let party = $state(false)
  let mistakes = 0
  let width = $state(1)
  let height = $state(1)
  let water = $state<HTMLElement>()
  let tip = $state<SVGCircleElement>()
  /** 鱼竿尖在水面坐标里的位置 */
  let rod = $state({ x: 0, y: 0 })

  const wish = $derived(round[index])
  /** 钓上来的，加上正在往上拉的 */
  const taken = $derived([...landed, ...school.filter((fish) => fish.hooked)])
  /** 要的鱼一条一条画出来，钓到的变淡 */
  const icons = $derived(
    wish.parts.flatMap((part) => {
      const got = landed.filter((fish) => matches(part, fish)).length
      return Array.from({ length: part.count }, (_, i) => ({ ...part, got: i < got }))
    }),
  )
  /** 竖屏鱼少的时候一条一行，其他时候两条一行 */
  const rows = $derived(
    portrait.current && wish.fish.length <= 4 ? wish.fish.length : Math.ceil(wish.fish.length / 2),
  )
  const guests = $derived([...new Map(caught.map((fish) => [fishName(fish), fish])).values()].slice(0, 8))

  function stock(at: number): Fish[] {
    return round[at].fish.map((kind, i) => ({
      ...kind,
      id: nextId++,
      x: -EDGE,
      y: 0,
      row: i,
      hooked: null,
    }))
  }

  /** 同一行的两条鱼方向、快慢都一样，隔开半圈，不会撞上 */
  const rowOf = (fish: Fish) => fish.row % rows
  const direction = (fish: Fish) => (rowOf(fish) % 2 ? 1 : -1)

  // 换题或者转屏后重新排开
  $effect(() => {
    void [rows, index, level]
    untrack(() => {
      for (const fish of school) {
        if (fish.hooked) continue
        const ahead = (rowOf(fish) % 3) * 0.12 + (fish.row >= rows ? 0.5 + EDGE : 0)
        fish.y = (rowOf(fish) + 0.5) / rows
        fish.x = direction(fish) > 0 ? -EDGE + ahead : 1 + EDGE - ahead
      }
    })
  })

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    if (landed.length >= wish.count) return
    hint = count > 0
  }, untrack(() => patience(level)))

  whileAwake(
    () => paused,
    () => {
      if (!party && landed.length < wish.count) reminder.restart()
    },
    () => reminder.stop(),
  )

  $effect(() => {
    if (paused || party) return
    let last = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      swim(Math.min(0.05, (now - last) / 1000), now / 1000)
      last = now
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  })

  function swim(seconds: number, now: number) {
    for (const fish of school) {
      if (fish.hooked) {
        pull(fish, fish.hooked, seconds)
        continue
      }
      const row = rowOf(fish)
      const speed = (0.055 + (row % 3) * 0.012) * pace
      const span = 1 + EDGE * 2
      fish.x += direction(fish) * speed * seconds
      if (fish.x > 1 + EDGE) fish.x -= span
      if (fish.x < -EDGE) fish.x += span
      fish.y = (row + 0.5) / rows + Math.sin(now * 1.3 + fish.id) * 0.012
    }
  }

  function pull(fish: Fish, hook: NonNullable<Fish['hooked']>, seconds: number) {
    hook.time += seconds
    if (hook.time < DOWN) return
    const t = Math.min(1, (hook.time - DOWN) / UP)
    const ease = t * t * (3 - 2 * t)
    fish.x = hook.x + (rod.x / width - hook.x) * ease
    fish.y = hook.y + (rod.y / height + 0.02 - hook.y) * ease
    if (t >= 1) land(fish)
  }

  /** 鱼线末端：先放到鱼嘴边，再跟着鱼上来 */
  function lineEnd(fish: Fish) {
    const t = Math.min(1, (fish.hooked?.time ?? 0) / DOWN)
    return { x: rod.x + (fish.x * width - rod.x) * t, y: rod.y + (fish.y * height - rod.y) * t }
  }

  function cast(fish: Fish) {
    if (paused || party || fish.hooked) return
    if (taken.length >= wish.count) return
    hint = false
    reminder.restart()
    if (!wants(wish, fish, taken)) {
      playSound(hum)
      wiggling = fish.id
      later(0.6, () => (wiggling = null))
      if (++mistakes >= 2) hint = true
      return
    }
    const box = water!.getBoundingClientRect()
    const end = tip!.getBoundingClientRect()
    rod = { x: end.left + end.width / 2 - box.left, y: end.top + end.height / 2 - box.top }
    fish.hooked = { time: 0, x: fish.x, y: fish.y }
    playSound(bloop)
    playSound(splash, DOWN)
  }

  function land(fish: Fish) {
    school = school.filter((f) => f.id !== fish.id)
    caught.push({ color: fish.color, big: fish.big })
    landed.push({ color: fish.color, big: fish.big })
    mistakes = 0
    playSound(pop(caught.length))
    if (landed.length < wish.count) {
      reminder.restart()
      return
    }
    reminder.stop()
    playSound(calls.pig, 0.3)
    if (index < round.length - 1) later(2.2, () => start(index + 1))
    else
      later(2.2, () => {
        party = true
        playSound(fanfare)
      })
  }

  function start(at: number) {
    index = at
    school = stock(at)
    landed = []
    mistakes = 0
    hint = false
    if (!paused) reminder.restart()
  }
</script>

<div class="game" style="--rows:{rows}">
  <div class="top">
    <svg class="boat" viewBox="0 0 420 260" aria-hidden="true">
      <path d="M176 150 390 26" stroke="#a8693d" stroke-width="10" stroke-linecap="round" />
      <circle bind:this={tip} cx="390" cy="26" r="7" fill="#a8693d" />
      <image href={animals.pig.image} x="58" y="26" width="150" height="150" />
      <g class="bucket">
        {#each caught.slice(-3) as fish, i (i)}
          <image href={fishImage(fish.color)} x={222 + i * 16} y="104" width="66" height="40" transform="rotate(-70 {240 + i * 16} 124)" />
        {/each}
        <path d="M212 138H292L284 190H220Z" fill="#8a97ab" /><rect x="206" y="132" width="92" height="13" rx="6" fill="#a9b6c9" />
      </g>
      <path d="M14 168H350Q334 246 278 250H88Q32 246 14 168Z" fill="#e2683f" />
      <path d="M14 168H350L345 190H20Z" fill="#fff3e0" />
    </svg>
    <div class={['wish', { several: icons.length > 3 }]} role="img" aria-label="要钓{wishName(wish)}">
      {#each icons as icon}
        <span class={{ got: icon.got }}>
          {#if icon.color}
            <img class={{ small: icon.big === false }} src={fishImage(icon.color)} alt="" draggable="false" />
          {:else}
            <!-- 只看大小：画成影子，什么颜色都行 -->
            <img class={['any', { small: !icon.big }]} src={fishImage('purple')} alt="" draggable="false" />
          {/if}
        </span>
      {/each}
    </div>
  </div>

  <div class="water" bind:this={water} bind:clientWidth={width} bind:clientHeight={height}>
    <div class="wave"></div>
    {#each school as fish (fish.id)}
      <button
        class={['fish', { hooked: fish.hooked, small: !fish.big, wiggle: wiggling === fish.id, hint: hint && !fish.hooked && wants(wish, fish, taken) }]}
        style="left:{fish.x * 100}%;top:{fish.y * 100}%"
        data-right={wants(wish, fish, taken)}
        aria-label={fishName(fish)}
        onpointerdown={() => cast(fish)}
        onclick={(event) => event.detail === 0 && cast(fish)}
      >
        <img
          src={fishImage(fish.color)}
          alt=""
          draggable="false"
          style="transform: {fish.hooked && fish.hooked.time > DOWN
            ? 'rotate(70deg)'
            : direction(fish) > 0
              ? 'scaleX(-1)'
              : 'none'}"
        />
      </button>
    {/each}
    <svg class="lines" aria-hidden="true">
      {#each school.filter((fish) => fish.hooked) as fish (fish.id)}
        <line x1={rod.x} y1={rod.y} x2={lineEnd(fish).x} y2={lineEnd(fish).y} />
        <circle cx={lineEnd(fish).x} cy={lineEnd(fish).y} r="6" />
      {/each}
    </svg>
  </div>
</div>

{#if party}
  <Party
    friends={guests.map((fish) => ({ name: fishName(fish), image: fishImage(fish.color) }))}
    onpoke={() => playSound(splash)}
    {level}
    {...ending}
  />
{/if}

<style>
  .game {
    --fish: min(31vw, 56vh / var(--rows) * 1.45, 230px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    touch-action: none;
  }

  .top {
    position: relative;
    z-index: 1;
    flex: none;
    height: 31%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 3vw;
    padding: calc(var(--safe-top) + 10px) calc(var(--safe-right) + 12px) 0 calc(var(--safe-left) + 12px);
    pointer-events: none;
  }

  .boat {
    height: 92%;
    max-width: 62%;
    margin-bottom: -5vh;
    overflow: visible;
    animation: rock 2.6s ease-in-out infinite alternate;
    transform-origin: 50% 90%;
  }

  .bucket image {
    animation: drop 0.4s cubic-bezier(0.3, 1.6, 0.5, 1);
  }

  /* 要钓什么，画出来给孩子看 */
  .wish {
    align-self: center;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 8px 10px;
    border-radius: 24px;
    background: #fff;
    border: 5px solid #ffd76b;
    pointer-events: auto;
  }

  .wish span {
    display: grid;
    place-items: center;
    width: min(24vw, 17vh, 150px);
    aspect-ratio: 1.65;
  }

  .wish span:not(:only-child) {
    width: min(17vw, 11vh, 110px);
  }

  .wish span:nth-last-child(n + 3),
  .wish span:nth-last-child(n + 3) ~ span {
    width: min(15vw, 9.5vh, 100px);
  }

  /* 四五条时排成两列 */
  .wish.several {
    display: grid;
    grid-template-columns: auto auto;
  }

  .wish.several span {
    width: min(14vw, 11vh, 100px);
  }

  .wish img {
    width: 100%;
    aspect-ratio: 264 / 160;
  }

  .wish img.small {
    width: 52%;
  }

  .wish img.any {
    filter: brightness(0) opacity(0.4);
  }

  .wish .got {
    opacity: 0.3;
  }

  .water {
    position: relative;
    flex: 1;
    background: linear-gradient(#6cc3ef, #2f7fc4);
  }

  .wave {
    position: absolute;
    inset: -13px 0 auto;
    height: 26px;
    background: radial-gradient(circle at 24px 30px, #6cc3ef 24px, transparent 25px) 0 0 / 48px 26px;
    animation: flow 2.4s linear infinite;
  }

  .fish {
    position: absolute;
    width: var(--fish);
    translate: -50% -50%;
    touch-action: none;
  }

  .fish img {
    display: block;
    width: 100%;
    /* 外框贴着鱼，不然空白处会点到隔壁那条 */
    aspect-ratio: 264 / 160;
    animation: surface 0.6s;
  }

  .fish.small img {
    scale: 0.56;
  }

  .fish.hooked {
    z-index: 2;
    pointer-events: none;
  }

  .fish.wiggle {
    animation: wiggle 0.5s;
  }

  .fish.hint {
    animation: beckon 0.8s ease-in-out infinite;
    filter: drop-shadow(0 0 10px #fff6a8);
  }

  .lines {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  line {
    stroke: #fff;
    stroke-width: 3;
  }

  .lines circle {
    fill: #ec4141;
    stroke: #fff;
    stroke-width: 2;
  }

  @media (orientation: portrait) {
    /* 小船让开左上角的回家按钮 */
    .top {
      height: 38%;
      padding-top: calc(var(--safe-top) + 72px);
    }
  }

  @media (orientation: landscape) {
    .game {
      --fish: min(18vw, 64vh / var(--rows) * 1.45, 250px);
    }

    .boat {
      height: 100%;
    }
  }

  @keyframes surface {
    from {
      opacity: 0;
    }
  }

  @keyframes rock {
    from {
      transform: rotate(-2deg);
    }
    to {
      transform: rotate(2deg);
    }
  }

  @keyframes drop {
    from {
      translate: 0 -60px;
    }
  }

  @keyframes flow {
    to {
      background-position: 48px 0;
    }
  }

  @keyframes wiggle {
    25%,
    75% {
      rotate: -10deg;
    }
    50% {
      rotate: 10deg;
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.15;
    }
  }
</style>
