import { star } from './alien'
import { INK, blush, eye, smile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#6cc788', dark: '#3f9c62', light: '#a9e6b8', belly: '#ffe9a8' }
const FIN = '#ff9d7a'
const s = stock('dragon', C)

const wing = `<g class="wing">
      <path d="M0 0 C-12 -28 -36 -42 -60 -38 C-52 -30 -52 -20 -46 -12 C-38 -18 -32 -12 -28 -4 C-20 -10 -12 -4 -6 6Z" fill="${FIN}"/>
      <path d="M0 0 C-12 -28 -36 -42 -60 -38" fill="none" stroke="${C.dark}" stroke-width="4" stroke-linecap="round"/>
    </g>`

const coin = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="9.5" ry="4" fill="#ffd24a" stroke="#d99a1b" stroke-width="1.4"/>`
const coins = `
    <g class="prop p-coins">
      ${[[74, 215], [92, 217], [166, 215], [148, 217], [83, 210], [157, 210], [110, 218], [130, 218], [120, 214], [101, 212], [139, 212]].map(([x, y]) => coin(x, y)).join('')}
      <g class="glint">${star(86, 202, 0.6, 't1')}${star(150, 204, 0.5, 't2')}</g>
    </g>`

export const dragon = rig({
  id: 'dragon',
  defs: s.defs,
  back: `
    <g transform="translate(92 166)">${wing}</g>
    <g transform="translate(148 166) scale(-1 1)">${wing}</g>
    <g transform="translate(150 206)"><g class="tail">
      <path d="M0 0 C30 6 46 -14 38 -34" fill="none" stroke="${C.base}" stroke-width="11" stroke-linecap="round"/>
      <path d="M38 -31 L28 -36 L40 -52 L48 -34Z" fill="${FIN}" stroke="${FIN}" stroke-width="3" stroke-linejoin="round"/>
    </g></g>`,
  body: `${s.body}
    <path d="M103 182 H137 M101 192 H139 M103 202 H137" fill="none" stroke="#e8c765" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
  foot: s.foot,
  topPivot: [-28, -86],
  top: `<path d="M-7 6 C-11 -8 -9 -18 -3 -25 C0 -14 4 -4 8 4Z" fill="#fff1c9" stroke="#fff1c9" stroke-width="2" stroke-linejoin="round"/>`,
  head: `
    <path d="M-9 -88 L0 -104 L9 -88Z" fill="${FIN}" stroke="${FIN}" stroke-width="3" stroke-linejoin="round"/>
    ${s.head()}`,
  face: `
    <ellipse cx="0" cy="-27" rx="18" ry="11.5" fill="${C.light}"/>
    ${blush(36, -29, '#ffe27a')}
    <circle cx="-5" cy="-32" r="1.6" fill="${C.dark}"/><circle cx="5" cy="-32" r="1.6" fill="${C.dark}"/>`,
  eyeOpen: eye(),
  mouthSmile: `${smile(6, -25, 5)}<path d="M2.6 -22.8 l1.6 3.8 l1.6 -4.6Z" fill="#fff" stroke="${INK}" stroke-width=".8" stroke-linejoin="round"/>`,
  arm: s.arm,
  propsHead: `
    <g class="prop p-flame" transform="translate(-8 -25)"><g class="flare">
      <path d="M0 0 C-10 -10 -24 -9 -38 -2 C-28 -1 -26 3 -32 7 C-19 10 -8 7 0 0Z" fill="#ff8a3a"/>
      <path d="M-2 0 C-9 -5 -17 -5 -25 -1 C-19 0 -18 2 -21 4 C-13 5 -7 4 -2 0Z" fill="#ffe27a"/>
    </g></g>`,
  propsHandL: `
    <g class="prop p-marshmallow">
      <path d="M0 2 V-24" stroke="#8a5a33" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="-6.5" y="-37" width="13" height="14" rx="4.5" fill="#fff8ee" stroke="#e6d3bb" stroke-width="1"/>
      <rect class="toasted" x="-6.5" y="-37" width="13" height="14" rx="4.5" fill="#b9793f"/>
    </g>`,
  propsFront: coins,
})
