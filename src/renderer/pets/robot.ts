import { gadget, tool } from './alien'
import { INK, blush, rising, smile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#b9c6d8', dark: '#8191ab', light: '#e6eef8', belly: '#dfe8f3' }
const METAL = '#5d6b85'
const PANEL = '#2b3346'
const LAMP = '#ff7b93'
const s = stock('robot', C, { arm: '#9aa9c0', paw: METAL, foot: METAL })

const battery = `
    <g class="prop p-battery" transform="translate(120 188)">
      <rect x="-17" y="-13" width="34" height="26" rx="6" fill="${PANEL}"/>
      <rect class="cells" x="-10.5" y="-4.5" width="19" height="9" rx="1.5" fill="#7dffb2"/>
      <path d="M-5.6 -5 V5 M-0.8 -5 V5 M4 -5 V5" stroke="${PANEL}" stroke-width="1.4"/>
      <rect x="-12.5" y="-6.5" width="23" height="13" rx="3" fill="none" stroke="#fff" stroke-width="1.8"/>
      <rect x="11" y="-2.5" width="2.8" height="5" rx="1" fill="#fff"/>
    </g>`

let bit = 0
const digits = `
    <g class="prop p-digits" fill="#35b8cc" font-weight="800" font-family="ui-monospace, Menlo, Consolas, monospace" text-anchor="middle">${rising(
      [[60, 92, 15], [182, 80, 17], [72, 56, 13], [170, 112, 14], [190, 46, 12]],
      size => `<text font-size="${size}">${bit++ % 2}</text>`,
    )}</g>`

export const robot = rig({
  id: 'robot',
  defs: s.defs,
  // Its tail is a power lead.
  back: `
    <g transform="translate(152 204)"><g class="tail">
      <path d="M0 0 C22 4 34 -10 30 -26" fill="none" stroke="#3b4358" stroke-width="4" stroke-linecap="round"/>
      <path d="M27.5 -38 v-6 M32.5 -38 v-6" stroke="#c9ccd8" stroke-width="2" stroke-linecap="round"/>
      <rect x="24" y="-38" width="12" height="13" rx="3" fill="#3b4358"/>
    </g></g>`,
  body: `${s.body}
    <rect x="104" y="176" width="32" height="24" rx="6" fill="${PANEL}"/>
    <circle cx="112" cy="184" r="2.6" fill="#7dffb2"/><circle cx="120" cy="184" r="2.6" fill="#ffe27a"/><circle cx="128" cy="184" r="2.6" fill="${LAMP}"/>
    <path d="M110 193 h20" stroke="#6ef3ff" stroke-width="2.4" stroke-linecap="round"/>`,
  foot: s.foot,
  topPivot: [-53, -50],
  top: `
    <rect x="-11" y="-6" width="6" height="12" rx="3" fill="${METAL}"/>
    <rect x="-7" y="-11" width="12" height="22" rx="5" fill="${C.dark}"/>`,
  head: `
    <path d="M0 -90 V-106" stroke="${C.dark}" stroke-width="4" stroke-linecap="round"/>
    <circle class="tip-glow" cx="0" cy="-110" r="10" fill="${LAMP}" opacity=".3"/>
    <circle class="tip" cx="0" cy="-110" r="6" fill="${LAMP}"/>
    <rect x="-53" y="-92" width="106" height="88" rx="27" fill="url(#robot-head)"/>
    <path d="M-44 -70 C-42 -80 -34 -86 -22 -87" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".5"/>`,
  face: `
    <rect x="-42" y="-74" width="84" height="60" rx="19" fill="#dff6ff" stroke="${C.dark}" stroke-width="3"/>
    ${blush(31, -27, '#ff9ec7')}`,
  eyeOpen: `
    <rect x="-7.5" y="-10" width="15" height="20" rx="6.5" fill="${INK}"/>
    <g class="shine"><circle cx="-2.4" cy="-4" r="3" fill="#fff"/><circle cx="2.8" cy="3.6" r="1.4" fill="#fff" opacity=".8"/></g>`,
  mouthSmile: smile(6, -26, 5),
  arm: `${s.arm}
    <path d="M-5 13 H5" stroke="${METAL}" stroke-width="3" stroke-linecap="round" opacity=".6"/>`,
  propsHandL: gadget,
  propsHandR: tool,
  propsFront: battery + digits,
})
