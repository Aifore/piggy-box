<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { playSound, sayHello } from '../../lib/audio'
  import { patience } from '../../lib/levels.svelte'
  import { bloop, caw, ding, fanfare, hum, munch, pop, splash, swoosh, twinkle } from '../../lib/synth'
  import { createReminder, createTimers, whileAwake } from '../../lib/timers.svelte'
  import Party from '../../shell/Party.svelte'
  import type { GameProps } from '../types'
  import { Painter } from './painter'
  import { plans } from './plans'
  import { pictures, World, type Happening, type ThingId, type Wish } from './world'

  let { paused, level, ...ending }: GameProps = $props()

  let canvas: HTMLCanvasElement
  let world: World | undefined
  const plan = untrack(() => plans[level])
  /** 藏起来的只给看影子，自己去找；照着牌子顶的要看清楚是什么 */
  const shadowy = plan.kind === 'hide' || plan.kind === 'walk'
  let wish = $state.raw<readonly Wish[]>([])
  let guests = $state.raw<readonly ThingId[]>([])
  /** 第几题，换题时牌子重新弹出来 */
  let turn = $state(0)
  let party = $state(false)
  let step = 0
  /** 找齐了，等着庆祝 */
  let done = false

  const later = createTimers()
  const reminder = createReminder(later, (count) => world?.hint(count), untrack(() => patience(level)))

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
    const game = new World(canvas.clientWidth, canvas.clientHeight, plan)
    // 砖块上画的可能比要找的多
    const labels = game.bricks.flatMap((b) => b.label ?? [])
    const painter = new Painter(canvas, [...new Set([...game.guests, ...labels])])
    world = game
    guests = game.guests
    wish = game.wish.map((w) => ({ ...w }))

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
    const { type } = happening
    if (type === 'eat') playSound(munch)
    else if (type === 'star') playSound(twinkle(0.95))
    else if (type === 'crow') playSound(caw)
    else if (type === 'splash') playSound(splash)
    else if (type === 'leap' || type === 'swap') playSound(swoosh)
    else if (type === 'close') playSound(bloop)
    else if (type === 'wish') {
      wish = game.wish.map((w) => ({ ...w }))
      turn++
      playSound(ding)
    } else if (type === 'win') win()
    else if (type === 'knock') {
      const { what, id } = happening
      if (what === 'empty') playSound(bloop)
      else if (what === 'wrong') playSound(hum)
      else playSound(pop(step++))
      if (what === 'star') playSound(twinkle(0.7), 0.1)
      if (what !== 'found' || !id) return
      sayHello(id)
      wish = game.wish.map((w) => ({ ...w }))
      // 走路的关找齐了，门开了
      if (game.house?.ready) playSound(ding, 0.5)
    }
  }

  function win() {
    done = true
    reminder.stop()
    // 先看看最后一个蹦出来的是什么
    later(plan.kind === 'walk' ? 1.2 : 2.4, () => {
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

<div class="friends" role="img" aria-label="要找的：{wish.map(({ id }) => pictures[id].name).join('、')}">
  {#key turn}
    <div class={['wish', { card: !shadowy }]}>
      {#each wish as { id, got }, i (i)}
        <span class={{ got, shadowy }}>
          <img src={pictures[id].image} alt="" />
          {#if got && !shadowy}<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" /><path d="m11 21 6 6 12-13" /></svg>{/if}
        </span>
      {/each}
    </div>
  {/key}
</div>

{#if party}
  <Party
    friends={guests.map((id) => pictures[id])}
    onpoke={(i) => sayHello(guests[i], pop(i))}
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
    pointer-events: none;
  }

  .wish {
    display: flex;
    justify-content: center;
    gap: clamp(2px, 1vw, 10px);
    min-width: 0;
  }

  /* 照着牌子顶：白底，看得清楚 */
  .card {
    padding: 4px 10px;
    border-radius: 22px;
    background: #fff;
    border: 4px solid #f9b87f;
    animation: arrive 0.5s cubic-bezier(0.3, 1.6, 0.5, 1);
  }

  .wish span {
    position: relative;
    flex: 0 1 56px;
    min-width: 0;
  }

  .card span {
    flex-basis: 48px;
  }

  .wish img {
    display: block;
    width: 100%;
  }

  .shadowy:not(.got) img {
    filter: brightness(0);
    opacity: 0.16;
  }

  .shadowy.got {
    animation: arrive 0.6s cubic-bezier(0.3, 1.8, 0.5, 1);
  }

  .card .got img {
    opacity: 0.35;
  }

  .card svg {
    position: absolute;
    right: -4%;
    bottom: -4%;
    width: 62%;
    fill: #58bd55;
    animation: arrive 0.4s cubic-bezier(0.3, 1.8, 0.5, 1);
  }

  .card path {
    fill: none;
    stroke: #fff;
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  @keyframes arrive {
    from {
      transform: scale(0.2) rotate(-40deg);
    }
  }
</style>
