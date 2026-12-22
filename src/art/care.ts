import bandage from './care/bandage.svg'
import cup from './care/cup.svg'
import patch from './care/patch.svg'
import tissue from './care/tissue.svg'
import scarf from './things/scarf.svg'

/** 小医生药箱里的东西 */
export const care = {
  bandage: { name: '创可贴', image: bandage },
  patch: { name: '退热贴', image: patch },
  tissue: { name: '纸巾', image: tissue },
  cup: { name: '温水', image: cup },
  scarf: { name: '围巾', image: scarf },
} as const

export type CareId = keyof typeof care
export const careIds = Object.keys(care) as CareId[]
