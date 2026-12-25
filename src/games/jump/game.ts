import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'jump',
  name: '顶砖块',
  order: 21,
  icon,
  color: '#f9b87f',
  load: () => import('./Jump.svelte'),
} satisfies Game
