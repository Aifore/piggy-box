<script module lang="ts">
  import type { PictureId } from '../../art/pictures'

  /** 上一局拼过的，这一局尽量不重复 */
  let last: readonly PictureId[] = []
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { pictures } from '../../art/pictures'
  import { playSound, speak } from '../../lib/audio'
  import { atRest, centerOf, Drags, flyTo, type DragItem } from '../../lib/drags'
  import { bloop, fanfare, hum, pop } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { makeRound, outline, SIDE, toPath } from './jigsaw'
  import Piece from './Piece.svelte'

  let { paused, level, ...ending }: GameProps = $props()

  interface Item extends DragItem {
    at: number
  }

  const round = untrack(() => makeRound(level, Math.random, last))
  last = round.map((p) => p.picture)
  let index = $state(0)
  let items = $state<Item[]>(lay(0))
  let hint = $state(-1)
  let party = $state(false)
  let misses = 0
  let board: HTMLElement

  const puzzle = $derived(round[index])
  const picture = $derived(pictures[puzzle.picture])
  const placed = $derived(items.filter((item) => item.state === 'done').map((item) => item.at))
  const complete = $derived(placed.length === items.length)

  function lay(at: number): Item[] {
    return round[at].order.map((at) => ({ at, ...atRest() }))
  }

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    const next = items.find((item) => item.state === 'ready')
    if (!next || items.some((item) => item.state === 'held')) return
    hint = next.at
    if (count < 2) speak('这一块要放在哪里呀？')
  })

  whileAwake(
    () => paused,
    (first) => {
      if (party || complete) return
      ask(first ? 1.3 : 0.5)
    },
    () => {
      reminder.stop()
      drags.cancelAll()
    },
  )

  function ask(delay: number) {
    speak(`一起来拼${picture.name}吧！`, delay)
    reminder.restart()
  }

  /** 第 at 块在画板上的中心 */
  function slot(at: number) {
    const box = board.getBoundingClientRect()
    const w = box.width / puzzle.columns
    const h = box.height / puzzle.rows
    return {
      x: box.left + ((at % puzzle.columns) + 0.5) * w,
      y: box.top + (Math.floor(at / puzzle.columns) + 0.5) * h,
      reach: Math.min(w, h),
    }
  }

  function distance(item: Item, element: HTMLElement) {
    const now = centerOf(element)
    const target = slot(item.at)
    return Math.hypot(now.x - target.x, now.y - target.y) / target.reach
  }

  const drags = new Drags<Item>({
    grab() {
      hint = -1
      playSound(bloop)
      reminder.restart()
    },
    move(item, _at, element) {
      if (distance(item, element) > 0.2) return false
      place(item, element)
      return true
    },
    drop(item, at, element) {
      if (distance(item, element) < 0.55) {
        place(item, element)
        return true
      }
      const box = board.getBoundingClientRect()
      const onBoard = at.x > box.left && at.x < box.right && at.y > box.top && at.y < box.bottom
      if (onBoard) {
        playSound(hum)
        speak('再试试别的地方！', 0.3)
        if (++misses >= 2) hint = item.at
      }
      return false
    },
    tap: (item) => (hint = item.at),
  })

  function place(item: Item, element: HTMLElement) {
    flyTo(item, element, slot(item.at))
    item.state = 'done'
    hint = -1
    playSound(pop(placed.length))
    if (!complete) {
      reminder.restart()
      return
    }
    reminder.stop()
    drags.cancelAll()
    later(0.5, () => {
      playSound(pop(7))
      speak(`拼好啦！是${picture.name}！`, 0.2)
    })
    if (index < round.length - 1) later(4, () => start(index + 1))
    else
      later(3.6, () => {
        party = true
        playSound(fanfare)
        if (!paused) speak('太棒啦！你是拼图小能手！', 1.2)
      })
  }

  function start(at: number) {
    index = at
    items = lay(at)
    misses = 0
    hint = -1
    playSound(pop(at))
    if (!paused) ask(0.4)
  }

  function onclick(event: MouseEvent, item: Item) {
    if (event.detail === 0 && !paused && item.state === 'ready')
      place(item, event.currentTarget as HTMLElement)
  }

  const cell = (at: number) => ({
    column: (at % puzzle.columns) + 1,
    row: Math.floor(at / puzzle.columns) + 1,
  })
</script>

<div class={['game', { many: items.length > 9 }]} style="--columns:{puzzle.columns};--rows:{puzzle.rows}">
  <div class={['board', { complete }]} bind:this={board}>
    {#key index}
      <img src={picture.image} alt={picture.name} draggable="false" />
      <svg viewBox="0 0 {SIDE} {SIDE}" aria-hidden="true">
        {#each items as item (item.at)}
          <path
            class={{ hint: hint === item.at }}
            d={toPath(
              outline(puzzle.columns, puzzle.rows, cell(item.at).column - 1, cell(item.at).row - 1),
            )}
          />
        {/each}
      </svg>
      {#each placed as at (at)}
        <span class="fixed" style="grid-column:{cell(at).column};grid-row:{cell(at).row}">
          <Piece image={picture.image} columns={puzzle.columns} rows={puzzle.rows} {at} />
        </span>
      {/each}
    {/key}
  </div>

  <div class="tray">
    {#each items as item, i (`${index}-${item.at}`)}
      <button
        class={['piece', item.state, { hint: hint === item.at }]}
        style="--x:{item.x}px;--y:{item.y}px;--i:{i}"
        data-at={item.at}
        aria-label="第 {i + 1} 块拼图"
        disabled={item.state === 'done'}
        onpointerdown={(event) => !paused && !complete && drags.down(event, item)}
        onpointermove={(event) => drags.move(event)}
        onpointerup={(event) => drags.up(event)}
        onpointercancel={(event) => drags.cancel(event.pointerId)}
        onclick={(event) => onclick(event, item)}
      >
        <Piece image={picture.image} columns={puzzle.columns} rows={puzzle.rows} at={item.at} />
      </button>
    {/each}
  </div>
</div>

{#if party}
  <Party
    friends={round.map((p) => pictures[p.picture])}
    onpoke={(i) => speak(pictures[round[i].picture].name)}
    {level}
    {...ending}
  />
{/if}

<style>
  .game {
    --board: min(76vw, 38vh, 560px);
    /* 托盘里每块之间空多少，相对画板的大小 */
    --space: 0.06;
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    padding: calc(var(--safe-top) + 80px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 12px);
    touch-action: none;
  }

  .many {
    --space: 0.034;
  }

  .board {
    position: relative;
    flex: none;
    width: var(--board);
    height: var(--board);
    display: grid;
    grid-template: repeat(var(--rows), 1fr) / repeat(var(--columns), 1fr);
    background: #fff;
    border-radius: 10px;
    box-shadow: 0 0 0 10px #fff, 0 8px 0 10px #4a344026;
  }

  /* 底下淡淡的原图，照着拼 */
  .board > img {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0.28;
    transition: opacity 0.4s 0.4s;
  }

  .board > svg {
    position: absolute;
    inset: 0;
    fill: none;
    stroke: #4a344055;
    stroke-width: 3;
    stroke-dasharray: 9 7;
  }

  .board path.hint {
    fill: #ffd84a99;
    stroke: #e8a400;
    animation: blink 0.8s ease-in-out infinite alternate;
  }

  .fixed {
    position: relative;
    animation: settle 0s 0.2s backwards;
  }

  .board.complete {
    animation: cheer 0.7s 0.5s;
  }

  /* 拼好后盖上完整的画，看不到缝 */
  .board.complete > img {
    z-index: 2;
    opacity: 1;
  }

  .tray {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-content: center;
    gap: calc(var(--board) * var(--space));
    /* 正好放得下所有拼图块，包括凸出来的部分 */
    max-width: 100%;
    width: calc(var(--board) * 1.5);
    min-height: calc(var(--board) * 1.05);
  }

  .piece {
    position: relative;
    width: calc(var(--board) / var(--columns));
    height: calc(var(--board) / var(--rows));
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.3, 0.5, 1);
    animation: appear 0.4s calc(var(--i) * 0.07s) backwards;
    filter: drop-shadow(0 4px 2px #4a344040);
  }

  .piece.held {
    z-index: 3;
    transition: none;
  }

  .piece.done {
    z-index: 3;
    opacity: 0;
    pointer-events: none;
    transition:
      transform 0.2s ease-out,
      opacity 0s 0.22s;
  }

  .piece.hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  @media (orientation: landscape) {
    .game {
      --board: min(39vw, 78vh, 640px);
      flex-direction: row;
      padding-top: calc(var(--safe-top) + 14px);
      padding-left: calc(var(--safe-left) + 78px);
    }

    .tray {
      width: calc(var(--board) * 1.14);
    }
  }

  @keyframes settle {
    from {
      visibility: hidden;
    }
  }

  @keyframes blink {
    to {
      fill: #ffd84a22;
    }
  }

  @keyframes appear {
    from {
      scale: 0;
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.08;
    }
  }

  @keyframes cheer {
    40% {
      transform: scale(1.07) rotate(2deg);
    }
  }
</style>
