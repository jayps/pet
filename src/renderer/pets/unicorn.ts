import { star } from './alien'
import { INK, blush, eye, smile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#f3e8ff', dark: '#d2bdf0', light: '#ffffff', belly: '#ffffff' }
const HOOF = '#c9a8f5'
const PINK = '#ff9ec7'
const VIOLET = '#b9a8ff'
const SKY = '#8fd8ff'
const s = stock('unicorn', C, { paw: HOOF, foot: HOOF })

const strand = (d: string, stroke: string) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="9" stroke-linecap="round"/>`
const arc = (r: number, stroke: string) => `<path class="arc" pathLength="1" d="M${120 - r} 138 A${r} ${r} 0 0 1 ${120 + r} 138" fill="none" stroke="${stroke}" stroke-width="8.5"/>`
const cloud = (x: number) => `<g fill="#fff" stroke="#e4dcf5" stroke-width="1.2"><circle cx="${x - 11}" cy="140" r="9"/><circle cx="${x + 11}" cy="140" r="9"/><circle cx="${x}" cy="134" r="12"/></g>`

export const unicorn = rig({
  id: 'unicorn',
  defs: s.defs,
  back: `
    <g transform="translate(150 206)"><g class="tail">
      ${strand('M0 2 C34 8 52 -18 40 -44', SKY)}${strand('M0 0 C30 4 44 -20 34 -44', VIOLET)}${strand('M0 -3 C24 -1 36 -20 28 -42', PINK)}
    </g></g>`,
  body: s.body,
  foot: s.foot,
  topPivot: [-36, -80],
  top: `
    <path d="M-11 9 L-9 -19 L13 -5Z" fill="${C.base}" stroke="${C.base}" stroke-width="8" stroke-linejoin="round"/>
    <path d="M-7 4 L-6 -12 L7 -4Z" fill="${PINK}" stroke="${PINK}" stroke-width="2" stroke-linejoin="round"/>`,
  // The mane falls behind the head on one side and over the forehead on the other; the horn stands between.
  head: `
    <path d="M26 -88 C60 -84 72 -52 62 -18 C56 -30 52 -40 44 -46Z" fill="${VIOLET}"/>
    <path d="M34 -86 C60 -76 66 -52 60 -32 C54 -44 48 -52 40 -58Z" fill="${SKY}"/>
    <g class="horn">
      <path d="M-7.5 -86 L0 -122 L7.5 -86Z" fill="#ffd24a" stroke="#ffd24a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-5 -96 L4.5 -100 M-3.2 -106 L3 -109" stroke="#e0a520" stroke-width="2" stroke-linecap="round"/>
    </g>
    ${s.head()}
    <path d="M12 -91 C-12 -94 -36 -84 -46 -60 C-36 -68 -26 -70 -16 -70 C-6 -78 4 -84 12 -91Z" fill="${PINK}"/>
    <path d="M16 -90 C4 -90 -10 -84 -18 -72 C-8 -76 2 -78 10 -80 C14 -84 16 -87 16 -90Z" fill="${VIOLET}"/>`,
  face: `
    <ellipse cx="0" cy="-25" rx="19" ry="12.5" fill="#ffe3ef"/>
    ${blush(36, -30)}
    <circle cx="-5.5" cy="-31" r="1.5" fill="#e29ab8"/><circle cx="5.5" cy="-31" r="1.5" fill="#e29ab8"/>`,
  eyeOpen: side => `${eye()}
    <path transform="scale(${side === 'l' ? 1 : -1} 1)" d="M-7.5 -7 l-4.5 -3 M-4.5 -9.6 l-2.6 -4.4" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`,
  mouthSmile: smile(5, -24, 4.5),
  arm: s.arm,
  propsBack: `
    <g class="prop p-rainbow">
      ${arc(108, '#ff7b93')}${arc(99.5, '#ffd66b')}${arc(91, '#7dd69b')}${arc(82.5, '#7ab8ff')}
      ${cloud(24)}${cloud(216)}
    </g>`,
  propsFront: `<g class="prop p-sparkles">${star(86, 34, 0.9, 't1')}${star(152, 22, 1, 't2')}${star(120, -2, 0.7, 't3')}${star(170, 52, 0.6, 't1')}${star(70, 62, 0.6, 't3')}</g>`,
})
