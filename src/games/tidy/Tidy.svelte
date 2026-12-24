<script lang="ts">
  import { untrack } from 'svelte'
  import { playSound } from '../../lib/audio'
  import { atRest, centerOf, Drags, flyTo, type DragItem } from '../../lib/drags'
  import { patience } from '../../lib/levels.svelte'
  import { bloop, fanfare, hum, pop } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { makeRound, pickGuests, type Toy } from './boards'

  let { paused, level, ...ending }: GameProps = $props()

  interface Item extends DragItem {
    toy: Toy
    /** 随便歪一点，看起来乱糟糟的 */
    turn: number
  }

  const round = untrack(() => makeRound(level))
  let index = $state(0)
  let items = $state<Item[]>(lay(0))
  /** 提示哪个箱子 */
  let hint = $state<number | null>(null)
  let shaking = $state<number | null>(null)
  let party = $state(false)
  let mistakes = 0

  const board = $derived(round[index])
  const away = $derived(items.filter((item) => item.state === 'done').map((item) => item.toy))
  const complete = $derived(away.length === items.length)
  const guests = $derived(pickGuests(round))
  const boxes: HTMLElement[] = $state([])

  function lay(at: number): Item[] {
    return round[at].toys.map((toy) => ({ toy, turn: Math.random() * 28 - 14, ...atRest() }))
  }

  const later = createTimers()
  const reminder = createReminder(later, () => {
    const next = items.find((item) => item.state === 'ready')
    if (!next || items.some((item) => item.state === 'held')) return
    next.hops++
    hint = next.toy.box
  }, untrack(() => patience(level)))

  whileAwake(
    () => paused,
    () => {
      if (!party && !complete) reminder.restart()
    },
    () => {
      reminder.stop()
      drags.cancelAll()
    },
  )

  const drags = new Drags<Item>({
    grab() {
      hint = null
      playSound(bloop)
      reminder.restart()
    },
    drop(item, at, element) {
      const [nearest] = board.boxes
        .map((_, box) => {
          const area = boxes[box].getBoundingClientRect()
          const x = Math.max(area.left - at.x, 0, at.x - area.right)
          const y = Math.max(area.top - at.y, 0, at.y - area.bottom)
          const middle = Math.abs(at.x - (area.left + area.width / 2))
          return { box, distance: Math.hypot(x, y), middle }
        })
        .sort((a, b) => a.distance - b.distance || a.middle - b.middle)
      if (nearest.distance > 50) return false
      if (nearest.box === item.toy.box) {
        store(item, element)
        return true
      }
      playSound(hum)
      shaking = nearest.box
      later(0.6, () => (shaking = null))
      if (++mistakes >= 2) hint = item.toy.box
      return false
    },
  })

  function store(item: Item, element: HTMLElement) {
    flyTo(item, element, centerOf(boxes[item.toy.box]))
    item.state = 'done'
    hint = null
    mistakes = 0
    playSound(pop(away.length))
    if (!complete) {
      reminder.restart()
      return
    }
    reminder.stop()
    drags.cancelAll()
    later(0.9, () => playSound(pop(7)))
    if (index < round.length - 1) later(2.2, () => start(index + 1))
    else
      later(2.2, () => {
        party = true
        playSound(fanfare)
      })
  }

  function start(at: number) {
    index = at
    items = lay(at)
    mistakes = 0
    hint = null
    playSound(pop(at))
    if (!paused) reminder.restart()
  }
</script>

<div class={['game', { many: items.length > 8, crowd: items.length > 12 }]} style="--boxes:{board.boxes.length};--toys:{items.length};--half:{Math.ceil(items.length / 2)}">
  <div class="floor" style="--columns:{items.length > 6 ? 4 : items.length > 4 ? 3 : 2}">
    {#each items as item, i (`${index}-${item.toy.name}`)}
      <button
        class={['toy', item.state]}
        style="--x:{item.x}px;--y:{item.y}px;--i:{i};--turn:{item.turn}deg"
        data-toy={item.toy.name}
        data-goes={item.toy.box}
        aria-label={item.toy.name}
        disabled={item.state === 'done'}
        onpointerdown={(event) => !paused && drags.down(event, item)}
        onpointermove={(event) => drags.move(event)}
        onpointerup={(event) => drags.up(event)}
        onpointercancel={(event) => drags.cancel(event.pointerId)}
        onclick={(event) =>
          event.detail === 0 && !paused && item.state === 'ready' && store(item, event.currentTarget)}
      >
        {#key item.hops}
          <img
            class={{ hop: item.hops > 0, small: item.toy.small }}
            src={item.toy.image}
            alt=""
            draggable="false"
          />
        {/key}
      </button>
    {/each}
  </div>

  <div class="boxes">
    {#each board.boxes as box, i (`${index}-${i}`)}
      <div
        class={['box', { small: box.small, hint: hint === i, shaking: shaking === i }]}
        style="--paint:{box.paint}"
        data-box={i}
        role="group"
        aria-label={box.name}
        bind:this={boxes[i]}
      >
        <div class="inside">
          {#each away.filter((toy) => toy.box === i) as toy (toy.name)}
            <img src={toy.image} alt="" draggable="false" />
          {/each}
        </div>
        <div class="front">
          {#if box.label}<img src={box.label} alt="" draggable="false" />{/if}
        </div>
      </div>
    {/each}
  </div>
</div>

{#if party}
  <Party friends={guests} onpoke={(i) => playSound(pop(i + 2))} {level} {...ending} />
{/if}

<style>
  .game {
    --size: min(21vw, 15vh, 180px);
    --box: min((100vw - 40px) / var(--boxes) - 12px, 25vh, 250px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    padding: calc(var(--safe-top) + 84px) calc(var(--safe-right) + 10px) calc(var(--safe-bottom) + 18px)
      calc(var(--safe-left) + 10px);
    touch-action: none;
  }

  .floor {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(var(--columns), var(--size));
    align-content: center;
    gap: min(3vh, 34px) min(3.4vw, 40px);
  }

  /* 四排玩具 */
  .crowd {
    --size: min(19vw, 11.5vh, 150px);
    --box: min((100vw - 40px) / var(--boxes) - 12px, 20vh, 220px);
  }

  .crowd .floor {
    gap: min(1.6vh, 20px) min(3.4vw, 40px);
  }

  .toy {
    width: var(--size);
    height: var(--size);
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1);
    animation: appear 0.4s calc(var(--i) * 0.06s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .toy img {
    display: block;
    width: 100%;
    rotate: var(--turn);
  }

  .toy img.small {
    scale: 0.55;
  }

  .toy img.hop {
    animation: hop 0.45s ease-out;
  }

  .toy.held {
    position: relative;
    z-index: 3;
    transform: translate(var(--x), var(--y)) scale(1.12);
    transition: none;
  }

  .toy.done {
    position: relative;
    z-index: 3;
    opacity: 0;
    pointer-events: none;
    transition:
      transform 0.25s ease-out,
      opacity 0s 0.25s;
  }

  .boxes {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 12px;
  }

  .box {
    width: var(--box);
    height: calc(var(--box) * 0.98);
    display: flex;
    flex-direction: column;
  }

  .box.small {
    width: calc(var(--box) * 0.62);
    height: calc(var(--box) * 0.62);
  }

  /* 收进去的东西从箱口露出来 */
  .inside {
    height: 40%;
    display: flex;
    justify-content: center;
    align-items: flex-end;
    padding: 0 6%;
  }

  .inside img {
    width: 42%;
    min-width: 0;
    flex: 0 1 42%;
    margin: 0 -2% -12%;
    animation: settle 0.4s 0.22s cubic-bezier(0.3, 1.7, 0.5, 1) backwards;
  }

  .front {
    position: relative;
    height: 60%;
    display: grid;
    place-items: center;
    padding-top: 12%;
    background: var(--paint);
    border-radius: 8% 8% 16% 16% / 12% 12% 24% 24%;
    box-shadow:
      inset 0 -10px 0 #4a344026,
      0 6px 0 #4a344026;
  }

  .front::before {
    content: '';
    position: absolute;
    inset: 0 -4% auto;
    height: 24%;
    border-radius: 99px;
    background: linear-gradient(#ffffff66, #ffffff66) var(--paint);
  }

  .front img {
    width: 42%;
    padding: 3%;
    border-radius: 24%;
    background: #fff;
  }

  .box.hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  .box.shaking {
    animation: shake 0.5s;
  }

  @media (orientation: landscape) {
    .game {
      --size: min((100vw - 150px) / max(var(--toys), 6) - 10px, 30vh, 190px);
      --box: min((100vw - 120px) / var(--boxes) - 16px, 46vh, 330px);
      padding-top: calc(var(--safe-top) + 14px);
    }

    .floor {
      grid-template-columns: repeat(var(--toys), var(--size));
      gap: 10px;
    }

    /* 一排放不下就排两排 */
    .many {
      --size: min(13vw, 23vh, 170px);
      --box: min((100vw - 120px) / var(--boxes) - 16px, 36vh, 280px);
    }

    .crowd {
      /* 左上角是返回按钮，两边都让开 */
      --size: min((100vw - 190px) / var(--half) - 10px, 23vh, 150px);
    }

    .crowd .floor {
      gap: 10px;
    }

    .many .floor {
      grid-template-columns: repeat(var(--half), var(--size));
    }
  }

  @keyframes appear {
    from {
      scale: 0;
    }
  }

  @keyframes settle {
    from {
      transform: translateY(-60%);
      opacity: 0;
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
      transform: translateX(-5%);
    }
    50% {
      transform: translateX(5%);
    }
  }

  @keyframes beckon {
    50% {
      transform: scale(1.07);
    }
  }
</style>
