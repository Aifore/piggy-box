import circle from './shapes/circle.svg'
import heart from './shapes/heart.svg'
import moon from './shapes/moon.svg'
import square from './shapes/square.svg'
import star from './shapes/star.svg'
import triangle from './shapes/triangle.svg'

export const shapes = {
  circle: { name: '圆形', image: circle },
  square: { name: '正方形', image: square },
  triangle: { name: '三角形', image: triangle },
  star: { name: '星星', image: star },
  heart: { name: '爱心', image: heart },
  moon: { name: '月亮', image: moon },
} as const

export type ShapeId = keyof typeof shapes
export const shapeIds = Object.keys(shapes) as ShapeId[]
