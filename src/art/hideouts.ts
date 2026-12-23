import barrel from './hideouts/barrel.svg'
import basket from './hideouts/basket.svg'
import box from './hideouts/box.svg'
import bush from './hideouts/bush.svg'
import gift from './hideouts/gift.svg'
import pot from './hideouts/pot.svg'
import stump from './hideouts/stump.svg'
import tent from './hideouts/tent.svg'
import umbrella from './hideouts/umbrella.svg'

export const hideouts = {
  bush: { name: '草丛', image: bush },
  box: { name: '纸箱', image: box },
  stump: { name: '树桩', image: stump },
  basket: { name: '篮子', image: basket },
  pot: { name: '花盆', image: pot },
  gift: { name: '礼物盒', image: gift },
  tent: { name: '帐篷', image: tent },
  barrel: { name: '木桶', image: barrel },
  umbrella: { name: '雨伞', image: umbrella },
} as const

export type HideoutId = keyof typeof hideouts
export const hideoutIds = Object.keys(hideouts) as HideoutId[]
