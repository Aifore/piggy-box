import { shapes } from '../../art/shapes'
import { colorBrick, sprites, type SpriteId } from './art'
import {
  DIZZY,
  isAnimal,
  PIG,
  pictures,
  SPARK_LIFE,
  STAR_LIFE,
  THING,
  type Brick,
  type Puddle,
  type ThingId,
  type World,
} from './world'

const SPRITE = 256
const sparkColors = ['#ffd033', '#fff3b0', '#ff8fb1', '#ffffff', '#7ddc7a']

type PictureId = SpriteId | ThingId | 'star'

/** 先把 SVG 画成位图再反复贴，老一点的平板也能流畅 */
export class Painter {
  #g: CanvasRenderingContext2D
  #pictures = new Map<PictureId, HTMLCanvasElement>()

  constructor(
    private canvas: HTMLCanvasElement,
    things: readonly ThingId[],
  ) {
    this.#g = canvas.getContext('2d')!
    for (const [id, src] of Object.entries(sprites)) this.#load(id as SpriteId, src)
    for (const id of things) this.#load(id, pictures[id].image)
    this.#load('star', shapes.star.image)
  }

  #load(id: PictureId, src: string) {
    const image = new Image()
    image.onload = () => {
      const bitmap = document.createElement('canvas')
      bitmap.width = bitmap.height = SPRITE
      bitmap.getContext('2d')!.drawImage(image, 0, 0, SPRITE, SPRITE)
      this.#pictures.set(id, bitmap)
    }
    image.src = src
  }

  resize(width: number, height: number) {
    const ratio = Math.min(devicePixelRatio, 2)
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.#g.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  draw(world: World) {
    const g = this.#g
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    g.clearRect(0, 0, width, height)
    const { size, ground, pig, crow, house, view } = world
    // 走路的关里，画面跟着小猪往前移
    g.save()
    g.translate(-world.cam * size, 0)
    if (house) this.#bushes(world)
    this.#ground(world, height)
    for (const puddle of world.puddles) this.#puddle(world, puddle)
    if (house) {
      if (house.ready) this.#glow(world, house.x, 1.3, 1.5)
      this.#picture(world, house.ready ? 'houseOpen' : 'house', house.x, 1.27, 2.6)
    }

    if (crow && crow.wait <= 0) {
      const turn = crow.dizzy === null ? 0 : (crow.dizzy / DIZZY) * Math.PI * 4
      const bob = Math.sin(crow.age * 4) * 0.06
      const wing = Math.floor(crow.age * 5) % 2 ? 'crowUp' : 'crowDown'
      this.#picture(world, wing, crow.x, crow.h + bob, 0.9, { angle: turn, flip: crow.dir < 0 })
    }

    for (const brick of world.bricks) {
      const bump = brick.bumped < 0.25 ? Math.sin((brick.bumped / 0.25) * Math.PI) * 0.28 : 0
      // 一点就晃一下，让孩子知道点到了
      const wobble = brick.tapped < 0.4 ? Math.sin(brick.tapped * 32) * 0.09 * (1 - brick.tapped / 0.4) : 0
      const beat = world.hinted === brick ? this.#glow(world, brick.x, brick.bottom + 0.5, 0.75) : 0
      this.#brick(world, brick, brick.bottom + 0.5 + bump, 1 + beat * 0.14, wobble)
    }

    for (const t of world.things) {
      this.#shadow(world, t.x, t.h, 0.3)
      // 刚蹦出来时从小变大
      const grow = Math.min(1, 0.4 + t.age * 2.5)
      const tilt = isAnimal(t.id) ? Math.sin(t.age * 8) * (t.h > 0 ? 0.14 : 0.03) : t.angle
      this.#picture(world, t.id, t.x, t.h + THING / 2, THING * grow, { angle: tilt })
    }

    for (const s of world.stars) {
      g.globalAlpha = Math.min(1, STAR_LIFE - s.age)
      this.#picture(world, 'star', s.x, s.h + 0.3, 0.6 * Math.min(1, 0.4 + s.age * 3), { angle: Math.sin(s.age * 5) * 0.2 })
    }
    g.globalAlpha = 1

    this.#shadow(world, pig.x, pig.h, 0.42)
    let pose: SpriteId = pig.happy > 0 ? 'standHappy' : 'stand'
    if (pig.air) pose = 'jump'
    else if (pig.dir !== 0) pose = Math.floor(pig.stride * 2.4) % 2 ? 'left' : 'right'
    // 起跳时拉长一点，站着时轻轻呼吸
    const stretch = pig.air ? Math.max(-0.06, Math.min(0.08, pig.v * 0.012)) : Math.sin(performance.now() / 420) * 0.012
    const hop = pig.dir !== 0 && !pig.air ? Math.abs(Math.sin(pig.stride * 2.4 * Math.PI)) * 0.05 : 0
    const tall = PIG * (1 + stretch)
    this.#picture(world, pose, pig.x, pig.h + hop + tall / 2, PIG * (1 - stretch), {
      angle: pig.air ? 0 : pig.dir * 0.09,
      tall,
    })
    // 泡在水坑里，水没过脚
    if (pig.dip > 0) for (const puddle of world.puddles) this.#puddle(world, puddle, true)

    for (const s of world.sparks) {
      g.globalAlpha = 1 - s.age / SPARK_LIFE
      g.fillStyle = s.color < 0 ? '#6cc3ef' : sparkColors[s.color % sparkColors.length]
      g.beginPath()
      g.arc(s.x * size, ground - s.h * size, s.r * size, 0, Math.PI * 2)
      g.fill()
    }
    g.strokeStyle = '#fff'
    for (const m of world.marks) {
      const t = m.age / 0.5
      g.globalAlpha = 1 - t
      g.lineWidth = 5 * (1 - t) + 1
      g.beginPath()
      g.arc(m.x * size, ground - m.h * size, size * (0.12 + t * 0.35), 0, Math.PI * 2)
      g.stroke()
    }
    g.globalAlpha = 1
    g.restore()

    if (world.pointer !== 0) {
      const sway = Math.sin(performance.now() / 180) * 0.08
      const x = world.pointer > 0 ? world.cam + view - 0.65 + sway : world.cam + 0.65 - sway
      g.save()
      g.translate(-world.cam * size, 0)
      this.#picture(world, 'arrow', x, 1.6, 0.9, { flip: world.pointer < 0 })
      g.restore()
    }
  }

  /** 一闪一闪的光，返回这会儿有多亮 */
  #glow({ size, ground }: World, x: number, h: number, r: number) {
    const g = this.#g
    const beat = (Math.sin(performance.now() / 130) + 1) / 2
    g.fillStyle = `rgba(255, 249, 190, ${0.35 + beat * 0.45})`
    g.beginPath()
    g.arc(x * size, ground - h * size, size * r * (1 + beat * 0.12), 0, Math.PI * 2)
    g.fill()
    return beat
  }

  #brick(world: World, brick: Brick, h: number, size: number, angle: number) {
    if (!world.isAwake(brick)) {
      this.#picture(world, 'asleep', brick.x, h, size, { angle })
      return
    }
    // 看图的关小窗一直开着；记位置的关像翻牌一样打开、合上
    const always = brick.label !== null && !brick.color && brick.inside.length === 0
    const open = always ? 1 : brick.open
    const wide = size * Math.max(0.04, Math.abs(1 - open * 2))
    if (open > 0.5 && brick.label) {
      this.#picture(world, 'window', brick.x, h, wide, { angle, tall: size })
      this.#picture(world, brick.label, brick.x, h + 0.02, wide * 0.64, { angle, tall: size * 0.64 })
    } else this.#picture(world, brick.color ? colorBrick(brick.color) : 'awake', brick.x, h, wide, { angle, tall: size })
  }

  /** 远处的灌木走得慢一些，看得出在往前走 */
  #bushes({ size, ground, cam, span }: World) {
    const g = this.#g
    g.fillStyle = '#8fce78'
    for (let i = 0; i * 2.3 < span; i++) {
      const x = i * 2.3 + cam * 0.4
      const r = 0.42 + ((i * 5) % 4) * 0.09
      g.beginPath()
      for (const [dx, k] of [[-0.45, 0.75], [0, 1], [0.45, 0.7]]) {
        g.moveTo((x + dx) * size, ground)
        g.arc((x + dx) * size, ground, r * k * size, 0, Math.PI * 2)
      }
      g.fill()
    }
  }

  #puddle({ size, ground }: World, { x, w }: Puddle, front = false) {
    const g = this.#g
    const basin = (rx: number, ry: number) => {
      g.beginPath()
      g.ellipse(x * size, ground - size * 0.07, rx * size, ry * size, 0, 0, Math.PI)
      g.fill()
    }
    if (front) {
      g.fillStyle = '#6cc3efb0'
      basin(w / 2, 0.42)
      return
    }
    g.fillStyle = '#a86f42'
    basin(w / 2 + 0.1, 0.52)
    g.fillStyle = '#6cc3ef'
    basin(w / 2, 0.42)
    g.strokeStyle = '#c9ecfb'
    g.lineWidth = size * 0.045
    g.lineCap = 'round'
    g.beginPath()
    for (const [dx, y] of [[-0.25, 0.06], [0.12, 0.16]]) {
      g.moveTo((x + dx * w) * size, ground + y * size)
      g.lineTo((x + dx * w + 0.28) * size, ground + y * size)
    }
    g.stroke()
  }

  #ground({ ground, size, cam, view }: World, height: number) {
    const g = this.#g
    const left = cam * size
    const width = view * size
    // 草地比脚底高一点点，看起来站在草里
    const top = ground - size * 0.06
    g.fillStyle = '#c98e5a'
    g.fillRect(left, top, width, height - top)
    g.fillStyle = '#b67c4a'
    for (let i = Math.floor(cam / 0.9) - 1; i * 0.9 < cam + view; i++) {
      const y = top + size * (0.55 + (((i + 5) * 7) % 5) * 0.16)
      g.beginPath()
      g.ellipse((i + 0.4) * size * 0.9, y, size * 0.1, size * 0.06, 0, 0, Math.PI * 2)
      g.fill()
    }
    // 草的下沿是一个个小圆弧
    const r = size * 0.2
    g.fillStyle = '#6fbf57'
    g.fillRect(left, top, width, size * 0.2)
    g.beginPath()
    for (let x = (Math.floor(cam / 0.4) * 2 + 1) * r; x < left + width + r; x += r * 2) {
      g.moveTo(x + r, top + size * 0.2)
      g.arc(x, top + size * 0.2, r, 0, Math.PI)
    }
    g.fill()
    g.fillStyle = '#93d87a'
    g.fillRect(left, top, width, size * 0.08)
  }

  #shadow({ size, ground }: World, x: number, h: number, r: number) {
    const g = this.#g
    const small = 1 / (1 + h * 0.5)
    g.fillStyle = `rgba(74, 52, 64, ${0.2 * small})`
    g.beginPath()
    g.ellipse(x * size, ground, r * size * small, size * 0.07 * small, 0, 0, Math.PI * 2)
    g.fill()
  }

  /** x、h 是图片中心的位置 */
  #picture(
    { size, ground }: World,
    id: PictureId,
    x: number,
    h: number,
    wide: number,
    { angle = 0, flip = false, tall = wide } = {},
  ) {
    const picture = this.#pictures.get(id)
    if (!picture) return
    const g = this.#g
    g.save()
    g.translate(x * size, ground - h * size)
    if (flip) g.scale(-1, 1)
    g.rotate(angle)
    g.drawImage(picture, (-wide / 2) * size, (-tall / 2) * size, wide * size, tall * size)
    g.restore()
  }
}
