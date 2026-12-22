import { animalIds, animals, type AnimalId } from '../../art/animals'
import { DROP_LIFE, type World } from './world'

const palette = ['#ff8fb1', '#ffc24d', '#7ddc7a', '#6cb8ff', '#b79bff']
const SPRITE = 256

function sprite(draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SPRITE
  draw(canvas.getContext('2d')!)
  return canvas
}

const bubbleSprite = (color: string) =>
  sprite((g) => {
    const c = SPRITE / 2
    const r = c - 4
    const body = g.createRadialGradient(c, c, r * 0.35, c, c, r)
    body.addColorStop(0, `${color}26`)
    body.addColorStop(0.75, `${color}66`)
    body.addColorStop(1, `${color}e6`)
    g.fillStyle = body
    g.beginPath()
    g.arc(c, c, r, 0, Math.PI * 2)
    g.fill()
    g.strokeStyle = '#ffffffd9'
    g.lineWidth = 5
    g.stroke()
    g.lineCap = 'round'
    g.strokeStyle = '#fffffff2'
    g.lineWidth = 15
    g.beginPath()
    g.arc(c, c, r * 0.76, Math.PI * 1.08, Math.PI * 1.36)
    g.stroke()
    g.beginPath()
    g.arc(c, c, r * 0.76, Math.PI * 1.47, Math.PI * 1.475)
    g.stroke()
  })

/**
 * 先把图案画成位图再反复贴，比每帧重画渐变和 SVG 快得多，
 * 老一点的安卓平板也能流畅。
 */
export class Painter {
  #g: CanvasRenderingContext2D
  #bubbles = palette.map(bubbleSprite)
  #animals = new Map<AnimalId, HTMLCanvasElement>()

  constructor(private canvas: HTMLCanvasElement) {
    this.#g = canvas.getContext('2d')!
    for (const id of animalIds) {
      const image = new Image()
      image.onload = () =>
        this.#animals.set(
          id,
          sprite((g) => g.drawImage(image, 0, 0, SPRITE, SPRITE)),
        )
      image.src = animals[id].image
    }
  }

  resize(width: number, height: number) {
    const ratio = Math.min(devicePixelRatio, 2)
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.#g.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  draw(world: World) {
    const g = this.#g
    g.clearRect(0, 0, world.width, world.height)

    for (const b of world.bubbles) {
      const squash = Math.sin(b.phase * 3) * 0.03
      if (b.animal) this.#animal(b.animal, b.x, b.y, b.r * 1.15, Math.sin(b.phase * 1.7) * 0.12)
      const w = b.r * 2 * (1 + squash)
      const h = b.r * 2 * (1 - squash)
      g.drawImage(this.#bubbles[b.color], b.x - w / 2, b.y - h / 2, w, h)
    }

    for (const d of world.drops) {
      g.globalAlpha = 1 - d.age / DROP_LIFE
      g.fillStyle = palette[d.color]
      g.beginPath()
      g.arc(d.x, d.y, d.r, 0, Math.PI * 2)
      g.fill()
    }
    g.globalAlpha = 1

    for (const c of world.critters) {
      // 从泡泡里的大小弹到最大，略微过头再回来
      const grow = Math.min(1, c.age / 0.3)
      const size = c.size * (0.6 + 0.4 * grow + 0.18 * Math.sin(grow * Math.PI))
      this.#animal(c.animal, c.x, c.y, size, Math.sin(c.age * 11) * 0.2)
    }
  }

  #animal(id: AnimalId, x: number, y: number, size: number, angle: number) {
    const image = this.#animals.get(id)
    if (!image) return
    const g = this.#g
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.drawImage(image, -size / 2, -size / 2, size, size)
    g.restore()
  }
}
