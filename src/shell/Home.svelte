<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { games } from '../games'
  import type { Game } from '../games/types'
  import { playSound, speak } from '../lib/audio'
  import { router } from '../lib/router.svelte'
  import { pop } from '../lib/synth'
  import HoldButton from './HoldButton.svelte'
  import ParentPanel from './ParentPanel.svelte'
  import Piggy from './Piggy.svelte'

  const portrait = new MediaQuery('orientation: portrait')
  let settingsOpen = $state(false)

  function open(game: Game) {
    playSound(pop(3))
    // 在点击里直接说话，iOS 才会允许之后的语音
    speak(game.name)
    router.open(game.id)
  }
</script>

{#snippet pig()}
  <div class="piggy"><Piggy /></div>
{/snippet}

{#snippet parent()}
  <div class="parent">
    <HoldButton label="家长设置，长按打开" onhold={() => (settingsOpen = true)}>家长长按</HoldButton>
  </div>
{/snippet}

<main inert={settingsOpen}>
  <header>
    {#if portrait.current}{@render pig()}{/if}
    <h1>小猪盒子</h1>
    {#if portrait.current}{@render parent()}{/if}
  </header>

  <div class="games">
    {#each games as game (game.id)}
      <button class="game" style="--color:{game.color}" onclick={() => open(game)}>
        <img src={game.icon} alt="" draggable="false" />
        <span>{game.name}</span>
      </button>
    {/each}
    {#if !portrait.current}
      <div class="corner">{@render pig()}{@render parent()}</div>
    {/if}
  </div>
</main>

{#if settingsOpen}
  <ParentPanel onclose={() => (settingsOpen = false)} />
{/if}

<style>
  main {
    --gap: clamp(6px, 1.8vmin, 24px);
    --pig: clamp(54px, 13vmin, 120px);
    --room: calc(100vh - var(--safe-top) - var(--safe-bottom));
    /* 竖屏四个一行，排五行。格子的高大约是宽的 1.11 倍 */
    --tile: min((100vw - 32px - 3 * var(--gap)) / 4, (var(--room) - var(--pig) - 62px - 4 * var(--gap)) / 5.6, 230px);
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
    justify-items: center;
    gap: 1vmin;
    padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 8px)
      calc(var(--safe-left) + 12px);
  }

  header {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
  }

  h1 {
    grid-column: 2;
    margin: 0;
    font-size: clamp(26px, 6.4vmin, 54px);
    font-weight: 800;
    letter-spacing: 0.08em;
  }

  .games {
    max-height: 100%;
    align-self: center;
    display: grid;
    grid-template-columns: repeat(4, var(--tile));
    justify-content: center;
    gap: calc(var(--gap) + 4px) var(--gap);
    padding: 4px 4px 12px;
    overflow-y: auto;
  }

  .game {
    padding: 7% 0 5%;
    border-radius: 22%/18%;
    background: var(--color);
    border: clamp(4px, 1vmin, 6px) solid #fff;
    box-shadow: 0 7px 0 #4a344026;
    font-size: calc(var(--tile) * 0.16);
    line-height: 1.3;
    font-weight: 700;
    white-space: nowrap;
    transition: transform 0.12s;
  }

  .game:active {
    transform: translateY(5px) scale(0.98);
  }

  .game img {
    display: block;
    width: 74%;
    margin: 0 auto 3%;
  }

  header .piggy {
    width: var(--pig);
    margin-left: 6px;
  }

  .parent {
    justify-self: end;
  }

  /* 横屏：七个一行，排三行，最后一格是小猪和家长按钮 */
  @media (orientation: landscape) {
    main {
      --tile: min((100vw - 2 * var(--safe-left) - 36px - 6 * var(--gap)) / 7, (var(--room) - 126px - 2 * var(--gap)) / 3.4, 230px);
    }

    .games {
      grid-template-columns: repeat(7, var(--tile));
    }

    .corner {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      gap: 4px;
      /* 不把这一行撑高 */
      height: 0;
      min-height: 100%;
    }

    .corner .piggy {
      width: 72%;
    }
  }

  /* 横着的手机太矮，标题让位给游戏 */
  @media (orientation: landscape) and (max-height: 480px) {
    main {
      --tile: min((100vw - 2 * var(--safe-left) - 36px - 6 * var(--gap)) / 7, (var(--room) - 44px - 2 * var(--gap)) / 3.4);
    }

    header {
      display: none;
    }

    .games {
      grid-row: 1 / 3;
    }

    .corner .piggy {
      width: 50%;
    }

    .corner .parent :global(button) {
      padding: 7px 9px;
      font-size: 13px;
    }
  }
</style>
