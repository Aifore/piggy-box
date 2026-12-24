<script lang="ts">
  import { untrack } from 'svelte'
  import { playSound } from '../../lib/audio'
  import { settings } from '../../lib/settings.svelte'
  import { patience } from '../../lib/levels.svelte'
  import { fanfare, hum, pop, swoosh } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { makeRound, voiceArt, voiceOf, type VoiceId } from './quiz'

  let { paused, level, ...ending }: GameProps = $props()

  const round = untrack(() => makeRound(level))
  let index = $state(0)
  let found = $state(false)
  /** 门缝里露出影子 */
  let peeking = $state(false)
  /** 正在出声，门会跟着抖 */
  let calling = $state(false)
  /** 选错的那张卡，晃一晃 */
  let shaking = $state<VoiceId | null>(null)
  let party = $state(false)
  let mistakes = 0

  const question = $derived(round[index])
  /** 连着叫几个时，已经按顺序找对了几个 */
  let heard = $state(0)
  /** 现在要找的是哪个；都找到了就停在最后一个 */
  const wanted = $derived(question.answers[Math.min(heard, question.answers.length - 1)])
  const answer = $derived(voiceArt[wanted])
  const guests = $derived([...new Set(round.flatMap((q) => q.answers))].slice(0, 8))
  /** 关掉音效时听不见，就直接看影子猜 */
  const shadow = $derived(peeking || !settings.sound)

  const later = createTimers()
  const reminder = createReminder(
    later,
    (count) => {
      if (count > 0) peeking = true
      call()
    },
    untrack(() => patience(level)) + 1,
  )

  /** 连着叫时隔几秒 */
  const GAP = 1.5
  /** 门后面的从头到尾各叫一声 */
  const sing = () => question.answers.forEach((id, i) => playSound(voiceOf(id), i * GAP))

  let callTimer: ReturnType<typeof setTimeout> | undefined
  function call(delay = 0) {
    clearTimeout(callTimer)
    callTimer = later(delay, () => {
      if (paused || found) return
      sing()
      calling = true
      callTimer = later(GAP * question.answers.length, () => (calling = false))
    })
  }

  whileAwake(
    () => paused,
    (first) => !party && !found && begin(first ? 0.8 : 0.5),
    () => {
      reminder.stop()
      clearTimeout(callTimer)
      calling = false
    },
  )

  function begin(delay: number) {
    call(delay)
    reminder.restart()
  }

  /** 再听一遍 */
  function knock() {
    if (paused || party) return
    if (found) {
      sing()
      return
    }
    call()
    reminder.restart()
  }

  function choose(id: VoiceId) {
    if (paused || found || party) return
    // 已经找到的不用再点
    if (question.answers.indexOf(id) >= 0 && question.answers.indexOf(id) < heard) return
    clearTimeout(callTimer)
    calling = false
    if (id !== wanted) {
      // 让孩子听听两种声音有什么不一样
      playSound(hum)
      shaking = id
      later(0.6, () => (shaking = null))
      later(0.7, () => shaking === null && !found && playSound(voiceOf(id)))
      call(2.6)
      if (++mistakes >= 2) peeking = true
      reminder.restart()
      return
    }
    heard++
    mistakes = 0
    if (heard < question.answers.length) {
      peeking = false
      playSound(pop(heard * 2))
      reminder.restart()
      return
    }
    found = true
    reminder.stop()
    playSound(swoosh)
    playSound(voiceOf(id), 0.4)
    if (index < round.length - 1) later(2.8, () => start(index + 1))
    else
      later(2.8, () => {
        party = true
        playSound(fanfare)
      })
  }

  /** 屋顶上第几个圆的位置 */
  const seat = (i: number) => 200 + (i - (question.answers.length - 1) / 2) * 62

  function start(at: number) {
    index = at
    found = false
    heard = 0
    peeking = false
    mistakes = 0
    playSound(pop(at))
    if (!paused) begin(0.5)
  }
</script>

<div class={['game', { many: question.choices.length > 4, crowd: question.choices.length > 6 }]}>
  {#key index}
    <button
      class={['barn', { found, calling, shadow }]}
      aria-label="再听一遍"
      data-answer={wanted}
      onpointerdown={knock}
      onclick={(event) => event.detail === 0 && knock()}
    >
      <svg viewBox="0 0 400 360">
        <ellipse cx="200" cy="346" rx="190" ry="13" fill="#4a344022" />
        <path d="M50 150 200 34 350 150V344H50Z" fill="#e2683f" />
        <path d="M66 176H334M66 216H334M66 256H334M66 296H334" stroke="#cf5830" stroke-width="5" />
        <path d="M24 164 200 26 376 164" fill="none" stroke="#fff3e0" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" />
        <rect x="96" y="138" width="208" height="206" rx="8" fill="#5a3a48" />
        {#if question.answers.length > 1}
          <!-- 屋顶上几个圆，找对一个亮一个 -->
          {#each question.answers as id, i (id)}
            <circle cx={seat(i)} cy="100" r="28" fill={i < heard ? '#fff3b8' : '#ffffffb3'} />
            {#if i < heard}
              <image class="heard" href={voiceArt[id].image} x={seat(i) - 22} y="78" width="44" height="44" />
            {:else}
              <text x={seat(i)} y="112" text-anchor="middle" font-size="34" font-weight="800" fill="#e2683f">{i + 1}</text>
            {/if}
          {/each}
        {/if}
        <image class="who" href={answer.image} x="110" y="152" width="180" height="180" />
        <g class="door left"><rect x="92" y="134" width="108" height="212" rx="7" fill="#c98b56" /><path d="M100 146 192 334M192 146 100 334" stroke="#a8693d" stroke-width="11" /><rect x="92" y="134" width="108" height="212" rx="7" fill="none" stroke="#a8693d" stroke-width="11" /></g>
        <g class="door right"><rect x="200" y="134" width="108" height="212" rx="7" fill="#c98b56" /><path d="M208 146 300 334M300 146 208 334" stroke="#a8693d" stroke-width="11" /><rect x="200" y="134" width="108" height="212" rx="7" fill="none" stroke="#a8693d" stroke-width="11" /></g>
        {#if !found}
          <g class="ear">
            <circle cx="200" cy="240" r="46" fill="#fff" />
            <path d="M176 230h14l22-18v56l-22-18h-14Z" fill="#e2683f" />
            <path d="M222 226q12 14 0 28M232 216q22 24 0 48" fill="none" stroke="#e2683f" stroke-width="7" stroke-linecap="round" />
          </g>
        {/if}
        {#if calling}
          <g class="waves" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round">
            <path d="M30 210q-26 30 0 60M370 210q26 30 0 60" /><path d="M6 190q-42 50 0 100M394 190q42 50 0 100" />
          </g>
        {/if}
      </svg>
    </button>

    <div class="cards">
      {#each question.choices as id, i (id)}
        <button
          class={['card', { shaking: shaking === id, right: question.answers.slice(0, heard).includes(id), faded: found && !question.answers.includes(id) }]}
          style="--i:{i}"
          data-choice={id}
          aria-label={voiceArt[id].name}
          onclick={() => choose(id)}
        >
          <img src={voiceArt[id].image} alt="" draggable="false" />
        </button>
      {/each}
    </div>
  {/key}
</div>

{#if party}
  <Party
    friends={guests.map((id) => voiceArt[id])}
    onpoke={(i) => playSound(voiceOf(guests[i]))}
    {level}
    {...ending}
  />
{/if}

<style>
  .game {
    --card: min(38vw, 19vh, 220px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    gap: 10px;
    padding: calc(var(--safe-top) + 70px) calc(var(--safe-right) + 10px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 10px);
    touch-action: manipulation;
  }

  .barn {
    width: min(86vw, 42vh, 560px);
    animation: appear 0.45s cubic-bezier(0.3, 1.4, 0.5, 1);
  }

  .barn svg {
    display: block;
    width: 100%;
    overflow: visible;
  }

  /* 保留原来的 appear，停下时才不会重新冒一次；卡片也一样 */
  .barn.calling {
    animation:
      appear 0.45s cubic-bezier(0.3, 1.4, 0.5, 1),
      rattle 0.22s linear infinite;
  }

  .door {
    transition: transform 0.6s ease-in-out;
  }

  .left {
    transform-origin: 92px 240px;
  }

  .right {
    transform-origin: 308px 240px;
  }

  .shadow .left {
    transform: scaleX(0.62);
  }

  .shadow .right {
    transform: scaleX(0.62);
  }

  .found .left,
  .found .right {
    transform: scaleX(0.12);
  }

  .who {
    filter: brightness(0);
    transform-origin: 200px 330px;
  }

  .shadow .who {
    filter: brightness(0) invert(0.75);
  }

  .found .who {
    filter: none;
    animation: jump 0.6s 0.4s ease-in-out 3;
  }

  .shadow .ear {
    transform: translateY(-150px) scale(0.6);
  }

  .ear {
    transform-origin: 200px 240px;
    transition: transform 0.4s;
  }

  .waves {
    animation: wave 0.5s ease-out infinite;
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(2, var(--card));
    justify-content: center;
    gap: min(2.4vh, 26px) min(5vw, 34px);
  }

  .many {
    --card: min(28vw, 17vh, 200px);
  }

  .many .cards {
    grid-template-columns: repeat(3, var(--card));
    gap: min(2.4vh, 22px) min(3vw, 22px);
  }

  .crowd {
    --card: min(21vw, 17vh, 170px);
  }

  .crowd .cards {
    grid-template-columns: repeat(4, var(--card));
    gap: min(2.4vh, 22px) min(2vw, 18px);
  }

  .card {
    width: var(--card);
    height: var(--card);
    padding: calc(var(--card) * 0.09);
    border-radius: 22%;
    background: #fff;
    box-shadow: 0 7px 0 #4a344026;
    transition:
      opacity 0.3s,
      transform 0.2s;
    animation: appear 0.4s calc(var(--i) * 0.08s) cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
  }

  .card img {
    display: block;
    width: 100%;
  }

  .card.shaking {
    animation:
      appear 0.4s calc(var(--i) * 0.08s) cubic-bezier(0.3, 1.5, 0.5, 1) backwards,
      shake 0.5s;
  }

  .card.right {
    background: #fff3b8;
    transform: scale(1.06);
  }

  .card.faded {
    opacity: 0.45;
  }

  @media (orientation: portrait) {
    /* 三张时第三张放中间 */
    .card:last-child:nth-child(odd) {
      grid-column: 1 / 3;
      justify-self: center;
    }
  }

  @media (orientation: landscape) {
    .game {
      --card: min(21vw, 38vh, 260px);
      flex-direction: row;
      padding-top: calc(var(--safe-top) + 12px);
      padding-left: calc(var(--safe-left) + 76px);
    }

    .barn {
      width: min(42vw, 88vh, 640px);
    }

    .many {
      --card: min(14.5vw, 36vh, 230px);
    }

    .crowd {
      --card: min(11.5vw, 36vh, 190px);
    }

    .many .barn {
      width: min(38vw, 88vh, 640px);
    }

    .card:last-child:nth-child(odd) {
      grid-column: 1 / 3;
      justify-self: center;
    }
  }

  @keyframes appear {
    from {
      transform: scale(0);
    }
  }

  @keyframes rattle {
    25% {
      transform: rotate(-0.8deg);
    }
    75% {
      transform: rotate(0.8deg);
    }
  }

  @keyframes wave {
    from {
      opacity: 0;
    }
    50% {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }

  @keyframes jump {
    50% {
      transform: translateY(-20px) scale(1.06);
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
</style>
