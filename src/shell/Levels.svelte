<script lang="ts">
  import type { Game } from '../games/types'
  import { isFinished, levelName, LEVELS, suggestLevel } from '../lib/levels.svelte'

  /** 进游戏先选关。哪一关都能选，还没玩过的第一关会跳一跳 */
  let { game, paused, onchoose }: { game: Game; paused: boolean; onchoose: (level: number) => void } = $props()

  const suggested = $derived(suggestLevel(game.id))
</script>

<div class="levels">
  <img class="icon" src={game.icon} alt={game.name} draggable="false" />
  <div class="stones">
    {#each { length: game.levels ?? LEVELS }, level}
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
    --stone: min(25vw, 12.5vh, 170px);
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3vh;
    padding: calc(var(--safe-top) + 80px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 14px)
      calc(var(--safe-left) + 12px);
  }

  .icon {
    width: min(36vw, 16vh, 200px);
  }

  .stones {
    display: grid;
    grid-template-columns: repeat(3, var(--stone));
    gap: min(2vh, 24px) min(5vw, 34px);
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
    font-size: calc(var(--stone) * 0.46);
    line-height: 1.05;
    font-weight: 800;
    color: #fff;
    -webkit-text-stroke: calc(var(--stone) * 0.06) var(--ink);
    paint-order: stroke fill;
  }

  .dots {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    /* 一排最多六个，多了排两排 */
    max-width: calc(var(--stone) * 0.64);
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
      --stone: min(12.5vw, 25vh, 190px);
      flex-direction: row;
      gap: 5vw;
      padding-top: calc(var(--safe-top) + 14px);
    }

    .icon {
      width: min(20vw, 44vh, 280px);
    }

    .stones {
      grid-template-columns: repeat(4, var(--stone));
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
