import { INK, blush, eye, muzzleSmile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#d9683a', dark: '#8f3b1e', light: '#f08e5c', belly: '#4a332c' }
const WHITE = '#fff6ea'
const SOCK = '#4a332c'
const s = stock('redpanda', C, { arm: SOCK, paw: '#33221d', foot: SOCK })

const tail = 'M0 0 C40 10 58 -22 42 -54'
const mark = (flip: string) => `
    <g${flip}>
      <ellipse cx="-36" cy="-33" rx="14" ry="11" fill="${WHITE}"/>
      <ellipse cx="-21" cy="-64" rx="7" ry="4" fill="${WHITE}"/>
      <path d="M-26 -36 C-30 -28 -29 -20 -23 -13" fill="none" stroke="${C.base}" stroke-width="6" stroke-linecap="round"/>
    </g>`

export const redpanda = rig({
  id: 'redpanda',
  defs: s.defs,
  back: `
    <g transform="translate(150 206)"><g class="tail">
      <path d="${tail}" fill="none" stroke="${C.base}" stroke-width="17" stroke-linecap="round"/>
      <path d="${tail}" fill="none" stroke="${C.dark}" stroke-width="17" stroke-dasharray="7 13" stroke-dashoffset="-9"/>
    </g></g>`,
  body: s.body,
  foot: s.foot,
  topPivot: [-36, -78],
  top: `
    <path d="M-14 10 L-12 -22 L16 -8Z" fill="${WHITE}" stroke="${WHITE}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M-9 5 L-8 -14 L8 -5Z" fill="${C.dark}" stroke="${C.dark}" stroke-width="3" stroke-linejoin="round"/>`,
  head: s.head(),
  face: `${mark('')}${mark(' transform="scale(-1 1)"')}
    <ellipse cx="0" cy="-26" rx="17" ry="12" fill="${WHITE}"/>
    ${blush(37, -30)}
    <ellipse cx="0" cy="-33" rx="5" ry="3.8" fill="${INK}"/>`,
  eyeOpen: eye(),
  mouthSmile: muzzleSmile,
  arm: s.arm,
  // Held the other way up from how it grows, so the end being eaten is at the mouth.
  propsHandR: `
    <g class="prop p-bamboo"><g transform="scale(-1 1)">
      <path d="M-2 6 C-12 8 -18 14 -18 20 C-10 18 -4 14 -2 6Z M2 8 C10 12 12 18 10 24 C4 20 1 14 2 8Z" fill="#5aa84c"/>
      <path d="M0 10 V-13" stroke="#7cc46a" stroke-width="6" stroke-linecap="round"/>
      <path d="M-3 0 H3" stroke="#4e9a43" stroke-width="1.6" stroke-linecap="round"/>
    </g></g>`,
})
