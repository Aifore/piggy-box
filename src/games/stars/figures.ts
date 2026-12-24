import { svgImage } from '../../lib/svg'
import type { PerLevel } from '../../lib/levels.svelte'
import { shuffle } from '../../lib/shuffle'

export type Point = readonly [x: number, y: number]

export interface Figure {
  name: string
  /** 按顺序连起来的星星，最后一颗会自动连回第一颗。画面是 400×400 */
  points: readonly Point[]
  fill: string
  /** 画在轮廓下面和上面的细节 */
  back?: string
  front?: string
}

const face = (x: number, y: number, gap: number) =>
  `<g fill="#3b2b33"><circle cx="${x - gap}" cy="${y}" r="11"/><circle cx="${x + gap}" cy="${y}" r="11"/></g><path d="M${x - 14} ${y + 22}q14 15 28 0" fill="none" stroke="#3b2b33" stroke-width="7" stroke-linecap="round"/>`

/** 一圈尖角：外圈、内圈交替，从正上方开始 */
const ring = (count: number, outer: number, inner: number, middle: number) =>
  Array.from({ length: count }, (_, i): Point => {
    const angle = (i * 2 * Math.PI) / count
    const radius = i % 2 ? inner : outer
    return [Math.round(200 + Math.sin(angle) * radius), Math.round(middle - Math.cos(angle) * radius)]
  })

export const figures = {
  icecream: {
    name: '冰淇淋',
    points: [[95, 185], [305, 185], [200, 365]],
    fill: '#e9b271',
    back: '<circle cx="200" cy="130" r="98" fill="#ff9fbd"/><circle cx="160" cy="92" r="12" fill="#fff" opacity=".7"/><circle cx="200" cy="30" r="20" fill="#ec4141"/>',
    front: `<path d="M150 190 232 306M202 190 256 262M250 190 168 306M198 190 144 262" stroke="#c98b56" stroke-width="7"/>${face(200, 130, 32)}`,
  },
  tent: {
    name: '小帐篷',
    points: [[200, 60], [350, 330], [50, 330]],
    fill: '#ff8a5c',
    front:
      '<path d="M200 150 260 330H140Z" fill="#5a3a48"/><path d="M200 150 236 330H260Z" fill="#ffd84a"/><path d="M200 60V26l34 14-34 13" fill="#5cb856" stroke="#5cb856" stroke-width="5"/>',
  },
  kite: {
    name: '风筝',
    points: [[200, 40], [325, 165], [200, 330], [75, 165]],
    fill: '#ff8fb1',
    back: '<path d="M200 330q40 20 0 44t30 26" fill="none" stroke="#ffd84a" stroke-width="7"/>',
    front: `<path d="M200 40V330M75 165H325" stroke="#fff" stroke-width="7"/><path d="M200 40 325 165H200Z" fill="#ffd84a"/>${face(200, 200, 30)}`,
  },
  boat: {
    name: '小船',
    points: [[50, 250], [350, 250], [285, 350], [115, 350]],
    fill: '#e2683f',
    back: '<path d="M200 250V40" stroke="#a8693d" stroke-width="13"/><path d="M212 50Q320 130 318 226H212Z" fill="#fff"/><path d="M188 80Q110 150 104 226H188Z" fill="#ffd84a"/>',
    front: '<g fill="#fff3e0"><circle cx="140" cy="298" r="15"/><circle cx="200" cy="298" r="15"/><circle cx="260" cy="298" r="15"/></g>',
  },
  house: {
    name: '小房子',
    points: [[200, 50], [345, 170], [345, 350], [55, 350], [55, 170]],
    fill: '#ffd98a',
    front:
      '<path d="M200 50 345 170H55Z" fill="#e2683f"/><rect x="170" y="240" width="60" height="110" rx="10" fill="#a8693d"/><g fill="#8ecbff" stroke="#fff" stroke-width="8"><rect x="84" y="206" width="58" height="58" rx="8"/><rect x="258" y="206" width="58" height="58" rx="8"/></g><circle cx="216" cy="298" r="6" fill="#ffd84a"/>',
  },
  diamond: {
    name: '大宝石',
    points: [[115, 85], [285, 85], [360, 180], [200, 350], [40, 180]],
    fill: '#7fd8f2',
    front: '<path d="M40 180H360M115 85 145 180 200 350 255 180 285 85M145 180 200 85 255 180" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>',
  },
  fish: {
    name: '小鱼',
    points: [[40, 200], [150, 95], [265, 155], [360, 95], [360, 305], [265, 245], [150, 305]],
    fill: '#ff9d4d',
    front:
      '<circle cx="110" cy="180" r="15" fill="#fff"/><circle cx="107" cy="180" r="8" fill="#3b2b33"/><path d="M170 130Q200 200 170 270M218 152Q240 200 218 248" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="M62 216q18 12 34 2" fill="none" stroke="#3b2b33" stroke-width="6" stroke-linecap="round"/>',
  },
  rocket: {
    name: '火箭',
    points: [[200, 35], [275, 140], [275, 255], [345, 335], [55, 335], [125, 255], [125, 140]],
    fill: '#f4f1fb',
    back: '<path d="M150 330Q200 440 250 330Z" fill="#ffb01f"/>',
    front:
      '<path d="M200 35 275 140H125Z" fill="#ec4141"/><path d="M275 255 345 335H275ZM125 255 55 335H125Z" fill="#ec4141"/><circle cx="200" cy="200" r="38" fill="#8ecbff" stroke="#5b9be0" stroke-width="11"/>',
  },
  crown: {
    name: '皇冠',
    points: [[45, 125], [130, 205], [200, 75], [270, 205], [355, 125], [320, 330], [80, 330]],
    fill: '#ffd033',
    front:
      '<path d="M88 288H312" stroke="#f0a81f" stroke-width="15"/><circle cx="200" cy="238" r="22" fill="#ec4141"/><g fill="#5b9be0"><circle cx="128" cy="250" r="14"/><circle cx="272" cy="250" r="14"/></g>',
  },
  car: {
    name: '小汽车',
    points: [[40, 285], [40, 195], [120, 180], [165, 90], [285, 90], [360, 190], [360, 285]],
    fill: '#ec4141',
    front:
      '<path d="M146 180 180 112H222V180ZM240 180V112H274L324 180Z" fill="#dff3ff"/><g fill="#4a3440"><circle cx="115" cy="290" r="42"/><circle cx="285" cy="290" r="42"/></g><g fill="#ffe9c2"><circle cx="115" cy="290" r="18"/><circle cx="285" cy="290" r="18"/></g><circle cx="56" cy="222" r="11" fill="#fff6b8"/>',
  },
  mushroom: {
    name: '蘑菇',
    points: [[45, 215], [110, 90], [290, 90], [355, 215], [255, 215], [265, 345], [135, 345], [145, 215]],
    fill: '#ec4141',
    front: `<path d="M145 215H255L265 345H135Z" fill="#fff0dc"/><g fill="#fff"><circle cx="130" cy="150" r="21"/><circle cx="205" cy="128" r="17"/><circle cx="275" cy="165" r="22"/></g>${face(200, 262, 24)}`,
  },
  cat: {
    name: '小猫',
    points: [[70, 55], [150, 110], [250, 110], [330, 55], [355, 215], [275, 330], [125, 330], [45, 215]],
    fill: '#ffb04d',
    front: `${face(200, 206, 56)}<path d="M186 196h28l-14 17Z" fill="#f4788a"/><path d="M60 236l54 6M66 270l50-10M340 236l-54 6M334 270l-50-10" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  },
  heart: {
    name: '爱心',
    points: [[200, 355], [80, 250], [40, 135], [125, 60], [200, 135], [275, 60], [360, 135], [320, 250]],
    fill: '#ff5c7f',
    front: face(200, 200, 40),
  },
  castle: {
    name: '城堡',
    points: [[50, 350], [50, 105], [130, 105], [130, 190], [200, 60], [270, 190], [270, 105], [350, 105], [350, 350]],
    fill: '#b79bff',
    front:
      '<path d="M165 350V285a35 35 0 0 1 70 0V350Z" fill="#6b4a9e"/><g fill="#ffe27a"><rect x="76" y="160" width="28" height="42" rx="14"/><rect x="296" y="160" width="28" height="42" rx="14"/><circle cx="200" cy="180" r="19"/></g>',
  },
  star: {
    name: '大星星',
    points: ring(10, 172, 84, 212),
    fill: '#ffd033',
    front: face(200, 200, 32),
  },
  tree: {
    name: '圣诞树',
    points: [[200, 40], [325, 160], [240, 160], [350, 275], [240, 275], [240, 360], [160, 360], [160, 275], [50, 275], [160, 160], [75, 160]],
    fill: '#5cb856',
    front:
      '<path d="M153 282H247V367H153Z" fill="#a8693d"/><path d="M118 146q82 40 164 0M92 258q108 44 216 0" fill="none" stroke="#ffe27a" stroke-width="9" stroke-linecap="round"/><path d="M200 8 210 30 234 33 216 49 221 73 200 61 179 73 184 49 166 33 190 30Z" fill="#ffd033"/><g fill="#ec4141"><circle cx="200" cy="120" r="12"/><circle cx="150" cy="226" r="12"/><circle cx="252" cy="224" r="12"/></g><g fill="#6cb8ff"><circle cx="200" cy="206" r="12"/><circle cx="110" cy="262" r="10"/><circle cx="292" cy="262" r="10"/></g>',
  },
  plane: {
    name: '飞机',
    points: [[200, 35], [242, 110], [365, 215], [242, 230], [242, 312], [312, 364], [88, 364], [158, 312], [158, 230], [35, 215], [158, 110]],
    fill: '#8ecbff',
    front:
      '<path d="M242 110 365 215 242 230ZM158 110 35 215 158 230Z" fill="#5b9be0"/><path d="M200 44Q226 72 232 108H168Q174 72 200 44Z" fill="#fff"/><g fill="#fff"><circle cx="200" cy="150" r="13"/><circle cx="200" cy="192" r="13"/><circle cx="200" cy="234" r="13"/></g><path d="M200 300V360" stroke="#5b9be0" stroke-width="13" stroke-linecap="round"/>',
  },
  sun: {
    name: '太阳',
    points: ring(12, 165, 100, 200),
    fill: '#ffb01f',
    front: `<circle cx="200" cy="200" r="92" fill="#ffd84a"/><g fill="#ff9d4d"><circle cx="140" cy="220" r="13"/><circle cx="260" cy="220" r="13"/></g>${face(200, 190, 34)}`,
  },
  flower: {
    name: '大红花',
    points: ring(14, 165, 98, 200),
    fill: '#ff6f8f',
    front: `<g fill="none" stroke="#ffb3c4" stroke-width="8" stroke-linecap="round">${ring(14, 138, 138, 200)
      .filter((_, i) => i % 2 === 0)
      .map(([x, y]) => `<path d="M200 200 ${x} ${y}"/>`)
      .join('')}</g><circle cx="200" cy="200" r="70" fill="#ffd84a"/>${face(200, 190, 28)}`,
  },
  butterfly: {
    name: '蝴蝶',
    points: [[200, 120], [275, 45], [360, 75], [340, 175], [265, 210], [330, 290], [260, 355], [200, 270], [140, 355], [70, 290], [135, 210], [60, 175], [40, 75], [125, 45]],
    fill: '#b79bff',
    front:
      '<g fill="#ffd84a"><circle cx="296" cy="112" r="27"/><circle cx="104" cy="112" r="27"/></g><g fill="#ff9fbd"><circle cx="268" cy="288" r="22"/><circle cx="132" cy="288" r="22"/></g><path d="M200 118Q196 70 168 62M200 118Q204 70 232 62" fill="none" stroke="#4a3440" stroke-width="8" stroke-linecap="round"/><rect x="183" y="112" width="34" height="164" rx="17" fill="#6b4a9e"/>',
  },
  cactus: {
    name: '仙人掌',
    points: [[200, 38], [255, 100], [280, 185], [360, 165], [350, 260], [250, 280], [245, 362], [155, 362], [150, 280], [50, 260], [40, 165], [120, 185], [145, 100]],
    fill: '#5cb856',
    back: '<path d="M200 60 176 20M200 60 224 20M200 60V12" stroke="#ff8fb1" stroke-width="15" stroke-linecap="round"/>',
    front: `<path d="M132 318H268L250 384H150Z" fill="#e2683f"/><path d="M124 306H276V330H124Z" fill="#c9532c"/>${face(200, 180, 28)}<g stroke="#e4f7c8" stroke-width="7" stroke-linecap="round"><path d="M72 208v16M328 208v16M200 92v16M176 256v16M228 256v16"/></g>`,
  },
  turtle: {
    name: '小乌龟',
    points: [[200, 38], [240, 110], [335, 80], [320, 165], [355, 245], [335, 330], [255, 300], [200, 362], [145, 300], [65, 330], [45, 245], [80, 165], [65, 80], [160, 110]],
    fill: '#8ed16f',
    front:
      '<circle cx="200" cy="210" r="104" fill="#a8693d"/><path d="M200 142 258 176V244L200 278 142 244V176Z" fill="#d79a56"/><path d="M200 142V106M258 176 290 158M258 244 290 262M200 278V314M142 244 110 262M142 176 110 158" stroke="#d79a56" stroke-width="10"/><g fill="#3b2b33"><circle cx="186" cy="76" r="7"/><circle cx="214" cy="76" r="7"/></g>',
  },
  robot: {
    name: '机器人',
    points: [[200, 36], [282, 36], [282, 120], [364, 120], [364, 204], [282, 204], [282, 284], [282, 364], [200, 300], [118, 364], [118, 284], [118, 204], [36, 204], [36, 120], [118, 120], [118, 36]],
    fill: '#8fb4d9',
    front: `<rect x="134" y="50" width="132" height="84" rx="16" fill="#dff3ff"/>${face(200, 82, 34)}<rect x="146" y="160" width="108" height="92" rx="14" fill="#5b86b5"/><g><circle cx="174" cy="188" r="12" fill="#ff5a4d"/><circle cx="226" cy="188" r="12" fill="#ffd033"/><rect x="164" y="216" width="72" height="16" rx="8" fill="#7ddc7a"/></g><g fill="#ffd033"><circle cx="58" cy="162" r="15"/><circle cx="342" cy="162" r="15"/></g>`,
  },
  palace: {
    name: '大宫殿',
    points: [[36, 364], [36, 282], [36, 200], [118, 200], [118, 118], [118, 36], [200, 36], [282, 36], [282, 118], [282, 200], [364, 200], [364, 282], [364, 364], [282, 364], [200, 282], [118, 364]],
    fill: '#ffb3c4',
    front:
      '<path d="M118 364 200 282 282 364Z" fill="#8c4a6b"/><path d="M106 44H294V70H106ZM26 206H118V230H26ZM282 206H374V230H282Z" fill="#e2683f"/><g fill="#fff3b8"><rect x="146" y="98" width="34" height="54" rx="17"/><rect x="220" y="98" width="34" height="54" rx="17"/><rect x="58" y="258" width="34" height="50" rx="17"/><rect x="308" y="258" width="34" height="50" rx="17"/></g><path d="M200 262c-34-24-24-50 0-30 24-20 34 6 0 30Z" fill="#ec4141"/>',
  },
} as const satisfies Record<string, Figure>

export type FigureId = keyof typeof figures
export const figureIds = Object.keys(figures) as FigureId[]

export function figureImage(id: FigureId) {
  const { points, fill, back = '', front = '' }: Figure = figures[id]
  return svgImage(
    `${back}<path d="M${points.map((p) => p.join(' ')).join('L')}Z" fill="${fill}" stroke="${fill}" stroke-width="14" stroke-linejoin="round"/>${front}`,
    '0 0 400 400',
  )
}

/** 每一局三幅，[最少, 最多] 几颗星星 */
const sizes: PerLevel<readonly (readonly [least: number, most: number])[]> = [
  [[3, 3], [4, 4], [5, 5]],
  [[5, 5], [7, 7], [7, 7]],
  [[7, 7], [8, 8], [9, 10]],
  [[8, 8], [9, 10], [11, 11]],
  [[9, 10], [11, 11], [12, 14]],
  [[11, 11], [12, 14], [12, 14]],
  [[12, 14], [12, 14], [16, 16]],
  [[11, 11], [12, 14], [16, 16]],
  [[8, 8], [9, 10], [11, 11]],
  [[11, 11], [12, 14], [16, 16]],
  [[9, 10], [11, 11], [12, 14]],
  [[12, 14], [16, 16], [16, 16]],
]

/** 第一颗星星上写几，后面每颗加几。down：倒着数，数到 1 */
const counting: PerLevel<{ from: number; step: number } | 'down'> = [
  { from: 1, step: 1 },
  { from: 1, step: 1 },
  { from: 1, step: 1 },
  { from: 1, step: 1 },
  { from: 1, step: 1 },
  { from: 1, step: 1 },
  { from: 1, step: 1 },
  { from: 6, step: 1 },
  'down',
  'down',
  { from: 2, step: 2 },
  { from: 2, step: 2 },
]

/** 不是从 1 开始往上数的关，要告诉孩子从哪颗开始 */
export const fromOne = (level: number) => numbersOf(level, 2)[0] === 1

/** 每颗星星上写的数，按连线的顺序 */
export function numbersOf(level: number, count: number): number[] {
  const rule = counting[level]
  return Array.from({ length: count }, (_, i) => (rule === 'down' ? count - i : rule.from + i * rule.step))
}

export function makeRound(
  level: number,
  random: () => number = Math.random,
  avoid: readonly FigureId[] = [],
): FigureId[] {
  const pool = shuffle(figureIds, random).sort((a, b) => Number(avoid.includes(a)) - Number(avoid.includes(b)))
  const chosen: FigureId[] = []
  for (const [least, most] of sizes[level])
    chosen.push(
      pool.find((id) => {
        const count = figures[id].points.length
        return count >= least && count <= most && !chosen.includes(id)
      })!,
    )
  return chosen
}
