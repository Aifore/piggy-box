import { shapes } from '../../art/shapes'
import { sprites, type SpriteId } from './art'
import { DIZZY, isAnimal, PIG, pictures, SPARK_LIFE, STAR_LIFE, THING, type ThingId, type World } from './world'

const SPRITE = 256
const sparkColors = ['#ffd033', '#fff3b0', '#ff8fb1', '#ffffff', '#7ddc7a']

type PictureId = SpriteId | ThingId | 'star'

/** 先把 SVG 画成位图再反复贴，老一点的平板也能流畅 */
export class Painter {
  #g: CanvasRenderingContext2D
  #pictures = new Map<PictureId, HTMLCanvasElement>()

  constructor(
    private canvas: HTMLCanvasElement,
    wanted: readonly ThingId[],
  ) {
    this.#g = canvas.getContext('2d')!
    for (const [id, src] of Object.entries(sprites)) this.#load(id as SpriteId, src)
    for (const id of wanted) this.#load(id, pictures[id].image)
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
    this.#ground(world, width, height)

    const { size, ground, pig, crow } = world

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
      const beat = world.hinted === brick ? (Math.sin(performance.now() / 130) + 1) / 2 : 0
      if (beat > 0) {
        g.fillStyle = `rgba(255, 249, 190, ${0.35 + beat * 0.45})`
        g.beginPath()
        g.arc(brick.x * size, ground - (brick.bottom + 0.5) * size, size * (0.75 + beat * 0.1), 0, Math.PI * 2)
        g.fill()
      }
      this.#picture(world, brick.inside.length > 0 ? 'awake' : 'asleep', brick.x, brick.bottom + 0.5 + bump, 1 + beat * 0.14, {
        angle: wobble,
      })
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

    for (const s of world.sparks) {
      g.globalAlpha = 1 - s.age / SPARK_LIFE
      g.fillStyle = sparkColors[s.color % sparkColors.length]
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
  }

  #ground({ ground, size }: World, width: number, height: number) {
    const g = this.#g
    // 草地比脚底高一点点，看起来站在草里
    const top = ground - size * 0.06
    g.fillStyle = '#c98e5a'
    g.fillRect(0, top, width, height - top)
    g.fillStyle = '#b67c4a'
    for (let i = 0; i * size * 0.9 < width; i++) {
      const y = top + size * (0.55 + ((i * 7) % 5) * 0.16)
      g.beginPath()
      g.ellipse((i + 0.4) * size * 0.9, y, size * 0.1, size * 0.06, 0, 0, Math.PI * 2)
      g.fill()
    }
    // 草的下沿是一个个小圆弧
    const r = size * 0.2
    g.fillStyle = '#6fbf57'
    g.fillRect(0, top, width, size * 0.2)
    g.beginPath()
    for (let x = r; x < width + r; x += r * 2) {
      g.moveTo(x + r, top + size * 0.2)
      g.arc(x, top + size * 0.2, r, 0, Math.PI)
    }
    g.fill()
    g.fillStyle = '#93d87a'
    g.fillRect(0, top, width, size * 0.08)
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
