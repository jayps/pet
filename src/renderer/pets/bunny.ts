import { butterfly } from './cat'
import { INK, blush, eye, muzzleSmile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#cfc8e8', dark: '#a79fd0', light: '#ece8fa', belly: '#ffffff' }
const PINK = '#ffb0c4'
const s = stock('bunny', C)

export const bunny = rig({
  id: 'bunny',
  defs: s.defs,
  back: `<g transform="translate(155 203)"><g class="tail"><circle r="10" fill="#fff"/><circle cx="-2" cy="-2" r="6" fill="${C.light}"/></g></g>`,
  body: s.body,
  foot: `<ellipse rx="16" ry="8.5" fill="${C.light}"/>`,
  topPivot: [-24, -86],
  top: `
    <path d="M-9 8 C-17 -22 -15 -50 -4 -59 C8 -50 10 -22 9 8Z" fill="${C.base}"/>
    <path d="M-4 0 C-9 -20 -8 -40 -3.5 -49 C3 -40 4 -20 4 0Z" fill="${PINK}"/>`,
  head: s.head(),
  face: `
    <ellipse cx="0" cy="-26" rx="17" ry="12" fill="#fff"/>
    ${blush(35, -30)}
    <path class="nose" d="M-4 -35 H4 Q5 -35 4.3 -34 L0.8 -30.4 Q0 -29.6 -0.8 -30.4 L-4.3 -34 Q-5 -35 -4 -35Z" fill="#ff8fa8"/>`,
  eyeOpen: eye(),
  mouthSmile: `${muzzleSmile}<rect x="-2.8" y="-24.6" width="5.6" height="5.4" rx="1.3" fill="#fff" stroke="${INK}" stroke-width="1"/>`,
  arm: s.arm,
  // Tip up, so the end being eaten is at the mouth and the leaves hang below the paw.
  propsHandR: `
    <g class="prop p-carrot"><g transform="scale(-1 1)">
      <path d="M0 8 C-8 10 -12 16 -11 22 C-5 20 -1 15 0 8Z M0 8 C7 11 10 17 8 23 C3 20 0 15 0 8Z M0 8 C-2 14 -1 20 1 25 C3 19 2 13 0 8Z" fill="#5aa84c"/>
      <path d="M-5.5 6 C-5.5 11 5.5 11 5.5 6 L1.2 -13 Q0 -16 -1.2 -13Z" fill="#ff9d3a"/>
      <path d="M-3.4 1 h3 M1 -5 h2.4" stroke="#e07f1c" stroke-width="1.4" stroke-linecap="round"/>
    </g></g>`,
  propsFront: butterfly,
})
