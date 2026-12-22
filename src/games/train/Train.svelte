<script lang="ts">
  import { animals } from '../../art/animals'
  import { things } from '../../art/things'
  import { playSound, sayHello, speak, stopSpeaking } from '../../lib/audio'
  import { atRest, centerOf, Drags, type DragItem } from '../../lib/drags'
  import { bloop, chug, fanfare, hum, pop, whistle } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { loadName, makeRound, sameLoad, type Load } from './patterns'

  let { paused, onexit }: GameProps = $props()

  interface Choice extends DragItem {
    load: Load
    /** 每用掉一个就换一个新的，重新冒出来 */
    copy: number
  }

  const paints = ['#ffc53d', '#5cb856', '#5b9be0', '#b06fd8', '#ff8a26', '#f27aa0']

  let level = $state(0)
  let round = $state.raw(makeRound(0))
  let index = $state(0)
  /** 已经装好几节空车厢 */
  let filled = $state(0)
  let choices = $state<Choice[]>(lay(0))
  let leaving = $state(false)
  let shaking = $state(false)
  let hint = $state(false)
  let party = $state(false)
  let mistakes = 0

  const train = $derived(round[index])
  const gap = $derived(train.gaps[filled])
  const answer = $derived(gap === undefined ? undefined : train.wagons[gap])
  const guests = $derived([...new Set(round.flatMap((t) => t.wagons.map((w) => w.thing)))].slice(0, 8))
  const wagons: HTMLElement[] = $state([])

  /** 第几个要填的空车厢，本来就装好的是 -1 */
  const slot = (wagon: number) => train.gaps.indexOf(wagon)

  function lay(at: number): Choice[] {
    return round[at].choices.map((load) => ({ load, copy: 0, ...atRest() }))
  }

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    if (!answer || choices.some((c) => c.state === 'held')) return
    hint = count > 0
    if (count < 3) read()
  })

  whileAwake(
    () => paused,
    (first) => {
      if (party || !answer) return
      speak('空车厢里该装什么呀？', first ? 1.4 : 0.5)
      reminder.restart()
    },
    () => {
      reminder.stop()
      drags.cancelAll()
    },
  )

  /** 从车头念到空车厢，听着听着规律就出来了 */
  function read(delay = 0) {
    speak(`${train.wagons.slice(0, gap).map(loadName).join('，')}，后面是谁呀？`, delay)
  }

  const drags = new Drags<Choice>({
    grab() {
      hint = false
      playSound(bloop)
      reminder.restart()
    },
    drop(choice, at) {
      const spot = centerOf(wagons[gap])
      // 车厢小，周围一大圈都算
      if (Math.hypot(at.x - spot.x, at.y - spot.y) < Math.max(90, spot.size * 1.3)) load(choice)
      return false
    },
    tap: (choice) => load(choice),
  })

  function load(choice: Choice) {
    if (!answer || leaving) return
    if (!sameLoad(choice.load, answer)) {
      playSound(hum)
      choice.hops++
      shaking = true
      later(0.6, () => (shaking = false))
      if (++mistakes >= 2) hint = true
      read(0.4)
      reminder.restart()
      return
    }
    filled++
    mistakes = 0
    hint = false
    choices = choices.map((c) => (c === choice ? { ...c, ...atRest(), copy: c.copy + 1 } : c))
    playSound(pop(filled * 2))
    sayHello(choice.load.thing, loadName(choice.load))
    if (answer) reminder.restart()
    else depart()
  }

  function depart() {
    reminder.stop()
    drags.cancelAll()
    later(1.6, () => {
      playSound(whistle)
      speak('坐好啦，火车出发！', 1.2)
    })
    later(3, () => {
      leaving = true
      playSound(chug)
    })
    if (index < round.length - 1) later(5, () => arrive(index + 1))
    else
      later(5, () => {
        party = true
        playSound(fanfare)
        if (!paused) speak('太棒啦！小火车都装满啦！', 1.2)
      })
  }

  function arrive(at: number) {
    index = at
    filled = 0
    mistakes = 0
    leaving = false
    hint = false
    choices = lay(at)
    playSound(chug)
    if (paused) return
    speak('又来了一列火车，空车厢里该装什么呀？', 1.2)
    reminder.restart()
  }

  function again() {
    stopSpeaking()
    round = makeRound(++level)
    party = false
    arrive(0)
  }
</script>

<div class="game" style="--n:{train.wagons.length}">
  <div class="track">
    {#key `${level}-${index}`}
      <div class={['train', { leaving }]}>
        <svg class="engine" viewBox="0 0 220 200">
          <g class="smoke" fill="#fff"><circle cx="50" cy="20" r="20" /><circle cx="50" cy="20" r="14" /></g>
          <path d="M34 44h34l-6 44H40Z" fill="#5a4a68" />
          <rect x="16" y="82" width="110" height="80" rx="24" fill="#ec4141" />
          <circle cx="26" cy="116" r="10" fill="#fff6b8" />
          <rect x="98" y="30" width="96" height="132" rx="16" fill="#5b9be0" />
          <rect x="86" y="18" width="120" height="22" rx="11" fill="#3f7cc4" />
          <rect x="110" y="50" width="72" height="60" rx="12" fill="#dff3ff" />
          <image href={animals.pig.image} x="113" y="46" width="66" height="66" />
          <path d="M186 146h34" stroke="#5a4a68" stroke-width="10" />
          <path d="M8 162h40l-20-26Z" fill="#5a4a68" />
          <g class="wheel"><circle cx="58" cy="168" r="26" fill="#4a3440" /><path d="M58 148v40M38 168h40" stroke="#ffe9c2" stroke-width="7" /></g>
          <g class="wheel"><circle cx="144" cy="168" r="26" fill="#4a3440" /><path d="M144 148v40M124 168h40" stroke="#ffe9c2" stroke-width="7" /></g>
        </svg>
        {#each train.wagons as wagon, i (i)}
          <div class="wagon" data-wagon={i} bind:this={wagons[i]}>
            {#if slot(i) < filled}
              <img
                class={{ small: wagon.size === '小', fresh: slot(i) >= 0 }}
                src={things[wagon.thing].image}
                alt={loadName(wagon)}
                draggable="false"
              />
            {:else}
              <span class={['empty', { next: slot(i) === filled, shaking: shaking && slot(i) === filled }]}>?</span>
            {/if}
            <svg viewBox="0 0 100 60" aria-hidden="true">
              <path d="M88 34h16" stroke="#5a4a68" stroke-width="6" />
              <path d="M5 4H95L88 42H12Z" fill={paints[i % paints.length]} />
              <rect x="1" y="0" width="98" height="11" rx="5" fill="#fff" opacity=".55" />
              <g class="wheel"><circle cx="28" cy="46" r="13" fill="#4a3440" /><path d="M28 37v18M19 46h18" stroke="#ffe9c2" stroke-width="4" /></g>
              <g class="wheel"><circle cx="72" cy="46" r="13" fill="#4a3440" /><path d="M72 37v18M63 46h18" stroke="#ffe9c2" stroke-width="4" /></g>
            </svg>
          </div>
        {/each}
      </div>
    {/key}
    <div class="rails"></div>
  </div>

  <div class="tray">
    {#each choices as choice, i (`${level}-${index}-${loadName(choice.load)}-${choice.copy}`)}
      <button
        class={['choice', choice.state, { hint: hint && !!answer && sameLoad(choice.load, answer) }]}
        style="--x:{choice.x}px;--y:{choice.y}px;--i:{i}"
        data-choice={loadName(choice.load)}
        aria-label={loadName(choice.load)}
        onpointerdown={(event) => !paused && !!answer && drags.down(event, choice)}
        onpointermove={(event) => drags.move(event)}
        onpointerup={(event) => drags.up(event)}
        onpointercancel={(event) => drags.cancel(event.pointerId)}
        onclick={(event) => event.detail === 0 && !paused && load(choice)}
      >
        {#key choice.hops}
          <img
            class={{ hop: choice.hops > 0, small: choice.load.size === '小' }}
            src={things[choice.load.thing].image}
            alt=""
            draggable="false"
          />
        {/key}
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
    --unit: min((100vw - var(--safe-left) - var(--safe-right) - 12px) / (var(--n) + 1.35), 24vh, 170px);
    --size: min(27vw, 19vh, 190px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-evenly;
    align-items: center;
    padding: calc(var(--safe-top) + 80px) 0 calc(var(--safe-bottom) + 12px);
    touch-action: none;
  }

  .track {
    position: relative;
    width: 100%;
    display: grid;
    justify-content: center;
  }

  .train {
    justify-self: center;
    display: flex;
    align-items: flex-end;
    animation: arrive 1.3s cubic-bezier(0.2, 0.7, 0.3, 1);
  }

  .train.leaving {
    transform: translateX(-115vw);
    transition: transform 1.8s cubic-bezier(0.6, 0, 0.9, 0.6);
  }

  .engine {
    width: calc(var(--unit) * 1.35);
    overflow: visible;
  }

  .wagon {
    width: var(--unit);
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .wagon svg {
    position: relative;
    width: 100%;
    overflow: visible;
  }

  .wagon img,
  .empty {
    width: 84%;
    aspect-ratio: 1;
    margin-bottom: -10%;
    transform-origin: bottom;
  }

  .wagon img.small,
  .choice img.small {
    transform: scale(0.56);
    transform-origin: 50% 88%;
  }

  .wagon img.fresh {
    animation: drop 0.45s cubic-bezier(0.3, 1.6, 0.5, 1);
  }

  .empty {
    display: grid;
    place-items: center;
    padding-bottom: 8%;
    border: 3px dashed #fff;
    border-radius: 24%;
    background: #ffffff73;
    font-size: calc(var(--unit) * 0.5);
    font-weight: 800;
    color: #b8909e;
  }

  .empty.next {
    border-color: #e2683f;
    color: #e2683f;
    animation: beckon 1s ease-in-out infinite;
  }

  .empty.shaking {
    animation: shake 0.5s;
  }

  .rails {
    width: 100vw;
    height: max(10px, 1.6vh);
    margin-top: calc(var(--unit) * -0.02);
    border-top: 5px solid #6d5a66;
    background: repeating-linear-gradient(90deg, #a87048 0 16px, transparent 16px 34px);
  }

  .train:not(.leaving) .wheel {
    animation-duration: 1.3s;
    animation-iteration-count: 1;
  }

  .wheel {
    transform-box: fill-box;
    transform-origin: center;
    animation: roll 0.5s linear infinite reverse;
  }

  .smoke circle {
    transform-box: fill-box;
    transform-origin: center;
    animation: smoke 1.8s ease-out infinite;
  }

  .smoke circle + circle {
    animation-delay: 0.9s;
  }

  .tray {
    display: flex;
    gap: min(4vw, 34px);
    padding: 12px min(4vw, 30px);
    border-radius: 34px;
    background: #fff6e3;
    border: 6px solid #e9bd86;
    box-shadow: 0 7px 0 #c98b56;
  }

  .choice {
    width: var(--size);
    height: var(--size);
    padding: calc(var(--size) * 0.05);
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1);
    animation: appear 0.4s calc(var(--i) * 0.08s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .choice img {
    display: block;
    width: 100%;
  }

  .choice img.hop {
    animation: hop 0.45s ease-out;
  }

  .choice.held {
    position: relative;
    z-index: 3;
    transition: none;
  }

  .choice.hint {
    animation: beckon 0.9s ease-in-out infinite;
  }

  @media (orientation: landscape) {
    .game {
      /* 两边留出“回家”按钮的位置 */
      --unit: min((100vw - 2 * var(--safe-left) - 176px) / (var(--n) + 1.35), 24vh, 170px);
      --size: min(20vw, 27vh, 200px);
      padding-top: calc(var(--safe-top) + 12px);
    }
  }

  @keyframes arrive {
    from {
      transform: translateX(110vw);
    }
  }

  @keyframes roll {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes smoke {
    from {
      transform: scale(0.4);
      opacity: 0.9;
    }
    to {
      transform: translate(46px, -30px) scale(1.5);
      opacity: 0;
    }
  }

  @keyframes drop {
    from {
      transform: translateY(-70%) scale(1.2);
    }
  }

  @keyframes appear {
    from {
      scale: 0;
    }
  }

  @keyframes hop {
    40% {
      translate: 0 -16%;
    }
  }

  @keyframes shake {
    25%,
    75% {
      transform: translateX(-9%);
    }
    50% {
      transform: translateX(9%);
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.1;
    }
  }
</style>
