import { INK, blush, rising, smile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#b98a5e', dark: '#8a6240', light: '#d6ad84', belly: '#d2a67c' }
const s = stock('capybara', C, { paw: C.dark, foot: C.dark })

const tub = `
    <g class="prop p-tub">
      <path d="M68 184 H172 L165 221 H75Z" fill="#b5804f"/>
      <path d="M70.5 196 H169.5 M73.5 211 H166.5" stroke="#7d5531" stroke-width="3"/>
      <path d="M94 186 L96 220 M120 186 V220 M146 186 L144 220" stroke="#9a6a3f" stroke-width="1.6"/>
      <ellipse cx="120" cy="184" rx="52" ry="7.5" fill="#9fd8f0" stroke="#b5804f" stroke-width="3"/>
      <g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85">${rising(
        [[84, 172, 1], [158, 168, 1.2], [70, 150, 0.9]],
        size => `<path transform="scale(${size})" d="M0 0 q-3 -4 0 -8 q3 -4 0 -8"/>`,
      )}</g>
    </g>`

export const capybara = rig({
  id: 'capybara',
  defs: s.defs,
  back: '',
  body: s.body,
  foot: s.foot,
  topPivot: [-41, -88],
  top: `<ellipse cx="-1" cy="-2" rx="7.5" ry="7" fill="${C.dark}"/><ellipse cx="-1" cy="-1.5" rx="3.8" ry="3.5" fill="#6b4a30"/>`,
  // A big square head with a long, blunt muzzle, and eyelids that never quite open.
  head: `
    <rect x="-52" y="-95" width="104" height="91" rx="35" fill="url(#capybara-head)"/>
    <path d="M-42 -70 C-40 -82 -30 -89 -16 -90" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".32"/>`,
  face: `
    <rect x="-23" y="-42" width="46" height="35" rx="17" fill="#a67a52"/>
    ${blush(37, -28)}
    <ellipse cx="-6.5" cy="-34" rx="2.4" ry="1.8" fill="${INK}" opacity=".8"/><ellipse cx="6.5" cy="-34" rx="2.4" ry="1.8" fill="${INK}" opacity=".8"/>`,
  eyeOpen: `
    <ellipse rx="6" ry="7" fill="${INK}"/>
    <g class="shine"><circle cx="-1.6" cy="-1" r="2" fill="#fff"/></g>
    <path d="M-8 -9 H8 V-2.5 Q0 -5 -8 -2.5Z" fill="${C.base}"/>`,
  mouthSmile: smile(4, -21, 3),
  arm: s.arm,
  propsHead: `
    <g class="prop p-orange" transform="translate(0 -94)"><g class="wobble">
      <circle cy="-10" r="10.5" fill="#ff9d3a"/>
      <circle cx="-3.5" cy="-13.5" r="2.6" fill="#ffc47a" opacity=".8"/>
      <path d="M0 -20 C4 -27 11 -26 13 -22 C8 -19 4 -19 0 -20Z" fill="#5aa84c"/>
    </g></g>`,
  propsFront: tub,
})
