import type { PetId } from '../../shared/types'
import { alien } from './alien'
import { axolotl } from './axolotl'
import { bunny } from './bunny'
import { capybara } from './capybara'
import { cat } from './cat'
import { dragon } from './dragon'
import { ghost } from './ghost'
import { octopus } from './octopus'
import { owl } from './owl'
import { puppy } from './puppy'
import { redpanda } from './redpanda'
import { robot } from './robot'
import { unicorn } from './unicorn'

export const PETS: Record<PetId, { label: string; svg: string }> = {
  cat: { label: 'Cat', svg: cat },
  alien: { label: 'Alien', svg: alien },
  puppy: { label: 'Puppy', svg: puppy },
  robot: { label: 'Robot', svg: robot },
  axolotl: { label: 'Axolotl', svg: axolotl },
  owl: { label: 'Owl', svg: owl },
  dragon: { label: 'Dragon', svg: dragon },
  redpanda: { label: 'Red panda', svg: redpanda },
  bunny: { label: 'Bunny', svg: bunny },
  capybara: { label: 'Capybara', svg: capybara },
  ghost: { label: 'Ghost', svg: ghost },
  octopus: { label: 'Octopus', svg: octopus },
  unicorn: { label: 'Unicorn', svg: unicorn },
}

/** Draws a pet into `host` and returns its <svg>. Set `dataset.state` on it to change what it is doing. */
export function mountPet(host: Element, id: PetId, state = 'idle'): SVGSVGElement {
  host.innerHTML = PETS[id].svg
  const svg = host.querySelector('svg')!
  svg.dataset.state = state
  return svg
}
