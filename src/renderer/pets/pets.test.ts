import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { PET_IDS } from '../../shared/types'
import { ACTIVITIES } from '../state'
import { PETS } from '.'

const css = readFileSync(new URL('../../../static/pet.css', import.meta.url), 'utf8')
const selectors = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].map(match => match[1])

/** The stylesheet rules that apply to this pet in this state. */
const rulesFor = (pet: string, state: string) =>
  selectors.filter(s => s.includes(`[data-state='${state}']`) && (!s.includes('[data-pet=') || s.includes(`[data-pet='${pet}']`)))

test.each(PET_IDS)('%s is drawn, and has habits no other pet has', pet => {
  expect(PETS[pet].svg).toContain(`data-pet="${pet}"`)
  expect(PETS[pet].label).not.toBe('')

  const others = new Set(PET_IDS.filter(id => id !== pet).flatMap(id => ACTIVITIES[id].map(a => a.name)))
  expect(ACTIVITIES[pet].filter(a => !others.has(a.name)).length).toBeGreaterThanOrEqual(2)
})

test.each(PET_IDS)('%s: every idle activity is animated, and every prop it uses is in the drawing', pet => {
  for (const { name } of ACTIVITIES[pet]) {
    const rules = rulesFor(pet, name)
    expect(rules.length, `"${name}" has no rule in pet.css`).toBeGreaterThan(0)
    for (const prop of new Set(rules.flatMap(s => s.match(/\.p-[a-z-]+/g) ?? []))) {
      expect(PETS[pet].svg, `${pet} does "${name}" but has no ${prop}`).toContain(`prop ${prop.slice(1)}`)
    }
  }
})
