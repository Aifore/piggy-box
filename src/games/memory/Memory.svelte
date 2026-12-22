<script lang="ts">
  import { things, type ThingId } from '../../art/things'
  import { playSound, sayHello, speak, stopSpeaking } from '../../lib/audio'
  import { bloop, fanfare, pop, swoosh } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { columns, makeRound } from './deck'

  let { paused, onexit }: GameProps = $props()

  interface Card {
    id: ThingId
    state: 'down' | 'up' | 'matched'
  }

  let level = $state(0)
  let round = $state.raw(makeRound(0))
  let index = $state(0)
  let cards = $state<Card[]>(deal(0))
  /** 全部翻开给孩子看一眼 */
  let revealing = $state(false)
  let hinting = $state(false)
  let party = $state(false)
  let misses = 0

  const open = $derived(cards.filter((c) => c.state === 'up'))
  const complete = $derived(cards.every((c) => c.state === 'matched'))
  const guests = $derived([...new Set(round.flat())].slice(-8))
  const grid = $derived(columns[cards.length])

  function deal(at: number): Card[] {
    return round[at].map((id) => ({ id, state: 'down' }))
  }

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    if (revealing) return
    hinting = true
    if (count < 2)
      speak(open.length === 1 ? `另一个${things[open[0].id].name}在哪里呀？` : '找找两张一样的吧！')
  })

  whileAwake(
    () => paused,
    (first) => {
      if (party || complete) return
      if (first) reveal('看一看，大家都在哪里！', 1.2)
      else reminder.restart()
    },
    () => reminder.stop(),
  )

  function reveal(words: string, delay = 0) {
    revealing = true
    speak(words, delay)
    reminder.stop()
    later(delay + 1.4 + cards.length * 0.2, () => {
      revealing = false
      playSound(swoosh)
      if (!paused) reminder.restart()
    })
  }

  let closing: ReturnType<typeof setTimeout> | undefined
  function closeOpen() {
    clearTimeout(closing)
    for (const card of open) card.state = 'down'
  }

  function flip(card: Card) {
    if (paused || party || revealing) return
    if (card.state !== 'down') {
      sayHello(card.id, things[card.id].name)
      return
    }
    // 两张不一样的还没合上就点下一张：不用等，直接合上
    if (open.length === 2) closeOpen()
    hinting = false
    reminder.restart()
    card.state = 'up'
    playSound(bloop)
    if (open.length < 2) {
      sayHello(card.id, things[card.id].name)
      return
    }
    const [first, second] = open
    if (first.id === second.id) {
      first.state = second.state = 'matched'
      misses = 0
      playSound(pop(cards.filter((c) => c.state === 'matched').length), 0.25)
      later(0.3, () => sayHello(card.id, `两个${things[card.id].name}，一样的！`))
      if (complete) finish()
      return
    }
    speak(things[card.id].name, 0.1)
    closing = later(1.5, () => {
      closeOpen()
      // 连着几次没对上，就再给看一眼
      if (++misses >= 4 && !paused) {
        misses = 0
        reveal('再看一眼吧！')
      }
    })
  }

  function finish() {
    reminder.stop()
    if (index < round.length - 1) later(3, () => start(index + 1))
    else
      later(3, () => {
        party = true
        playSound(fanfare)
        if (!paused) speak('太棒啦！全都找到啦！', 1.2)
      })
  }

  function start(at: number) {
    index = at
    cards = deal(at)
    misses = 0
    hinting = false
    playSound(pop(at * 2))
    if (!paused) reveal('看一看，大家都在哪里！', 0.4)
  }

  function again() {
    stopSpeaking()
    round = makeRound(++level)
    party = false
    start(0)
  }

  /** 提示哪两张：已经翻开一张就提示另一张，否则随便一对 */
  const hinted = $derived.by(() => {
    if (!hinting) return null
    return open.length === 1 ? open[0].id : (cards.find((c) => c.state === 'down')?.id ?? null)
  })
</script>

<div
  class="game"
  style="--pc:{grid.portrait};--pr:{cards.length / grid.portrait};--lc:{grid.landscape};--lr:{cards.length /
    grid.landscape}"
>
  <div class="cards">
    {#each cards as card, i (`${level}-${index}-${i}`)}
      <button
        class={[
          'card',
          { up: revealing || card.state !== 'down', matched: card.state === 'matched', hint: card.state === 'down' && card.id === hinted },
        ]}
        style="--i:{i}"
        data-card={card.id}
        data-state={card.state}
        aria-label={card.state === 'down' ? '一张牌' : things[card.id].name}
        onpointerdown={() => flip(card)}
        onclick={(event) => event.detail === 0 && flip(card)}
      >
        <span class="turn">
          <span class="face back">
            <svg viewBox="0 0 100 100">
              <ellipse cx="50" cy="50" rx="29" ry="21" fill="#ffc3d3" />
              <ellipse cx="41" cy="50" rx="5.500" ry="8" fill="#d1587c" />
              <ellipse cx="59" cy="50" rx="5.500" ry="8" fill="#d1587c" />
            </svg>
          </span>
          <span class="face front"><img src={things[card.id].image} alt="" draggable="false" /></span>
        </span>
      </button>
    {/each}
  </div>
</div>

{#if party}
  <Party
    friends={guests.map((id) => things[id])}
    onpoke={(i) => sayHello(guests[i], things[guests[i]].name)}
    {onexit}
    onagain={again}
  />
{/if}

<style>
  .game {
    --gap: min(2.4vmin, 20px);
    --size: min(
      (100vw - 32px - (var(--pc) - 1) * var(--gap)) / var(--pc),
      (100vh - 108px - var(--pr) * var(--gap)) / var(--pr),
      250px
    );
    --columns: var(--pc);
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding: calc(var(--safe-top) + 84px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 12px);
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(var(--columns), var(--size));
    gap: var(--gap);
  }

  .card {
    width: var(--size);
    height: var(--size);
    perspective: 900px;
    touch-action: none;
    animation: appear 0.4s calc(var(--i) * 0.05s) cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
  }

  .turn {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transition: transform 0.4s;
  }

  .up .turn {
    transform: rotateY(180deg);
  }

  .face {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 18%;
    border: min(1.2vmin, 8px) solid #fff;
    box-shadow: 0 5px 0 #4a344026;
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
  }

  .back {
    background: #ff8fb1;
  }

  .back svg {
    width: 84%;
  }

  .front {
    background: #fff;
    transform: rotateY(180deg);
  }

  .front img {
    width: 80%;
  }

  .matched .front {
    border-color: #ffd84a;
    background: #fffbe6;
  }

  .matched .front img {
    animation: cheer 0.6s 0.35s;
  }

  .hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  @media (orientation: landscape) {
    .game {
      --columns: var(--lc);
      --size: min(
        (100vw - 190px - (var(--lc) - 1) * var(--gap)) / var(--lc),
        (100vh - 36px - var(--lr) * var(--gap)) / var(--lr),
        270px
      );
      padding-top: calc(var(--safe-top) + 12px);
    }
  }

  @keyframes appear {
    from {
      transform: scale(0);
    }
  }

  @keyframes cheer {
    40% {
      transform: scale(1.25) rotate(10deg);
    }
  }

  @keyframes beckon {
    50% {
      transform: scale(1.07) rotate(3deg);
    }
  }
</style>
