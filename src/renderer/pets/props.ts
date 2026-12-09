/**
 * Props every pet can use. Each is hidden until a state in pet.css shows it.
 * Grouped by the layer of the rig they are drawn in; see rig.ts for the coordinate spaces.
 */

const INK = '#2a2433'
const heart = 'M0 4 C-8 -2 -4 -9 0 -4 C4 -9 8 -2 0 4Z'
const note = (x: number, y: number, cls: string) => `
  <g class="${cls}" transform="translate(${x} ${y})">
    <g class="float"><ellipse cx="0" cy="6" rx="3.6" ry="2.7" transform="rotate(-20 0 6)" fill="#8a7bf0"/><path d="M3.2 5.5 V-7 l6.5 2.2" fill="none" stroke="#8a7bf0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
  </g>`

export const back = ''

/** Relative to the neck. Moves with the head. */
export const head = `
  <g class="prop p-headphones">
    <path d="M-51 -50 C-51 -106 51 -106 51 -50" fill="none" stroke="#5a4fcf" stroke-width="6" stroke-linecap="round"/>
    <rect x="-61" y="-64" width="15" height="28" rx="7" fill="#7468ee"/>
    <rect x="46" y="-64" width="15" height="28" rx="7" fill="#7468ee"/>
    <rect x="-58" y="-59" width="5" height="18" rx="2.5" fill="#9d94ff"/>
  </g>
  <g class="prop p-sweat" transform="translate(52 -66) scale(1.5)"><path class="drip" d="M0 -7 C5 0 5 6 0 6 C-5 6 -5 0 0 -7Z" fill="#7cc8ff"/></g>`

/** Absolute coordinates, held in front of the chest by both hands. */
export const chest = `
  <g class="prop p-book" transform="translate(120 175)">
    <path d="M-25 -14 L-1 -11 L1 -11 L25 -14" fill="none" stroke="#fff7e8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-26 -12 L-1 -9 L-1 15 L-26 12Z" fill="#5876dc"/>
    <path d="M26 -12 L1 -9 L1 15 L26 12Z" fill="#6f8df2"/>
    <rect x="-1.6" y="-10" width="3.2" height="25.5" rx="1.6" fill="#4560c0"/>
    <path transform="translate(13.5 1) scale(.9)" d="M0 -7 l2 4.2 4.6 .6 -3.4 3.2 .9 4.6 -4.1 -2.3 -4.1 2.3 .9 -4.6 -3.4 -3.2 4.6 -.6Z" fill="#ffd66b"/>
  </g>
  <g class="prop p-phone" transform="translate(120 174)">
    <ellipse class="glow" cx="0" cy="-15" rx="13" ry="6" fill="#bfe3ff"/>
    <rect x="-8.5" y="-14" width="17" height="27" rx="4" fill="#3b3550"/>
    <circle cx="-3.6" cy="-9" r="1.9" fill="#6b6485"/>
    <g class="ping" transform="translate(21 -20)">
      <g class="pop"><rect x="-9" y="-7" width="18" height="13" rx="5" fill="#fff"/><path d="M-4 5 l-2 5 6 -4Z" fill="#fff"/><path transform="scale(.6)" d="${heart}" fill="#ff7b93"/></g>
    </g>
  </g>`

/** Relative to the hand, kept upright while the arm swings. */
export const handL = `
  <g class="prop p-clipboard">
    <rect x="-12" y="-27" width="24" height="30" rx="3" fill="#c89b6a"/>
    <rect x="-9.5" y="-23.5" width="19" height="24" rx="1.5" fill="#fffdf6"/>
    <rect x="-5.5" y="-30" width="11" height="6" rx="2.5" fill="#8a8fa3"/>
    <g fill="none" stroke-linecap="round" stroke-width="1.8">
      <path d="M-6.5 -18 l1.6 1.8 2.8 -3.4 M-6.5 -11.5 l1.6 1.8 2.8 -3.4" stroke="#4fb477"/>
      <path class="tick" d="M-6.5 -5 l1.6 1.8 2.8 -3.4" stroke="#4fb477"/>
      <path d="M0.5 -17.5 h6 M0.5 -11 h6 M0.5 -4.5 h6" stroke="#cfcfda"/>
    </g>
  </g>`

/** The right side of the rig is mirrored, so right-hand props are flipped back. */
export const handR = `
  <g class="prop p-cup"><g transform="scale(-1.3 1.3)"><g class="tilt">
    <path class="steam" d="M-3 -19 q-3 -4 0 -8 q3 -4 0 -8 M3.5 -20 q-3 -4 0 -8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".75"/>
    <path d="M8 -11 q8 .5 7 7 q-1 5 -8 4.5" fill="none" stroke="#f3e4cf" stroke-width="3" stroke-linecap="round"/>
    <path d="M-9 -15 H9 L7.5 2 Q7 5.5 3.5 5.5 H-3.5 Q-7 5.5 -7.5 2Z" fill="#fff5e6"/>
    <path d="M-8.6 -10 H8.6 L8.2 -5.5 H-8.2Z" fill="#ff9d7a"/>
  </g></g></g>`

/** Absolute coordinates, moves with the body. */
export const front = `
  <g class="prop p-sign"><g class="bob">
    <path d="M-6 12 L0 24 L6 12Z" fill="#fff"/>
    <circle r="17" fill="#fff"/>
    <text class="glyph glyph-bang" text-anchor="middle" y="8" font-size="24" font-weight="800" fill="#ff7059">!</text>
    <text class="glyph glyph-ask" text-anchor="middle" y="8" font-size="24" font-weight="800" fill="#5876dc">?</text>
  </g></g>
  <g class="prop p-thought" fill="#fff">
    <circle class="dot d1" cx="170" cy="66" r="3.2"/>
    <circle class="dot d2" cx="181" cy="53" r="4.8"/>
    <g class="dot d3"><ellipse cx="198" cy="33" rx="15" ry="11"/>
      <circle cx="192" cy="33" r="1.7" fill="${INK}"/><circle cx="198" cy="33" r="1.7" fill="${INK}"/><circle cx="204" cy="33" r="1.7" fill="${INK}"/></g>
  </g>`

const confetti = ['#ff7b93', '#ffd66b', '#6f8df2', '#4fb477', '#8a7bf0', '#ff9d7a']
  .flatMap((fill, i) => [0, 1].map(j => ({ fill, a: ((i * 2 + j) / 12) * Math.PI * 2 + 0.3 })))
  .map(
    ({ fill, a }, i) =>
      `<rect class="bit" x="-2.5" y="-4" width="5" height="8" rx="1.5" fill="${fill}" style="--dx:${(Math.cos(a) * (46 + (i % 3) * 14)).toFixed(0)}px;--dy:${(Math.sin(a) * 34 - 46 - (i % 4) * 8).toFixed(0)}px;--spin:${i % 2 ? 320 : -280}deg;animation-delay:${(i % 4) * 0.04}s"/>`,
  )
  .join('')

/** Absolute coordinates, stays put while the pet hops or floats. */
export const air = `
  <g class="prop p-zzz" fill="#8fb4ff" font-weight="800">
    <text class="z z1" x="166" y="74" font-size="13">z</text>
    <text class="z z2" x="177" y="58" font-size="17">z</text>
    <text class="z z3" x="190" y="38" font-size="22">Z</text>
  </g>
  <g class="prop p-hearts" fill="#ff7b93">
    <g transform="translate(92 54)"><path class="float h1" d="${heart}"/></g>
    <g transform="translate(124 40) scale(1.3)"><path class="float h2" d="${heart}"/></g>
    <g transform="translate(154 56)"><path class="float h3" d="${heart}"/></g>
  </g>
  <g class="prop p-notes">${note(64, 70, 'n1')}${note(178, 56, 'n2')}${note(52, 104, 'n3')}</g>
  <g class="prop p-confetti" transform="translate(120 96)">${confetti}</g>`
