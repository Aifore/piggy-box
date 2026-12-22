<script lang="ts">
  import type { Game } from '../games/types'
  import { speak } from '../lib/audio'
  import { isFinished, levelName, LEVELS, suggestLevel } from '../lib/levels.svelte'
  import { createReminder, createTimers, whileAwake } from '../lib/timers.svelte'

  /** 进游戏先选关。哪一关都能选，还没玩过的第一关会跳一跳 */
  let { game, paused, onchoose }: { game: Game; paused: boolean; onchoose: (level: number) => void } = $props()

  const suggested = $derived(suggestLevel(game.id))
  const later = createTimers()
  const ask = (delay = 0) =>
    speak(suggested < 0 ? '想玩哪一关呀？点一个数字吧！' : `点一点跳起来的${suggested + 1}，开始玩吧！`, delay)
  const reminder = createReminder(later, (count) => count < 2 && ask())

  whileAwake(
    () => paused,
    (first) => {
      // 首页刚念完游戏的名字
      ask(first ? 1.3 : 0.5)
      reminder.restart()
    },
    () => reminder.stop(),
  )
</script>

<div class="levels">
  <img class="icon" src={game.icon} alt={game.name} draggable="false" />
  <div class="stones">
    {#each { length: LEVELS }, level}
      <button
        class={['stone', { done: isFinished(game.id, level), next: level === suggested }]}
        style="--color:{game.color};--i:{level}"
        aria-label="{levelName(level)}{isFinished(game.id, level) ? '，玩过了' : ''}"
        onclick={() => !paused && onchoose(level)}
      >
        <b>{level + 1}</b>
        <!-- 还不认识数字，可以数点点 -->
        <span class="dots">{#each { length: level + 1 }}<i></i>{/each}</span>
        {#if isFinished(game.id, level)}
          <svg class="star" viewBox="0 0 100 100"><path d="M50 8 63 36 94 40 71 61 77 92 50 77 23 92 29 61 6 40 37 36Z" /></svg>
        {/if}
      </button>
    {/each}
  </div>
</div>

<style>
  .levels {
    --stone: min(27vw, 19vh, 190px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5vh;
    padding: calc(var(--safe-top) + 80px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 12px);
  }

  .icon {
    width: min(44vw, 24vh, 240px);
  }

  .stones {
    display: grid;
    grid-template-columns: repeat(3, var(--stone));
    gap: min(3vh, 30px) min(4vw, 34px);
  }

  .stone {
    position: relative;
    width: var(--stone);
    height: var(--stone);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-radius: 34%;
    background: var(--color);
    border: clamp(4px, 1vmin, 7px) solid #fff;
    box-shadow: 0 7px 0 #4a344026;
    transition: transform 0.12s;
    animation: appear 0.4s calc(var(--i) * 0.06s) cubic-bezier(0.3, 1.5, 0.5, 1) backwards;
  }

  .stone:active {
    transform: translateY(5px) scale(0.97);
  }

  .stone.next {
    animation:
      appear 0.4s calc(var(--i) * 0.06s) cubic-bezier(0.3, 1.5, 0.5, 1) backwards,
      beckon 0.9s 0.8s ease-in-out infinite;
  }

  b {
    font-size: calc(var(--stone) * 0.5);
    line-height: 1.05;
    font-weight: 800;
    color: #fff;
    -webkit-text-stroke: calc(var(--stone) * 0.06) var(--ink);
    paint-order: stroke fill;
  }

  .dots {
    display: flex;
    gap: calc(var(--stone) * 0.035);
  }

  .dots i {
    width: calc(var(--stone) * 0.075);
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--ink);
  }

  .star {
    position: absolute;
    top: -14%;
    right: -14%;
    width: 46%;
    fill: #ffd033;
    stroke: #fff;
    stroke-width: 8;
    stroke-linejoin: round;
    paint-order: stroke fill;
  }

  @media (orientation: landscape) {
    .levels {
      --stone: min(16vw, 32vh, 210px);
      flex-direction: row;
      gap: 6vw;
      padding-top: calc(var(--safe-top) + 14px);
    }

    .icon {
      width: min(24vw, 50vh, 320px);
    }
  }

  @keyframes appear {
    from {
      scale: 0;
    }
  }

  @keyframes beckon {
    50% {
      scale: 1.1;
    }
  }
</style>
