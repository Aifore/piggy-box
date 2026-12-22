<script lang="ts">
  import { untrack } from 'svelte'
  import { animals } from '../../art/animals'
  import { care, type CareId } from '../../art/care'
  import { playSound, sayHello, speak } from '../../lib/audio'
  import { atRest, centerOf, Drags, type DragItem } from '../../lib/drags'
  import { bloop, calls, cough, fanfare, hum, pop } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { ailments, complain, makeRound } from './patients'

  let { paused, level, ...ending }: GameProps = $props()

  interface Tool extends DragItem {
    id: CareId
    /** 用过一次就重新冒出来 */
    copy: number
  }

  const round = untrack(() => makeRound(level))
  let index = $state(0)
  let treated = $state<CareId[]>([])
  let tools = $state<Tool[]>(lay(0))
  let refusing = $state(false)
  let hint = $state(false)
  let party = $state(false)
  let mistakes = 0
  let bed = $state<HTMLElement>()

  const patient = $derived(round[index])
  const animal = $derived(animals[patient.animal])
  const need = $derived<CareId | undefined>(patient.needs[treated.length])
  const well = $derived(!need)

  function lay(at: number): Tool[] {
    return round[at].tools.map((id) => ({ id, copy: 0, ...atRest() }))
  }

  const later = createTimers()
  const reminder = createReminder(later, (count) => {
    if (!need || tools.some((tool) => tool.state === 'held')) return
    hint = true
    if (count < 3) tell(true)
  })

  whileAwake(
    () => paused,
    (first) => {
      if (party || !need) return
      tell(level === 0, first ? 1.3 : 0.5)
      reminder.restart()
    },
    () => {
      reminder.stop()
      drags.cancelAll()
    },
  )

  /** 说哪里不舒服；第一局和提醒时再说该用什么 */
  function tell(withHelp: boolean, delay = 0) {
    if (!need) return
    if (need === 'cup') playSound(cough, delay)
    speak(`${complain(patient.animal, need)}。${withHelp ? ailments[need].help : '该用什么帮它呀？'}`, delay + (need === 'cup' ? 0.6 : 0))
  }

  const drags = new Drags<Tool>({
    grab() {
      hint = false
      playSound(bloop)
      reminder.restart()
    },
    drop(tool, at) {
      const spot = centerOf(bed!)
      if (Math.hypot(at.x - spot.x, at.y - spot.y) < spot.size * 0.65) use(tool)
      return false
    },
    tap: (tool) => use(tool),
  })

  function use(tool: Tool) {
    if (!need) return
    if (tool.id !== need) {
      playSound(hum)
      tool.hops++
      refusing = true
      later(0.6, () => (refusing = false))
      if (++mistakes >= 2) hint = true
      speak(`现在还不用${care[tool.id].name}。${complain(patient.animal, need)}哦！`, 0.4)
      reminder.restart()
      return
    }
    const { done } = ailments[need]
    treated.push(need)
    mistakes = 0
    hint = false
    tools = tools.map((t) => (t === tool ? { ...t, ...atRest(), copy: t.copy + 1 } : t))
    playSound(pop(treated.length * 2))
    speak(done, 0.3)
    if (need) {
      reminder.restart()
      later(2.4, () => tell(level === 0))
    } else recover()
  }

  function recover() {
    reminder.stop()
    drags.cancelAll()
    later(2, () => {
      playSound(calls[patient.animal])
      speak(`${animal.name}好啦！谢谢小医生！`, 0.9)
    })
    if (index < round.length - 1) later(5.4, () => start(index + 1))
    else
      later(5.4, () => {
        party = true
        playSound(fanfare)
        if (!paused) speak('太棒啦！大家都健健康康的！', 1.2)
      })
  }

  function start(at: number) {
    index = at
    treated = []
    tools = lay(at)
    mistakes = 0
    hint = false
    playSound(pop(at))
    if (paused) return
    tell(level === 0, 0.8)
    reminder.restart()
  }
</script>

<div class={['game', { many: tools.length > 4 }]} style="--n:{tools.length}">
  {#key index}
    <button
      class={['bed', need, { well, refusing }]}
      bind:this={bed}
      aria-label={animal.name}
      data-need={need ?? ''}
      onclick={() => !paused && (need ? tell(true) : playSound(calls[patient.animal]))}
    >
      <svg viewBox="0 0 400 330">
        <ellipse cx="200" cy="318" rx="190" ry="12" fill="#4a344022" />
        <path d="M34 60Q34 20 74 20H326Q366 20 366 60V300H34Z" fill="#c98b56" />
        <path d="M58 70Q58 44 84 44H316Q342 44 342 70V200H58Z" fill="#e9bd86" />
        <ellipse cx="200" cy="146" rx="138" ry="76" fill="#fff" />
        <ellipse cx="200" cy="154" rx="118" ry="60" fill="#eaf1f8" />
        <g class="head">
          <image href={animal.image} x="104" y="30" width="192" height="192" />
          {#if need === 'patch'}
            <g class="hot"><circle cx="146" cy="142" r="21" fill="#ff5a4d" opacity=".55" /><circle cx="254" cy="142" r="21" fill="#ff5a4d" opacity=".55" /></g>
            <g class="steam" fill="none" stroke="#ff7d5c" stroke-width="8" stroke-linecap="round"><path d="M160 26q-11-13 0-25M200 20q-11-13 0-25M240 26q-11-13 0-25" /></g>
          {:else if need === 'bandage'}
            <g stroke="#e23b3b" stroke-width="7" stroke-linecap="round"><path d="M240 70l26 20M254 62l22 18M236 85l18 13" /></g>
          {:else if need === 'tissue'}
            <g class="drip" fill="#a5e0a0" stroke="#6fbf6a" stroke-width="3"><path d="M188 142q-12 24 0 32 12-8 0-32ZM212 142q-12 24 0 32 12-8 0-32Z" /></g>
          {:else if need === 'cup'}
            <g class="puffs" fill="#fff" stroke="#c9d6e2" stroke-width="4"><circle cx="298" cy="168" r="15" /><circle cx="324" cy="152" r="11" /><circle cx="326" cy="182" r="9" /></g>
          {:else if need === 'scarf'}
            <g class="flakes" stroke="#7fc4ec" stroke-width="7" stroke-linecap="round"><path d="M92 66v26M81 72l22 14M81 86l22-14M308 60v26M297 66l22 14M297 80l22-14" /></g>
          {:else if need === 'brush'}
            <g><path d="M160 166q40 34 80 0v14q-40 34-80 0Z" fill="#fff" stroke="#8a7480" stroke-width="4" /><g class="hot" fill="#b9a23c"><circle cx="180" cy="182" r="7" /><circle cx="204" cy="188" r="8" /><circle cx="226" cy="181" r="6" /></g></g>
          {:else if need === 'sponge'}
            <g class="mud" fill="#8a5f3c"><circle cx="146" cy="88" r="15" /><circle cx="160" cy="80" r="9" /><circle cx="250" cy="154" r="16" /><circle cx="238" cy="166" r="9" /><circle cx="150" cy="172" r="12" /><circle cx="236" cy="72" r="11" /></g>
          {/if}
          {#if treated.includes('patch')}<image class="put" href={care.patch.image} x="163" y="36" width="74" height="74" />{/if}
          {#if treated.includes('bandage')}<image class="put" href={care.bandage.image} x="230" y="46" width="56" height="56" />{/if}
        </g>
        <path d="M44 232Q200 176 356 232V306H44Z" fill="#7ab5f0" />
        <path d="M44 232Q200 176 356 232V258Q200 202 44 258Z" fill="#fff" />
        <g fill="#5b9be0"><circle cx="100" cy="280" r="10" /><circle cx="166" cy="264" r="10" /><circle cx="234" cy="264" r="10" /><circle cx="300" cy="280" r="10" /></g>
        {#if treated.includes('scarf')}<image class="put" href={care.scarf.image} x="134" y="176" width="132" height="100" preserveAspectRatio="none" />{/if}
        {#if well}
          <g class="hearts" fill="#ff7fa0">
            {#each [[70, 60], [330, 70], [50, 150], [352, 158]] as [x, y], i (i)}
              <path style="animation-delay:{i * 0.2}s; translate:{x}px {y}px" d="M0 18C-30-4-18-24 0-10 18-24 30-4 0 18Z" />
            {/each}
          </g>
        {/if}
      </svg>
    </button>

    <div class="tray">
      {#each tools as tool, i (`${tool.id}-${tool.copy}`)}
        <button
          class={['tool', tool.state, { hint: hint && tool.id === need }]}
          style="--x:{tool.x}px;--y:{tool.y}px;--i:{i}"
          data-tool={tool.id}
          aria-label={care[tool.id].name}
          onpointerdown={(event) => !paused && !well && drags.down(event, tool)}
          onpointermove={(event) => drags.move(event)}
          onpointerup={(event) => drags.up(event)}
          onpointercancel={(event) => drags.cancel(event.pointerId)}
          onclick={(event) => event.detail === 0 && !paused && use(tool)}
        >
          {#key tool.hops}
            <img class={{ hop: tool.hops > 0 }} src={care[tool.id].image} alt="" draggable="false" />
          {/key}
        </button>
      {/each}
    </div>
  {/key}
</div>

{#if party}
  <Party
    friends={round.map((p) => animals[p.animal])}
    onpoke={(i) => sayHello(round[i].animal, animals[round[i].animal].name)}
    {level}
    {...ending}
  />
{/if}

<style>
  .game {
    --size: min((100vw - 60px) / max(var(--n), 3) - 4vw, 15vh, 150px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    padding: calc(var(--safe-top) + 80px) calc(var(--safe-right) + 10px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 10px);
    touch-action: none;
  }

  .bed {
    width: min(94vw, 56vh, 700px);
    animation: appear 0.45s cubic-bezier(0.3, 1.3, 0.5, 1);
  }

  .bed svg {
    display: block;
    width: 100%;
    overflow: visible;
  }

  .head {
    transform-origin: 200px 220px;
  }

  .scarf .head {
    animation: shiver 0.16s linear infinite;
  }

  .cup .head {
    animation: cough 1.6s ease-in-out infinite;
  }

  .refusing .head {
    animation: shake 0.6s;
  }

  .well .head {
    animation: jump 0.5s 1.8s ease-in-out 4;
  }

  .hot {
    animation: glow 0.9s ease-in-out infinite alternate;
  }

  .steam {
    animation: rise 1.4s ease-out infinite;
  }

  .drip {
    transform-origin: 200px 142px;
    animation: drip 1.4s ease-in-out infinite alternate;
  }

  .puffs {
    transform-origin: 250px 168px;
    animation: puff 1.6s ease-out infinite;
  }

  .flakes {
    animation: glow 0.7s ease-in-out infinite alternate;
  }

  .put {
    transform-box: fill-box;
    transform-origin: center;
    animation: put 0.45s cubic-bezier(0.3, 1.7, 0.5, 1);
  }

  .hearts path {
    animation: beat 0.7s ease-in-out infinite alternate;
  }

  .tray {
    display: flex;
    gap: min(3.4vw, 26px);
    padding: 12px min(3.4vw, 24px);
    border-radius: 34px;
    background: #fff;
    border: 6px solid #f3a3a3;
    box-shadow: 0 7px 0 #d98484;
  }

  .tool {
    width: var(--size);
    height: var(--size);
    touch-action: none;
    transform: translate(var(--x), var(--y));
    transition: transform 0.35s cubic-bezier(0.3, 1.4, 0.5, 1);
    animation: pop 0.4s calc(var(--i) * 0.08s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards;
  }

  .tool img {
    display: block;
    width: 100%;
  }

  .tool img.hop {
    animation: hop 0.45s ease-out;
  }

  .tool.held {
    position: relative;
    z-index: 3;
    transform: translate(var(--x), var(--y)) scale(1.12);
    transition: none;
  }

  /* 保留原来的 pop，去掉提示时才不会重新冒一次 */
  .tool.hint {
    animation:
      pop 0.4s calc(var(--i) * 0.08s) cubic-bezier(0.3, 1.6, 0.5, 1) backwards,
      beckon 0.9s ease-in-out infinite;
  }

  /* 竖屏放不下五个一排 */
  @media (orientation: portrait) {
    .many {
      --size: min(24vw, 12.5vh, 140px);
    }

    .many .tray {
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px min(3.4vw, 26px);
      max-width: calc(var(--size) * 3 + 120px);
    }
  }

  @media (orientation: landscape) {
    .game {
      --size: min(20vh, 12vw, 170px);
      padding-top: calc(var(--safe-top) + 10px);
      padding-bottom: calc(var(--safe-bottom) + 10px);
    }

    .bed {
      width: min(60vw, 72vh, 800px);
    }
  }

  /* 横着的手机：药箱放右边 */
  @media (orientation: landscape) and (max-height: 480px) {
    .game {
      --size: min(26vh, 12vw);
      flex-direction: row;
      padding-left: calc(var(--safe-left) + 80px);
    }

    .bed {
      width: min(50vw, 108vh);
    }

    .tray {
      display: grid;
      grid-template-columns: repeat(2, var(--size));
      gap: 8px 14px;
      padding: 8px 14px;
    }

    .tool:last-child:nth-child(odd) {
      grid-column: 1 / 3;
      justify-self: center;
    }
  }

  @keyframes appear {
    from {
      transform: translateX(-60vw);
    }
  }

  @keyframes pop {
    from {
      scale: 0;
    }
  }

  @keyframes put {
    from {
      transform: scale(2);
      opacity: 0;
    }
  }

  @keyframes shiver {
    25% {
      transform: translateX(-2.5px);
    }
    75% {
      transform: translateX(2.5px);
    }
  }

  @keyframes cough {
    0%,
    50%,
    100% {
      transform: none;
    }
    12%,
    34% {
      transform: translateY(5px) rotate(4deg);
    }
    23% {
      transform: translateY(-2px);
    }
  }

  @keyframes shake {
    20%,
    60% {
      transform: rotate(-6deg);
    }
    40%,
    80% {
      transform: rotate(6deg);
    }
  }

  @keyframes jump {
    50% {
      transform: translateY(-22px) scale(1.04);
    }
  }

  @keyframes glow {
    from {
      opacity: 0.35;
    }
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    40% {
      opacity: 1;
    }
    to {
      opacity: 0;
      transform: translateY(-14px);
    }
  }

  @keyframes drip {
    from {
      transform: scaleY(0.6);
    }
    to {
      transform: scaleY(1.25);
    }
  }

  @keyframes puff {
    0% {
      transform: scale(0.4);
      opacity: 0;
    }
    30% {
      opacity: 1;
    }
    80%,
    100% {
      transform: scale(1.1);
      opacity: 0;
    }
  }

  @keyframes beat {
    from {
      scale: 0.7;
    }
  }

  @keyframes hop {
    40% {
      translate: 0 -16%;
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.14;
    }
  }
</style>
