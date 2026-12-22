<script module lang="ts">
  /** 还没写完的保存。退出后马上重开时要等它，不然会读到旧画 */
  let saving = Promise.resolve()
</script>

<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { animalIds, animals } from '../../art/animals'
  import { colors } from '../../art/foods'
  import { playSound, speak } from '../../lib/audio'
  import { keep, recall } from '../../lib/keep'
  import { calls, pop, swoosh, twinkle } from '../../lib/synth'
  import type { GameProps } from '../types'
  import { pages } from './pages'

  let { paused, level, onfinish }: GameProps = $props()

  const crayons = [
    { id: 'red', ...colors.red },
    { id: 'orange', ...colors.orange },
    { id: 'yellow', ...colors.yellow },
    { id: 'green', ...colors.green },
    { id: 'blue', name: '蓝色', paint: '#3d8fe8' },
    { id: 'purple', ...colors.purple },
  ]
  type Tool = (typeof crayons)[number]['id'] | 'rainbow' | 'stamp' | 'eraser'

  interface Picture {
    image: Blob
    /** 画布边长（CSS 像素） */
    side: number
    /** 纸上印的是第几页，线条画了多大。自由画的时候没有 */
    page?: number
    art?: number
  }
  /** 每一关各存一张。第一关沿用以前的名字，老的画还在 */
  const KEY = untrack(() => (level === 0 ? 'doodle' : `doodle-${level}`))
  /** 一共画了这么长（像素），就算玩过这一关 */
  const ENOUGH = 700

  let tool = $state<Tool>('red')
  let stamp = $state(0)
  /** 刚换下来的那张，还没画新的之前可以拿回来 */
  let previous = $state.raw<{ canvas: HTMLCanvasElement; page: number } | null>(null)
  const book = $derived(pages[level])
  let page = $state(0)
  /** 线条的边长。定下来就不再变，转屏后涂的颜色才对得上 */
  let art = $state(0)
  let drawn = 0
  /** 换过去的每一页都留着，翻一圈回来还在 */
  const sheets = new Map<number, HTMLCanvasElement>()
  let flipping = $state(false)

  let paper: HTMLElement
  let canvas: HTMLCanvasElement
  let pen: CanvasRenderingContext2D
  /**
   * 画布是一个边长等于屏幕长边的正方形，居中露出一部分。
   * 这样转动屏幕时画不会变形，也不会丢。
   */
  let side = 0
  let ratio = 1
  /** 改到第几版了，已经交去写盘的是第几版 */
  let version = 0
  let written = 0
  /** 上次的画读回来之前先不存，免得把它盖掉 */
  let restored = false
  let discarded = false

  const stampImages = animalIds.map((id) => {
    const image = new Image()
    image.src = animals[id].image
    return image
  })

  onMount(() => {
    pen = canvas.getContext('2d')!
    grow()
    art = Math.min(innerWidth, innerHeight) * 0.86
    const observer = new ResizeObserver(grow)
    observer.observe(paper)
    void restore()
    speak(book[page].say, 1.3)

    const hide = () => document.hidden && save(true)
    document.addEventListener('visibilitychange', hide)
    return () => {
      save(true)
      observer.disconnect()
      document.removeEventListener('visibilitychange', hide)
      clearTimeout(saveTimer)
    }
  })

  function copy(source: HTMLCanvasElement) {
    const result = document.createElement('canvas')
    result.width = source.width
    result.height = source.height
    result.getContext('2d')!.drawImage(source, 0, 0)
    return result
  }

  /** 把一张旧画按原来的大小放在画布正中 */
  function place(image: CanvasImageSource, size: number) {
    pen.drawImage(image, (side - size) / 2, (side - size) / 2, size, size)
  }

  function grow() {
    const need = Math.max(innerWidth, innerHeight)
    if (need <= side) return
    const old = side > 0 ? { image: copy(canvas), size: side } : null
    side = need
    ratio = Math.min(devicePixelRatio, 2, 4096 / side)
    canvas.width = canvas.height = Math.round(side * ratio)
    canvas.style.width = canvas.style.height = `${side}px`
    pen.setTransform(canvas.width / side, 0, 0, canvas.width / side, 0, 0)
    pen.lineCap = pen.lineJoin = 'round'
    if (old) place(old.image, old.size)
  }

  async function restore() {
    await saving
    const saved = await recall<Picture>(KEY)
    if (saved && !discarded) {
      try {
        const url = URL.createObjectURL(saved.image)
        const image = new Image()
        image.src = url
        await image.decode()
        URL.revokeObjectURL(url)
        if (!discarded) {
          page = (saved.page ?? 0) % book.length
          art = saved.art ?? art
          // 可能已经画了几笔，旧画垫在下面
          pen.globalCompositeOperation = 'destination-over'
          place(image, saved.side)
          pen.globalCompositeOperation = 'source-over'
        }
      } catch {
        // 存坏了就从白纸开始
      }
    }
    restored = true
    if (version > written) saveSoon()
  }

  let saveTimer: ReturnType<typeof setTimeout> | undefined
  function saveSoon() {
    version++
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => save(), 500)
  }

  /** 马上压缩好。会卡一小下，但 toBlob 要等浏览器空闲，可能还没轮到应用就被关掉了 */
  function encodeNow(source: HTMLCanvasElement) {
    const data = atob(source.toDataURL().split(',')[1])
    return new Blob([Uint8Array.from(data, (c) => c.charCodeAt(0))], { type: 'image/png' })
  }

  /** leaving：正要退出或切到后台，不能等 */
  function save(leaving = false) {
    clearTimeout(saveTimer)
    if (version === written || !restored) return
    const size = side
    const at = version
    const sheet = { page, art }
    // 用 pen.canvas：退出之后 canvas 这个绑定就没有了
    if (leaving) write({ image: encodeNow(pen.canvas), side: size, ...sheet }, at)
    else
      pen.canvas.toBlob((image) => {
        // 压缩的时候可能已经退出，并且存过更新的了
        if (image && at > written) write({ image, side: size, ...sheet }, at)
      })
  }

  /** 一个接一个写，后画的不会被先画的盖掉 */
  function write(picture: Picture, at: number) {
    written = at
    saving = saving.then(() => keep(KEY, picture))
  }

  interface Stroke {
    x: number
    y: number
    midX: number
    midY: number
    hue: number
    /** 离上一次出声或盖章走了多远 */
    travel: number
  }
  const strokes = new Map<number, Stroke>()

  const brush = () => Math.min(34, Math.max(20, Math.min(paper.clientWidth, paper.clientHeight) * 0.045))
  const stampSize = () => Math.min(170, Math.max(84, Math.min(paper.clientWidth, paper.clientHeight) * 0.2))

  function position(event: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  function ondown(event: PointerEvent) {
    if (paused || flipping || event.button !== 0) return
    const { x, y } = position(event)
    paper.setPointerCapture(event.pointerId)
    const stroke = { x, y, midX: x, midY: y, hue: Math.random() * 360, travel: 0 }
    strokes.set(event.pointerId, stroke)
    previous = null
    if (tool === 'stamp') press(x, y)
    else {
      line(stroke, x, y)
      playSound(twinkle(height(event)))
    }
    saveSoon()
  }

  function onmove(event: PointerEvent) {
    const stroke = strokes.get(event.pointerId)
    if (!stroke) return
    const coalesced = event.getCoalescedEvents?.() ?? []
    for (const each of coalesced.length > 0 ? coalesced : [event]) {
      const { x, y } = position(each)
      const step = Math.hypot(x - stroke.x, y - stroke.y)
      stroke.travel += step
      if (drawn < ENOUGH && (drawn += step) >= ENOUGH) onfinish()
      if (tool === 'stamp') {
        stroke.x = x
        stroke.y = y
        if (stroke.travel > stampSize() * 1.1) {
          stroke.travel = 0
          press(x, y)
        }
      } else line(stroke, x, y)
    }
    if (tool !== 'stamp' && stroke.travel > 80) {
      stroke.travel = 0
      // 越往上画，声音越高
      playSound(twinkle(height(event)))
    }
    saveSoon()
  }

  const onup = (event: PointerEvent) => strokes.delete(event.pointerId)

  const height = (event: PointerEvent) => {
    const box = paper.getBoundingClientRect()
    return 1 - (event.clientY - box.top) / box.height
  }

  /** 经过中点连成曲线，线条不会有棱角 */
  function line(stroke: Stroke, x: number, y: number) {
    const midX = (stroke.x + x) / 2
    const midY = (stroke.y + y) / 2
    pen.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'
    pen.lineWidth = brush() * (tool === 'eraser' ? 2.4 : 1)
    if (tool === 'rainbow') {
      const shade = pen.createLinearGradient(stroke.midX, stroke.midY, midX, midY)
      const turn = Math.hypot(midX - stroke.midX, midY - stroke.midY) * 0.7
      for (const at of [0, 0.25, 0.5, 0.75, 1])
        shade.addColorStop(at, `hsl(${stroke.hue + turn * at} 88% 60%)`)
      // 起点和终点重合时渐变画不出来
      pen.strokeStyle = turn > 0 ? shade : `hsl(${stroke.hue} 88% 60%)`
      stroke.hue += turn
    } else pen.strokeStyle = crayons.find((c) => c.id === tool)?.paint ?? '#000'
    pen.beginPath()
    pen.moveTo(stroke.midX, stroke.midY)
    pen.quadraticCurveTo(stroke.x, stroke.y, midX, midY)
    pen.stroke()
    pen.globalCompositeOperation = 'source-over'
    Object.assign(stroke, { x, y, midX, midY })
  }

  function press(x: number, y: number) {
    const size = stampSize()
    pen.save()
    pen.translate(x, y)
    pen.rotate((Math.random() - 0.5) * 0.5)
    pen.drawImage(stampImages[stamp], -size / 2, -size / 2, size, size)
    pen.restore()
    playSound(pop(stamp))
    playSound(calls[animalIds[stamp]], 0.05)
    // 每盖一个换下一只
    stamp = (stamp + 1) % animalIds.length
  }

  function choose(next: Tool, name: string) {
    tool = next
    playSound(pop(2))
    speak(name)
  }

  function clear() {
    pen.save()
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.clearRect(0, 0, canvas.width, canvas.height)
    pen.restore()
  }

  async function newPaper() {
    if (paused || flipping) return
    strokes.clear()
    discarded = true
    playSound(swoosh)
    if (previous) {
      // 点错了，把刚才那张拿回来
      clear()
      place(previous.canvas, (previous.canvas.width / canvas.width) * side)
      page = previous.page
      previous = null
      speak('拿回来啦！')
    } else {
      const next = (page + 1) % book.length
      speak(book.length > 1 ? `换一张！${book[next].say}` : '换一张新的纸！')
      const old = { canvas: copy(canvas), page }
      sheets.set(page, old.canvas)
      flipping = true
      await canvas
        .animate(
          [
            { transform: 'translate(-50%, -50%)' },
            { transform: 'translate(-50%, -170%) rotate(-12deg)' },
          ],
          { duration: 380, easing: 'ease-in' },
        )
        .finished.catch(() => {})
      flipping = false
      clear()
      page = next
      const sheet = book.length > 1 && sheets.get(next)
      if (sheet) place(sheet, (sheet.width / canvas.width) * side)
      // 只有一张白纸时，再点一下是拿回刚才的画
      if (book.length === 1) previous = old
    }
    saveSoon()
  }

  $effect(() => {
    if (paused) strokes.clear()
  })
</script>

<div class="desk">
  <div
    class="paper"
    bind:this={paper}
    role="img"
    aria-label="画纸"
    onpointerdown={ondown}
    onpointermove={onmove}
    onpointerup={onup}
    onpointercancel={onup}
  >
    <canvas bind:this={canvas}></canvas>
    {#if book[page].lines && !flipping}
      <!-- 线条盖在颜色上面，怎么涂都看得见 -->
      <svg class="lines" viewBox="0 0 400 400" style="width:{art}px" aria-hidden="true">
        {@html book[page].lines}
      </svg>
    {/if}
  </div>

  <div class="tools">
    {#each crayons as crayon (crayon.id)}
      <button
        aria-label={crayon.name}
        aria-pressed={tool === crayon.id}
        onclick={() => choose(crayon.id, crayon.name)}
      >
        <svg viewBox="0 0 60 60">
          <g transform="rotate(35 30 30)">
            <path d="M20 22 27 5q3-5 6 0l7 17Z" fill={crayon.paint} />
            <rect x="18" y="21" width="24" height="38" rx="4" fill={crayon.paint} />
            <path d="M18 29h24M18 51h24" stroke="#ffffffa0" stroke-width="4" />
          </g>
        </svg>
      </button>
    {/each}
    <button aria-label="彩虹笔" aria-pressed={tool === 'rainbow'} onclick={() => choose('rainbow', '彩虹笔')}>
      <svg viewBox="0 0 60 60" fill="none" stroke-width="7">
        <path d="M6 46a24 24 0 0 1 48 0" stroke="#ec4141" />
        <path d="M13 46a17 17 0 0 1 34 0" stroke="#ffc53d" />
        <path d="M20 46a10 10 0 0 1 20 0" stroke="#3d8fe8" />
      </svg>
    </button>
    <button aria-label="小动物印章" aria-pressed={tool === 'stamp'} onclick={() => choose('stamp', '小动物印章')}>
      <img src={animals[animalIds[stamp]].image} alt="" draggable="false" />
    </button>
    <button aria-label="橡皮" aria-pressed={tool === 'eraser'} onclick={() => choose('eraser', '橡皮')}>
      <svg viewBox="0 0 60 60">
        <g transform="rotate(-35 30 30)">
          <rect x="6" y="18" width="48" height="25" rx="6" fill="#ff9fbd" />
          <path d="M26 18h22a6 6 0 0 1 6 6v13a6 6 0 0 1-6 6H26Z" fill="#6db3f0" />
        </g>
      </svg>
    </button>
    <button class="new" aria-label={previous ? '拿回刚才的画' : '换一张纸'} onclick={newPaper}>
      <svg viewBox="0 0 60 60" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
        {#if previous}
          <path d="M20 14 8 26l12 12M9 26h26q15 0 15 13t-15 11H24" stroke="#e2683f" />
        {:else}
          <path d="M13 6h24l12 12v36H13Z" fill="#fff" stroke="#8a7480" />
          <path d="M37 6v12h12" stroke="#8a7480" />
          <path d="M31 28v16M23 36h16" stroke="#3f9d3c" />
        {/if}
      </svg>
    </button>
  </div>
</div>

<style>
  .desk {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: calc(var(--safe-top) + 12px) calc(var(--safe-right) + 12px) calc(var(--safe-bottom) + 12px)
      calc(var(--safe-left) + 12px);
    touch-action: none;
  }

  .paper {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow: hidden;
    border-radius: 26px;
    background: #fffefb;
    box-shadow: 0 6px 0 #4a344026;
    touch-action: none;
    cursor: crosshair;
  }

  canvas {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }

  .lines {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    fill: none;
    stroke: #6b5a66;
    stroke-width: 7;
    stroke-linecap: round;
    stroke-linejoin: round;
    pointer-events: none;
  }

  .tools {
    --tool: min(17vw, 10vh, 84px);
    display: grid;
    grid-template-columns: repeat(5, var(--tool));
    justify-content: center;
    gap: 8px min(2vw, 14px);
  }

  .tools button {
    height: var(--tool);
    padding: 13%;
    border-radius: 28%;
    background: #ffffffd9;
    transition: transform 0.15s;
  }

  .tools button[aria-pressed='true'] {
    background: #fff;
    box-shadow: 0 0 0 5px #ff7fa8;
    transform: scale(1.06);
  }

  .tools svg,
  .tools img {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  /* 横屏：工具竖着排在右边 */
  @media (orientation: landscape) {
    .desk {
      flex-direction: row;
    }

    .tools {
      --tool: min(9vw, calc((100vh - 72px) / 5), 100px);
      grid-template-columns: repeat(2, var(--tool));
      align-content: center;
      gap: 10px;
    }
  }
</style>
