<script lang="ts">
  import BigPig, { type Mood } from '../../art/BigPig.svelte'
  import { foods, type FoodId } from '../../art/foods'
  import { playSound, speak } from '../../lib/audio'
  import { atRest, centerOf, Drags, flyTo, type DragItem } from '../../lib/drags'
  import { shuffle } from '../../lib/shuffle'
  import { bloop, calls, hum, pop } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import { clothesIds, wardrobe, type ClothesId } from './wardrobe'

  let {
    paused,
    hue,
    ondone,
  }: {
    paused: boolean
    /** 每一局衣服换个颜色 */
    hue: number
    ondone: () => void
  } = $props()

  interface Item extends DragItem {
    id: ClothesId | FoodId
  }

  // 混进一样不能穿的，逗孩子笑
  const joke = shuffle<FoodId>(['banana', 'carrot', 'corn', 'broccoli'])[0]
  let items = $state<Item[]>(shuffle([...clothesIds, joke]).map((id) => ({ id, ...atRest() })))
  let mood = $state<Mood>('idle')
  let hint = $state<Item['id'] | null>(null)
  let pig: HTMLElement

  const isClothes = (id: Item['id']): id is ClothesId => id in wardrobe
  const worn = $derived(items.filter((item) => item.state === 'done').map((item) => item.id))
  const done = $derived(worn.length === clothesIds.length)
  const about = (id: Item['id']) => (isClothes(id) ? wardrobe[id] : foods[id])

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    const next = clothesIds.find((id) => !worn.includes(id))
    if (!next) return
    hint = next
    if (count < 2) speak(`帮小猪穿上${wardrobe[next].name}吧！`)
  })

  whileAwake(
    () => paused,
    (first) => {
      if (done) return
      speak('洗干净啦，来穿衣服吧！', first ? 0.6 : 0.5)
      reminder.restart()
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
    tap: (item) => speak(about(item.id).name),
  })

  function wear(item: Item, element: HTMLElement) {
    if (!isClothes(item.id)) {
      item.state = 'ready'
      item.x = item.y = 0
      item.hops++
      feel('no', 0.8)
      playSound(hum)
      speak(`哈哈，${foods[item.id].name}不能穿在身上呀！`, 0.4)
      return
    }
    // 飞到它在身上的位置
    const box = pig.getBoundingClientRect()
    const place = wardrobe[item.id]
    flyTo(item, element, {
      x: box.left + ((place.x + place.width / 2) / 300) * box.width,
      y: box.top + ((place.y + place.height / 2) / 330) * box.height,
    })
    item.state = 'done'
    playSound(pop(worn.length * 2))
    speak(`穿上${place.name}啦！`, 0.2)
    if (!done) {
      reminder.restart()
      return
    }
    reminder.stop()
    drags.cancelAll()
    later(1.3, () => {
      feel('yay', 1.8)
      playSound(calls.pig)
      speak('真好看！出门玩啦！', 0.6)
    })
    later(4.2, ondone)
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

<div class="dress">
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
