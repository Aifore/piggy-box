import type { ColorId } from '../../art/foods'
import { svgImage } from '../../lib/svg'

const FACE = '#3b2b33'

/** 小猪的四个样子。和 BigPig 长得一样，只是画在画布上要用图片 */
function pig(pose: 'stand' | 'left' | 'right' | 'jump', happy: boolean) {
  const [a, b] = { stand: [306, 306], left: [290, 308], right: [308, 290], jump: [312, 312] }[pose]
  const arms =
    pose === 'jump'
      ? '<ellipse cx="66" cy="184" rx="17" ry="34" transform="rotate(-38 66 184)"/><ellipse cx="234" cy="184" rx="17" ry="34" transform="rotate(38 234 184)"/>'
      : '<ellipse cx="78" cy="222" rx="17" ry="30" transform="rotate(32 78 222)"/><ellipse cx="222" cy="222" rx="17" ry="30" transform="rotate(-32 222 222)"/>'
  const eyes = happy
    ? `<path d="M100 92q12-13 24 0M176 92q12-13 24 0" fill="none" stroke="${FACE}" stroke-width="7" stroke-linecap="round"/>`
    : `<g fill="${FACE}"><circle cx="112" cy="90" r="11"/><circle cx="188" cy="90" r="11"/></g><g fill="#fff"><circle cx="116" cy="86" r="4"/><circle cx="192" cy="86" r="4"/></g>`
  const mouth =
    happy || pose === 'jump'
      ? '<ellipse cx="150" cy="162" rx="30" ry="20" fill="#8c2f4a"/><path d="M128 171Q150 153 172 171Q150 191 128 171Z" fill="#ff7f93"/>'
      : '<path d="M132 156q18 14 36 0" fill="none" stroke="#b54f6d" stroke-width="7" stroke-linecap="round"/>'
  return svgImage(
    `<g fill="#f08ba6"><ellipse cx="104" cy="${a}" rx="28" ry="15"/><ellipse cx="196" cy="${b}" rx="28" ry="15"/></g>
    <ellipse cx="150" cy="240" rx="80" ry="68" fill="#ff9fb5"/><ellipse cx="150" cy="250" rx="52" ry="46" fill="#ffd3dd"/>
    <g fill="#ffb3c4">${arms}</g>
    <path d="M88 66Q72 16 98 18Q124 22 134 48Z" fill="#f08ba6"/><path d="M212 66Q228 16 202 18Q176 22 166 48Z" fill="#f08ba6"/>
    <ellipse cx="150" cy="116" rx="92" ry="80" fill="#ffb3c4"/>
    <g fill="#ff93ac"><circle cx="82" cy="136" r="15"/><circle cx="218" cy="136" r="15"/></g>
    ${eyes}
    <ellipse cx="150" cy="116" rx="32" ry="22" fill="#f58ea8"/><ellipse cx="138" cy="116" rx="6" ry="9" fill="#b54f6d"/><ellipse cx="162" cy="116" rx="6" ry="9" fill="#b54f6d"/>
    ${mouth}`,
    '-5 12 310 310',
  )
}

/** 砖块的底子：边、面、高光三种颜色 */
type Paint = readonly [edge: string, body: string, light: string]
const gold: Paint = ['#d18a1c', '#ffc53d', '#ffe08a']
const paints: Record<ColorId, Paint> = {
  red: ['#b92f2f', '#f05a5a', '#ff9d97'],
  yellow: ['#d9a800', '#ffdf4d', '#fff1a3'],
  green: ['#33803a', '#5cbb5a', '#a2e09a'],
  orange: ['#cc6410', '#ff9638', '#ffc78f'],
  purple: ['#6a3ba6', '#a06fdd', '#cfb0f5'],
}

const brick = ([edge, body, light]: Paint, inside: string) =>
  svgImage(
    `<rect x="4" y="4" width="192" height="192" rx="40" fill="${edge}"/><rect x="14" y="12" width="172" height="168" rx="32" fill="${body}"/>
    <path d="M44 32H132" stroke="${light}" stroke-width="13" stroke-linecap="round"/>
    <g fill="${edge}"><circle cx="36" cy="160" r="6"/><circle cx="164" cy="160" r="6"/><circle cx="164" cy="34" r="6"/></g>${inside}`,
  )

/** 醒着的砖块里还有东西；空了就睡着，不用认字也看得懂 */
const awake = `<g fill="${FACE}"><circle cx="68" cy="94" r="11"/><circle cx="132" cy="94" r="11"/></g><g fill="#fff"><circle cx="72" cy="90" r="4"/><circle cx="136" cy="90" r="4"/></g><path d="M80 122q20 20 40 0" fill="none" stroke="${FACE}" stroke-width="8" stroke-linecap="round"/><g fill="#fff" opacity=".3"><circle cx="46" cy="118" r="10"/><circle cx="154" cy="118" r="10"/></g>`
const asleep =
  '<path d="M56 98q12 11 24 0M120 98q12 11 24 0" fill="none" stroke="#7d6a5b" stroke-width="7" stroke-linecap="round"/><ellipse cx="100" cy="126" rx="8" ry="6" fill="#7d6a5b"/>'
/** 白色的小窗，里面贴图片 */
const pane = '<rect x="26" y="26" width="148" height="142" rx="28" fill="#fffaf0"/>'

/** 终点的小房子。门开了就能回家 */
const house = (open: boolean) =>
  svgImage(
    `<rect x="136" y="26" width="22" height="48" rx="4" fill="#b5654a"/><rect x="34" y="84" width="132" height="114" rx="8" fill="#fff3e0"/>
    <path d="M12 96 100 16 188 96Z" fill="#ef6f5e" stroke="#ef6f5e" stroke-width="14" stroke-linejoin="round"/>
    <path d="M100 48c-7-11-23-4-18 9 3 8 18 18 18 18s15-10 18-18c5-13-11-20-18-9Z" fill="#fff"/>
    ${
      open
        ? '<path d="M70 198V142a30 30 0 0 1 60 0V198Z" fill="#ffd95e"/><path d="M80 198V146a20 20 0 0 1 40 0V198Z" fill="#fff3b0"/><path d="M70 142 46 150V198H70Z" fill="#a8693d"/>'
        : '<path d="M70 198V142a30 30 0 0 1 60 0V198Z" fill="#a8693d"/><path d="M100 114V198" stroke="#8a5430" stroke-width="4"/><circle cx="117" cy="160" r="6" fill="#ffd95e"/>'
    }
    <g fill="${open ? '#ffe98a' : '#bfe6f5'}" stroke="#e2c8a4" stroke-width="4"><rect x="42" y="112" width="20" height="24" rx="5"/><rect x="138" y="112" width="20" height="24" rx="5"/></g>`,
  )

/** 指一指该往右边走 */
const arrow = svgImage(
  '<circle cx="100" cy="106" r="88" fill="#4a344026"/><circle cx="100" cy="98" r="88" fill="#fff"/><path d="M54 98h88M108 60l38 38-38 38" fill="none" stroke="#e2683f" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>',
)

/** 朝右飞的乌鸦，翅膀一上一下 */
const crow = (up: boolean) =>
  svgImage(
    `<path d="M44 112 6 92 14 122 4 142 46 132Z" fill="#3d3b52"/>
    <ellipse cx="92" cy="118" rx="56" ry="38" fill="#4c4a66"/><circle cx="142" cy="92" r="32" fill="#4c4a66"/>
    <path d="M168 82 198 96 168 108Z" fill="#ffb02e"/>
    <circle cx="150" cy="86" r="11" fill="#fff"/><circle cx="153" cy="87" r="6" fill="${FACE}"/>
    <circle cx="134" cy="106" r="7" fill="#e58aa6"/>
    <path d="${up ? 'M62 112Q36 44 78 30Q112 60 112 114Z' : 'M60 112Q44 176 84 184Q116 156 112 112Z'}" fill="#64618a"/>`,
  )

export const sprites = {
  stand: pig('stand', false),
  standHappy: pig('stand', true),
  left: pig('left', false),
  right: pig('right', false),
  jump: pig('jump', false),
  awake: brick(gold, awake),
  asleep: brick(['#b09a86', '#d3c1ae', '#e6d9ca'], asleep),
  window: brick(gold, pane),
  red: brick(paints.red, awake),
  yellow: brick(paints.yellow, awake),
  green: brick(paints.green, awake),
  orangeBrick: brick(paints.orange, awake),
  purple: brick(paints.purple, awake),
  house: house(false),
  houseOpen: house(true),
  arrow,
  crowUp: crow(true),
  crowDown: crow(false),
} as const

export type SpriteId = keyof typeof sprites

/** 橙色的砖不能就叫 orange，那是橘子 */
export const colorBrick = (color: ColorId): SpriteId => (color === 'orange' ? 'orangeBrick' : color)
