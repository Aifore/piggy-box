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

<main inert={settingsOpen}>
  <h1>小猪盒子</h1>

  <div class="games">
    {#each games as game (game.id)}
      <button class="game" style="--color:{game.color}" onclick={() => open(game)}>
        <img src={game.icon} alt="" draggable="false" />
        <span>{game.name}</span>
      </button>
    {/each}
    {#if portrait.current}{@render pig()}{/if}
  </div>

  {#if !portrait.current}{@render pig()}{/if}

  <div class="parent">
    <HoldButton label="家长设置，长按打开" onhold={() => (settingsOpen = true)}>家长长按</HoldButton>
  </div>
</main>

{#if settingsOpen}
  <ParentPanel onclose={() => (settingsOpen = false)} />
{/if}

<style>
  main {
    --gap: clamp(6px, 1.8vmin, 24px);
    /* 竖屏一行四个，小猪站在最后一格 */
    --tile: min((100vw - 32px - 3 * var(--gap)) / 4, (100vh - 150px) / 5.1, 230px);
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
    justify-items: center;
    gap: 1.5vmin;
    padding: calc(var(--safe-top) + 16px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 12px);
  }

  h1 {
    margin: 0;
    font-size: clamp(28px, 6.4vmin, 54px);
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
    padding: 4px 4px 14px;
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

  .piggy {
    align-self: end;
    width: 100%;
  }

  .parent {
    position: absolute;
    right: calc(var(--safe-right) + 14px);
    bottom: calc(var(--safe-bottom) + 14px);
  }

  /* 横屏：小猪在左，游戏在右边排三行 */
  @media (orientation: landscape) {
    main {
      --tile: min((78vw - 40px - 4 * var(--gap)) / 5, (100vh - 56px) / 3.5, 230px);
      grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) auto;
    }

    h1 {
      align-self: end;
      font-size: clamp(22px, 4vw, 54px);
    }

    .games {
      grid-area: 1 / 2 / 3 / 3;
      grid-template-columns: repeat(5, var(--tile));
    }

    .piggy {
      grid-area: 2 / 1;
      width: min(100%, 46vh, 340px);
      margin-bottom: 58px;
    }

    .parent {
      right: auto;
      left: calc(var(--safe-left) + 14px);
    }
  }
</style>
