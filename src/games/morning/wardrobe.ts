import boots from '../../art/things/boots.svg'
import hat from '../../art/things/hat.svg'
import scarf from '../../art/things/scarf.svg'
import shirt from '../../art/things/shirt.svg'

/** 衣物，以及穿在小猪身上的位置（BigPig 的坐标） */
export const wardrobe = {
  boots: { name: '雨靴', image: boots, x: 66, y: 234, width: 168, height: 108 },
  shirt: { name: '衣服', image: shirt, x: 48, y: 164, width: 204, height: 152 },
  scarf: { name: '围巾', image: scarf, x: 82, y: 160, width: 136, height: 124 },
  hat: { name: '帽子', image: hat, x: 72, y: -44, width: 156, height: 150 },
} as const

export type ClothesId = keyof typeof wardrobe
export const clothesIds = Object.keys(wardrobe) as ClothesId[]
