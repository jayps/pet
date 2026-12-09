import { planets } from './alien'
import { blush, eye, smile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#f27a7a', dark: '#cf5560', light: '#ffb0a6', belly: '#ffd9d2' }
const s = stock('octopus', C, { paw: C.light })

// Eight limbs: the rig's two arms and two feet, and these four behind the body.
const tentacle = (x: number, y: number, d: string, cls: string) => `
      <g transform="translate(${x} ${y})"><g class="tentacle ${cls}">
        <path d="${d}" fill="none" stroke="${C.dark}" stroke-width="11" stroke-linecap="round"/>
      </g></g>`
const side = tentacle(90, 198, 'M0 0 C-16 2 -28 12 -38 8 C-44 5 -44 -3 -38 -4', 't1') + tentacle(94, 208, 'M0 0 C-12 8 -22 12 -32 9', 't2')

export const octopus = rig({
  id: 'octopus',
  defs: s.defs,
  back: `<g>${side}</g><g transform="translate(240 0) scale(-1 1)">${side}</g>`,
  body: s.body,
  foot: `<path d="M5 -8 C5 2 -5 7 -15 2 C-19 0 -19 -5 -15 -6" fill="none" stroke="${C.base}" stroke-width="10" stroke-linecap="round"/>`,
  topPivot: [0, 0],
  top: '',
  head: `${s.head(56, -100)}
    <g fill="${C.light}" opacity=".75"><circle cx="26" cy="-86" r="4.4"/><circle cx="38" cy="-76" r="2.8"/><circle cx="15" cy="-93" r="2.2"/><circle cx="-36" cy="-82" r="2.4"/></g>`,
  face: blush(37, -28, '#ff5f7a'),
  eyeOpen: eye(),
  mouthSmile: smile(5, -25, 4.5),
  arm: `
    <path d="M0 0 V28" stroke="${C.base}" stroke-width="13" stroke-linecap="round"/>
    <circle cx="0" cy="29" r="7.5" fill="${C.light}"/>
    <circle cx="0" cy="12" r="2" fill="${C.light}" opacity=".8"/><circle cx="0" cy="20" r="2" fill="${C.light}" opacity=".8"/>`,
  propsFront: `${planets}
    <g class="prop p-ink" transform="translate(120 196)"><g class="cloud" fill="#3a3350">
      <circle cx="-22" cy="4" r="17"/><circle cx="2" cy="-8" r="21"/><circle cx="25" cy="5" r="16"/><circle cx="4" cy="13" r="18"/><circle cx="-38" cy="14" r="9"/><circle cx="42" cy="14" r="8"/>
    </g></g>`,
})
