import { svgImage } from '../lib/svg'
import { colors } from './foods'

export const paints = {
  red: { ...colors.red, dark: '#c02c2c' },
  yellow: { ...colors.yellow, dark: '#e0ac12' },
  blue: { name: '蓝色', paint: '#4a9bee', dark: '#2f74c0' },
  green: { ...colors.green, dark: '#2f7d30' },
} as const
export type PaintId = keyof typeof paints
export const paintIds = Object.keys(paints) as PaintId[]

type Draw = (paint: string, dark: string) => string

/** 各种颜色都能画的玩具 */
export const toys = {
  ball: {
    name: '皮球',
    draw: (p, d) =>
      `<circle cx="100" cy="102" r="82" fill="${p}"/><path d="M24 72Q100 128 176 72M24 134Q100 190 176 134" fill="none" stroke="#fff" stroke-width="13"/><circle cx="100" cy="102" r="82" fill="none" stroke="${d}" stroke-width="7"/><ellipse cx="70" cy="50" rx="17" ry="10" fill="#fff" opacity=".7" transform="rotate(-28 70 50)"/>`,
  },
  car: {
    name: '小汽车',
    draw: (p, d) =>
      `<path d="M50 98 68 54Q72 46 82 46H126Q136 46 141 54L162 98Z" fill="${d}"/><path d="M68 94 80 60H98V94ZM108 94V60H126L142 94Z" fill="#dff3ff"/><rect x="12" y="90" width="176" height="60" rx="24" fill="${p}"/><circle cx="174" cy="112" r="8" fill="#fff6b8"/><g fill="#4a3440"><circle cx="58" cy="150" r="24"/><circle cx="142" cy="150" r="24"/></g><g fill="#e8e0e6"><circle cx="58" cy="150" r="10"/><circle cx="142" cy="150" r="10"/></g>`,
  },
  block: {
    name: '积木',
    draw: (p, d) =>
      `<g fill="${d}"><rect x="38" y="38" width="50" height="30" rx="9"/><rect x="112" y="38" width="50" height="30" rx="9"/></g><rect x="18" y="58" width="164" height="112" rx="16" fill="${p}"/><path d="M18 148h164v6q0 16-16 16H34q-16 0-16-16Z" fill="${d}"/><rect x="36" y="74" width="52" height="11" rx="5" fill="#fff" opacity=".6"/>`,
  },
} as const satisfies Record<string, { name: string; draw: Draw }>
export type ToyId = keyof typeof toys
export const toyIds = Object.keys(toys) as ToyId[]

export const toyImage = (toy: ToyId, paint: PaintId) =>
  svgImage(toys[toy].draw(paints[paint].paint, paints[paint].dark))
