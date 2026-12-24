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

/** 醒着的砖块里还有东西；空了就睡着，不用认字也看得懂 */
function brick(awake: boolean) {
  const [edge, body, light] = awake ? ['#d18a1c', '#ffc53d', '#ffe08a'] : ['#b09a86', '#d3c1ae', '#e6d9ca']
  const face = awake
    ? `<g fill="${FACE}"><circle cx="68" cy="94" r="11"/><circle cx="132" cy="94" r="11"/></g><g fill="#fff"><circle cx="72" cy="90" r="4"/><circle cx="136" cy="90" r="4"/></g><path d="M80 122q20 20 40 0" fill="none" stroke="${FACE}" stroke-width="8" stroke-linecap="round"/><g fill="#ff9d5c"><circle cx="46" cy="118" r="10"/><circle cx="154" cy="118" r="10"/></g>`
    : `<path d="M56 98q12 11 24 0M120 98q12 11 24 0" fill="none" stroke="#7d6a5b" stroke-width="7" stroke-linecap="round"/><ellipse cx="100" cy="126" rx="8" ry="6" fill="#7d6a5b"/>`
  return svgImage(
    `<rect x="4" y="4" width="192" height="192" rx="40" fill="${edge}"/><rect x="14" y="12" width="172" height="168" rx="32" fill="${body}"/>
    <path d="M44 32H132" stroke="${light}" stroke-width="13" stroke-linecap="round"/>
    <g fill="${edge}"><circle cx="36" cy="160" r="6"/><circle cx="164" cy="160" r="6"/><circle cx="164" cy="34" r="6"/></g>${face}`,
  )
}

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
  awake: brick(true),
  asleep: brick(false),
  crowUp: crow(true),
  crowDown: crow(false),
} as const

export type SpriteId = keyof typeof sprites
