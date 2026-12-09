import { rig } from './rig'

const BASE = '#7fd8c4'
const DARK = '#4bb39f'
const LIGHT = '#c8f5ea'
const GLOW = '#ffe27a'
const INK = '#1f1b3a'

const waves = (side: string) => `
  <g transform="${side}translate(-36 -132)" fill="none" stroke="${GLOW}" stroke-width="2.4" stroke-linecap="round">
    <path class="wave w1" d="M-8 -8 A11 11 0 0 0 -8 8"/>
    <path class="wave w2" d="M-15 -13 A19 19 0 0 0 -15 13"/>
  </g>`

export const star = (x: number, y: number, s: number, cls: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path class="twinkle ${cls}" d="M0 -8 Q1.2 -1.2 8 0 Q1.2 1.2 0 8 Q-1.2 1.2 -8 0 Q-1.2 -1.2 0 -8Z" fill="#fff6c9"/></g>`

const planet = (cls: string, body: string) => `<g class="orbit ${cls}">${body}</g>`

// Props other pets borrow: the stargazer's telescope and sky, the tinkerer's gadget and tool, the juggler's planets.
export const scope = `
    <g class="prop p-scope" transform="translate(21 -47) rotate(-30)">
      <rect x="-3" y="-6.5" width="11" height="13" rx="3" fill="#4a4470"/>
      <rect x="6" y="-8.5" width="33" height="17" rx="4" fill="#8a7bf0"/>
      <rect x="36" y="-11" width="17" height="22" rx="4.5" fill="#a99bff"/>
      <ellipse cx="53" cy="0" rx="3" ry="9.5" fill="#d9f3ff"/>
      <rect x="12" y="-8.5" width="4" height="17" fill="#6f61d8"/>
    </g>`
export const stars = `<g class="prop p-stars">${star(196, 22, 1, 't1')}${star(222, 52, 0.7, 't2')}${star(176, -8, 0.6, 't3')}${star(214, -14, 0.85, 't2')}</g>`
export const gadget = `
    <g class="prop p-gadget">
      <path d="M4 -20 V-29" stroke="#8a8fa3" stroke-width="2" stroke-linecap="round"/><circle class="blink-light" cx="4" cy="-31" r="2.6" fill="#ff7b93"/>
      <rect x="-11" y="-21" width="22" height="18" rx="4" fill="#5a5f7a"/>
      <rect x="-8" y="-18" width="10" height="8" rx="1.5" fill="#7dffb2"/>
      <circle cx="6.5" cy="-14.5" r="2" fill="${GLOW}"/><circle cx="6.5" cy="-8" r="1.6" fill="#ff9d7a"/>
      <path class="spark s1" d="M-16 -24 l2 -5 2 5 5 2 -5 2 -2 5 -2 -5 -5 -2Z" fill="${GLOW}"/>
      <path class="spark s2" d="M14 -2 l1.5 -4 1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5Z" fill="#fff"/>
    </g>`
export const tool = `
    <g class="prop p-tool"><g transform="scale(-1 1)">
      <path d="M0 -2 L-13 -17" stroke="#c9ccd8" stroke-width="3" stroke-linecap="round"/>
      <path d="M2 1 L-4 -6" stroke="#ff9d7a" stroke-width="6" stroke-linecap="round"/>
    </g></g>`
export const planets = `
    <g class="prop p-planets">
      ${planet('o1', `<circle r="6.5" fill="#ff9d7a"/><ellipse rx="10.5" ry="2.6" fill="none" stroke="#ffd9a8" stroke-width="1.8" transform="rotate(-18)"/>`)}
      ${planet('o2', `<circle r="5.5" fill="#8fa8ff"/><circle cx="-1.5" cy="-1.5" r="1.6" fill="#c5d2ff"/>`)}
      ${planet('o3', `<circle r="6" fill="${GLOW}"/><circle cx="2" cy="1.5" r="1.5" fill="#f2c64a"/><circle cx="-2" cy="-2" r="1" fill="#f2c64a"/>`)}
    </g>`

export const alien = rig({
  id: 'alien',
  defs: `
    <radialGradient id="alien-head" cx="36%" cy="24%" r="88%"><stop offset="0" stop-color="#b4f0e2"/><stop offset=".55" stop-color="${BASE}"/><stop offset="1" stop-color="#57bfa9"/></radialGradient>
    <radialGradient id="alien-body" cx="40%" cy="18%" r="92%"><stop offset="0" stop-color="#98e4d3"/><stop offset=".6" stop-color="#6fcdb8"/><stop offset="1" stop-color="${DARK}"/></radialGradient>
    <linearGradient id="alien-eye" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="${INK}"/><stop offset="1" stop-color="#5b4bd6"/></linearGradient>
    <clipPath id="alien-body-clip"><path d="M120 148 C146 148 157 172 156 196 C155 212 144 218 120 218 C96 218 85 212 84 196 C83 172 94 148 120 148Z"/></clipPath>`,
  back: '',
  body: `
    <path d="M120 148 C146 148 157 172 156 196 C155 212 144 218 120 218 C96 218 85 212 84 196 C83 172 94 148 120 148Z" fill="url(#alien-body)"/>
    <ellipse cx="120" cy="193" rx="20" ry="22" fill="${LIGHT}" opacity=".85"/>
    <ellipse cx="120" cy="152" rx="34" ry="11" fill="#0f5a4b" opacity=".18" clip-path="url(#alien-body-clip)"/>`,
  foot: `<ellipse rx="13.5" ry="8" fill="#9be7d6"/>`,
  topPivot: [-21, -95],
  top: `
    <path d="M0 4 C-1 -10 -9 -22 -14 -30" fill="none" stroke="${DARK}" stroke-width="4.5" stroke-linecap="round"/>
    <circle class="tip-glow" cx="-14" cy="-33" r="11" fill="${GLOW}" opacity=".3"/>
    <circle class="tip" cx="-14" cy="-33" r="6.5" fill="${GLOW}"/>
    <circle cx="-16" cy="-35" r="2" fill="#fff" opacity=".8"/>`,
  head: `
    <path d="M-57 -54 C-57 -87 -31 -101 0 -101 C31 -101 57 -87 57 -54 C57 -25 35 -4 0 -4 C-35 -4 -57 -25 -57 -54Z" fill="url(#alien-head)"/>
    <circle cx="24" cy="-86" r="4.2" fill="${LIGHT}" opacity=".7"/><circle cx="35" cy="-77" r="2.6" fill="${LIGHT}" opacity=".7"/><circle cx="14" cy="-92" r="2" fill="${LIGHT}" opacity=".7"/>
    <path d="M-48 -74 C-39 -90 -23 -97 -7 -98" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".45"/>`,
  face: `
    <ellipse class="blush" cx="-36" cy="-27" rx="8" ry="5" fill="#ff9ec7"/>
    <ellipse class="blush" cx="36" cy="-27" rx="8" ry="5" fill="#ff9ec7"/>`,
  eyeOpen: side => `
    <g transform="rotate(${side === 'l' ? 13 : -13})"><ellipse rx="11" ry="14.5" fill="url(#alien-eye)"/></g>
    <g class="shine"><circle cx="-3" cy="-6" r="3.8" fill="#fff"/><circle cx="3.5" cy="5" r="1.7" fill="#fff" opacity=".8"/></g>`,
  mouthSmile: `<path d="M-5.5 -25 Q0 -19.5 5.5 -25" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`,
  arm: `
    <path d="M0 0 V28" stroke="#6fcdb8" stroke-width="13" stroke-linecap="round"/>
    <circle cx="0" cy="29" r="7.5" fill="#a5ecdc"/>`,
  propsBack: `
    <g class="prop p-ring"><ellipse class="pulse" cx="120" cy="222" rx="44" ry="8" fill="none" stroke="#b9a8ff" stroke-width="3"/><ellipse class="pulse p2" cx="120" cy="222" rx="44" ry="8" fill="none" stroke="#b9a8ff" stroke-width="2"/></g>`,
  propsHead: `
    <g class="prop p-waves">${waves('')}${waves('scale(-1 1) ')}</g>${scope}`,
  propsHandL: gadget,
  propsHandR: tool,
  propsFront: planets + stars,
})
