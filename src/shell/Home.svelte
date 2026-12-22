<script lang="ts">
  import { games } from '../games'
  import type { Game } from '../games/types'
  import { playSound, speak } from '../lib/audio'
  import { router } from '../lib/router.svelte'
  import { pop } from '../lib/synth'
  import HoldButton from './HoldButton.svelte'
  import ParentPanel from './ParentPanel.svelte'
  import Piggy from './Piggy.svelte'

  let settingsOpen = $state(false)

  function open(game: Game) {
    playSound(pop(3))
    // 在点击里直接说话，iOS 才会允许之后的语音
    speak(game.name)
    router.open(game.id)
  }
</script>

<main inert={settingsOpen}>
  <h1>小猪盒子</h1>

  <div class="games">
    {#each games as game (game.id)}
      <button class="game" style="--color:{game.color}" onclick={() => open(game)}>
        <img src={game.icon} alt="" draggable="false" />
        <span>{game.name}</span>
      </button>
    {/each}
  </div>

  <div class="piggy"><Piggy /></div>

  <div class="parent">
    <HoldButton label="家长设置，长按打开" onhold={() => (settingsOpen = true)}>家长长按</HoldButton>
  </div>
</main>

{#if settingsOpen}
  <ParentPanel onclose={() => (settingsOpen = false)} />
{/if}

<style>
  main {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
    justify-items: center;
    gap: 2vmin;
    padding: calc(var(--safe-top) + 20px) calc(var(--safe-right) + 16px) calc(var(--safe-bottom) + 16px)
      calc(var(--safe-left) + 16px);
  }

  h1 {
    margin: 0;
    font-size: clamp(30px, 7vmin, 56px);
    font-weight: 800;
    letter-spacing: 0.08em;
  }

  .games {
    width: 100%;
    max-height: 100%;
    align-self: center;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: clamp(8px, 3vmin, 32px);
    padding: 8px 8px 16px;
    overflow-y: auto;
  }

  .game {
    width: clamp(100px, 27vmin, 230px);
    padding: clamp(8px, 2.4vmin, 20px) 0 clamp(6px, 1.6vmin, 14px);
    border-radius: clamp(24px, 5vmin, 44px);
    background: var(--color);
    border: clamp(4px, 1vmin, 6px) solid #fff;
    box-shadow: 0 8px 0 #4a344026;
    font-size: clamp(16px, 3.6vmin, 30px);
    font-weight: 700;
    transition: transform 0.12s;
  }

  .game:active {
    transform: translateY(5px) scale(0.98);
  }

  .game img {
    display: block;
    width: 72%;
    margin: 0 auto 6px;
  }

  .piggy {
    width: clamp(150px, 40vmin, 320px);
  }

  .parent {
    position: absolute;
    right: calc(var(--safe-right) + 14px);
    bottom: calc(var(--safe-bottom) + 14px);
  }

  /* 横屏：小猪在左，游戏在右 */
  @media (orientation: landscape) {
    main {
      grid-template: auto minmax(0, 1fr) / minmax(0, 2fr) minmax(0, 3fr);
    }

    h1 {
      align-self: end;
    }

    .games {
      grid-area: 1 / 2 / 3 / 3;
    }

    .piggy {
      grid-area: 2 / 1;
      align-self: end;
      width: min(100%, 62vh, 360px);
    }
  }
</style>
