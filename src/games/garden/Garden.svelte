<script lang="ts">
  import { foodIds, foods, type FoodId } from '../../art/foods'
  import { playSound, speak, stopSpeaking } from '../../lib/audio'
  import { atRest, centerOf, Drags, type DragItem } from '../../lib/drags'
  import { shuffle } from '../../lib/shuffle'
  import { bloop, fanfare, pop, sprinkle, swoosh, twinkle } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import Plant from './Plant.svelte'

  let { paused, onexit }: GameProps = $props()

  /** 种下、浇水、赶走乌云、收菜。grow 是等它长大，不用动手 */
  type Step = 'sow' | 'water' | 'sun' | 'grow' | 'pick' | 'party'

  interface Plot {
    food: FoodId | null
    stage: number
    /** 浇了多少水，到 1 就发芽 */
    water: number
  }
  interface Tool extends DragItem {
    food: FoodId | null
  }

  const asks: Partial<Record<Step, string>> = {
    sow: '种子撒进土里吧！想种什么呀？',
    water: '小种子渴啦，给它浇浇水吧！',
    sun: '乌云挡住太阳啦，点一点，把乌云赶走！',
    pick: '长好啦，把它们摘下来吧！',
  }
  const counts = ['一', '二', '三', '四', '五', '六']

  let times = $state(0)
  let step = $state<Step>('sow')
  let plots = $state<Plot[]>(dig(0))
  let packets = $state<Tool[]>(offer([]))
  let can = $state<Tool>({ food: null, ...atRest() })
  /** 浇水壶下面是哪块地 */
  let pouring = $state<number | null>(null)
  let clouds = $state([true, true, true])
  let basket = $state<FoodId[]>([])
  let hint = $state(false)

  const guests = $derived([...new Set(basket)])
  const plotElements: HTMLElement[] = $state([])
  let hand = { x: 0, y: 0 }

  function dig(times: number): Plot[] {
    return Array.from({ length: Math.min(3 + times, 6) }, () => ({ food: null, stage: 0, water: 0 }))
  }

  /** 每次换三种不一样的种子 */
  function offer(avoid: readonly (FoodId | null)[]): Tool[] {
    return shuffle(foodIds.filter((id) => !avoid.includes(id)))
      .slice(0, 3)
      .map((food) => ({ food, ...atRest() }))
  }

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    hint = true
    if (count < 2) say()
  })

  function say(delay = 0) {
    const ask = asks[step]
    if (ask && !paused) speak(ask, delay)
  }

  function enter(next: Step, delay = 0.4) {
    step = next
    hint = false
    if (paused || !asks[next]) reminder.stop()
    else {
      say(delay)
      reminder.restart()
    }
  }

  whileAwake(
    () => paused,
    (first) => enter(step, first ? 1.3 : 0.5),
    () => {
      reminder.stop()
      seeds.cancelAll()
      watering.cancelAll()
    },
  )

  function acted() {
    hint = false
    reminder.restart()
  }

  /** 离手指最近、还等着这一步的那块地 */
  function nearest(at: { x: number; y: number }, stage: number, reach: number) {
    let best: number | null = null
    let bestDistance = reach
    plots.forEach((plot, i) => {
      if (plot.stage !== stage) return
      const spot = centerOf(plotElements[i])
      const distance = Math.hypot(at.x - spot.x, at.y - spot.y) / spot.size
      if (distance < bestDistance) {
        best = i
        bestDistance = distance
      }
    })
    return best
  }

  const seeds = new Drags<Tool>({
    grab() {
      playSound(bloop)
      acted()
    },
    drop(packet, at) {
      const plot = nearest(at, 0, 1.1)
      if (plot !== null) sow(plot, packet.food!)
      return false
    },
    tap: (packet) => sow(plots.findIndex((plot) => plot.stage === 0), packet.food!),
  })

  function sow(at: number, food: FoodId) {
    if (step !== 'sow' || !plots[at] || plots[at].stage !== 0) return
    plots[at].food = food
    plots[at].stage = 1
    const planted = plots.filter((plot) => plot.stage === 1).length
    playSound(pop(planted))
    speak(`种下${foods[food].name}！`)
    acted()
    if (planted === plots.length) {
      seeds.cancelAll()
      enter('water', 1.7)
    }
  }

  const watering = new Drags<Tool>({
    grab: acted,
    move(_can, at) {
      hand = at
      return false
    },
    drop: () => false,
    // 只点水壶，就自己去浇下一块
    tap() {
      const next = plots.findIndex((plot) => plot.stage === 1)
      if (next >= 0) splash(next, 1)
    },
  })

  // 拿着水壶停在谁上面，就一直给谁浇水
  $effect(() => {
    if (step !== 'water' || can.state !== 'held') return
    const timer = setInterval(() => {
      pouring = can.x || can.y ? nearest(hand, 1, 0.95) : null
      if (pouring !== null) splash(pouring, 0.17)
    }, 130)
    return () => {
      clearInterval(timer)
      pouring = null
    }
  })

  function splash(at: number, amount: number) {
    const plot = plots[at]
    if (step !== 'water' || plot.stage !== 1) return
    plot.water += amount
    playSound(sprinkle)
    acted()
    if (plot.water < 1) return
    plot.stage = 2
    const sprouts = plots.filter((plot) => plot.stage === 2).length
    playSound(pop(sprouts + 1), 0.1)
    if (sprouts < plots.length) {
      speak('发芽啦！')
      return
    }
    watering.cancelAll()
    clouds = [true, true, true]
    speak('全都发芽啦！')
    later(0.9, () => enter('sun', 0.9))
    step = 'grow'
    reminder.stop()
  }

  function blow(at: number) {
    if (paused || step !== 'sun' || !clouds[at]) return
    clouds[at] = false
    playSound(swoosh)
    acted()
    if (clouds.includes(true)) return
    enter('grow')
    speak('太阳公公出来啦！', 0.5)
    // 一棵接一棵开花，再结果
    plots.forEach((plot, i) => {
      later(1.6 + i * 0.25, () => {
        plot.stage = 3
        playSound(twinkle(i / plots.length))
      })
      later(3.4 + i * 0.25, () => {
        plot.stage = 4
        playSound(pop(i + 2))
      })
    })
    later(3.9 + plots.length * 0.25, () => enter('pick', 0))
  }

  function pick(at: number) {
    const plot = plots[at]
    if (step !== 'pick' || plot.stage !== 4 || !plot.food) return
    plot.stage = 5
    basket.push(plot.food)
    playSound(pop(basket.length + 1))
    speak(`${counts[basket.length - 1]}！`)
    acted()
    if (basket.length < plots.length) return
    enter('grow')
    speak(`大丰收！一共${basket.length}个！`, 0.9)
    later(3.6, () => {
      step = 'party'
      playSound(fanfare)
      if (!paused) speak('太棒啦！你是能干的小农夫！', 1.2)
    })
  }

  /** 直接点地里也可以 */
  function touch(at: number) {
    if (paused) return
    if (step === 'sow') sow(at, packets[Math.floor(Math.random() * packets.length)].food!)
    else if (step === 'water') splash(at, 0.5)
    else if (step === 'pick') pick(at)
  }

  function again() {
    stopSpeaking()
    times++
    packets = offer(packets.map((packet) => packet.food))
    plots = dig(times)
    can = { food: null, ...atRest() }
    clouds = [true, true, true]
    basket = []
    enter('sow')
  }
</script>

<div class={['game', step]} style="--n:{plots.length};--columns:{plots.length === 4 ? 2 : 3}">
  <div class="sky">
    <svg class={['sunny', { out: step === 'grow' || step === 'pick' }]} viewBox="0 0 200 200" aria-hidden="true">
      <g class="rays" stroke="#ffc53d" stroke-width="13" stroke-linecap="round">
        {#each { length: 8 }, i}
          <path d="M100 26V8" transform="rotate({i * 45} 100 100)" />
        {/each}
      </g>
      <circle cx="100" cy="100" r="62" fill="#ffd84a" />
      <g fill="#ffb347"><circle cx="64" cy="114" r="10" /><circle cx="136" cy="114" r="10" /></g>
      <g fill="#3b2b33"><circle cx="80" cy="94" r="7" /><circle cx="120" cy="94" r="7" /></g>
      <path d="M82 114q18 18 36 0" fill="none" stroke="#3b2b33" stroke-width="6" stroke-linecap="round" />
    </svg>
    {#if step === 'sun' || step === 'grow'}
      {#each clouds as here, i (`${times}-${i}`)}
        <button
          class={['cloud', { gone: !here, waiting: step === 'grow' && here, hint: hint && here }]}
          style="--i:{i}"
          aria-label="乌云"
          disabled={!here}
          onpointerdown={() => blow(i)}
          onclick={(event) => event.detail === 0 && blow(i)}
        >
          <svg viewBox="0 0 200 130">
            <g fill="#8d9bb0"><circle cx="54" cy="82" r="40" /><circle cx="146" cy="82" r="40" /><circle cx="98" cy="58" r="50" /><rect x="40" y="74" width="120" height="48" rx="24" /></g>
            <g fill="#3b2b33"><circle cx="82" cy="76" r="6" /><circle cx="116" cy="76" r="6" /></g>
            <path d="M88 98q11-10 22 0" fill="none" stroke="#3b2b33" stroke-width="5" stroke-linecap="round" />
          </svg>
        </button>
      {/each}
    {/if}
  </div>

  <div class="field">
    {#each plots as plot, i (`${times}-${i}`)}
      <button
        class={['plot', { hint: hint && ((step === 'pick' && plot.stage === 4) || (step === 'water' && plot.stage === 1)) }]}
        data-stage={plot.stage}
        aria-label={plot.food && plot.stage >= 4 ? foods[plot.food].name : `第 ${i + 1} 块地`}
        bind:this={plotElements[i]}
        onpointerdown={() => touch(i)}
        onclick={(event) => event.detail === 0 && touch(i)}
      >
        <Plant food={plot.food} stage={plot.stage} />
        {#if pouring === i}
          <i class="rain"></i>
        {/if}
      </button>
    {/each}
  </div>

  <div class="tools">
    {#if step === 'sow'}
      {#each packets as packet (packet.food)}
        <button
          class={['tool', packet.state, { hint }]}
          style="--x:{packet.x}px;--y:{packet.y}px"
          data-seed={packet.food}
          aria-label="{foods[packet.food!].name}种子"
          onpointerdown={(event) => !paused && seeds.down(event, packet)}
          onpointermove={(event) => seeds.move(event)}
          onpointerup={(event) => seeds.up(event)}
          onpointercancel={(event) => seeds.cancel(event.pointerId)}
          onclick={(event) =>
            event.detail === 0 && !paused && sow(plots.findIndex((plot) => plot.stage === 0), packet.food!)}
        >
          <svg viewBox="0 0 160 200">
            <path d="M14 22 28 10 42 22 56 10 70 22 84 10 98 22 112 10 126 22 146 10V184Q146 194 136 194H24Q14 194 14 184Z" fill="#fff6e3" stroke="#e9bd86" stroke-width="6" stroke-linejoin="round" />
            <rect x="14" y="152" width="132" height="22" fill="#9ad67c" />
            <image href={foods[packet.food!].image} x="28" y="40" width="104" height="104" />
          </svg>
        </button>
      {/each}
    {:else if step === 'water'}
      <button
        class={['tool can', can.state, { hint, pouring: pouring !== null }]}
        style="--x:{can.x}px;--y:{can.y}px"
        aria-label="浇水壶"
        onpointerdown={(event) => !paused && watering.down(event, can)}
        onpointermove={(event) => watering.move(event)}
        onpointerup={(event) => watering.up(event)}
        onpointercancel={(event) => watering.cancel(event.pointerId)}
        onclick={(event) => {
          const next = plots.findIndex((plot) => plot.stage === 1)
          if (event.detail === 0 && !paused && next >= 0) splash(next, 1)
        }}
      >
        <svg viewBox="0 0 200 180">
          <path d="M150 66q44 0 40 42-4 34-46 34" fill="none" stroke="#2f74c0" stroke-width="13" />
          <path d="M74 120 26 58" stroke="#4a9bee" stroke-width="19" stroke-linecap="round" />
          <path d="M4 62 44 34l12 16L16 78Z" fill="#2f74c0" />
          <rect x="64" y="56" width="94" height="110" rx="18" fill="#4a9bee" />
          <path d="M76 58q34-44 70 0" fill="none" stroke="#2f74c0" stroke-width="12" />
          <path d="M111 90q24 28 0 44-24-16 0-44Z" fill="#dff3ff" />
        </svg>
      </button>
    {:else if step === 'pick' || (step === 'grow' && basket.length > 0)}
      <div class="basket">
        <div class="harvest">
          {#each basket as food, i (i)}<img src={foods[food].image} alt="" draggable="false" />{/each}
        </div>
        <svg viewBox="0 0 300 90" aria-hidden="true">
          <path d="M10 14H290L268 80Q266 88 256 88H44Q34 88 32 80Z" fill="#d79a56" />
          <path d="M24 40H276M32 64H268M80 20 90 86M150 20V86M220 20 210 86" stroke="#b87a3c" stroke-width="6" />
          <rect x="2" y="2" width="296" height="22" rx="11" fill="#e9b271" />
        </svg>
      </div>
    {/if}
  </div>
</div>

{#if step === 'party'}
  <Party
    friends={guests.map((id) => foods[id])}
    onpoke={(i) => speak(foods[guests[i]].name)}
    {onexit}
    onagain={again}
  />
{/if}

<style>
  .game {
    --plot: min(29vw, 19vh, 210px);
    --tool: min(25vw, 15vh, 150px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 10px) calc(var(--safe-bottom) + 16px)
      calc(var(--safe-left) + 10px);
    touch-action: none;
    background: linear-gradient(#bfe6f5 0 40%, #9ed98a 40% 100%);
  }

  /* 乌云来了，天阴阴的 */
  .game.sun {
    background: linear-gradient(#c6d3dd 0 40%, #93bd86 40% 100%);
  }

  .sky {
    position: relative;
    flex: none;
    width: min(100% - 90px, 620px);
    height: min(24vh, 230px);
    margin-left: 80px;
  }

  .sunny {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    filter: saturate(0.6);
    transition: 0.8s;
  }

  .sunny.out {
    filter: none;
    transform: scale(1.12);
  }

  .rays {
    transform-origin: 100px 100px;
    animation: turn 14s linear infinite;
  }

  .cloud {
    position: absolute;
    --w: min(40vw, 27vh, 250px);
    width: var(--w);
    left: calc(50% + var(--w) * (var(--i) * 0.45 - 0.95));
    top: calc(10% + (1 - var(--i) * var(--i) + var(--i)) * 13%);
    transition:
      transform 0.9s ease-in,
      opacity 0.9s ease-in;
    animation: float 2.2s calc(var(--i) * -0.7s) ease-in-out infinite alternate;
  }

  .cloud svg {
    display: block;
    width: 100%;
  }

  .cloud.waiting {
    transform: translateX(40vw);
    opacity: 0;
  }

  .cloud.gone {
    transform: translateX(calc((var(--i) - 0.9) * 70vw)) scale(0.7);
    opacity: 0;
    pointer-events: none;
  }

  .field {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(var(--columns), var(--plot));
    align-content: center;
    gap: 2vh min(2vw, 20px);
  }

  .plot {
    position: relative;
    width: var(--plot);
    touch-action: none;
  }

  /* 水滴 */
  .rain {
    position: absolute;
    left: 22%;
    right: 22%;
    top: 5%;
    height: 72%;
    background: radial-gradient(circle at 50% 50%, #4a9bee 0 4px, transparent 5px) 0 0 / 20px 26px;
    animation: rain 0.35s linear infinite;
    pointer-events: none;
  }

  .tools {
    flex: none;
    height: calc(var(--tool) * 1.12);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: min(6vw, 44px);
  }

  .tool {
    height: var(--tool);
    aspect-ratio: 0.8;
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1);
    animation: appear 0.4s cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .tool svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    transition: rotate 0.2s;
  }

  .can {
    aspect-ratio: 1.1;
  }

  .can.pouring svg {
    rotate: -32deg;
  }

  .tool.held {
    position: relative;
    z-index: 3;
    transition: none;
  }

  /* 水壶拿起来时抬高一点，不要被手挡住 */
  .can.held svg {
    translate: 18% -30%;
  }

  .hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  .basket {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
  }

  .basket > svg {
    position: relative;
    height: calc(var(--tool) * 0.6);
  }

  .harvest {
    display: flex;
    justify-content: center;
    margin-bottom: calc(var(--tool) * -0.14);
  }

  .harvest img {
    width: calc(var(--tool) * 0.62);
    margin: 0 calc(var(--tool) * -0.12);
    animation: fall 0.45s cubic-bezier(0.3, 1.5, 0.5, 1);
  }

  @media (orientation: landscape) {
    .game {
      --plot: min((100vw - 180px) / max(var(--n), 4) - 10px, 30vh, 230px);
      --tool: min(25vh, 170px);
    }

    .sky {
      margin-left: 0;
      width: min(100% - 220px, 620px);
      height: 22vh;
    }

    .field {
      grid-template-columns: repeat(var(--n), var(--plot));
    }
  }

  @keyframes turn {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes float {
    to {
      translate: 0 7%;
    }
  }

  @keyframes rain {
    to {
      background-position: 0 26px;
    }
  }

  @keyframes appear {
    from {
      scale: 0;
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.1;
    }
  }

  @keyframes fall {
    from {
      transform: translateY(-160%) rotate(-40deg);
    }
  }
</style>
