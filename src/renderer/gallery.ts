// Developer page: every pet in every state, for checking the art without running the app.
//   gallery.html                 pick a state with the buttons
//   gallery.html?sheet=cat       one tile per state
//   ...&t=2.5                    freeze every animation 2.5s in (for screenshots)
import type { PetId } from '../shared/types'
import { PETS, mountPet } from './pets'
import { ACTIVITIES } from './state'

const AGENT_STATES = ['idle', 'listening', 'thinking', 'supervising', 'alert', 'celebrate', 'concerned', 'carried', 'petted']
const params = new URLSearchParams(location.search)
const app = document.querySelector('#app')!

function tile(pet: PetId, state: string, label: string) {
  const el = document.createElement('figure')
  el.innerHTML = `<div class="stage"></div><figcaption>${label}</figcaption>`
  mountPet(el.querySelector('.stage')!, pet, state)
  app.append(el)
  return el.querySelector('svg')!
}

const sheet = params.get('sheet') as PetId | null
if (sheet) {
  const only = params.get('states')?.split(',')
  const states = [...AGENT_STATES, ...ACTIVITIES[sheet].map(a => a.name)].filter(s => !only || only.includes(s))
  document.body.classList.add('sheet')
  for (const state of states) tile(sheet, state, state)
} else {
  const pets = (Object.keys(PETS) as PetId[]).map(id => ({ id, svg: tile(id, 'idle', PETS[id].label) }))
  const bar = document.createElement('nav')
  const states = [...new Set([...AGENT_STATES, 'chase', 'retrieve', ...Object.values(ACTIVITIES).flatMap(list => list.map(a => a.name))])]
  for (const state of states) {
    const button = document.createElement('button')
    button.textContent = state
    button.onclick = () => pets.forEach(p => (p.svg.dataset.state = state))
    bar.append(button)
  }
  document.body.prepend(bar)
  addEventListener('mousemove', e => {
    for (const { svg } of pets) {
      const r = svg.getBoundingClientRect()
      const clamp = (v: number) => Math.max(-1, Math.min(1, v))
      svg.style.setProperty('--look-x', String(clamp((e.clientX - (r.left + r.width / 2)) / 300)))
      svg.style.setProperty('--look-y', String(clamp((e.clientY - (r.top + r.height / 2)) / 300)))
    }
  })
}

const freezeAt = params.get('t')
if (freezeAt) {
  requestAnimationFrame(() => {
    for (const animation of document.getAnimations()) {
      animation.currentTime = Number(freezeAt) * 1000
      animation.pause()
    }
    document.body.dataset.frozen = 'true'
  })
}
