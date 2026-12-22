<script lang="ts">
  import { untrack } from 'svelte'
  import type { AnimalId } from '../../art/animals'
  import { playSound, speak, stopSpeaking } from '../../lib/audio'
  import { atRest, centerOf, Drags, flyTo, type DragItem } from '../../lib/drags'
  import { bloop, calls, fanfare, hum, pop } from '../../lib/synth'
  import { createTimers } from '../../lib/timers'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { makeRound, things, type ThingId } from './boards'

  let { paused, onexit }: GameProps = $props()

  interface Piece extends DragItem {
    id: ThingId
  }

  const HINT_AFTER = 8

  let level = $state(0)
  let round = $state.raw(makeRound(0))
  let index = $state(0)
  let pieces = $state<Piece[]>(lay(0))
  /** 被放错的影子，摇一摇 */
  let shaking = $state<ThingId | null>(null)
  let hint = $state<ThingId | null>(null)
  let party = $state(false)
  let mistakes = 0

  const board = $derived(round[index])
  const matched = $derived(pieces.filter((p) => p.state === 'done').map((p) => p.id))
  const complete = $derived(matched.length === pieces.length)
  /** 庆祝时最多请八个出来 */
  const guests = $derived([...new Set(round.flatMap((b) => b.pieces))].slice(-8))

  const spots: Partial<Record<ThingId, HTMLElement>> = {}

  function lay(at: number): Piece[] {
    return round[at].pieces.map((id) => ({ id, ...atRest() }))
  }

  const later = createTimers()

  let idleTimer: ReturnType<typeof setTimeout> | undefined
  function waitForChild(reminders = 2) {
    clearTimeout(idleTimer)
    idleTimer = later(HINT_AFTER, () => {
      if (paused || party || complete || pieces.some((p) => p.state === 'held')) return
      const next = pieces.find((p) => p.state === 'ready')!
      hint = next.id
      if (reminders > 0) speak(`${things[next.id].name}的影子在哪里呀？`)
      waitForChild(reminders - 1)
    })
  }

  let started = false
  $effect(() => {
    const asleep = paused
    untrack(() => {
      if (asleep) {
        clearTimeout(idleTimer)
        drags.cancelAll()
      } else {
        if (!party && !complete) {
          speak('帮大家找到自己的影子吧！', started ? 0.5 : 1.3)
          waitForChild()
        }
        started = true
      }
    })
  })

  const drags = new Drags<Piece>({
    grab() {
      hint = null
      playSound(bloop)
      waitForChild()
    },
    // 靠近自己的影子就吸过去
    move(piece, at, element) {
      const spot = centerOf(spots[piece.id]!)
      if (Math.hypot(at.x - spot.x, at.y - spot.y) > spot.size * 0.4) return false
      match(piece, element)
      return true
    },
    drop(piece, at, element) {
      const nearest = board.shadows
        .map((id) => {
          const spot = centerOf(spots[id]!)
          return { id, distance: Math.hypot(at.x - spot.x, at.y - spot.y) / spot.size }
        })
        .filter((s) => !matched.includes(s.id) && s.distance < 0.85)
        .sort((a, b) => a.distance - b.distance)
      // 两个影子挨着时，只要自己的也够近就算对
      if (nearest.some((s) => s.id === piece.id)) {
        match(piece, element)
        return true
      }
      if (nearest.length > 0) miss(piece, nearest[0].id)
      return false
    },
    tap: (piece) => sayHello(piece.id),
  })

  function sayHello(id: ThingId) {
    if (id in calls) playSound(calls[id as AnimalId])
    speak(things[id].name, id in calls ? 0.8 : 0)
  }

  function match(piece: Piece, element: HTMLElement) {
    flyTo(piece, element, centerOf(spots[piece.id]!))
    piece.state = 'done'
    hint = null
    playSound(pop(matched.length * 2))
    sayHello(piece.id)
    if (complete) finishBoard()
    else waitForChild()
  }

  function miss(piece: Piece, wrong: ThingId) {
    playSound(hum)
    piece.hops++
    shaking = wrong
    later(0.6, () => (shaking = null))
    speak(`${things[piece.id].name}的影子在哪里呀？`, 0.4)
    if (++mistakes >= 2) hint = piece.id
  }

  function finishBoard() {
    clearTimeout(idleTimer)
    drags.cancelAll()
    if (index < round.length - 1) {
      later(1.7, () => {
        playSound(pop(4))
        speak(['真棒！', '找对啦！', '好厉害！', '太好啦！'][index % 4])
      })
      later(3.2, () => startBoard(index + 1))
    } else {
      later(2.2, () => {
        party = true
        playSound(fanfare)
        if (!paused) speak('太棒啦！影子都找到啦！', 1.2)
      })
    }
  }

  function startBoard(at: number) {
    index = at
    pieces = lay(at)
    mistakes = 0
    hint = null
    waitForChild()
  }

  function again() {
    stopSpeaking()
    round = makeRound(++level)
    party = false
    startBoard(0)
  }

  // 键盘操作：选中后按回车，直接飞到影子上
  function onclick(event: MouseEvent, piece: Piece) {
    if (event.detail === 0 && !paused && piece.state === 'ready')
      match(piece, event.currentTarget as HTMLElement)
  }
</script>

<div class="game" style="--n:{pieces.length};--columns:{pieces.length === 4 ? 2 : Math.min(pieces.length, 3)}">
  <div class="row">
    {#each board.shadows as id, i (`${level}-${index}-${id}`)}
      <span
        class={['spot', { filled: matched.includes(id), shake: shaking === id, hint: hint === id }]}
        style="--i:{i}"
        data-shadow={id}
        bind:this={spots[id]}
      >
        <img src={things[id].image} alt="" draggable="false" />
      </span>
    {/each}
  </div>

  <div class="row tray">
    {#each pieces as piece, i (`${level}-${index}-${piece.id}`)}
      <button
        class={['piece', piece.state, { hint: hint === piece.id }]}
        style="--x:{piece.x}px;--y:{piece.y}px;--i:{i}"
        data-piece={piece.id}
        aria-label={things[piece.id].name}
        disabled={piece.state === 'done'}
        onpointerdown={(event) => !paused && drags.down(event, piece)}
        onpointermove={(event) => drags.move(event)}
        onpointerup={(event) => drags.up(event)}
        onpointercancel={(event) => drags.cancel(event.pointerId)}
        onclick={(event) => onclick(event, piece)}
      >
        {#key piece.hops}
          <img class={{ hop: piece.hops > 0 }} src={things[piece.id].image} alt="" draggable="false" />
        {/key}
      </button>
    {/each}
  </div>
</div>

{#if party}
  <Party
    friends={guests.map((id) => things[id])}
    onpoke={(i) => sayHello(guests[i])}
    {onexit}
    onagain={again}
  />
{/if}

<style>
  .game {
    --size: min(27vw, 16vh, 190px);
    --gap: min(4vw, 3vh, 32px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    padding: calc(var(--safe-top) + 80px) calc(var(--safe-right) + 10px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 10px);
    touch-action: none;
  }

  .row {
    display: grid;
    grid-template-columns: repeat(var(--columns), var(--size));
    gap: min(1.4vh, 20px) var(--gap);
  }

  .tray {
    padding: 10px min(4vw, 26px);
    border-radius: 34px;
    background: #fff6e3;
    border: 6px solid #e9bd86;
    box-shadow: 0 7px 0 #c98b56;
  }

  .spot,
  .piece {
    display: block;
    width: var(--size);
    height: var(--size);
    padding: 5%;
  }

  img {
    display: block;
    width: 100%;
    animation: appear 0.4s calc(var(--i) * 0.08s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  /* 影子：同一张图涂黑 */
  .spot img {
    filter: brightness(0);
    opacity: 0.38;
  }

  .spot.filled img {
    filter: none;
    opacity: 1;
    animation: cheer 0.55s 0.22s ease-out;
    transition: opacity 0s 0.22s, filter 0s 0.22s;
  }

  .spot.shake {
    animation: shake 0.5s;
  }

  .piece {
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1);
  }

  .piece img.hop {
    animation: hop 0.45s ease-out;
  }

  .piece.held {
    position: relative;
    z-index: 3;
    transform: translate(var(--x), var(--y)) scale(1.12);
    transition: none;
  }

  .piece.done {
    position: relative;
    z-index: 3;
    opacity: 0;
    pointer-events: none;
    transition:
      transform 0.22s ease-out,
      opacity 0s 0.24s;
  }

  .hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  /* 横屏：影子和图案各排一行 */
  @media (orientation: landscape) {
    .game {
      --size: min(66vw / max(var(--n), 5), 34vh, 210px);
      --gap: min(2vw, 28px);
      padding-top: calc(var(--safe-top) + 12px);
    }

    .row {
      grid-template-columns: repeat(var(--n), var(--size));
    }
  }

  @keyframes appear {
    from {
      transform: scale(0);
    }
  }

  @keyframes cheer {
    40% {
      transform: scale(1.22) rotate(8deg);
    }
    70% {
      transform: scale(0.95) rotate(-4deg);
    }
  }

  @keyframes hop {
    40% {
      transform: translateY(-20%) rotate(-8deg);
    }
  }

  @keyframes shake {
    25%,
    75% {
      transform: translateX(-7%);
    }
    50% {
      transform: translateX(7%);
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.13;
    }
  }
</style>
