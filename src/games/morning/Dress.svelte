<script lang="ts">
  import { untrack } from 'svelte'
  import BigPig, { type Mood } from '../../art/BigPig.svelte'
  import { foods, type FoodId } from '../../art/foods'
  import { playSound } from '../../lib/audio'
  import { atRest, centerOf, Drags, flyTo, type DragItem } from '../../lib/drags'
  import { bloop, calls, hum, pop } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import { suits, wardrobe, type ClothesId, type Outfit } from './wardrobe'

  let {
    paused,
    seconds,
    hue,
    outfit,
    ondone,
  }: {
    paused: boolean
    /** 停下来几秒后提示 */
    seconds: number
    /** 每一关衣服换个颜色 */
    hue: number
    outfit: Outfit
    ondone: () => void
  } = $props()

  interface Item extends DragItem {
    id: ClothesId | FoodId
  }

  const { weather, wear: needed, inOrder, card, memory, rack } = untrack(() => outfit)
  let items = $state<Item[]>(rack.map((id) => ({ id, ...atRest() })))
  let mood = $state<Mood>('idle')
  let hint = $state<Item['id'] | null>(null)
  let mistakes = 0
  let pig: HTMLElement

  const isClothes = (id: Item['id']): id is ClothesId => id in wardrobe
  const worn = $derived(items.filter((item) => item.state === 'done').map((item) => item.id))
  const next = $derived(needed.find((id) => !worn.includes(id)))
  const done = $derived(!next)
  const about = (id: Item['id']) => (isClothes(id) ? wardrobe[id] : foods[id])

  const later = createTimers()
  const reminder = createReminder(later, () => {
    if (next) hint = next
  }, untrack(() => seconds))

  /** 顺序卡片是不是正面朝上 */
  let open = $state(true)
  let closing: ReturnType<typeof setTimeout> | undefined
  function show(seconds: number) {
    if (!memory) return
    open = true
    clearTimeout(closing)
    closing = later(seconds, () => (open = false))
  }
  show(6)

  whileAwake(
    () => paused,
    () => {
      if (!done) reminder.restart()
    },
    () => {
      reminder.stop()
      drags.cancelAll()
    },
  )

  let moodTimer: ReturnType<typeof setTimeout> | undefined
  function feel(next: Mood, seconds: number) {
    clearTimeout(moodTimer)
    mood = next
    moodTimer = later(seconds, () => (mood = 'idle'))
  }

  /** 送到小猪身上就算 */
  function near(at: { x: number; y: number }, reach: number) {
    const spot = centerOf(pig)
    return Math.hypot(at.x - spot.x, at.y - spot.y) < spot.size * reach
  }

  const drags = new Drags<Item>({
    grab() {
      hint = null
      playSound(bloop)
      reminder.restart()
    },
    move(item, at, element) {
      if (!near(at, 0.25)) return false
      wear(item, element)
      return true
    },
    drop(item, at, element) {
      if (!near(at, 0.6)) return false
      wear(item, element)
      return true
    },
  })

  function wear(item: Item, element: HTMLElement) {
    // 食物不能穿，天气不对、还没轮到的也先不穿
    if (!isClothes(item.id) || !suits(weather, item.id) || (inOrder && item.id !== next)) {
      item.state = 'ready'
      item.x = item.y = 0
      item.hops++
      feel('no', 0.8)
      playSound(hum)
      if (++mistakes >= 2 && next) hint = next
      reminder.restart()
      return
    }
    mistakes = 0
    // 飞到它在身上的位置
    const box = pig.getBoundingClientRect()
    const place = wardrobe[item.id]
    flyTo(item, element, {
      x: box.left + ((place.x + place.width / 2) / 300) * box.width,
      y: box.top + ((place.y + place.height / 2) / 330) * box.height,
    })
    item.state = 'done'
    playSound(pop(worn.length * 2))
    if (!done) {
      reminder.restart()
      return
    }
    reminder.stop()
    drags.cancelAll()
    later(1.3, () => {
      feel('yay', 1.8)
      playSound(calls.pig)
    })
    later(3.4, ondone)
  }
</script>

{#snippet piece(id: ClothesId)}
  {#if worn.includes(id)}
    <image
      class="worn"
      href={wardrobe[id].image}
      x={wardrobe[id].x}
      y={wardrobe[id].y}
      width={wardrobe[id].width}
      height={wardrobe[id].height}
      preserveAspectRatio="none"
      style="filter: hue-rotate({hue}deg)"
    />
  {/if}
{/snippet}

{#if weather}
  <div class={['weather', weather]} aria-hidden="true">
    {#if weather === 'sunny'}
      <svg viewBox="0 0 200 200">
        <g stroke="#ffc53d" stroke-width="13" stroke-linecap="round">
          {#each { length: 8 }, i}<path d="M100 26V8" transform="rotate({i * 45} 100 100)" />{/each}
        </g>
        <circle cx="100" cy="100" r="62" fill="#ffd84a" />
      </svg>
    {/if}
  </div>
{/if}

{#if inOrder}
  <!-- 从左到右，一件一件穿 -->
  <button
    class="turns"
    aria-label="按顺序穿：{card.map((id) => wardrobe[id].name).join('、')}"
    onclick={() => !paused && show(2)}
  >
    {#each card as id (id)}
      {#if open || worn.includes(id)}
        <!-- 要看天气或者要记住时，不指出下一件 -->
        <img
          class={{ worn: worn.includes(id), next: id === next && !weather && !memory, plain: weather || memory }}
          src={wardrobe[id].image}
          alt=""
          draggable="false"
          style="filter: hue-rotate({hue}deg)"
        />
      {:else}
        <span class="covered">?</span>
      {/if}
    {/each}
  </button>
{/if}

<div class={['dress', { ordered: inOrder }]}>
  <div class="pig" bind:this={pig} data-worn={worn.length}>
    <BigPig {mood}>
      {#snippet clothes()}
        {@render piece('boots')}{@render piece('shirt')}{@render piece('scarf')}
      {/snippet}
      {#snippet headwear()}{@render piece('hat')}{/snippet}
    </BigPig>
  </div>

  <div class="rack">
    {#each items as item, i (item.id)}
      <button
        class={['item', item.state, { hint: hint === item.id }]}
        style="--x:{item.x}px;--y:{item.y}px;--i:{i}"
        data-item={item.id}
        aria-label={about(item.id).name}
        disabled={item.state === 'done'}
        onpointerdown={(event) => !paused && !done && drags.down(event, item)}
        onpointermove={(event) => drags.move(event)}
        onpointerup={(event) => drags.up(event)}
        onpointercancel={(event) => drags.cancel(event.pointerId)}
        onclick={(event) =>
          event.detail === 0 && !paused && item.state === 'ready' && wear(item, event.currentTarget)}
      >
        {#key item.hops}
          <img
            class={{ hop: item.hops > 0 }}
            src={about(item.id).image}
            alt=""
            draggable="false"
            style={isClothes(item.id) ? `filter: hue-rotate(${hue}deg)` : ''}
          />
        {/key}
      </button>
    {/each}
  </div>
</div>

<style>
  /* 窗外的天气，铺满整个背景 */
  .weather {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .sunny {
    background: linear-gradient(#8fd6ff, #fff3c4 75%);
  }

  .sunny svg {
    position: absolute;
    top: 3%;
    right: 4%;
    width: min(30vw, 30vh);
  }

  .rainy {
    background: linear-gradient(#8fa3b8, #c3d0da 75%);
  }

  .rainy::before,
  .snowy::before {
    content: '';
    position: absolute;
    inset: -140px 0 0;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='110' height='140'%3E%3Cg stroke='white' stroke-width='4' stroke-linecap='round' opacity='.75'%3E%3Cpath d='M20 12v24M74 82v24'/%3E%3C/g%3E%3C/svg%3E");
    animation: falling 0.7s linear infinite;
  }

  .snowy {
    background: linear-gradient(#a9c4de, #eef5fb 75%);
  }

  .snowy::before {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='110' height='140'%3E%3Cg fill='white'%3E%3Ccircle cx='22' cy='24' r='7'/%3E%3Ccircle cx='78' cy='62' r='5'/%3E%3Ccircle cx='40' cy='108' r='8'/%3E%3C/g%3E%3C/svg%3E");
    animation-duration: 5s;
  }

  .turns {
    position: absolute;
    z-index: 1;
    top: calc(var(--safe-top) + 10px);
    right: calc(var(--safe-right) + 12px);
    display: flex;
    gap: min(2vw, 14px);
    padding: 8px 14px;
    border-radius: 99px;
    background: #fff;
    border: 5px solid #ffd76b;
  }

  .turns img {
    width: clamp(40px, 7.5vmin, 76px);
    aspect-ratio: 1;
    object-fit: contain;
    opacity: 0.45;
    transition: opacity 0.3s;
  }

  .turns .plain {
    opacity: 1;
  }

  .turns .covered {
    display: grid;
    place-items: center;
    width: clamp(40px, 7.5vmin, 76px);
    aspect-ratio: 1;
    border-radius: 26%;
    background: #ffd76b;
    color: #fff;
    font-size: clamp(26px, 5vmin, 50px);
    font-weight: 800;
  }

  .turns .worn {
    animation: none;
    opacity: 0.15;
  }

  .turns .next {
    opacity: 1;
    animation: beckon 0.9s ease-in-out infinite;
  }

  .dress {
    --item: min(27vw, 14.5vh, 170px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2vh;
    padding: calc(var(--safe-top) + 60px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 12px);
    touch-action: none;
  }

  /* 给上面的顺序卡片让出位置，戴上帽子也不会碰到 */
  .ordered {
    padding-top: calc(var(--safe-top) + 78px + 7vh);
  }

  .pig {
    flex: 1;
    min-height: 0;
    max-height: 600px;
    max-width: 100%;
    margin: auto;
    aspect-ratio: 300 / 330;
  }

  .rack {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: min(1.4vh, 14px) min(3vw, 22px);
    width: calc(var(--item) * 3 + min(3vw, 22px) * 2 + 36px);
    padding: 12px;
    border-radius: 34px;
    background: #fff6e3;
    border: 6px solid #e9bd86;
    box-shadow: 0 7px 0 #c98b56;
  }

  .item {
    width: var(--item);
    height: var(--item);
    padding: calc(var(--item) * 0.05);
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1);
  }

  .item img {
    display: block;
    width: 100%;
    animation: appear 0.4s calc(var(--i) * 0.07s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .item img.hop {
    animation: hop 0.45s;
  }

  .item.held {
    position: relative;
    z-index: 3;
    transform: translate(var(--x), var(--y)) scale(1.15);
    transition: none;
  }

  .item.done {
    position: relative;
    z-index: 3;
    opacity: 0;
    pointer-events: none;
    transition:
      transform 0.22s ease-out,
      opacity 0s 0.24s;
  }

  .item.hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  .worn {
    transform-box: fill-box;
    transform-origin: center;
    animation: wear 0.45s 0.2s cubic-bezier(0.3, 1.7, 0.5, 1) backwards;
  }

  @media (orientation: landscape) {
    .dress {
      --item: min(13.5vw, 26vh, 190px);
      flex-direction: row;
      padding-top: calc(var(--safe-top) + 12px);
      padding-right: calc(var(--safe-right) + 3vw);
    }

    .pig {
      flex: none;
      height: 82%;
      margin-top: auto;
      margin-bottom: 0;
    }

    .rack {
      flex: none;
    }

    .ordered .rack {
      align-self: flex-end;
    }
  }

  @keyframes falling {
    to {
      transform: translateY(140px);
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

  @keyframes beckon {
    50% {
      scale: 1.12;
    }
  }

  @keyframes wear {
    from {
      transform: scale(0.6);
      opacity: 0;
    }
  }
</style>
