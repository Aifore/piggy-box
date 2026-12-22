<script lang="ts">
  import { foods } from '../../art/foods'
  import { shapes } from '../../art/shapes'
  import { playSound, speak } from '../../lib/audio'
  import { fanfare, instruments, pop, puff } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import { drips, plant, settle, tierAt, tiers, type Tier } from './tiers'

  /** 抹奶油、放装饰、插蜡烛，再唱歌吹蜡烛 */
  let { paused, ondone }: { paused: boolean; ondone: () => void } = $props()

  const creams = {
    pink: { name: '草莓奶油', paint: '#ff9fbd' },
    white: { name: '牛奶奶油', paint: '#fffaf2' },
    brown: { name: '巧克力奶油', paint: '#8a5236' },
    green: { name: '抹茶奶油', paint: '#a9d67c' },
  }
  const toppings = {
    strawberry: foods.strawberry,
    orange: foods.orange,
    heart: shapes.heart,
    star: shapes.star,
  }
  type CreamId = keyof typeof creams
  type ToppingId = keyof typeof toppings
  type Tool = CreamId | ToppingId | 'candle'
  const creamIds = Object.keys(creams) as CreamId[]
  const toppingIds = Object.keys(toppings) as ToppingId[]
  const isCream = (tool: Tool): tool is CreamId => tool in creams
  const nameOf = (tool: Tool) =>
    tool === 'candle' ? '蜡烛' : isCream(tool) ? creams[tool].name : toppings[tool].name

  const candlePaints = ['#6cb8ff', '#ff8fb1', '#7ddc7a', '#ffc24d', '#b79bff']
  const MOST = 40
  const CANDLES = 8

  let tool = $state<Tool>('pink')
  let painted = $state<(CreamId | null)[]>([null, null, null])
  let placed = $state<{ id: number; topping: ToppingId; x: number; y: number; turn: number }[]>([])
  let candles = $state<{ id: number; x: number; y: number; lit: boolean }[]>([])
  let singing = $state(false)
  let hint = $state(false)
  let nextId = 0
  let board = $state<SVGSVGElement>()
  /** 每根手指上一次放东西的位置 */
  const fingers = new Map<number, { x: number; y: number }>()

  const decorated = $derived(painted.some(Boolean) || placed.length > 0 || candles.length > 0)

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    hint = true
    if (count < 2) ask()
  })

  function ask(delay = 0) {
    speak(
      singing
        ? '点一点小火苗，把蜡烛吹灭吧！'
        : decorated
          ? '装饰好了，就点一点绿色的勾勾！'
          : '选一种奶油，抹在蛋糕上吧！',
      delay,
    )
  }

  whileAwake(
    () => paused,
    (first) => {
      ask(first ? 0.4 : 0.5)
      reminder.restart()
    },
    () => {
      reminder.stop()
      fingers.clear()
    },
  )

  function choose(next: Tool) {
    if (paused || singing) return
    tool = next
    hint = false
    playSound(pop(2))
    speak(nameOf(next))
    reminder.restart()
  }

  function locate(event: PointerEvent) {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(board!.getScreenCTM()!.inverse())
    return { x: p.x, y: p.y }
  }

  function ondown(event: PointerEvent) {
    if (paused || singing || event.button !== 0) return
    board!.setPointerCapture(event.pointerId)
    const at = locate(event)
    fingers.set(event.pointerId, at)
    use(at)
  }

  function onmove(event: PointerEvent) {
    const last = fingers.get(event.pointerId)
    if (!last || paused || singing) return
    const at = locate(event)
    // 按着拖过去，隔一段放一个；奶油是抹到哪层算哪层
    if (!isCream(tool) && Math.hypot(at.x - last.x, at.y - last.y) < 52) return
    fingers.set(event.pointerId, at)
    use(at)
  }

  function use({ x, y }: { x: number; y: number }) {
    hint = false
    reminder.restart()
    if (isCream(tool)) {
      const tier = tierAt(y)
      if (painted[tier] === tool) return
      painted[tier] = tool
      playSound(pop(tier + 2))
    } else if (tool === 'candle') {
      const at = plant(x)
      if (candles.length >= CANDLES || candles.some((c) => Math.hypot(c.x - at.x, c.y - at.y) < 18)) return
      candles.push({ id: nextId++, ...at, lit: true })
      playSound(pop(candles.length))
    } else {
      placed.push({ id: nextId++, topping: tool, ...settle(x, y), turn: Math.random() * 30 - 15 })
      if (placed.length > MOST) placed.shift()
      playSound(pop(placed.length))
    }
  }

  // 祝你生日快乐：[音高, 拍数]
  const G = 392, A = 440, B = 494, C = 523, D = 587, E = 659, F = 698, G5 = 784
  const song = [
    [G, 0.75], [G, 0.25], [A, 1], [G, 1], [C, 1], [B, 2],
    [G, 0.75], [G, 0.25], [A, 1], [G, 1], [D, 1], [C, 2],
    [G, 0.75], [G, 0.25], [G5, 1], [E, 1], [C, 1], [B, 1], [A, 2],
    [F, 0.75], [F, 0.25], [E, 1], [C, 1], [D, 1], [C, 2],
  ]

  function finish() {
    if (paused || singing || !decorated) return
    singing = true
    hint = false
    fingers.clear()
    reminder.stop()
    if (candles.length === 0)
      candles = [165, 200, 235].map((x) => ({ id: nextId++, ...plant(x), lit: true }))
    speak('蜡烛亮啦，一起唱歌吧！')
    let at = 2.4
    for (const [note, beats] of song) {
      later(at, () => singing && !paused && playSound(instruments.xylophone(note)))
      at += beats * 0.42
    }
    later(at + 0.4, () => {
      if (paused || candles.every((candle) => !candle.lit)) return
      ask()
      reminder.restart()
    })
  }

  function blow(at: number) {
    if (paused || !singing || !candles[at].lit) return
    candles[at].lit = false
    playSound(puff)
    if (candles.some((candle) => candle.lit)) return
    singing = false
    blown = true
    reminder.stop()
    later(0.4, () => playSound(fanfare))
    speak('呼——蜡烛吹灭啦！', 0.5)
    later(3, ondone)
  }
  let blown = $state(false)
</script>

<div class={['decorate', { singing }]}>
  <svg
    class="cake"
    bind:this={board}
    viewBox="0 0 400 430"
    role="application"
    aria-label="蛋糕"
    data-placed={placed.length}
    data-candles={candles.length}
    onpointerdown={ondown}
    onpointermove={onmove}
    onpointerup={(event) => fingers.delete(event.pointerId)}
    onpointercancel={(event) => fingers.delete(event.pointerId)}
  >
    {#if singing}<rect class="night" x="-1000" y="-1000" width="2400" height="2400" />{/if}
    <ellipse cx="200" cy="398" rx="196" ry="26" fill="#4a344022" />
    <ellipse cx="200" cy="386" rx="192" ry="26" fill="#fff" />
    <ellipse cx="200" cy="382" rx="160" ry="17" fill="#e6eef5" />
    {#each tiers as tier, i (i)}
      {@render layer(tier, painted[i], i)}
    {/each}
    {#each placed as { id, topping, x, y, turn } (id)}
      <image
        class="pop"
        href={toppings[topping].image}
        x={x - 21}
        y={y - 21}
        width="42"
        height="42"
        style="rotate: {turn}deg; transform-origin: {x}px {y}px"
      />
    {/each}
    {#each candles as candle, i (candle.id)}
      <g
        class="candle"
        style="translate: {candle.x}px {candle.y}px"
        role="button"
        tabindex={singing && candle.lit ? 0 : -1}
        aria-label="蜡烛"
        onpointerdown={() => blow(i)}
        onkeydown={(event) => (event.key === 'Enter' || event.key === ' ') && blow(i)}
      >
        <g class="pop">
          <rect x="-7" y="-44" width="14" height="50" rx="5" fill={candlePaints[i % candlePaints.length]} />
          <path d="M-7-22 7-32M-7-6 7-16" stroke="#fff" stroke-width="5" />
          {#if candle.lit}
            <!-- 比看到的火苗大一圈，好点 -->
            <circle cy="-54" r="30" fill="transparent" />
            <circle class="glow" cy="-60" r="26" />
            <path class="flame" d="M0-84Q20-62 0-46Q-20-62 0-84Z" />
          {:else}
            <path class="smoke" d="M0-50q10-10 0-20t0-20" />
          {/if}
        </g>
      </g>
    {/each}
  </svg>

  <div class="tools" inert={singing || blown}>
    {#each creamIds as id (id)}
      <button aria-label={creams[id].name} aria-pressed={tool === id} class={{ hint: hint && !decorated }} onclick={() => choose(id)}>
        <svg viewBox="0 0 60 60">
          <path d="M10 26H50L45 52Q44 57 39 57H21Q16 57 15 52Z" fill="#7ab5f0" />
          <path d="M6 28Q6 20 15 20 14 9 25 11 32-1 41 9 52 8 48 19 55 21 54 28 47 35 40 30 32 37 24 30 14 36 6 28Z" fill={creams[id].paint} stroke="#4a344033" stroke-width="2" />
        </svg>
      </button>
    {/each}
    {#each toppingIds as id (id)}
      <button aria-label={toppings[id].name} aria-pressed={tool === id} onclick={() => choose(id)}>
        <img src={toppings[id].image} alt="" draggable="false" />
      </button>
    {/each}
    <button aria-label="蜡烛" aria-pressed={tool === 'candle'} onclick={() => choose('candle')}>
      <svg viewBox="0 0 60 60">
        <rect x="23" y="22" width="14" height="36" rx="4" fill="#6cb8ff" />
        <path d="M23 38l14-9M23 50l14-9" stroke="#fff" stroke-width="5" />
        <path d="M30 2q13 14 0 19-13-5 0-19Z" fill="#ffb01f" />
      </svg>
    </button>
    <button class={['ok', { ready: decorated, hint: hint && decorated }]} aria-label="装饰好了" onclick={finish}>
      <svg viewBox="0 0 60 60"><path d="M14 31 26 43 47 18" /></svg>
    </button>
  </div>
</div>

{#snippet layer(tier: Tier, cream: CreamId | null, i: number)}
  <rect x={tier.x} y={tier.y} width={tier.width} height={tier.height} rx="16" fill="#e8b06f" />
  <path d="M{tier.x} {tier.y + tier.height * 0.62}h{tier.width}" stroke="#fff3cf" stroke-width="9" />
  {#if cream}
    {#key cream}
      <path class="cream" style="transform-origin: 200px {tier.y}px" d={drips(tier, i)} fill={creams[cream].paint} />
    {/key}
  {/if}
{/snippet}

<style>
  .decorate {
    --tool: min((100vw - 60px) / 5, 9.5vh, 100px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: calc(var(--safe-top) + 30px) calc(var(--safe-right) + 10px) calc(var(--safe-bottom) + 16px)
      calc(var(--safe-left) + 10px);
    touch-action: none;
  }

  .cake {
    flex: 1;
    min-height: 0;
    width: 100%;
    margin-bottom: 10px;
    overflow: visible;
    touch-action: none;
    cursor: pointer;
  }

  .cream {
    stroke: #4a344018;
    stroke-width: 3;
    animation: pour 0.5s ease-out;
  }

  .pop {
    animation: pop 0.35s cubic-bezier(0.3, 1.8, 0.5, 1);
  }

  .night {
    fill: #2b2550;
    opacity: 0.5;
    animation: dusk 0.8s;
    pointer-events: none;
  }

  .candle {
    pointer-events: none;
    outline: none;
  }

  .singing .candle {
    pointer-events: auto;
    cursor: pointer;
  }

  .glow {
    fill: #ffd84a;
    opacity: 0.35;
  }

  .flame {
    fill: #ffb01f;
    stroke: #fff3b8;
    stroke-width: 3;
    transform-origin: 0 -46px;
    animation: flicker 0.4s ease-in-out infinite alternate;
  }

  .smoke {
    fill: none;
    stroke: #fff;
    stroke-width: 5;
    stroke-linecap: round;
    animation: rise 1.4s ease-out forwards;
  }

  .tools {
    display: grid;
    grid-template-columns: repeat(5, var(--tool));
    gap: 6px;
    padding: 8px;
    border-radius: 28px;
    background: #fff6e3;
    border: 6px solid #e9bd86;
    box-shadow: 0 7px 0 #c98b56;
    transition: opacity 0.4s;
  }

  .tools[inert] {
    opacity: 0.25;
  }

  .tools button {
    height: var(--tool);
    padding: 9%;
    border-radius: 24%;
    transition: background 0.15s;
  }

  .tools button[aria-pressed='true'] {
    background: #ffd98a;
    box-shadow: inset 0 0 0 4px #f0a94d;
  }

  .tools svg,
  .tools img {
    display: block;
    width: 100%;
    height: 100%;
  }

  .tools .ok {
    background: #cfd8c8;
  }

  .tools .ok.ready {
    background: #5cb856;
  }

  .ok path {
    fill: none;
    stroke: #fff;
    stroke-width: 10;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  @media (orientation: landscape) {
    .decorate {
      --tool: min(16vh, 13vw, 120px);
      flex-direction: row;
      padding: calc(var(--safe-top) + 20px) calc(var(--safe-right) + 16px) calc(var(--safe-bottom) + 10px)
        calc(var(--safe-left) + 60px);
    }

    .cake {
      height: 100%;
      margin: 0;
    }

    .tools {
      grid-template-columns: repeat(2, var(--tool));
    }
  }

  @keyframes pour {
    from {
      transform: scaleY(0.1);
    }
  }

  @keyframes pop {
    from {
      transform: scale(0);
    }
  }

  @keyframes dusk {
    from {
      opacity: 0;
    }
  }

  @keyframes flicker {
    from {
      transform: scale(0.88, 0.94) skewX(-5deg);
    }
    to {
      transform: scale(1.05, 1.1) skewX(5deg);
    }
  }

  @keyframes rise {
    to {
      transform: translateY(-26px);
      opacity: 0;
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.12;
    }
  }
</style>
