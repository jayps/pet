import { blush, eye, rising, smile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#ffb5c9', dark: '#f58fae', light: '#ffdbe6', belly: '#fff3f6' }
const GILL = '#ef5d8a'
const s = stock('axolotl', C)

const bubbles = `
    <g class="prop p-bubbles">${rising(
      [[136, 120, 5], [147, 100, 7], [131, 86, 4], [151, 74, 6]],
      r => `<circle r="${r}" fill="#cfefff" fill-opacity=".6" stroke="#7cc4ee" stroke-width="1.4"/><circle cx="${-r * 0.35}" cy="${-r * 0.35}" r="${r * 0.22}" fill="#fff"/>`,
    )}</g>`

export const axolotl = rig({
  id: 'axolotl',
  defs: s.defs,
  back: `
    <g transform="translate(150 206)"><g class="tail">
      <path d="M0 2 C20 6 40 -8 44 -30 C34 -20 24 -20 0 -10Z" fill="${C.dark}"/>
      <path d="M4 -3 C20 -1 32 -9 38 -20" fill="none" stroke="${C.light}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
    </g></g>`,
  body: s.body,
  foot: s.foot,
  // Its "ears" are three feathery gills a side.
  topPivot: [-52, -58],
  top: `
    <g fill="none" stroke-linecap="round">
      <path d="M2 -4 C-8 -12 -14 -22 -15 -32 M2 0 C-10 -3 -20 -8 -27 -15 M2 4 C-9 6 -19 6 -27 2" stroke="${GILL}" stroke-width="7"/>
      <path d="M-10 -18 C-12 -23 -13 -27 -14 -31 M-14 -7 C-19 -10 -23 -12 -26 -14.5 M-13 5.5 C-18 5 -22 4 -26 2.5" stroke="#ff9ab8" stroke-width="2.5"/>
    </g>`,
  head: `${s.head(57, -90)}
    <g fill="${C.light}" opacity=".8"><circle cx="-34" cy="-70" r="2.2"/><circle cx="-26" cy="-78" r="1.6"/><circle cx="34" cy="-70" r="2.2"/><circle cx="27" cy="-79" r="1.6"/><circle cx="40" cy="-60" r="1.5"/></g>`,
  face: blush(38, -29, '#ff7fa3'),
  eyeOpen: eye(6, 7),
  mouthSmile: smile(11, -28, 8),
  arm: s.arm,
  propsFront: bubbles,
})
