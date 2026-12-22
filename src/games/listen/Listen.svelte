<script lang="ts">
  import { untrack } from 'svelte'
  import { playSound, speak, stopSpeaking } from '../../lib/audio'
  import { settings } from '../../lib/settings.svelte'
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
  const answer = $derived(voiceArt[question.answer])
  /** 关掉音效时听不见，就直接看影子猜 */
  const shadow = $derived(peeking || !settings.sound)

  const later = createTimers()
  const reminder = createReminder(
    later,
    (count) => {
      if (count > 0) peeking = true
      call()
      if (count < 2) speak(ask(), 1.9)
    },
    9,
  )

  const ask = () => (question.kind === 'animal' ? '听一听，是谁在叫呀？' : '听一听，是什么乐器呀？')

  let callTimer: ReturnType<typeof setTimeout> | undefined
  function call(delay = 0) {
    clearTimeout(callTimer)
    callTimer = later(delay, () => {
      if (paused || found) return
      playSound(voiceOf(question.answer))
      calling = true
      callTimer = later(1.4, () => (calling = false))
    })
  }

  whileAwake(
    () => paused,
    (first) => !party && !found && begin(first ? 1.2 : 0.5),
    () => {
      reminder.stop()
      clearTimeout(callTimer)
      calling = false
    },
  )

  function begin(delay: number) {
    speak(ask(), delay)
    call(delay + 2)
    reminder.restart()
  }

  /** 再听一遍 */
  function knock() {
    if (paused || party) return
    if (found) {
      playSound(voiceOf(question.answer))
      return
    }
    stopSpeaking()
    call()
    reminder.restart()
  }

  function choose(id: VoiceId) {
    if (paused || found || party) return
    clearTimeout(callTimer)
    calling = false
    if (id !== question.answer) {
      // 让孩子听听两种声音有什么不一样
      playSound(hum)
      shaking = id
      later(0.6, () => (shaking = null))
      speak(`${voiceArt[id].name}的声音是这样的`, 0.4)
      later(2.2, () => shaking === null && !found && playSound(voiceOf(id)))
      call(4)
      if (++mistakes >= 2) peeking = true
      reminder.restart()
      return
    }
    found = true
    reminder.stop()
    playSound(swoosh)
    playSound(voiceOf(id), 0.4)
    speak(question.kind === 'animal' ? `猜对啦，是${answer.name}！` : `听对啦，是${answer.name}！`, 1.9)
    if (index < round.length - 1) later(4.2, () => start(index + 1))
    else
      later(4.2, () => {
        party = true
        playSound(fanfare)
        if (!paused) speak('太棒啦！你的小耳朵真灵！', 1.2)
      })
  }

  function start(at: number) {
    index = at
    found = false
    peeking = false
    mistakes = 0
    playSound(pop(at))
    if (!paused) begin(0.5)
  }
</script>

<div class={['game', { many: question.choices.length > 4 }]}>
  {#key index}
    <button
      class={['barn', { found, calling, shadow }]}
      aria-label="再听一遍"
      data-answer={question.answer}
      onpointerdown={knock}
      onclick={(event) => event.detail === 0 && knock()}
    >
      <svg viewBox="0 0 400 360">
        <ellipse cx="200" cy="346" rx="190" ry="13" fill="#4a344022" />
        <path d="M50 150 200 34 350 150V344H50Z" fill="#e2683f" />
        <path d="M66 176H334M66 216H334M66 256H334M66 296H334" stroke="#cf5830" stroke-width="5" />
        <path d="M24 164 200 26 376 164" fill="none" stroke="#fff3e0" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" />
        <rect x="96" y="138" width="208" height="206" rx="8" fill="#5a3a48" />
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
          class={['card', { shaking: shaking === id, right: found && id === question.answer, faded: found && id !== question.answer }]}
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
    friends={round.map((q) => voiceArt[q.answer])}
    onpoke={(i) => {
      playSound(voiceOf(round[i].answer))
      speak(voiceArt[round[i].answer].name, 1.3)
    }}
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
