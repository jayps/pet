import type { PetApi } from '../preload'
import { RADIUS } from '../main/fetch'

const api = (window as unknown as { petApi: PetApi }).petApi
const ball = document.querySelector<SVGSVGElement>('#ball')!
const spin = document.querySelector<SVGGElement>('#spin')!

// The app moves this window: under the cursor while held, then wherever the throw takes it.
ball.addEventListener('pointerdown', event => {
  if (event.button !== 0) return
  ball.setPointerCapture(event.pointerId)
  api.ballGrab()
})
ball.addEventListener('pointerup', () => api.ballRelease())
ball.addEventListener('pointercancel', () => api.ballRelease())

// The ball rolls as far as its window travels sideways.
let x = screenX
let angle = 0
function roll() {
  angle += ((screenX - x) / RADIUS) * (180 / Math.PI)
  x = screenX
  spin.style.rotate = `${angle}deg`
  requestAnimationFrame(roll)
}
roll()
