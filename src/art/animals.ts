import bird from './animals/bird.svg'
import cat from './animals/cat.svg'
import cow from './animals/cow.svg'
import dog from './animals/dog.svg'
import duck from './animals/duck.svg'
import frog from './animals/frog.svg'
import pig from './animals/pig.svg'
import sheep from './animals/sheep.svg'

/** 所有游戏共用的动物。图片都是 200×200 的正脸 SVG。 */
export const animals = {
  cat: { name: '小猫', image: cat },
  dog: { name: '小狗', image: dog },
  duck: { name: '小鸭子', image: duck },
  cow: { name: '奶牛', image: cow },
  frog: { name: '青蛙', image: frog },
  sheep: { name: '小羊', image: sheep },
  bird: { name: '小鸟', image: bird },
  pig: { name: '小猪', image: pig },
} as const

export type AnimalId = keyof typeof animals
export const animalIds = Object.keys(animals) as AnimalId[]
