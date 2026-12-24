import type { Game } from '../types'
import icon from './icon.svg'

export default {
  id: 'jump',
  name: '顶砖块',
  order: 21,
  icon,
  color: '#f9b87f',
  // 先做三关试玩
  levels: 3,
  load: () => import('./Jump.svelte'),
} satisfies Game
