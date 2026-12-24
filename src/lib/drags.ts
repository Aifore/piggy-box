/** 能被拖着走的东西。用 $state 创建，界面会跟着动。 */
export interface DragItem {
  /** done 表示已经放好或吃掉，不能再拖 */
  state: 'ready' | 'held' | 'done'
  /** 离开自己位置的距离 */
  x: number
  y: number
  /** 被点或者被退回来的次数，用来重放小跳动画 */
  hops: number
}

export const atRest = (): DragItem => ({ state: 'ready', x: 0, y: 0, hops: 0 })

interface Point {
  x: number
  y: number
}

interface Rules<T extends DragItem> {
  grab?: (item: T) => void
  /** 拖动中。返回 true 表示已经处理好了，这根手指不再管它 */
  move?: (item: T, at: Point, element: HTMLElement) => boolean
  /** 松手。返回 true 表示已经处理好了，否则它自己回到原位 */
  drop: (item: T, at: Point, element: HTMLElement) => boolean
  /** 只是点了一下，没有拖。不写就只是原地跳一下 */
  tap?: (item: T) => void
}

/** 移动小于这个距离算“点一下” */
const TAP = 12

export function putBack(item: DragItem) {
  item.state = 'ready'
  item.x = item.y = 0
}

/** 每根手指可以各拖一个，互不影响 */
export class Drags<T extends DragItem> {
  #fingers = new Map<number, { item: T; startX: number; startY: number; moved: boolean }>()

  constructor(private rules: Rules<T>) {}

  down(event: PointerEvent, item: T) {
    if (item.state !== 'ready' || event.button !== 0) return
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    this.#fingers.set(event.pointerId, {
      item,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    })
    item.state = 'held'
    this.rules.grab?.(item)
  }

  move(event: PointerEvent) {
    const finger = this.#fingers.get(event.pointerId)
    if (!finger) return
    const { item } = finger
    item.x = event.clientX - finger.startX
    item.y = event.clientY - finger.startY
    if (Math.hypot(item.x, item.y) > TAP) finger.moved = true
    const at = { x: event.clientX, y: event.clientY }
    if (finger.moved && this.rules.move?.(item, at, event.currentTarget as HTMLElement))
      this.#fingers.delete(event.pointerId)
  }

  up(event: PointerEvent) {
    const finger = this.#fingers.get(event.pointerId)
    if (!finger) return
    this.#fingers.delete(event.pointerId)
    const { item, moved } = finger
    if (!moved) {
      putBack(item)
      item.hops++
      this.rules.tap?.(item)
      return
    }
    const at = { x: event.clientX, y: event.clientY }
    if (!this.rules.drop(item, at, event.currentTarget as HTMLElement)) putBack(item)
  }

  cancel(pointerId: number) {
    const finger = this.#fingers.get(pointerId)
    this.#fingers.delete(pointerId)
    if (finger?.item.state === 'held') putBack(finger.item)
  }

  cancelAll() {
    for (const id of [...this.#fingers.keys()]) this.cancel(id)
  }
}

export function centerOf(element: Element): Point & { size: number } {
  const box = element.getBoundingClientRect()
  return {
    x: box.left + box.width / 2,
    y: box.top + box.height / 2,
    size: Math.min(box.width, box.height),
  }
}

/** 让元素从现在的位置飞到目标中心 */
export function flyTo(item: DragItem, element: Element, target: Point) {
  const now = centerOf(element)
  item.x += target.x - now.x
  item.y += target.y - now.y
}
