<script lang="ts">
  import { untrack } from 'svelte'
  import type { Game } from '../games/types'
  import { playSound } from '../lib/audio'
  import { createHold } from '../lib/hold.svelte'
  import { finishLevel } from '../lib/levels.svelte'
  import { router } from '../lib/router.svelte'
  import { bloop, pop } from '../lib/synth'
  import Levels from './Levels.svelte'
  import Piggy from './Piggy.svelte'

  let { game, paused }: { game: Game; paused: boolean } = $props()

  /** 退出要按住多久 */
  const HOLD = 0.8

  const level = $derived(router.level)
  /** 玩完的是第几局。这一局已经玩完就没什么可丢的，点一下就能退出 */
  let finishedTurn = $state(-1)
  // 选关的时候就先加载
  const loading = untrack(() => game.load())
  loading.catch(() => {})

  function play(next: number) {
    router.play(next)
    playSound(pop(next + 1))
  }

  /** 一层一层往回退：游戏里回到选关，选关时回到首页 */
  function back() {
    if (level === null) return router.home()
    router.levels()
    playSound(pop(0))
  }

  /** 玩到一半时，孩子很容易碰到角上的按钮，所以要按住才退出 */
  const hold = createHold(() => HOLD, () => !paused && back())

  /**
   * 按住退出以后按钮就换了，手指松开时触屏浏览器还会补一次点击，落到新按钮上，一下退两层。
   * 所以只认从这个按钮上按下去的点击（detail 为 0 是键盘按的）
   */
  let pressed = false
  function tap(event: MouseEvent) {
    if (!pressed && event.detail !== 0) return
    pressed = false
    back()
  }

  function finish() {
    finishedTurn = router.turn
    finishLevel(game.id, level!)
  }
</script>

<!-- 几个小格子，就是选关画面的样子 -->
{#snippet stones()}
  <svg class="icon" viewBox="0 0 48 48">
    <g class="stones">
      {#each [10, 24, 38] as x}{#each [16, 32] as y}<rect x={x - 5} y={y - 5} width="10" height="10" rx="3" />{/each}{/each}
    </g>
  </svg>
{/snippet}

<svelte:window onkeydown={(event) => event.key === 'Escape' && !paused && back()} />

<main inert={paused}>
  {#if level === null}
    <Levels {game} {paused} onchoose={play} />
  {:else}
    {#await loading}
      <div class="message"><Piggy /></div>
    {:then { default: View }}
      {#key router.turn}
        <View
          {paused}
          {level}
          onfinish={finish}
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

  {#if level === null}
    <button class="home" onpointerdown={() => (pressed = true)} onclick={tap} aria-label="回首页">
      <svg class="icon" viewBox="0 0 48 48"><path d="M7 24 24 9l17 15M12 21v18h24V21" /></svg>
    </button>
  {:else if finishedTurn === router.turn}
    <button class="home" onpointerdown={() => (pressed = true)} onclick={tap} aria-label="返回选关">
      {@render stones()}
    </button>
  {:else}
    <button
      class={['home', { holding: hold.holding }]}
      style="--seconds:{HOLD}s"
      aria-label="返回选关，按住"
      {...hold.on}
      onpointerdown={() => {
        hold.on.onpointerdown()
        playSound(bloop)
      }}
    >
      {@render stones()}
      <!-- 按住时绕着按钮长满一圈 -->
      <svg class="ring" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" pathLength="1" /></svg>
    </button>
  {/if}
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
    touch-action: none;
  }

  .home:active {
    transform: translateY(4px);
    box-shadow: none;
  }

  .home .icon {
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

  .home .ring {
    position: absolute;
    top: -8px;
    left: -8px;
    width: calc(100% + 16px);
    height: calc(100% + 16px);
    rotate: -90deg;
    fill: none;
    stroke: #ffb52e;
    stroke-width: 8;
    pointer-events: none;
  }

  .ring circle {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    opacity: 0;
    transition:
      stroke-dashoffset 0.25s,
      opacity 0s 0.25s;
  }

  .holding .ring circle {
    stroke-dashoffset: 0;
    opacity: 1;
    transition: stroke-dashoffset var(--seconds) linear;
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
