<script lang="ts">
  import { onMount } from 'svelte'
  import { games } from './games'
  import { router } from './lib/router.svelte'
  import { session } from './lib/session.svelte'
  import GameHost from './shell/GameHost.svelte'
  import Home from './shell/Home.svelte'
  import Scene from './shell/Scene.svelte'
  import Sleep from './shell/Sleep.svelte'

  const game = $derived(games.find((g) => g.id === router.game))

  onMount(() => {
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      // 切到后台时定时器会停，回来后那一大段不算在玩
      const elapsed = Math.min(now - last, 2000)
      last = now
      session.tick(game !== undefined && !document.hidden, elapsed)
    }, 1000)
    return () => clearInterval(timer)
  })
</script>

<Scene />

{#if game}
  {#key game.id}
    <GameHost {game} paused={session.asleep} />
  {/key}
{:else}
  <Home />
{/if}

{#if session.asleep}
  <Sleep />
{/if}
