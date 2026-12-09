import type { PetApi } from '../preload'
import type { Attention, ChatLine, PetId, Question, Reply, Snapshot } from '../shared/types'
import { mountPet } from './pets'
import { pickActivity, resolveState } from './state'

declare global {
  interface Window {
    petApi: PetApi
  }
}

const api = window.petApi
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const petHost = $('#pet')
const bubble = $('#bubble')
const cardsHost = $('#cards')
const agentsHost = $('#agents')
const logHost = $('#log')
const input = $<HTMLInputElement>('#message')

let snapshot: Snapshot | undefined
let svg: SVGSVGElement | undefined
let petId: PetId | undefined
let look = { x: 0, y: 0 }
const ui = {
  chatOpen: false,
  /** The user closed the bubble while something was still waiting on them. */
  collapsed: false,
  /** The agent whose stream is showing in place of the conversation with the pet. */
  viewing: null as string | null,
  carried: false,
  petted: false,
  engaged: false,
  activity: null as string | null,
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function button(label: string, onClick: () => void, primary = false) {
  const b = el('button', primary ? 'act primary' : 'act', label)
  b.type = 'button'
  b.onclick = onClick
  return b
}

// ---------- cards: the things waiting on the user ----------

function questionCard(card: HTMLElement, questions: Question[], send: (reply: Reply) => void) {
  const picked = new Map<string, Set<string>>()
  const typed = new Map<string, string>()
  const answer = (q: Question): string | string[] | undefined => {
    const text = typed.get(q.question)?.trim()
    if (text) return text
    const labels = [...(picked.get(q.question) ?? [])]
    if (!labels.length) return undefined
    return q.multiSelect ? labels : labels[0]
  }
  const submit = button('Send', () => send({ answers: Object.fromEntries(questions.map(q => [q.question, answer(q)!])) }), true)
  const refresh = () => (submit.disabled = !questions.every(answer))
  const quick = questions.length === 1 && !questions[0].multiSelect

  for (const q of questions) {
    card.append(el('div', 'text', q.question))
    const row = el('div', 'row')
    const chosen = new Set<string>()
    picked.set(q.question, chosen)
    for (const option of q.options) {
      const chip = el('button', 'option', option.label)
      chip.type = 'button'
      chip.title = option.description ?? ''
      chip.setAttribute('aria-pressed', 'false')
      chip.onclick = () => {
        if (quick) return send({ answers: { [q.question]: option.label } })
        if (!q.multiSelect) {
          chosen.clear()
          row.querySelectorAll('.option').forEach(o => o.setAttribute('aria-pressed', 'false'))
        }
        const on = !chosen.has(option.label) || !q.multiSelect
        if (on) chosen.add(option.label)
        else chosen.delete(option.label)
        chip.setAttribute('aria-pressed', String(on))
        refresh()
      }
      row.append(chip)
    }
    const other = el('input', 'other')
    other.placeholder = 'Something else…'
    other.oninput = () => {
      typed.set(q.question, other.value)
      refresh()
    }
    other.onkeydown = e => {
      if (e.key === 'Enter' && !submit.disabled) submit.click()
    }
    row.append(other)
    card.append(row)
  }
  refresh()
  const actions = el('div', 'row')
  actions.append(submit)
  card.append(actions)
}

function buildCard(item: Attention): HTMLElement {
  const card = el('div', `card ${item.kind}`)
  const send = (reply: Reply) => api.reply(item.id, reply)
  card.append(el('div', 'who', item.agent.label))
  if (item.kind === 'question' && item.questions) {
    questionCard(card, item.questions, send)
    return card
  }
  card.append(el('div', 'text', item.text))
  if (item.detail) card.append(el('pre', '', item.detail))
  const row = el('div', 'row')
  if (item.kind === 'permission') {
    row.append(button('Allow', () => send({ allow: true }), true), button('Deny', () => send({ allow: false })))
  } else if (item.kind === 'interrupted') {
    row.append(button('Resume', () => send({ action: 'resume' }), true), button('Dismiss', () => send({})))
  } else {
    row.append(button('OK', () => send({}), true))
    if (snapshot?.workers.some(w => w.id === item.agent.id)) {
      row.append(
        button('View', () => {
          send({})
          view(item.agent.id)
        }),
      )
    }
    if (item.open) row.append(button('Open in terminal', () => send({ action: 'open' })))
  }
  card.append(row)
  return card
}

const cards = new Map<string, HTMLElement>()

function renderCards(items: Attention[]) {
  const live = new Set(items.map(i => i.id))
  for (const [id, node] of cards) {
    if (live.has(id)) continue
    node.remove()
    cards.delete(id)
  }
  for (const item of items) {
    if (cards.has(item.id)) continue
    // Cards keep their own half-filled answers, so each is built once and left alone.
    const node = buildCard(item)
    cards.set(item.id, node)
    cardsHost.append(node)
    ui.collapsed = false
  }
}

// ---------- agents: one chip each, opening that agent's stream ----------

function view(id: string | null) {
  ui.viewing = id
  ui.chatOpen = true
  render()
}

let agentsSignature = ''

function renderAgents(s: Snapshot) {
  const workers = s.workers.slice(-8).reverse()
  const signature = `${ui.viewing}|${s.pet.name}|${workers.map(w => `${w.id}:${w.status}`).join()}`
  if (signature === agentsSignature) return
  agentsSignature = signature
  const chip = (id: string | null, label: string, status: string) => {
    const node = el('span', `chip ${status}`)
    const tab = el('button', 'tab', label)
    tab.type = 'button'
    tab.title = id ? `${label} (${status})` : label
    tab.setAttribute('aria-pressed', String(id === ui.viewing))
    tab.onclick = () => view(id)
    node.append(tab)
    if (id) {
      const close = el('button', 'close', '×')
      close.type = 'button'
      close.title = status === 'running' ? 'Stop this agent and close it' : 'Close'
      close.setAttribute('aria-label', `Close ${label}`)
      close.onclick = () => {
        if (ui.viewing === id) ui.viewing = null
        api.closeAgent(id)
      }
      node.append(close)
    }
    return node
  }
  // The pet's own conversation is the first tab, and only worth showing once there is an agent to switch to.
  agentsHost.replaceChildren(...(workers.length ? [chip(null, s.pet.name, 'chat')] : []), ...workers.map(w => chip(w.id, w.label, w.status)))
}

// ---------- log: the conversation with the pet, or one agent's stream ----------

let logSignature = ''

function renderLog(s: Snapshot) {
  const worker = s.workers.find(w => w.id === ui.viewing)
  const lines: ChatLine[] = worker ? (worker.said ?? []).map(text => ({ from: 'pet', text })) : s.chat.slice(-12)
  const busy = worker ? worker.status === 'running' : s.thinking
  const signature = `${worker?.id}:${worker?.status}:${lines.length}:${s.chat.length}:${lines.at(-1)?.text ?? ''}:${busy}`
  if (signature === logSignature) return
  logSignature = signature

  const nodes: HTMLElement[] = lines.map(line => el('div', `line ${line.from}`, line.text))
  if (worker) {
    // The brief is long and written for the agent, so it stays folded away unless asked for.
    const brief = el('details', 'brief')
    brief.open = logHost.querySelector('details')?.open ?? false
    brief.append(el('summary', '', 'Brief'), worker.task)
    nodes.unshift(brief)
  }
  logHost.replaceChildren(...nodes)
  if (busy) logHost.append(el('div', 'line pet typing', '•••'))
  logHost.scrollTop = logHost.scrollHeight
}

// ---------- the pet ----------

function render() {
  if (!snapshot) return
  if (snapshot.pet.id !== petId) {
    petId = snapshot.pet.id
    svg = mountPet(petHost, petId)
    applyLook()
  }
  renderCards(snapshot.attention)
  renderAgents(snapshot)
  renderLog(snapshot)
  input.placeholder = `Ask ${snapshot.pet.name}…`

  const open = !ui.collapsed && (ui.chatOpen || snapshot.attention.length > 0)
  bubble.hidden = !open
  const state = resolveState({
    carried: ui.carried,
    petted: ui.petted,
    thinking: snapshot.thinking,
    engaged: open && ui.engaged,
    chatOpen: open && ui.chatOpen,
    attention: snapshot.attention.map(a => a.kind),
    workersRunning: snapshot.workers.some(w => w.status === 'running'),
    activity: ui.activity,
    fetch: snapshot.fetch?.pose,
  })
  if (svg!.dataset.state !== state) svg!.dataset.state = state
  svg!.style.setProperty('--facing', String(snapshot.fetch?.facing ?? 1))
  svg!.dataset.alert = snapshot.attention[0]?.kind === 'question' ? '?' : '!'
  reportShape()
}

function applyLook() {
  svg?.style.setProperty('--look-x', String(look.x))
  svg?.style.setProperty('--look-y', String(look.y))
}

function toggleChat() {
  const open = !bubble.hidden
  ui.chatOpen = !open
  ui.collapsed = open
  render()
  if (ui.chatOpen) input.focus()
}

/** Left alone, the pet waits a while, does something for a while, and repeats. */
function idleLoop(last: string | null = null) {
  setTimeout(
    () => {
      if (!petId) return idleLoop(last)
      const activity = pickActivity(petId, last)
      ui.activity = activity.name
      render()
      setTimeout(() => {
        ui.activity = null
        render()
        idleLoop(activity.name)
      }, activity.seconds * 1000)
    },
    6000 + Math.random() * 8000,
  )
}

// ---------- pointer: click-through, drag, click, stroke ----------

let interactive = false
function setInteractive(value: boolean) {
  if (value === interactive) return
  interactive = value
  api.setInteractive(value)
}

/** On Linux the window is cut to the solid areas instead of letting clicks through per-pixel. */
function reportShape() {
  if (api.platform !== 'linux') return
  const rects = [petHost, ...(bubble.hidden ? [] : [bubble])].map(node => {
    const r = node.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }
  })
  api.setShape(rects)
}

addEventListener('mousemove', e => {
  if (ui.carried) return
  const under = document.elementFromPoint(e.clientX, e.clientY)
  setInteractive(Boolean(under?.closest('.solid, #pet .root')))
})
document.addEventListener('mouseleave', () => !ui.carried && setInteractive(false))

let pressed: { x: number; y: number } | null = null
let stroked = 0
let strokeReset: ReturnType<typeof setTimeout>
let pettedReset: ReturnType<typeof setTimeout>

petHost.addEventListener('pointerdown', e => {
  if (e.button !== 0) return
  pressed = { x: e.screenX, y: e.screenY }
  petHost.setPointerCapture(e.pointerId)
})
petHost.addEventListener('pointermove', e => {
  if (pressed) {
    if (!ui.carried && Math.hypot(e.screenX - pressed.x, e.screenY - pressed.y) > 4) {
      ui.carried = true
      api.dragStart()
      render()
    }
    return
  }
  // Moving the pointer back and forth over the pet counts as stroking it.
  if (!interactive) return
  stroked += Math.hypot(e.movementX, e.movementY)
  clearTimeout(strokeReset)
  strokeReset = setTimeout(() => (stroked = 0), 400)
  if (stroked < 240) return
  stroked = 0
  ui.petted = true
  render()
  clearTimeout(pettedReset)
  pettedReset = setTimeout(() => {
    ui.petted = false
    render()
  }, 2200)
})
petHost.addEventListener('pointerup', () => {
  if (!pressed) return
  pressed = null
  if (ui.carried) {
    ui.carried = false
    api.dragEnd()
    render()
  } else {
    toggleChat()
  }
})
petHost.addEventListener('contextmenu', e => {
  e.preventDefault()
  api.contextMenu()
})

// ---------- bubble ----------

const setEngaged = (value: boolean) => {
  ui.engaged = value
  render()
}
bubble.addEventListener('pointerenter', () => setEngaged(true))
bubble.addEventListener('pointerleave', () => setEngaged(document.activeElement === input))
input.addEventListener('focus', () => setEngaged(true))
input.addEventListener('blur', () => setEngaged(bubble.matches(':hover')))

$('#collapse').onclick = () => {
  ui.chatOpen = false
  ui.collapsed = true
  render()
}
$<HTMLFormElement>('#chat').onsubmit = e => {
  e.preventDefault()
  const text = input.value.trim()
  if (!text) return
  input.value = ''
  // The input always talks to the pet, so the conversation comes back into view.
  ui.viewing = null
  api.send(text)
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') $('#collapse').click()
})

api.onSnapshot(next => {
  snapshot = next
  render()
})
api.onLook(next => {
  look = next
  applyLook()
})
api.onOpenChat(() => {
  ui.chatOpen = true
  ui.collapsed = false
  render()
  input.focus()
})
api.ready()
idleLoop()
