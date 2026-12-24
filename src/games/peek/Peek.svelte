<script lang="ts">
  import { untrack } from 'svelte'
  import { flip } from 'svelte/animate'
  import { animals, type AnimalId } from '../../art/animals'
  import { hideouts, type HideoutId } from '../../art/hideouts'
  import { playSound, sayHello } from '../../lib/audio'
  import { patience } from '../../lib/levels.svelte'
  import { bloop, calls, fanfare, pop, swoosh } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { makeRound, moves, swap, type Place } from './places'

  let { paused, level, ...ending }: GameProps = $props()

  const round = untrack(() => makeRound(level))
  let index = $state(0)
  let found = $state<AnimalId[]>([])
  /** 从左到右的地方，换位置时会变 */
  let places = $state.raw<Place[]>(round[0])
  /** 正从哪里后面探头 */
  let peeking = $state<HideoutId | null>(null)
  /** 开头几题先露个脸再躲起来，越往后越少 */
  let showing = $state(false)
  /** 每个地方被翻了几次，用来重放晃动 */
  let pokes = $state<Partial<Record<HideoutId, number>>>({})
  /** 正在给孩子看、换位置，这时候先不能翻 */
  let mixing = $state(false)
  /** 这一题已经换好位置了 */
  let mixed = false
  let party = $state(false)
  let misses = 0

  const { swaps, seconds } = untrack(() => moves[level])
  const hiding = $derived(places.map((p) => p.animal).filter((a) => a !== null))
  const complete = $derived(found.length === hiding.length)
  const guests = $derived([
    ...new Set(round.flatMap((r) => r.map((p) => p.animal)).filter((a) => a !== null)),
  ])

  const later = createTimers()
  const reminder = createReminder(later, () => peek(2), untrack(() => patience(level)))

  whileAwake(
    () => paused,
    (first) => !party && !complete && begin(first ? 0.8 : 0.5),
    () => reminder.stop(),
  )

  /** 看清楚谁躲在哪，躲好以后换几次位置 */
  function mix(delay: number) {
    if (mixing) return
    mixing = true
    showing = true
    const hidden = delay + 1.4 + hiding.length * 0.5
    later(hidden, () => {
      showing = false
      playSound(swoosh)
    })
    for (let i = 0; i < swaps; i++)
      later(hidden + 0.7 + i * (seconds + 0.15), () => {
        places = swap(places)
        playSound(bloop)
      })
    later(hidden + 0.7 + swaps * (seconds + 0.15), () => {
      mixing = false
      mixed = true
      playSound(pop(5))
      if (!paused) reminder.restart()
    })
  }

  function begin(delay: number) {
    if (swaps > 0 && !mixed) return mix(delay)
    reminder.restart()
    if (swaps === 0 && index < (level < 3 ? 2 : level < 5 ? 1 : 0) && found.length === 0) {
      showing = true
      later(delay + 1.2, () => {
        showing = false
        playSound(swoosh)
      })
    }
  }

  // 藏着的动物会忍不住探一下头。换过位置的要靠记，少探几次
  $effect(() => {
    if (paused || party) return
    const timer = setInterval(() => !showing && !mixing && peek(swaps ? 0.6 : 0.9), swaps ? 9000 : 3200)
    return () => clearInterval(timer)
  })

  function peek(seconds: number) {
    const left = places.flatMap((p) => (p.animal && !found.includes(p.animal) ? [p.hideout] : []))
    if (left.length === 0 || paused || mixing) return
    const next = left[Math.floor(Math.random() * left.length)]
    peeking = next
    later(seconds, () => {
      if (peeking === next) peeking = null
    })
  }

  function look({ hideout, animal }: Place) {
    if (paused || party || mixing) return
    if (animal && found.includes(animal)) {
      sayHello(animal)
      return
    }
    if (complete) return
    showing = false
    pokes[hideout] = (pokes[hideout] ?? 0) + 1
    reminder.restart()
    if (!animal) {
      playSound(bloop)
      // 多翻错几次就让它多露一会儿
      if (++misses >= 3) peek(2.5)
      return
    }
    found.push(animal)
    playSound(pop(found.length * 2))
    playSound(calls[animal], 0.1)
    if (!complete) return
    reminder.stop()
    if (index < round.length - 1) later(2, () => start(index + 1))
    else
      later(2, () => {
        party = true
        playSound(fanfare)
      })
  }

  function start(at: number) {
    index = at
    places = round[at]
    mixed = false
    found = []
    pokes = {}
    peeking = null
    misses = 0
    playSound(pop(at))
    if (!paused) begin(0.4)
  }
</script>

<div class="game">
  <div class="wanted" aria-hidden="true">
    {#each hiding as id (`${index}-${id}`)}
      <img class={{ found: found.includes(id) }} src={animals[id].image} alt="" />
    {/each}
  </div>

  <div class={['places', { many: places.length > 4, crowd: places.length > 6 }]}>
    {#each places as place, i (`${index}-${place.hideout}`)}
      <button
        class="place"
        style="--i:{i}"
        animate:flip={{ duration: seconds * 1000 }}
        data-animal={place.animal ?? ''}
        aria-label={hideouts[place.hideout].name}
        onpointerdown={() => look(place)}
        onclick={(event) => event.detail === 0 && look(place)}
      >
        {#if place.animal}
          <img
            class={[
              'animal',
              { peek: peeking === place.hideout, out: showing || found.includes(place.animal), found: found.includes(place.animal) },
            ]}
            src={animals[place.animal].image}
            alt=""
            draggable="false"
          />
        {/if}
        {#key pokes[place.hideout]}
          <img
            class={['hideout', { rustle: (pokes[place.hideout] ?? 0) > 0 }]}
            src={hideouts[place.hideout].image}
            alt=""
            draggable="false"
          />
          {#if pokes[place.hideout] && !place.animal}
            <!-- 没找到，飞出来一只蝴蝶 -->
            <svg class="butterfly" viewBox="0 0 60 50">
              <g fill="#b79bff"><ellipse cx="18" cy="17" rx="16" ry="14" /><ellipse cx="42" cy="17" rx="16" ry="14" /></g>
              <g fill="#ff9fbd"><ellipse cx="21" cy="37" rx="11" ry="10" /><ellipse cx="39" cy="37" rx="11" ry="10" /></g>
              <rect x="27" y="8" width="6" height="36" rx="3" fill="#4a3440" />
            </svg>
          {/if}
        {/key}
      </button>
    {/each}
  </div>
</div>

{#if party}
  <Party
    friends={guests.map((id) => animals[id])}
    onpoke={(i) => sayHello(guests[i])}
    {level}
    {...ending}
  />
{/if}

<style>
  .game {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 12px);
  }

  .wanted {
    display: flex;
    gap: 14px;
    height: 64px;
    padding: 6px 18px;
    border-radius: 32px;
    background: #ffffffb3;
  }

  /* 竖屏图多的时候往右让开回家按钮 */
  @media (orientation: portrait) {
    .wanted:has(:nth-child(3)) {
      gap: 8px;
      margin-left: 72px;
    }
  }

  .wanted img {
    height: 100%;
    opacity: 0.4;
    transition: opacity 0.2s;
  }

  .wanted img.found {
    opacity: 1;
    animation: cheer 0.6s;
  }

  .places {
    --size: min(42vw, 25vh, 270px);
    flex: 1;
    width: calc(var(--size) * 2 + 9vw);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-evenly;
    align-content: space-evenly;
    /* 给探出头的动物留点地方 */
    padding-top: 3vh;
  }

  .places.many {
    --size: min(41vw, 24vh, 270px);
  }

  .places.crowd {
    --size: min(29vw, 21vh, 240px);
    width: calc(var(--size) * 3 + 5vw);
  }

  .place {
    position: relative;
    width: var(--size);
    height: var(--size);
    animation: appear 0.45s calc(var(--i) * 0.07s) cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
    touch-action: none;
  }

  .animal {
    position: absolute;
    left: 22%;
    top: 40%;
    width: 56%;
    transition: transform 0.3s cubic-bezier(0.3, 1.4, 0.5, 1);
  }

  .animal.peek {
    transform: translateY(-46%) rotate(-5deg);
  }

  .animal.out {
    transform: translateY(-78%);
  }

  .animal.found {
    animation: dance 0.6s 0.3s ease-in-out infinite alternate;
  }

  .hideout {
    position: absolute;
    inset: 0;
    width: 100%;
    transform-origin: 50% 95%;
  }

  .hideout.rustle {
    animation: rustle 0.5s;
  }

  .butterfly {
    position: absolute;
    left: 36%;
    top: 24%;
    width: 28%;
    pointer-events: none;
    animation: flutter 1.6s ease-out forwards;
  }

  @media (orientation: landscape) {
    .places {
      --size: min(21vw, 62vh, 330px);
      width: 100%;
      padding-top: 6vh;
    }

    .places.crowd,
    .places.many {
      --size: min(24vw, 35vh, 300px);
      width: calc(var(--size) * 3 + 14vw);
      padding-top: 2vh;
    }

    .places.crowd {
      --size: min(16vw, 35vh, 260px);
      width: calc(var(--size) * 5 + 8vw);
    }
  }

  @keyframes appear {
    from {
      transform: scale(0);
    }
  }

  @keyframes cheer {
    40% {
      transform: scale(1.35) rotate(10deg);
    }
  }

  @keyframes dance {
    from {
      transform: translateY(-72%) rotate(-7deg);
    }
    to {
      transform: translateY(-84%) rotate(7deg);
    }
  }

  @keyframes rustle {
    25%,
    75% {
      transform: skewX(-7deg);
    }
    50% {
      transform: skewX(7deg) scale(1.04, 0.95);
    }
  }

  @keyframes flutter {
    25% {
      transform: translate(40%, -70%) scaleX(0.4);
    }
    50% {
      transform: translate(-20%, -150%) scaleX(1);
    }
    75% {
      transform: translate(50%, -230%) scaleX(0.4);
      opacity: 1;
    }
    to {
      transform: translate(10%, -320%);
      opacity: 0;
    }
  }
</style>
