/** Pieces most pets are built from, so each pet's file is mostly what makes it that pet. See rig.ts for the coordinate spaces. */

export const INK = '#2a2433'

export type Coat = { base: string; dark: string; light: string; belly: string }

/** A round head, `w` to each side of the neck and reaching up to `top`. */
export const headShape = (w = 53, top = -92) =>
  `M${-w} -46 C${-w} ${top + 13} ${-w * 0.55} ${top} 0 ${top} C${w * 0.55} ${top} ${w} ${top + 13} ${w} -46 C${w} -19 ${w * 0.58} -4 0 -4 C${-w * 0.58} -4 ${-w} -19 ${-w} -46Z`

const BODY = 'M120 146 C150 146 162 172 160 196 C159 212 146 218 120 218 C94 218 81 212 80 196 C78 172 90 146 120 146Z'

/** The stock round body, feet and arms in a pet's own colours, and a head to match. */
export function stock(id: string, c: Coat, limbs: { arm?: string; paw?: string; foot?: string } = {}) {
  return {
    defs: `
    <radialGradient id="${id}-head" cx="36%" cy="26%" r="85%"><stop offset="0" stop-color="${c.light}"/><stop offset=".55" stop-color="${c.base}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient>
    <radialGradient id="${id}-body" cx="40%" cy="20%" r="90%"><stop offset="0" stop-color="${c.light}"/><stop offset=".6" stop-color="${c.base}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient>
    <clipPath id="${id}-body-clip"><path d="${BODY}"/></clipPath>`,
    body: `
    <path d="${BODY}" fill="url(#${id}-body)"/>
    <ellipse cx="120" cy="192" rx="23" ry="25" fill="${c.belly}" opacity=".92"/>
    <ellipse cx="120" cy="148" rx="36" ry="11" fill="#000" opacity=".12" clip-path="url(#${id}-body-clip)"/>`,
    foot: `<ellipse rx="14.5" ry="8.5" fill="${limbs.foot ?? c.base}"/>`,
    arm: `
    <path d="M0 0 V28" stroke="${limbs.arm ?? c.base}" stroke-width="15" stroke-linecap="round"/>
    <ellipse cx="0" cy="29" rx="8" ry="7.5" fill="${limbs.paw ?? c.belly}"/>`,
    head: (w = 53, top = -92) => `
    <path d="${headShape(w, top)}" fill="url(#${id}-head)"/>
    <path d="M${-w + 8} -66 C${-w + 16} -82 -22 ${top + 3} -6 ${top + 2}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".38"/>`,
  }
}

export const eye = (rx = 8.5, ry = 10.5) => `
    <ellipse rx="${rx}" ry="${ry}" fill="${INK}"/>
    <g class="shine"><circle cx="${-rx * 0.3}" cy="${-ry * 0.38}" r="${rx * 0.39}" fill="#fff"/><circle cx="${rx * 0.35}" cy="${ry * 0.34}" r="${rx * 0.18}" fill="#fff" opacity=".8"/></g>`

export const blush = (x: number, y: number, fill = '#ff9eaa') => `
    <ellipse class="blush" cx="${-x}" cy="${y}" rx="8" ry="5" fill="${fill}"/>
    <ellipse class="blush" cx="${x}" cy="${y}" rx="8" ry="5" fill="${fill}"/>`

const line = `fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`
/** A plain curved smile, `w` to each side and `dip` deep. */
export const smile = (w = 5.5, y = -25, dip = w) => `<path d="M${-w} ${y} Q0 ${y + dip} ${w} ${y}" ${line}/>`
/** The little "w" mouth of a cat or a dog. */
export const muzzleSmile = `<path d="M-7 -26 Q-3.5 -21.5 0 -26 Q3.5 -21.5 7 -26" ${line}/>`

/** Wisps that drift up and fade (smoke, steam, bubbles), drawn by `shape` at each point in turn. */
export const rising = (points: [number, number, number][], shape: (size: number) => string) =>
  points.map(([x, y, size], i) => `<g transform="translate(${x} ${y})"><g class="rise" style="--d:${(i * 0.8).toFixed(1)}s">${shape(size)}</g></g>`).join('')
