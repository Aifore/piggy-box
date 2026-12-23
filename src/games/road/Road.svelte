<script lang="ts">
  import { untrack } from 'svelte'
  import { animals } from '../../art/animals'
  import { paintIds, toyImage } from '../../art/toys'
  import { playSound, sayHello, speak } from '../../lib/audio'
  import { calls, ding, fanfare, honk, hum, pop, twinkle } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { looks, makeRound, places, type Side } from './places'

  let { paused, level, ...ending }: GameProps = $props()

  /**
   * wait：车在开，等一等
   * press：按一下按钮，灯才会变
   * look：没有灯的路口，看左边、看右边
   * go：可以走了。不会再变红，慢慢来
   */
  type Step = 'wait' | 'press' | 'look' | 'go' | 'walk' | 'there'

  interface Car {
    id: number
    /** 0 往左开，1 往右开 */
    lane: 0 | 1
    image: string
    mode: 'pass' | 'stop' | 'leave'
  }

  /** 车流开多久，最后一辆车开过去要多久 */
  const FLOW = 3
  const PASS = 2.4
  const cars_ = paintIds.map((paint) => toyImage('car', paint))

  const round = untrack(() => makeRound(level))
  let index = $state(0)
  let step = $state<Step>('wait')
  let cars = $state<Car[]>([])
  /** 已经看过几次 */
  let looked = $state(0)
  /** 头往哪边转 */
  let facing = $state<'left' | 'right' | null>(null)
  let refusing = $state(false)
  let hint = $state(false)
  let party = $state(false)
  let nextId = 0

  const trip = $derived(round[index])
  const animal = $derived(animals[trip.animal])
  const place = $derived(places[trip.place])
  const order = $derived(looks(trip.kind))
  /** 有红绿灯的路口 */
  const lights = $derived(order.length === 0)
  /** 下一次该看哪边 */
  const side = $derived<Side | undefined>(order[looked])
  /** 看过了，而且不用再看 */
  const seen = (at: Side) => looked > 0 && at !== side
  const asks = ['过马路前，先看看左边！', '再看看右边！', '最后再看一次左边！']

  const later = createTimers()
  const reminder = createReminder(
    later,
    (count) => {
      hint = true
      if (count < 3) say()
    },
    7,
  )

  function say(delay = 0) {
    if (paused) return
    if (step === 'look') {
      if (side) speak(asks[looked], delay)
    }
    else if (step === 'press') speak('按一下灯杆上的按钮，绿灯才会亮哦！', delay)
    else if (step === 'go')
      speak(lights ? `绿灯亮啦！点一点${animal.name}，过马路吧！` : `没有车啦！点一点${animal.name}，过马路吧！`, delay)
  }

  let running = false
  whileAwake(
    () => paused,
    (first) => {
      if (party) return
      if (!running) {
        running = true
        begin(first ? 1.3 : 0.5)
      } else if (step === 'look' || step === 'press' || step === 'go') {
        say(0.5)
        reminder.restart()
      }
    },
    () => reminder.stop(),
  )

  function launch(lane: 0 | 1, mode: Car['mode']) {
    cars.push({ id: nextId, lane, mode, image: cars_[nextId % cars_.length] })
    nextId++
  }

  function begin(delay: number) {
    step = 'wait'
    looked = 0
    facing = null
    hint = false
    speak(
      lights
        ? `${animal.name}要去${place.name}。红灯停，我们等一等！`
        : `${animal.name}要去${place.name}。这里没有红绿灯，要小心哦！`,
      delay,
    )
    for (let at = 0, lane: 0 | 1 = 0; at <= FLOW; at += 1, lane = lane ? 0 : 1) later(at, () => launch(lane, 'pass'))
    if (trip.kind === 'light') halt(FLOW + PASS - 0.6)
    else if (trip.kind === 'button') later(2.6 + delay, () => ready('press'))
    else later(FLOW + PASS, () => ready('look'))
  }

  /** 车都停在斑马线外面，绿灯才亮 */
  function halt(delay: number) {
    later(delay, () => {
      launch(0, 'stop')
      launch(1, 'stop')
    })
    later(delay + 1.8, () => ready('go'))
  }

  function press() {
    if (paused || step !== 'press') return
    step = 'wait'
    hint = false
    reminder.stop()
    playSound(pop(4))
    speak('按好啦，等绿灯亮！')
    halt(PASS)
  }

  function ready(next: 'press' | 'look' | 'go') {
    step = next
    hint = false
    if (next === 'go') playSound(ding)
    say(0.4)
    if (!paused) reminder.restart()
  }

  function look(at: Side) {
    // 看完最后一边，等着绿灯的那一小会儿
    if (paused || step !== 'look' || !side) return
    if (at !== side) {
      playSound(hum)
      hint = true
      say(0.3)
      reminder.restart()
      return
    }
    looked++
    const turn = looked
    facing = at
    hint = false
    playSound(pop(turn * 2))
    reminder.restart()
    speak(turn === 1 ? '左边没有车！' : turn === 2 ? '右边也没有车！' : '左边还是没有车！')
    if (turn < order.length) {
      later(1.6, () => step === 'look' && looked === turn && say())
      return
    }
    later(1.5, () => {
      facing = null
      ready('go')
    })
  }

  function walk() {
    if (paused || party) return
    if (step === 'wait' || step === 'press' || step === 'look') {
      refusing = true
      later(0.6, () => (refusing = false))
      if (step !== 'wait') {
        playSound(hum)
        hint = true
        say(0.3)
      } else {
        playSound(honk)
        speak(lights ? '红灯停，绿灯行，再等一等！' : '有车开过来，再等一等！', 0.4)
      }
      return
    }
    if (step !== 'go') return
    step = 'walk'
    hint = false
    reminder.stop()
    speak('走斑马线，一、二、一！')
    for (let i = 0; i < 6; i++) later(0.1 + i * 0.4, () => playSound(twinkle(i / 7)))
    later(2.7, arrive)
  }

  function arrive() {
    step = 'there'
    for (const car of cars) car.mode = 'leave'
    playSound(calls[trip.animal])
    speak(`安全到${place.name}啦！`, 0.9)
    if (index < round.length - 1)
      later(3.6, () => {
        index++
        cars = []
        begin(0.4)
      })
    else
      later(3.6, () => {
        party = true
        cars = []
        playSound(fanfare)
        if (!paused) speak('太棒啦！你会过马路啦！真的过马路，要牵好大人的手哦！', 1.2)
      })
  }
</script>

<div class="game" data-step={step} data-kind={trip.kind}>
  {#key index}
    <img class="place" src={place.image} alt={place.name} draggable="false" />
  {/key}

  <div class="street">
    <div class="zebra"></div>
    {#each cars as car (car.id)}
      <div class={['lane', { back: car.lane === 0 }]}>
        <img
          class={['car', car.mode]}
          src={car.image}
          alt=""
          draggable="false"
          onanimationend={() => car.mode !== 'stop' && (cars = cars.filter((c) => c.id !== car.id))}
        />
      </div>
    {/each}
  </div>

  {#if lights}
    <svg class="light" viewBox="0 0 120 260" aria-hidden="true">
      <rect x="52" y="170" width="16" height="90" fill="#6d7686" />
      <rect x="14" y="4" width="92" height="172" rx="30" fill="#3f4756" />
      <g class={{ off: step === 'go' || step === 'walk' || step === 'there' }}>
        <circle cx="60" cy="50" r="36" fill="#ff4d4d" />
        <g fill="#fff"><circle cx="60" cy="33" r="7" /><path d="M50 43h20v19h-5v14H55V62h-5Z" /></g>
      </g>
      <g class={{ off: step === 'wait' || step === 'press' }}>
        <circle cx="60" cy="130" r="36" fill="#42cf68" />
        <g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle cx="62" cy="112" r="4" fill="#fff" /><path d="M61 122v14l-10 15M61 136l12 14M47 134l14-10 12 9" /></g>
      </g>
    </svg>
  {/if}

  {#if trip.kind === 'button'}
    <button
      class={['press', { on: step === 'press' }]}
      aria-label="过街按钮"
      onpointerdown={press}
      onclick={(event) => event.detail === 0 && press()}
    >
      <svg viewBox="0 0 100 100">
        <rect x="6" y="6" width="88" height="88" rx="22" fill="#ffd033" stroke="#fff" stroke-width="6" />
        <circle cx="50" cy="50" r="29" fill="#a83232" /><circle class="cap" cx="50" cy="45" r="27" fill="#ff5a4d" />
      </svg>
    </button>
  {/if}

  {#key index}
    <button
      class={['walker', step, facing && `turn-${facing}`, { refusing, hint: hint && step === 'go', ready: step === 'go' }]}
      aria-label="{animal.name}过马路"
      onpointerdown={walk}
      onclick={(event) => event.detail === 0 && walk()}
    >
      <span class="bob"><img src={animal.image} alt="" draggable="false" /></span>
    </button>
  {/key}

  {#if step === 'look'}
    {#each ['left', 'right'] as const as at (at)}
      <button
        class={['arrow', `to-${at}`, { seen: seen(at), next: at === side }]}
        aria-label={at === 'left' ? '看左边' : '看右边'}
        onclick={() => look(at)}
      >
        <svg viewBox="0 0 120 100">
          <path d={at === 'left' ? 'M44 8 6 50 44 92V68H114V32H44Z' : 'M76 8 114 50 76 92V68H6V32H76Z'} />
          {#if seen(at)}
            <path class="tick" d="M44 50 56 62 80 38" />
          {:else}
            <g fill="#fff"><circle cx="50" cy="50" r="13" /><circle cx="80" cy="50" r="13" /></g>
            <g fill="#3b2b33"><circle cx={at === 'left' ? 45 : 55} cy="50" r="6" /><circle cx={at === 'left' ? 75 : 85} cy="50" r="6" /></g>
          {/if}
        </svg>
      </button>
    {/each}
  {/if}
</div>

{#if party}
  <Party
    friends={round.map((t) => animals[t.animal])}
    onpoke={(i) => sayHello(round[i].animal, animals[round[i].animal].name)}
    {level}
    {...ending}
  />
{/if}

<style>
  .game {
    --walker: min(19vh, 27vw, 180px);
    --car: min(34vw, 19vh, 250px);
    --zebra: min(38vw, 300px);
    --arrow: min(27vw, 21vh, 190px);
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: linear-gradient(#a9dc8f 0 33%, #dfe3ea 33% 36%, #6d7686 36% 68%, #dfe3ea 68% 71%, #a9dc8f 71%);
    touch-action: none;
  }

  .place {
    position: absolute;
    left: 50%;
    bottom: 66%;
    height: min(27vh, 60vw);
    translate: -50% 0;
    animation: appear 0.5s cubic-bezier(0.3, 1.4, 0.5, 1);
  }

  .street {
    position: absolute;
    inset: 36% 0 32%;
    /* 中间的虚线 */
    background: linear-gradient(90deg, #fff 60%, transparent 60%) 0 50% / 56px 6px repeat-x;
  }

  .zebra {
    position: absolute;
    inset: 0;
    width: var(--zebra);
    margin: auto;
    background: repeating-linear-gradient(90deg, #fff 0 9%, #6d7686 9% 18.2%);
  }

  .lane {
    position: absolute;
    inset: 50% 0 0;
    display: flex;
    align-items: center;
    pointer-events: none;
  }

  /* 对面的车往左开，整条车道镜像过来 */
  .lane.back {
    inset: 0 0 50%;
    transform: scaleX(-1);
  }

  .car {
    --stop: calc(50vw - var(--zebra) / 2 - var(--car) - 6px);
    width: var(--car);
    flex: none;
    margin-top: calc(var(--car) * -0.1);
  }

  .car.pass {
    animation: pass 2.4s linear forwards;
  }

  .car.stop {
    animation: stop 1.5s cubic-bezier(0.2, 0.7, 0.4, 1) forwards;
  }

  .car.leave {
    animation: leave 1.6s cubic-bezier(0.6, 0, 0.9, 0.7) forwards;
  }

  .light {
    position: absolute;
    left: calc(50% + max(var(--walker) * 0.62, var(--zebra) / 2) + 2vw);
    bottom: 5%;
    height: min(33vh, 60vw);
  }

  .light .off {
    opacity: 0.18;
  }

  .light g {
    transition: opacity 0.3s;
  }

  /* 挂在灯杆旁边，手指够得着的大按钮 */
  .press {
    position: absolute;
    right: calc(50% + max(var(--walker) * 0.62, var(--zebra) / 2) + 1vw);
    bottom: 7%;
    width: min(25vw, 19vh, 170px);
    touch-action: none;
  }

  .press svg {
    display: block;
    width: 100%;
  }

  .press .cap {
    transition: transform 0.1s;
  }

  .press:not(.on) .cap {
    transform: translateY(5px);
    fill: #d14438;
  }

  .press.on {
    animation: beckon 0.9s ease-in-out infinite;
  }

  .walker {
    position: absolute;
    left: 50%;
    top: 84.5%;
    width: var(--walker);
    height: var(--walker);
    translate: -50% -50%;
    touch-action: none;
    transition: top 2.6s linear;
  }

  .walker.walk,
  .walker.there {
    /* 站到马路外面 */
    top: calc(35% - var(--walker) / 2);
  }

  .bob,
  .walker img {
    display: block;
    width: 100%;
  }

  .walker img {
    transition: transform 0.25s;
  }

  .walker.turn-left img {
    transform: translateX(-9%) rotate(-13deg);
  }

  .walker.turn-right img {
    transform: translateX(9%) rotate(13deg);
  }

  .walk .bob {
    animation: bob 0.4s ease-in-out infinite;
  }

  .there .bob {
    animation: jump 0.5s ease-in-out 4;
  }

  .refusing .bob {
    animation: shake 0.6s;
  }

  .ready .bob {
    animation: beckon 1s ease-in-out infinite;
  }

  .hint {
    filter: drop-shadow(0 0 14px #ffe14d);
  }

  .arrow {
    position: absolute;
    top: 84.5%;
    width: var(--arrow);
    translate: -50% -50%;
    animation: appear 0.4s cubic-bezier(0.3, 1.5, 0.5, 1);
  }

  .arrow.to-left {
    left: calc(50% - var(--walker) * 0.5 - var(--arrow) * 0.58);
  }

  .arrow.to-right {
    left: calc(50% + var(--walker) * 0.5 + var(--arrow) * 0.58);
  }

  .arrow svg {
    display: block;
    width: 100%;
  }

  .arrow path {
    fill: #ffb347;
    stroke: #fff;
    stroke-width: 6;
    stroke-linejoin: round;
  }

  .arrow.seen path:first-child {
    fill: #5cb856;
  }

  .arrow .tick {
    fill: none;
    stroke-width: 11;
    stroke-linecap: round;
  }

  .arrow:not(.next, .seen) {
    opacity: 0.45;
  }

  .arrow.next svg {
    animation: beckon 0.9s ease-in-out infinite;
  }

  @media (orientation: landscape) {
    .game {
      --walker: min(26vh, 200px);
      --arrow: min(26vh, 190px);
      --car: min(22vw, 22vh, 260px);
      --zebra: min(26vw, 320px);
    }

    .place {
      height: 30vh;
    }
  }

  @keyframes pass {
    from {
      transform: translateX(calc(-1 * var(--car)));
    }
    to {
      transform: translateX(calc(100vw + 10px));
    }
  }

  @keyframes stop {
    from {
      transform: translateX(calc(-1 * var(--car)));
    }
    to {
      transform: translateX(var(--stop));
    }
  }

  @keyframes leave {
    from {
      transform: translateX(var(--stop));
    }
    to {
      transform: translateX(calc(100vw + 10px));
    }
  }

  @keyframes appear {
    from {
      scale: 0;
    }
  }

  @keyframes bob {
    50% {
      transform: translateY(-9%) rotate(5deg);
    }
  }

  @keyframes jump {
    50% {
      transform: translateY(-22%);
    }
  }

  @keyframes shake {
    20%,
    60% {
      transform: translateX(-7%) rotate(-5deg);
    }
    40%,
    80% {
      transform: translateX(7%) rotate(5deg);
    }
  }

  @keyframes beckon {
    50% {
      transform: scale(1.12);
    }
  }
</style>
