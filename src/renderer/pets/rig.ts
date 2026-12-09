import * as props from './props'

/**
 * The drawings one pet supplies. Every pet shares the same skeleton (pivot positions, arm length),
 * so poses, props and state animations in pet.css work for all of them.
 *
 * Coordinates: the canvas is 240x240, ground at y=218.
 * Head parts are drawn relative to the neck at (120,153). Arms hang down from (0,0) and are 29 long.
 * Left-side parts are drawn once and mirrored for the right.
 */
export type Parts = {
  id: string
  defs: string
  /** Behind the body: tail, glow. Absolute coordinates. */
  back: string
  body: string
  foot: string
  /** Ear or antenna, relative to its own pivot. */
  top: string
  topPivot: [number, number]
  head: string
  /** Fixed features: muzzle, nose, cheeks. */
  face: string
  /** One eye, centred on (0,0). A function when the two eyes are not identical. */
  eyeOpen: string | ((side: 'l' | 'r') => string)
  mouthSmile: string
  arm: string
  /** Pet-specific props, by layer. */
  propsBack?: string
  propsHead?: string
  propsHandL?: string
  propsHandR?: string
  propsFront?: string
}

const EYE_X = 21
const EYE_Y = -47

const eyes = (cls: string, eye: string | ((side: 'l' | 'r') => string)) => `
  <g class="${cls}">
    <g transform="translate(${-EYE_X} ${EYE_Y})"><g class="eye">${typeof eye === 'string' ? eye : eye('l')}</g></g>
    <g transform="translate(${EYE_X} ${EYE_Y})"><g class="eye">${typeof eye === 'string' ? eye : eye('r')}</g></g>
  </g>`

const INK = '#2a2433'
const stroke = `fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"`

export function rig(p: Parts): string {
  const top = (side: 'l' | 'r') => `
    <g transform="${side === 'r' ? 'scale(-1 1) ' : ''}translate(${p.topPivot[0]} ${p.topPivot[1]})">
      <g class="top top-${side}">${p.top}</g>
    </g>`
  const arm = (side: 'l' | 'r', hand: string) => `
    <g transform="translate(${side === 'l' ? 93 : 147} 156)${side === 'r' ? ' scale(-1 1)' : ''}">
      <g class="arm arm-${side}">
        <g class="arm-len arm-${side}-len">${p.arm}</g>
        <g class="hand hand-${side}">${hand}</g>
      </g>
    </g>`

  return `
<svg class="pet" data-pet="${p.id}" data-state="idle" viewBox="0 0 240 280" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="${p.id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
    ${p.defs}
  </defs>
  <!-- 40 units of headroom above the 240x240 drawing space, for props that rise above the head. -->
  <g transform="translate(0 40)">
  <ellipse class="shadow" cx="120" cy="219" rx="50" ry="7" filter="url(#${p.id}-soft)"/>
  <g class="lean">
  <g class="root">
    <g class="props-back">${props.back}${p.propsBack ?? ''}</g>
    ${p.back}
    <g class="body">${p.body}</g>
    <g class="feet">
      <g transform="translate(100 212)"><g class="foot foot-l">${p.foot}</g></g>
      <g transform="translate(140 212) scale(-1 1)"><g class="foot foot-r">${p.foot}</g></g>
    </g>
    <g class="upper">
    <g transform="translate(120 153)">
      <g class="head">
        <g class="tops">${top('l')}${top('r')}</g>
        ${p.head}
        <g class="face">
          ${p.face}
          ${eyes('eyes eyes-open', p.eyeOpen)}
          ${eyes('eyes eyes-closed', `<path d="M-8 0 Q0 6 8 0" ${stroke}/>`)}
          ${eyes('eyes eyes-happy', `<path d="M-8 2 Q0 -7 8 2" ${stroke}/>`)}
          <g class="brows">
            <path d="M-29 -60 L-15 -64" ${stroke}/>
            <path d="M29 -60 L15 -64" ${stroke}/>
          </g>
          <g class="mouth mouth-smile">${p.mouthSmile}</g>
          <g class="mouth mouth-open"><ellipse cx="0" cy="-24" rx="5.5" ry="6.5" fill="${INK}"/><ellipse cx="0" cy="-21" rx="3.4" ry="2.6" fill="#ff8fa0"/></g>
          <g class="mouth mouth-o"><ellipse cx="0" cy="-25" rx="3" ry="3.4" fill="${INK}"/></g>
          <g class="mouth mouth-sad"><path d="M-6 -23 Q0 -28 6 -23" ${stroke}/></g>
        </g>
        <g class="props-head">${props.head}${p.propsHead ?? ''}</g>
      </g>
    </g>
    <g class="props-chest">${props.chest}</g>
    ${arm('l', props.handL + (p.propsHandL ?? ''))}
    ${arm('r', props.handR + (p.propsHandR ?? ''))}
    </g>
    <g class="props-front">${props.front}${p.propsFront ?? ''}</g>
  </g>
  </g>
  <g class="props-air">${props.air}</g>
  </g>
</svg>`
}
