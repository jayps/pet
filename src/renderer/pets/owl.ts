import { scope, stars } from './alien'
import { INK, blush, rising, smile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#a47a55', dark: '#7a563a', light: '#c9a27c', belly: '#f3e3c7' }
const BEAK = '#f2a33a'
const s = stock('owl', C, { arm: C.dark, paw: '#6a4930', foot: BEAK })

const hoot = `
    <g class="prop p-hoot" fill="${C.dark}" font-weight="800" text-anchor="middle">${rising(
      [[182, 84, 15], [196, 58, 19]],
      size => `<text font-size="${size}">hoo</text>`,
    )}</g>`

export const owl = rig({
  id: 'owl',
  defs: s.defs,
  back: '',
  body: `${s.body}
    <path d="M109 181 l4 4 4 -4 M123 181 l4 4 4 -4 M116 193 l4 4 4 -4" fill="none" stroke="${C.dark}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>`,
  foot: s.foot,
  topPivot: [-36, -84],
  top: `<path d="M-10 8 L-15 -17 L12 -3Z" fill="${C.dark}" stroke="${C.dark}" stroke-width="7" stroke-linejoin="round"/>`,
  head: `${s.head()}
    <path d="M-42 -80 C-26 -76 -8 -70 0 -60 C8 -70 26 -76 42 -80" fill="none" stroke="${C.dark}" stroke-width="5" stroke-linecap="round" opacity=".6"/>`,
  face: `
    <circle cx="-21" cy="-47" r="20" fill="${C.belly}"/><circle cx="21" cy="-47" r="20" fill="${C.belly}"/>
    ${blush(37, -25)}
    <path d="M-5 -38 H5 L0 -29Z" fill="${BEAK}" stroke="${BEAK}" stroke-width="3" stroke-linejoin="round"/>`,
  eyeOpen: `
    <circle r="12.5" fill="#ffc94d"/><circle r="7.5" fill="${INK}"/>
    <g class="shine"><circle cx="-2.4" cy="-3.2" r="2.8" fill="#fff"/><circle cx="2.6" cy="3" r="1.2" fill="#fff" opacity=".8"/></g>`,
  mouthSmile: smile(4, -23, 3),
  arm: s.arm,
  propsHead: scope,
  propsFront: stars + hoot,
})
