<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { playSound, sayHello } from '../../lib/audio'
  import { patience } from '../../lib/levels.svelte'
  import { bloop, caw, fanfare, munch, pop, twinkle } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { Painter } from './painter'
  import { pictures, plans, World, type Happening, type ThingId } from './world'

  let { paused, level, ...ending }: GameProps = $props()

  let canvas: HTMLCanvasElement
  let world: World | undefined
  let wanted = $state.raw<readonly ThingId[]>([])
  let found = $state.raw<readonly ThingId[]>([])
  let party = $state(false)
  let step = 0
  /** 找齐了，等着庆祝 */
  let done = false

  const later = createTimers()
  const reminder = createReminder(later, () => world?.hint(), untrack(() => patience(level)))

  whileAwake(
    () => paused,
    (first) => {
      if (done) return
      reminder.restart()
      // 第一次玩，很快就告诉孩子可以点砖块
      if (first && level === 0) later(2, () => step === 0 && !paused && world?.hint())
    },
    () => reminder.stop(),
  )

  onMount(() => {
    const game = new World(canvas.clientWidth, canvas.clientHeight, plans[level])
    const painter = new Painter(canvas, game.wanted)
    world = game
    wanted = game.wanted

    const fit = () => {
      const { clientWidth: width, clientHeight: height } = canvas
      if (width === 0 || height === 0) return
      painter.resize(width, height)
      game.resize(width, height)
      painter.draw(game)
    }
    const observer = new ResizeObserver(fit)
    observer.observe(canvas)

    let last = 0
    let frame = requestAnimationFrame(function loop(now) {
      // 从后台回来时不要一下子跳很远
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!paused) {
        for (const happening of game.update(dt)) respond(game, happening)
        painter.draw(game)
      }
      frame = requestAnimationFrame(loop)
    })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  })

  function respond(game: World, happening: Happening) {
    if (happening.type === 'eat') playSound(munch)
    if (happening.type === 'star') playSound(twinkle(0.95))
    if (happening.type === 'crow') playSound(caw)
    if (happening.type !== 'knock') return
    if (happening.empty) return playSound(bloop)
    playSound(pop(step++))
    if (!happening.found) return playSound(twinkle(0.7), 0.1)
    sayHello(happening.found)
    found = [...game.found]
    if (!game.complete || done) return
    done = true
    reminder.stop()
    game.hinted = null
    // 先看看最后一个蹦出来的是什么
    later(2.4, () => {
      party = true
      playSound(fanfare)
    })
  }

  function acted() {
    if (world) world.hinted = null
    if (!done) reminder.restart()
  }

  function ondown(event: PointerEvent) {
    if (paused || party || !world) return
    acted()
    const tapped = world.tap(event.offsetX, event.offsetY)
    if (tapped.type === 'crow') playSound(caw)
    else if (tapped.type === 'thing') sayHello(tapped.id, pop(2))
    else playSound(bloop)
  }

  // 在 Mac 上，方向键走路，空格和向上键跳，随便拍别的键也会去顶一块
  function onkeydown(event: KeyboardEvent) {
    if (paused || party || !world || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === 'Tab' || event.key === 'Escape') return
    // 焦点停在按钮上时，空格和回车留给按钮
    if (event.target instanceof HTMLButtonElement && (event.key === ' ' || event.key === 'Enter')) return
    acted()
    if (event.key === 'ArrowLeft') world.step(-1)
    else if (event.key === 'ArrowRight') world.step(1)
    else if (event.key === ' ' || event.key === 'ArrowUp') world.jumpHere()
    else world.jumpAny()
  }
</script>

<svelte:window {onkeydown} />

<canvas bind:this={canvas} onpointerdown={ondown}></canvas>

<div class="friends" role="img" aria-label="要找的：{wanted.map((id) => pictures[id].name).join('、')}">
  {#each wanted as id (id)}
    <img src={pictures[id].image} alt="" class={{ found: found.includes(id) }} />
  {/each}
</div>

{#if party}
  <Party
    friends={wanted.map((id) => pictures[id])}
    onpoke={(i) => sayHello(wanted[i], pop(i))}
    {level}
    levels={plans.length}
    {...ending}
  />
{/if}

<style>
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    touch-action: none;
    cursor: pointer;
  }

  /* 左边给“回家”按钮让出位置 */
  .friends {
    position: absolute;
    top: calc(var(--safe-top) + 12px);
    left: calc(var(--safe-left) + 88px);
    right: calc(var(--safe-right) + 12px);
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(2px, 1vw, 10px);
    pointer-events: none;
  }

  .friends img {
    flex: 0 1 56px;
    min-width: 0;
    filter: brightness(0);
    opacity: 0.16;
  }

  .friends img.found {
    filter: none;
    opacity: 1;
    animation: arrive 0.6s cubic-bezier(0.3, 1.8, 0.5, 1);
  }

  @keyframes arrive {
    from {
      transform: scale(0.2) rotate(-40deg);
    }
  }
</style>
