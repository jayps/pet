import type { PetApi } from '../preload'
import { DEFAULT_TECHNICALITY, DEFAULT_VERBOSITY, type PetId } from '../shared/types'
import { PETS, mountPet } from './pets'

const api = (window as unknown as { petApi: PetApi }).petApi
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const name = $<HTMLInputElement>('#name')
const verbosity = $<HTMLInputElement>('#verbosity')
const technicality = $<HTMLInputElement>('#technicality')
const showLevels = () => {
  for (const slider of [verbosity, technicality]) $(`output[for=${slider.id}]`).textContent = slider.value
}
verbosity.oninput = technicality.oninput = showLevels
const save = $<HTMLButtonElement>('#save')
const rootsList = $('#roots')
let roots: string[] = []

let claude: keyof typeof STATUS | undefined

const STATUS = {
  ready: { text: 'Claude Code is installed and signed in.' },
  'signed-out': {
    text: 'Claude Code is installed but not signed in. Agents will not start until you sign in. This opens a terminal; come back here when you are done.',
    action: 'Sign in…',
    run: () => api.signIn(),
  },
  missing: {
    text: 'Your pet runs its agents with Claude Code, which is not installed on this computer yet. Installing opens a terminal; come back here when it finishes.',
    action: 'Install Claude Code…',
    run: () => api.installClaude(),
  },
}

function renderStatus() {
  const status = $('#status')
  const state: { text: string; action?: string; run?: () => void } = claude ? STATUS[claude] : { text: 'Looking for Claude Code…' }
  status.className = state.action ? 'status warn' : 'status'
  status.replaceChildren(state.text)
  if (state.action) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = state.action
    button.onclick = state.run!
    status.append(button)
  }
  save.disabled = roots.length === 0 || claude === 'missing' || !claude
}

function renderRoots() {
  rootsList.replaceChildren(
    ...roots.map(path => {
      const item = document.createElement('li')
      const label = document.createElement('span')
      label.textContent = path
      label.title = path
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.textContent = 'Remove'
      remove.onclick = () => {
        roots = roots.filter(r => r !== path)
        renderRoots()
      }
      item.append(label, remove)
      return item
    }),
  )
  renderStatus()
}

for (const id of Object.keys(PETS) as PetId[]) {
  const option = document.createElement('label')
  option.innerHTML = `<input type="radio" name="pet" value="${id}"><div class="stage"></div>${PETS[id].label}`
  mountPet(option.querySelector('.stage')!, id)
  $('#pets').append(option)
}
renderRoots()

const applyStatus = (status: string) => {
  claude = status in STATUS ? (status as keyof typeof STATUS) : 'missing'
  renderStatus()
}

void api.getSetup().then(setup => {
  $<HTMLInputElement>(`input[name=pet][value=${setup.config?.petId ?? 'cat'}]`).checked = true
  name.value = setup.config?.petName ?? ''
  verbosity.value = String(setup.config?.verbosity ?? DEFAULT_VERBOSITY)
  technicality.value = String(setup.config?.technicality ?? DEFAULT_TECHNICALITY)
  showLevels()
  roots = setup.config?.projectRoots ?? []
  renderRoots()
  applyStatus(setup.claude)
})
// The user comes back from the terminal after installing or signing in: look again.
addEventListener('focus', () => void api.getSetup().then(setup => applyStatus(setup.claude)))

$('#add').onclick = async () => {
  const folder = await api.pickFolder()
  if (folder && !roots.includes(folder)) roots.push(folder)
  renderRoots()
}

$<HTMLFormElement>('#form').onsubmit = event => {
  event.preventDefault()
  const petId = $<HTMLInputElement>('input[name=pet]:checked').value as PetId
  api.saveSetup({
    petId,
    petName: name.value.trim(),
    projectRoots: roots,
    verbosity: Number(verbosity.value),
    technicality: Number(technicality.value),
  })
}
