<script lang="ts">
  import { onMount } from 'svelte'
  import { animals } from '../../art/animals'
  import { instrumentArt } from '../../art/instruments'
  import { audioClock, playSound, speak } from '../../lib/audio'
  import { bass, fanfare, instruments, pop, shaker } from '../../lib/synth'
  import { createTimers } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { band, pitches, songs } from './band'

  let { paused, level, ...ending }: GameProps = $props()

  const BEAT = 60 / 104
  const colors = ['#ffd84a', '#ff8fb1', '#7ddc7a', '#8fd0ff', '#ffb052']

  let beating = $state(false)
  let position = $state(0)
  /** 关掉就是自由弹 */
  let singing = $state(true)
  let party = $state(false)
  /** 每只动物演奏了几次，用来重放跳动 */
  let plays = $state(band.map(() => 0))
  let flying = $state<{ id: number; player: number; color: string; drift: number }[]>([])
  let nextId = 0

  /** 上面的小圆点一次最多画这么多，长的歌分几段 */
  const PART = 14
  const song = $derived(singing ? songs[level] : null)
  const part = $derived(Math.floor(position / PART) * PART)
  /** 下一个该弹的音 */
  const wanted = $derived(song && position < song.notes.length ? song.notes[position] : null)
  const later = createTimers()

  onMount(() => invite(1.4))

  const invite = (delay: number) => speak(`点亮起来的小动物，一起弹${songs[level].name}！`, delay)

  function play(index: number) {
    if (paused || party) return
    const player = band[index]
    playSound(instruments[player.instrument](pitches[player.note]))
    plays[index]++
    flying.push({
      id: nextId++,
      player: index,
      color: colors[nextId % colors.length],
      drift: Math.random() * 2 - 1,
    })
    if (flying.length > 24) flying.shift()

    if (song && player.note === wanted) {
      position++
      if (position === song.notes.length) {
        beating = false
        later(1.3, () => {
          party = true
          playSound(fanfare)
          if (!paused) speak(`你会弹${songs[level].name}啦！`, 1.2)
        })
      }
    }
  }

  function toggleSong() {
    if (paused) return
    playSound(pop(5))
    singing = !singing
    position = 0
    if (singing) invite(0.2)
    else speak('想怎么弹就怎么弹！', 0.2)
  }

  function toggleBeat() {
    if (!paused) beating = !beating
  }

  // 伴奏：提前一点点把声音排进声音时钟，这样拍子是稳的
  $effect(() => {
    if (!beating || paused) return
    let step = 0
    let next: number | null = null
    const timer = setInterval(() => {
      const now = audioClock()
      if (now === null) {
        next = null
        return
      }
      if (next === null || next < now) next = now + 0.05
      while (next < now + 0.25) {
        const delay = next - now
        playSound(shaker, delay)
        if (step % 4 === 0) playSound(bass(step % 8 === 0 ? 174.6 : 130.8), delay)
        step++
        next += BEAT / 2
      }
    }, 60)
    return () => clearInterval(timer)
  })

  // 手指可以按着从一只滑到另一只，每只响一次
  const fingers = new Map<number, number>()

  function under(event: PointerEvent) {
    const element = document.elementFromPoint(event.clientX, event.clientY)
    const player = element?.closest<HTMLElement>('[data-player]')
    return player ? Number(player.dataset.player) : -1
  }

  function ondown(event: PointerEvent) {
    const index = under(event)
    fingers.set(event.pointerId, index)
    if (index >= 0) play(index)
  }

  function onmove(event: PointerEvent) {
    const last = fingers.get(event.pointerId)
    if (last === undefined) return
    const index = under(event)
    if (index === last) return
    fingers.set(event.pointerId, index)
    if (index >= 0) play(index)
  }

  const onup = (event: PointerEvent) => fingers.delete(event.pointerId)

  function onkeydown(event: KeyboardEvent) {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key.length !== 1 || event.key === ' ') return
    // 数字键 1 到 8 对应八只动物，其他键随便拍也有声音
    const digit = Number(event.key)
    play((digit >= 1 ? digit - 1 : event.key.charCodeAt(0)) % band.length)
  }
</script>

<svelte:window {onkeydown} onpointerup={onup} onpointercancel={onup} />

<div class={['stage', { beating }]} style="--beat:{BEAT}s">
  <div class="top">
    <div class="score" aria-hidden="true">
      {#if song}
        {#each song.notes.slice(part, part + PART), i}
          <i class={{ on: part + i < position, now: part + i === position }}></i>
        {/each}
      {/if}
    </div>
    <button class="tool" aria-pressed={beating} aria-label="伴奏" onclick={toggleBeat}>
      <svg viewBox="0 0 48 48">
        <path d="M8 20v14c0 5 7 8 16 8s16-3 16-8V20" fill="#ff8a6b" />
        <ellipse cx="24" cy="20" rx="16" ry="7" fill="#fff6e3" />
        <path d="M20 17 9 5M29 18 41 7" fill="none" stroke="#7a4a2b" stroke-width="4" stroke-linecap="round" />
      </svg>
    </button>
    <button class="tool" aria-pressed={singing} aria-label="跟着弹一首歌" onclick={toggleSong}>
      <svg viewBox="0 0 48 48">
        <path
          d="m24 6 5.500 11.500 12.500 1.700-9 8.800 2.200 12.500L24 34.500 12.800 40.500 15 28l-9-8.800 12.500-1.700Z"
          fill="#ffc53d"
          stroke="#ffc53d"
          stroke-width="4"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>

  <!-- svelte-ignore a11y_no_static_element_interactions (每只动物自己是按钮，这里只是支持滑动) -->
  <div class="band" onpointerdown={ondown} onpointermove={onmove}>
    {#each band as player, i (player.animal)}
      <button
        class={['player', { lit: wanted === player.note, dim: wanted !== null && wanted !== player.note }]}
        data-player={i}
        style="--i:{i}"
        aria-label="{animals[player.animal].name}，{instrumentArt[player.instrument].name}"
        onclick={(event) => event.detail === 0 && play(i)}
      >
        <span class="light"></span>
        {#key plays[i]}
          <span class={['body', { hit: plays[i] > 0 }]}>
            <img class="animal" src={animals[player.animal].image} alt="" draggable="false" />
            <img class="instrument" src={instrumentArt[player.instrument].image} alt="" draggable="false" />
          </span>
        {/key}
        {#each flying.filter((note) => note.player === i) as note (note.id)}
          <svg
            class="note"
            viewBox="0 0 40 48"
            style="--drift:{note.drift}"
            fill={note.color}
            onanimationend={() => (flying = flying.filter((n) => n.id !== note.id))}
          >
            <path d="M15 38V6l20-5v31" fill="none" stroke={note.color} stroke-width="5" stroke-linejoin="round" />
            <ellipse cx="9" cy="39" rx="9" ry="7" /><ellipse cx="29" cy="33" rx="9" ry="7" />
          </svg>
        {/each}
      </button>
    {/each}
  </div>
</div>

{#if party}
  <Party
    friends={band.map((player) => animals[player.animal])}
    onpoke={(i) => playSound(instruments[band[i].instrument](pitches[band[i].note]))}
    {level}
    {...ending}
  />
{/if}

<style>
  .stage {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 10px)
      calc(var(--safe-left) + 12px);
    /* 幕布和木地板 */
    background:
      linear-gradient(#0000 82%, #b9794a 82%, #9a5f36),
      repeating-linear-gradient(90deg, #6d4aa6 0 5vmin, #5f3f94 5vmin 10vmin);
  }

  .top {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 64px;
    margin-left: 76px;
  }

  .score {
    flex: 1;
    min-width: 0;
    display: flex;
    justify-content: center;
    gap: clamp(1px, 0.7vw, 8px);
  }

  .score i {
    flex: 0 1 18px;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #ffffff40;
    transition: background 0.2s;
  }

  .score i.on {
    background: #ffd84a;
  }

  .score i.now {
    background: #fff;
  }

  .tool {
    flex: none;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 5px 0 #2b1a4a66;
  }

  .tool[aria-pressed='true'] {
    background: #ffe9a3;
    box-shadow: 0 0 0 6px #ffd84a;
  }

  .tool svg {
    display: block;
    width: 66%;
    margin: auto;
  }

  .band {
    --size: min(42vw, 19.5vh, 230px);
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(2, var(--size));
    justify-content: space-evenly;
    align-content: space-evenly;
    touch-action: none;
  }

  .player {
    position: relative;
    width: var(--size);
    height: var(--size);
    touch-action: none;
  }

  .light {
    position: absolute;
    inset: -4%;
    border-radius: 50%;
    background: radial-gradient(#fff3b0, #ffd84a 55%, #ffd84a00 72%);
    opacity: 0;
  }

  .lit .light {
    opacity: 1;
    animation: glow 0.8s ease-in-out infinite alternate;
  }

  /* 跟着弹的时候别的动物暗一点，但照样能点 */
  .dim .body {
    filter: brightness(0.84);
  }

  .body {
    position: absolute;
    inset: 0;
    transform-origin: 50% 90%;
  }

  .beating .body {
    animation: groove var(--beat) ease-in-out infinite alternate;
  }

  .body.hit {
    animation: hit 0.35s ease-out;
  }

  .beating .body.hit {
    animation:
      hit 0.35s ease-out,
      groove var(--beat) 0.35s ease-in-out infinite alternate;
  }

  .animal {
    position: absolute;
    left: 8%;
    top: 4%;
    width: 78%;
  }

  .instrument {
    position: absolute;
    right: 0;
    bottom: 0;
    width: 52%;
    filter: drop-shadow(0 3px 0 #2b1a4a55);
  }

  .note {
    position: absolute;
    z-index: 2;
    left: 40%;
    top: 0;
    width: 22%;
    pointer-events: none;
    animation: fly 1.1s ease-out forwards;
  }

  @media (orientation: landscape) {
    .band {
      --size: min(21vw, 38vh, 290px);
      grid-template-columns: repeat(4, var(--size));
    }
  }

  @keyframes glow {
    to {
      transform: scale(1.12);
    }
  }

  @keyframes groove {
    from {
      transform: rotate(-4deg);
    }
    to {
      transform: rotate(4deg) translateY(-2%);
    }
  }

  @keyframes hit {
    30% {
      transform: scale(1.14, 0.9);
    }
    60% {
      transform: translateY(-9%) scale(0.96, 1.08);
    }
  }

  @keyframes fly {
    to {
      transform: translate(calc(var(--drift) * 120%), -190%) rotate(calc(var(--drift) * 30deg));
      opacity: 0;
    }
  }
</style>
