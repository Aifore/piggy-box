import { animalIds, type AnimalId } from '../../art/animals'
import { shuffle } from '../../lib/shuffle'
import { svgImage } from '../../lib/svg'

const roof = (paint: string) => `<path d="M12 92 100 26 188 92Z" fill="${paint}" stroke="${paint}" stroke-width="10" stroke-linejoin="round"/>`
const door = '<path d="M80 184V146a20 20 0 0 1 40 0V184Z" fill="#a8693d"/><circle cx="110" cy="158" r="4" fill="#ffd84a"/>'
const windows = '<g fill="#8ecbff" stroke="#fff" stroke-width="6"><rect x="38" y="112" width="30" height="30" rx="5"/><rect x="132" y="112" width="30" height="30" rx="5"/></g>'

/** 马路对面的地方 */
export const places = {
  home: {
    name: '家',
    image: svgImage(`<rect x="26" y="88" width="148" height="98" fill="#fff0d0"/>${roof('#e2683f')}${windows}${door}<path d="M100 84c-26-18-18-37 0-24 18-13 26 6 0 24Z" fill="#fff"/>`),
  },
  school: {
    name: '幼儿园',
    image: svgImage(`<rect x="18" y="82" width="164" height="104" fill="#ffd98a"/><path d="M18 82H182V98H18Z" fill="#ff8fb1"/>${windows}${door}<path d="M100 82V20l38 15-36 15" fill="#5cb856" stroke="#5cb856" stroke-width="6" stroke-linejoin="round"/><g><circle cx="42" cy="66" r="13" fill="#ec4141"/><circle cx="70" cy="66" r="13" fill="#ffd033"/><circle cx="138" cy="66" r="13" fill="#4a9bee"/><circle cx="164" cy="66" r="13" fill="#5cb856"/></g>`),
  },
  shop: {
    name: '水果店',
    image: svgImage('<rect x="22" y="70" width="156" height="116" fill="#fff6e3"/><path d="M14 40H186L194 84q-14 16-29 0-15 16-29 0-15 16-29 0-15 16-29 0-15 16-29 0-15 16-29 0-15 12-29 0Z" fill="#5cb856"/><path d="M57 40 49 84q15 16 29 0L82 40ZM118 40 122 84q15 16 29 0L143 40Z" fill="#fff"/><rect x="34" y="142" width="132" height="44" rx="6" fill="#c98b56"/><g><circle cx="54" cy="134" r="15" fill="#ec4141"/><circle cx="84" cy="134" r="15" fill="#ff8a26"/><circle cx="114" cy="134" r="15" fill="#5cb856"/><circle cx="144" cy="134" r="15" fill="#ffd033"/></g>'),
  },
  park: {
    name: '公园',
    image: svgImage('<g><rect x="34" y="120" width="16" height="64" fill="#a8693d"/><circle cx="42" cy="88" r="40" fill="#5cb856"/><circle cx="26" cy="74" r="10" fill="#7ddc7a"/></g><path d="M104 182V70M132 182V70M104 100H132M104 126H132M104 152H132" stroke="#e2683f" stroke-width="10" stroke-linecap="round"/><path d="M118 66Q154 80 164 128T194 176" fill="none" stroke="#ffd033" stroke-width="22" stroke-linecap="round"/><rect x="94" y="54" width="48" height="16" rx="8" fill="#4a9bee"/>'),
  },
} as const

export type PlaceId = keyof typeof places
export const placeIds = Object.keys(places) as PlaceId[]

export interface Trip {
  animal: AnimalId
  place: PlaceId
  /** light：看红绿灯；look：没有灯，先看左边再看右边 */
  kind: 'light' | 'look'
}

const plans: Trip['kind'][][] = [
  ['light', 'light', 'look'],
  ['light', 'look', 'light', 'look'],
]

export function makeRound(level: number, random: () => number = Math.random): Trip[] {
  const travellers = shuffle(animalIds, random)
  const targets = shuffle(placeIds, random)
  return plans[Math.min(level, plans.length - 1)].map((kind, i) => ({
    kind,
    animal: travellers[i],
    place: targets[i],
  }))
}
