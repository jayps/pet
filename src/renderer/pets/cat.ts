import { rig } from './rig'

const BASE = '#f4a259'
const DARK = '#d97f2c'
const CREAM = '#ffeacf'
const PINK = '#ff9eaa'
const INK = '#2a2433'

export const butterfly = `
  <g class="prop p-butterfly"><g class="fly"><g transform="scale(1.35)"><g class="flap">
    <path d="M0 0 C-12 -14 -18 -2 -8 3 C-15 8 -6 14 0 2Z" fill="#6f8df2"/>
  </g><g transform="scale(-1 1)"><g class="flap">
    <path d="M0 0 C-12 -14 -18 -2 -8 3 C-15 8 -6 14 0 2Z" fill="#8fa8ff"/>
  </g></g><rect x="-1" y="-4" width="2" height="9" rx="1" fill="${INK}"/></g></g></g>`

const yarn = `
  <g class="prop p-yarn" transform="translate(188 205)"><g class="roll">
    <circle r="13" fill="#ff7b93"/>
    <path d="M-11 -5 C-3 -9 6 -8 12 -3 M-13 2 C-4 -3 6 -2 13 3 M-9 9 C-2 4 5 5 10 9 M-4 -12 C-8 -3 -8 5 -3 12 M5 -12 C1 -3 2 5 7 11" fill="none" stroke="#ffb0bf" stroke-width="1.8" stroke-linecap="round"/>
  </g><path class="thread" d="M-12 6 C-22 12 -30 8 -40 13" fill="none" stroke="#ff7b93" stroke-width="2" stroke-linecap="round"/></g>`

const vase = `
  <g class="prop p-vase" transform="translate(52 204)"><g class="tip">
    <path d="M-7 14 Q-11 2 -5 -4 L-4 -10 H4 L5 -4 Q11 2 7 14Z" fill="#7fc8d8"/>
    <path d="M-5.5 -11 H5.5" stroke="#5aa9bb" stroke-width="3" stroke-linecap="round"/>
    <circle cx="0" cy="-18" r="5" fill="#ffd66b"/><path d="M0 -13 V-10" stroke="#4fb477" stroke-width="2"/>
  </g></g>`

export const cat = rig({
  id: 'cat',
  defs: `
    <radialGradient id="cat-head" cx="36%" cy="26%" r="85%"><stop offset="0" stop-color="#ffc98c"/><stop offset=".55" stop-color="${BASE}"/><stop offset="1" stop-color="#e2893a"/></radialGradient>
    <radialGradient id="cat-body" cx="40%" cy="20%" r="90%"><stop offset="0" stop-color="#f9b46e"/><stop offset=".6" stop-color="#ee9a50"/><stop offset="1" stop-color="#d98234"/></radialGradient>
    <clipPath id="cat-body-clip"><path d="M120 146 C150 146 162 172 160 196 C159 212 146 218 120 218 C94 218 81 212 80 196 C78 172 90 146 120 146Z"/></clipPath>`,
  back: `
    <g transform="translate(150 206)"><g class="tail">
      <path d="M0 0 C36 8 50 -22 36 -48" fill="none" stroke="#ee9a50" stroke-width="13" stroke-linecap="round"/>
      <path d="M41.5 -36 C41 -41 39 -45 36 -48" fill="none" stroke="${CREAM}" stroke-width="13" stroke-linecap="round"/>
      <path d="M22 -2 L27 -12 M38 -14 L46 -18" fill="none" stroke="${DARK}" stroke-width="4" stroke-linecap="round"/>
    </g></g>`,
  body: `
    <path d="M120 146 C150 146 162 172 160 196 C159 212 146 218 120 218 C94 218 81 212 80 196 C78 172 90 146 120 146Z" fill="url(#cat-body)"/>
    <ellipse cx="120" cy="192" rx="23" ry="25" fill="${CREAM}" opacity=".92"/>
    <ellipse cx="120" cy="148" rx="36" ry="11" fill="#7a3d0c" opacity=".16" clip-path="url(#cat-body-clip)"/>`,
  foot: `
    <ellipse rx="14.5" ry="8.5" fill="#fbb873"/>
    <path d="M-4 -1 V4 M3 -1 V4" stroke="${DARK}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`,
  topPivot: [-33, -78],
  top: `
    <path d="M-15 10 L-11 -27 L17 -9Z" fill="${BASE}" stroke="${BASE}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M-9 4 L-7.5 -17 L8 -6Z" fill="${PINK}" stroke="${PINK}" stroke-width="3" stroke-linejoin="round"/>`,
  head: `
    <path d="M-53 -46 C-53 -79 -29 -92 0 -92 C29 -92 53 -79 53 -46 C53 -19 31 -4 0 -4 C-31 -4 -53 -19 -53 -46Z" fill="url(#cat-head)"/>
    <path d="M0 -91 V-79 M-13 -89 L-11.5 -79 M13 -89 L11.5 -79 M-52 -44 H-43 M-50 -33 L-42 -35 M52 -44 H43 M50 -33 L42 -35" fill="none" stroke="${DARK}" stroke-width="4" stroke-linecap="round"/>
    <path d="M-45 -66 C-37 -82 -22 -89 -6 -90" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".38"/>`,
  face: `
    <ellipse cx="0" cy="-26" rx="18" ry="12.5" fill="${CREAM}"/>
    <ellipse class="blush" cx="-34" cy="-30" rx="8" ry="5" fill="${PINK}"/>
    <ellipse class="blush" cx="34" cy="-30" rx="8" ry="5" fill="${PINK}"/>
    <path d="M-4 -35 H4 Q5 -35 4.3 -34 L0.8 -30.4 Q0 -29.6 -0.8 -30.4 L-4.3 -34 Q-5 -35 -4 -35Z" fill="${PINK}"/>
    <path d="M-26 -27 L-40 -29 M-26 -22 L-39 -19 M26 -27 L40 -29 M26 -22 L39 -19" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,
  eyeOpen: `
    <ellipse rx="8.5" ry="10.5" fill="${INK}"/>
    <g class="shine"><circle cx="-2.6" cy="-4" r="3.3" fill="#fff"/><circle cx="3" cy="3.6" r="1.5" fill="#fff" opacity=".8"/></g>`,
  mouthSmile: `<path d="M-7 -26 Q-3.5 -21.5 0 -26 Q3.5 -21.5 7 -26" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  arm: `
    <path d="M0 0 V28" stroke="#ee9a50" stroke-width="15" stroke-linecap="round"/>
    <path d="M-5 12 H5" stroke="${DARK}" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="0" cy="29" rx="8" ry="7.5" fill="${CREAM}"/>`,
  propsBack: vase,
  propsFront: yarn + butterfly,
})
