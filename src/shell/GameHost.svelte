<script lang="ts">
  import { onDestroy } from 'svelte'
  import type { Game } from '../games/types'
  import { stopSpeaking } from '../lib/audio'
  import { router } from '../lib/router.svelte'
  import Piggy from './Piggy.svelte'

  let { game, paused }: { game: Game; paused: boolean } = $props()

  const exit = () => router.home()
  onDestroy(stopSpeaking)
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && exit()} />

<main inert={paused}>
  {#await game.load()}
    <div class="message"><Piggy /></div>
  {:then { default: View }}
    <View {paused} onexit={exit} />
  {:catch}
    <div class="message">
      <Piggy />
      <p>没有打开，请联网后再试一次</p>
    </div>
  {/await}

  <button class="home" onclick={exit} aria-label="回首页">
    <svg viewBox="0 0 48 48"><path d="M7 24 24 9l17 15M12 21v18h24V21" /></svg>
  </button>
</main>

<style>
  main {
    position: absolute;
    inset: 0;
  }

  .home {
    position: absolute;
    z-index: 1;
    top: calc(var(--safe-top) + 12px);
    left: calc(var(--safe-left) + 12px);
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 5px 0 #4a344026;
  }

  .home:active {
    transform: translateY(4px);
    box-shadow: none;
  }

  .home svg {
    display: block;
    width: 60%;
    margin: auto;
    fill: none;
    stroke: #e2683f;
    stroke-width: 6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .message {
    position: absolute;
    inset: 0;
    margin: auto;
    width: min(60vmin, 300px);
    height: fit-content;
    text-align: center;
    font-size: 20px;
  }
</style>
