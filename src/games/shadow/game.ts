import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'shadow',
  name: '影子配对',
  order: 3,
  icon,
  color: '#9ad67c',
  load: () => import('./Shadow.svelte'),
} satisfies Game
