import { INK, blush, eye, muzzleSmile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#d9a066', dark: '#a9703c', light: '#f0c592', belly: '#fff1dc' }
const EAR = '#8f5a2e'
const s = stock('puppy', C)

const boneShape = `<rect x="-12" y="-3" width="24" height="6" rx="3"/><circle cx="-13" cy="-3.2" r="4.3"/><circle cx="-13" cy="3.2" r="4.3"/><circle cx="13" cy="-3.2" r="4.3"/><circle cx="13" cy="3.2" r="4.3"/>`

export const puppy = rig({
  id: 'puppy',
  defs: s.defs,
  back: `
    <g transform="translate(152 202)"><g class="tail">
      <path d="M0 0 C16 -2 26 -16 22 -32" fill="none" stroke="${C.base}" stroke-width="10" stroke-linecap="round"/>
      <path d="M23.5 -24 C23.5 -27 23 -30 22 -32" fill="none" stroke="${C.belly}" stroke-width="10" stroke-linecap="round"/>
    </g></g>`,
  body: `${s.body}
    <path d="M94 150 Q120 167 146 150" fill="none" stroke="#e5484d" stroke-width="6.5" clip-path="url(#puppy-body-clip)"/>
    <circle cx="120" cy="163.5" r="4.5" fill="#ffd24a"/>`,
  foot: s.foot,
  topPivot: [-45, -72],
  top: `<path d="M6 -10 C-8 -16 -24 -4 -23 20 C-22 34 -8 36 -4 22 C-2 12 10 4 6 -10Z" fill="${EAR}"/>`,
  head: `${s.head()}
    <ellipse cx="21" cy="-49" rx="16" ry="18" fill="${C.dark}" opacity=".5"/>`,
  face: `
    <ellipse cx="0" cy="-26" rx="19" ry="13" fill="${C.belly}"/>
    ${blush(35, -29)}
    <ellipse cx="0" cy="-33.5" rx="5.6" ry="4.2" fill="${INK}"/>
    <ellipse cx="-1.5" cy="-35" rx="1.8" ry="1" fill="#fff" opacity=".6"/>`,
  eyeOpen: eye(),
  mouthSmile: `<path d="M-3.6 -24 V-19 Q0 -13.5 3.6 -19 V-24Z" fill="#ff8fa0"/>${muzzleSmile}`,
  arm: s.arm,
  propsHead: `
    <g class="prop p-bone" transform="translate(0 -20)">
      <g fill="#cdb594" stroke="#cdb594" stroke-width="2.4">${boneShape}</g><g fill="#fff8ee">${boneShape}</g>
    </g>`,
})
