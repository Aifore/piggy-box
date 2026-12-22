<script lang="ts">
  import { onMount } from 'svelte'
  import { animals, type AnimalId } from '../../art/animals'
  import { playSound, speak } from '../../lib/audio'
  import { bloop, calls, fanfare, pop } from '../../lib/synth'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { Painter } from './painter'
  import { plans, World, type Pop } from './world'

  let { paused, level, ...ending }: GameProps = $props()

  let canvas: HTMLCanvasElement
  let world: World
  const plan = $derived(plans[level])
  /** 要找的动物，以及每只找到了几次 */
  let wanted = $state.raw<readonly AnimalId[]>([])
  let found = $state<Partial<Record<AnimalId, number>>>({})
  let party = $state(false)
  let partyTimer: ReturnType<typeof setTimeout> | undefined
  let step = 0
  const touching = new Set<number>()

  onMount(() => {
    const painter = new Painter(canvas)
    world = new World(canvas.clientWidth, canvas.clientHeight, plan)
    wanted = world.wanted
    speak('戳泡泡，把上面的小动物都找出来！', 1.3)

    const fit = () => {
      const { clientWidth: width, clientHeight: height } = canvas
      if (width === 0 || height === 0) return
      painter.resize(width, height)
      world.resize(width, height)
      painter.draw(world)
    }
    const observer = new ResizeObserver(fit)
    observer.observe(canvas)

    let last = 0
    let frame = requestAnimationFrame(function loop(now) {
      // 从后台回来时不要一下子跳很远
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!paused) {
        world.update(dt)
        painter.draw(world)
      }
      frame = requestAnimationFrame(loop)
    })
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(partyTimer)
      observer.disconnect()
    }
  })

  function celebrate(result: Pop) {
    playSound(pop(step++))
    const { animal } = result.bubble
    if (!animal) return
    playSound(calls[animal], 0.08)
    speak(animals[animal].name, 0.9)
    if (!result.isNew) return
    found[animal] = world.found.get(animal)
    if (world.complete) {
      partyTimer = setTimeout(() => {
        party = true
        playSound(fanfare)
        if (!paused) speak('太棒啦！小动物都找到啦！', 1.2)
      }, 1800)
    }
  }

  function ondown(event: PointerEvent) {
    if (paused || party) return
    touching.add(event.pointerId)
    const result = world.popAt(event.offsetX, event.offsetY, 1.3)
    if (result) celebrate(result)
    else playSound(bloop)
  }

  // 按住滑过去也能戳破一串
  function onmove(event: PointerEvent) {
    if (paused || party || !touching.has(event.pointerId)) return
    const result = world.popAt(event.offsetX, event.offsetY, 1)
    if (result) celebrate(result)
  }

  const onup = (event: PointerEvent) => touching.delete(event.pointerId)

  // 在 Mac 上，随便拍键盘也能玩
  function onkeydown(event: KeyboardEvent) {
    if (paused || party || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === 'Tab' || event.key === 'Escape') return
    // 焦点停在按钮上时，空格和回车留给按钮
    if (event.target instanceof HTMLButtonElement && (event.key === ' ' || event.key === 'Enter')) return
    const result = world.popAny()
    if (result) celebrate(result)
  }
</script>

<svelte:window {onkeydown} onpointerup={onup} onpointercancel={onup} />

<canvas bind:this={canvas} onpointerdown={ondown} onpointermove={onmove}></canvas>

<div class="friends" aria-label="要找的小动物">
  {#each wanted as id (id)}
    <span>
      <img src={animals[id].image} alt="" class={{ found: (found[id] ?? 0) >= plan.each }} />
      {#if plan.each > 1}
        <b>{#each { length: plan.each }, i}<i class={{ on: i < (found[id] ?? 0) }}></i>{/each}</b>
      {/if}
    </span>
  {/each}
</div>

{#if party}
  <Party
    friends={wanted.map((id) => animals[id])}
    onpoke={(i) => playSound(calls[wanted[i]])}
    {level}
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

  .friends span {
    flex: 0 1 52px;
    min-width: 0;
  }

  .friends b {
    display: flex;
    justify-content: center;
    gap: 3px;
  }

  .friends i {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    border: 2px solid #fff;
    background: #4a344033;
  }

  .friends i.on {
    background: #58bd55;
  }

  .friends img {
    display: block;
    width: 100%;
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
