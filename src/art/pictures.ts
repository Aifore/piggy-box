import boat from './pictures/boat.svg'
import cake from './pictures/cake.svg'
import car from './pictures/car.svg'
import farm from './pictures/farm.svg'
import rocket from './pictures/rocket.svg'

/** 400×400 的方形图画 */
export const pictures = {
  farm: { name: '小猪的农场', image: farm },
  boat: { name: '小猫的帆船', image: boat },
  car: { name: '小狗的汽车', image: car },
  rocket: { name: '青蛙的火箭', image: rocket },
  cake: { name: '生日蛋糕', image: cake },
} as const

export type PictureId = keyof typeof pictures
export const pictureIds = Object.keys(pictures) as PictureId[]
