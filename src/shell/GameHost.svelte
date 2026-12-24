<script lang="ts">
  import { untrack } from 'svelte'
  import type { Game } from '../games/types'
  import { playSound } from '../lib/audio'
  import { finishLevel } from '../lib/levels.svelte'
  import { router } from '../lib/router.svelte'
  import { pop } from '../lib/synth'
  import Levels from './Levels.svelte'
  import Piggy from './Piggy.svelte'

  let { game, paused }: { game: Game; paused: boolean } = $props()

  /** 还没选关时是 null */
  let level = $state<number | null>(null)
  /** 开了几局，重玩同一关时也要从头来 */
  let turn = $state(0)
  // 选关的时候就先加载
  const loading = untrack(() => game.load())
  loading.catch(() => {})

  function play(next: number) {
    level = next
    turn++
    playSound(pop(next + 1))
  }

  /** 一层一层往回退：游戏里回到选关，选关时回到首页 */
  function back() {
    if (level === null) return router.home()
    level = null
    playSound(pop(0))
  }
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && !paused && back()} />

<main inert={paused}>
  {#if level === null}
    <Levels {game} {paused} onchoose={play} />
  {:else}
    {#await loading}
      <div class="message"><Piggy /></div>
    {:then { default: View }}
      {#key turn}
        <View
          {paused}
          {level}
          onfinish={() => finishLevel(game.id, level!)}
          onplay={play}
        />
      {/key}
    {:catch}
      <div class="message">
        <Piggy />
        <p>没有打开，请联网后再试一次</p>
      </div>
    {/await}
  {/if}

  <button class="home" onclick={back} aria-label={level === null ? '回首页' : '返回选关'}>
    <svg viewBox="0 0 48 48">
      {#if level === null}
        <path d="M7 24 24 9l17 15M12 21v18h24V21" />
      {:else}
        <!-- 几个小格子，就是选关画面的样子 -->
        <g class="stones">
          {#each [10, 24, 38] as x}{#each [16, 32] as y}<rect x={x - 5} y={y - 5} width="10" height="10" rx="3" />{/each}{/each}
        </g>
      {/if}
    </svg>
  </button>
</main>

<style>
  main {
    position: absolute;
    inset: 0;
  }

  /* 庆祝画面（z-index 2）盖上来时也要点得到 */
  .home {
    position: absolute;
    z-index: 3;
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

  .home .stones {
    fill: #e2683f;
    stroke: none;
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
