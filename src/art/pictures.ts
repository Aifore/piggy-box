import boat from './pictures/boat.svg'
import cake from './pictures/cake.svg'
import car from './pictures/car.svg'
import farm from './pictures/farm.svg'
import night from './pictures/night.svg'
import picnic from './pictures/picnic.svg'
import rocket from './pictures/rocket.svg'
import sea from './pictures/sea.svg'

/** 400×400 的方形图画 */
export const pictures = {
  farm: { name: '小猪的农场', image: farm },
  boat: { name: '小猫的帆船', image: boat },
  car: { name: '小狗的汽车', image: car },
  rocket: { name: '青蛙的火箭', image: rocket },
  cake: { name: '生日蛋糕', image: cake },
  sea: { name: '小鸭子的潜水艇', image: sea },
  night: { name: '小羊睡觉觉', image: night },
  picnic: { name: '大家去野餐', image: picnic },
} as const

export type PictureId = keyof typeof pictures
export const pictureIds = Object.keys(pictures) as PictureId[]
