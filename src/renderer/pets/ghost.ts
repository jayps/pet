import { blush, eye, smile, stock } from './kit'
import { rig } from './rig'

const C = { base: '#e6e2ff', dark: '#b9b1ea', light: '#ffffff', belly: '#ffffff' }
const s = stock('ghost', C, { paw: C.light })

// No feet: a sheet that ends in a scalloped hem, and floats (see pet.css).
const SHEET =
  'M120 146 C150 146 162 172 160 196 L160 212 Q153.3 223 146.7 212 Q140 203 133.3 212 Q126.7 223 120 212 Q113.3 203 106.7 212 Q100 223 93.3 212 Q86.7 203 80 212 L80 196 C78 172 90 146 120 146Z'

export const ghost = rig({
  id: 'ghost',
  defs: s.defs,
  back: '',
  body: `
    <path d="${SHEET}" fill="url(#ghost-body)"/>
    <ellipse cx="120" cy="148" rx="36" ry="11" fill="#4a3fa8" opacity=".12" clip-path="url(#ghost-body-clip)"/>`,
  foot: '',
  topPivot: [0, 0],
  top: '',
  head: `
    <path d="M-2 -90 C-6 -103 6 -110 11 -101" fill="none" stroke="${C.base}" stroke-width="7" stroke-linecap="round"/>
    ${s.head()}`,
  face: blush(35, -29, '#ff9ec7'),
  eyeOpen: eye(8, 11.5),
  mouthSmile: smile(5.5, -25),
  arm: s.arm,
  propsFront: `
    <g class="prop p-boo" transform="translate(190 62) rotate(8)">
      <text text-anchor="middle" font-size="26" font-weight="800" fill="#7468ee" stroke="#fff" stroke-width="5" paint-order="stroke" stroke-linejoin="round">Boo!</text>
    </g>`,
})
