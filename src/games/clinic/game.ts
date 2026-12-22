import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'clinic',
  name: '小医生',
  order: 17,
  icon,
  color: '#a5e3d4',
  load: () => import('./Clinic.svelte'),
} satisfies Game
