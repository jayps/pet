import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { query } from '@anthropic-ai/claude-agent-sdk'
import { app, BrowserWindow, dialog, globalShortcut, ipcMain, Menu, nativeImage, Notification, screen, Tray, type MenuItemConstructorOptions } from 'electron'
import { DEFAULT_TECHNICALITY, DEFAULT_VERBOSITY, PET_IDS, type Attention, type ChatLine, type Config, type Reply, type Snapshot, type WorkerInfo } from '../shared/types'
import { AttentionQueue } from './attention'
import { adoptShellPath, claudeStatus, findClaude } from './claude'
import { RADIUS, TEMPERS, grab, newGame, pose, putAway, release, settled, tick, type Game } from './fetch'
import { Manager, managerTools } from './manager'
import { openInstaller, openInTerminal } from './terminal'
import { watchSessions } from './watcher'
import { Workers } from './workers'

const WIDTH = 340
const HEIGHT = 520
/** The pet's reach within its window: the spot on the ground beside its feet, where a ball would lie. */
const REACH = { x: WIDTH / 2, y: HEIGHT - 40 }
const BALL = RADIUS * 2 + 4
const here = import.meta.dirname

// Wayland does not let a window place itself or stay on top; X11 (or XWayland) does.
if (process.platform === 'linux') app.commandLine.appendSwitch('ozone-platform', 'x11')

type Saved = { workers: WorkerInfo[]; managerSessionId?: string }

function readJson<T>(path: string): T | undefined {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return undefined
  }
}

function writeJson(path: string, data: unknown) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(data, null, 2))
}

function isConfig(value: any): value is Config {
  return (
    PET_IDS.includes(value?.petId) &&
    typeof value.petName === 'string' &&
    value.petName.trim() !== '' &&
    Array.isArray(value.projectRoots) &&
    value.projectRoots.every((r: unknown) => typeof r === 'string') &&
    [value.verbosity, value.technicality].every(level => level === undefined || (Number.isInteger(level) && level >= 1 && level <= 10))
  )
}

let config: Config | undefined
let agents: { attention: AttentionQueue; workers: Workers; manager: Manager } | undefined
let petWindow: BrowserWindow | undefined
let setupWindow: BrowserWindow | undefined
let tray: Tray | undefined
let claude: string | undefined
let chat: ChatLine[] = []
let thinking = false
let managerSessionId: string | undefined
let seenAttention = new Set<string>()
let quitting = false
/** A game of fetch, while a ball is out. */
let game: Game | undefined
let ballWindow: BrowserWindow | undefined
let gameClock: NodeJS.Timeout | undefined

const configPath = () => join(app.getPath('userData'), 'config.json')
const statePath = () => join(app.getPath('userData'), 'state.json')

function persist() {
  if (agents) writeJson(statePath(), { workers: agents.workers.list().slice(-30), managerSessionId } satisfies Saved)
}

/** Sends the pet window everything it draws from, and keeps the menus in step. */
function push() {
  if (!config || !agents) return
  const snapshot: Snapshot = {
    pet: { id: config.petId, name: config.petName },
    attention: agents.attention.items,
    workers: agents.workers.list(),
    thinking,
    chat,
    fetch: game && { pose: pose(game), facing: game.facing },
  }
  petWindow?.webContents.send('snapshot', snapshot)
  tray?.setContextMenu(buildMenu())
}

/** While the pet is hidden, anything new that needs the user becomes a system notification. */
function notifyNew(items: Attention[]) {
  const fresh = items.filter(i => !seenAttention.has(i.id))
  seenAttention = new Set(items.map(i => i.id))
  if (petWindow?.isVisible() || !config) return
  for (const item of fresh) {
    const notification = new Notification({ title: config.petName, body: item.text })
    notification.on('click', openChat)
    notification.show()
  }
}

function startAgents() {
  const saved = readJson<Saved>(statePath()) ?? { workers: [] }
  managerSessionId = saved.managerSessionId
  // Sessions run on the user's installed Claude Code rather than a copy shipped with the app,
  // so they keep up with its releases.
  const options = { pathToClaudeCodeExecutable: claude }
  const style = () => ({
    verbosity: config!.verbosity ?? DEFAULT_VERBOSITY,
    technicality: config!.technicality ?? DEFAULT_TECHNICALITY,
  })
  const attention = new AttentionQueue(() => {
    notifyNew(attention.items)
    push()
  })
  const workers = new Workers({
    query,
    attention,
    initial: saved.workers,
    options,
    style,
    save: () => {
      persist()
      push()
    },
  })
  const managerDir = join(app.getPath('userData'), 'manager')
  mkdirSync(managerDir, { recursive: true })
  const manager = new Manager({
    query,
    attention,
    pet: () => ({ id: config!.petId, name: config!.petName, ...style() }),
    workers: () => workers.list(),
    tools: managerTools(
      { start: s => workers.start(s), list: () => workers.list(), message: (id, t) => workers.message(id, t), stop: id => workers.stop(id) },
      () => config!.projectRoots,
    ),
    cwd: managerDir,
    options,
    sessionId: managerSessionId,
    saveSession: id => {
      managerSessionId = id
      persist()
    },
    onChat: line => {
      chat = [...chat, line].slice(-40)
      push()
    },
    onThinking: value => {
      thinking = value
      push()
    },
  })
  agents = { attention, workers, manager }

  if (claude) {
    const own = () => new Set([...workers.sessionIds(), ...(managerSessionId ? [managerSessionId] : [])])
    watchSessions(claude, own, session => {
      if (attention.items.some(i => i.agent.id === session.sessionId)) return
      const label = session.name ?? basename(session.cwd)
      void attention.ask({
        agent: { id: session.sessionId, label },
        kind: 'external',
        text: `${label} is waiting on you`,
        detail: session.cwd,
        open: session.kind === 'background' && session.id ? { cwd: session.cwd, args: ['attach', session.id] } : undefined,
      })
    })
  }
}

function createPetWindow() {
  const { workArea } = screen.getPrimaryDisplay()
  const saved = config?.position
  const visible =
    saved &&
    screen.getAllDisplays().some(({ bounds: b }) => {
      const cx = saved.x + WIDTH / 2
      const cy = saved.y + HEIGHT - 60
      return cx > b.x && cx < b.x + b.width && cy > b.y && cy < b.y + b.height
    })
  const position = visible ? saved : { x: workArea.x + workArea.width - WIDTH - 40, y: workArea.y + workArea.height - HEIGHT }

  const win = new BrowserWindow({
    ...position,
    width: WIDTH,
    height: HEIGHT,
    transparent: true,
    frame: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    // macOS: the first click on the (usually unfocused) pet must reach it, not just focus the window.
    acceptFirstMouse: true,
    webPreferences: { preload: join(here, 'preload.cjs') },
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  // Clicks on empty parts of the window fall through to whatever is underneath. `forward` keeps
  // mouse-move events coming so the page can tell us when the pointer reaches the pet. Linux has
  // no `forward`; there the page reports the solid areas and we cut the window to that shape.
  if (process.platform !== 'linux') win.setIgnoreMouseEvents(true, { forward: true })
  void win.loadFile(join(here, 'ui/index.html'))
  win.once('ready-to-show', () => win.showInactive())
  // Closing the window (Cmd/Ctrl+W) only hides the pet; it is still in the tray.
  win.on('close', event => {
    if (quitting) return
    event.preventDefault()
    win.hide()
    push()
  })
  win.on('closed', () => (petWindow = undefined))
  petWindow = win
}

// ---------- play: fetch ----------

function removeBall() {
  const win = ballWindow
  ballWindow = undefined
  win?.destroy()
}

function endGame() {
  clearInterval(gameClock)
  gameClock = undefined
  game = undefined
  removeBall()
  push()
}

/** Runs the game's clock until nothing is moving. Each frame puts the ball's and the pet's windows where the game says. */
function runGame() {
  if (gameClock) return
  let last = Date.now()
  let shown = ''
  gameClock = setInterval(() => {
    if (!game || !petWindow) return endGame()
    const before = game
    const now = Date.now()
    game = tick(game, Math.min((now - last) / 1000, 0.05), screen.getCursorScreenPoint(), now)
    last = now
    if (game.phase === 'over') return endGame()

    ballWindow?.setPosition(Math.round(game.ball.x - BALL / 2), Math.round(game.ball.y - BALL / 2))
    if (game.pet !== before.pet) petWindow.setPosition(Math.round(game.pet.x - REACH.x), Math.round(game.pet.y - REACH.y))
    const showing = `${pose(game)} ${game.facing}`
    if (showing !== shown) {
      shown = showing
      ballWindow?.moveTop() // in the pet's mouth it must stay in front of the pet
      push()
    }
    if (settled(game)) {
      clearInterval(gameClock)
      gameClock = undefined
    }
  }, 16)
}

/** Play > Fetch: puts a ball out beside the pet, or puts it away again. */
function toggleFetch() {
  if (game) {
    removeBall()
    game = putAway(game)
    return runGame()
  }
  if (!petWindow) return
  const bounds = petWindow.getBounds()
  const pet = { x: bounds.x + REACH.x, y: bounds.y + REACH.y }
  game = newGame(screen.getDisplayNearestPoint(pet).workArea, pet, TEMPERS[config!.petId])
  // ponytail: the ball is its own small square window, so its transparent corners still take clicks. Cut it to a circle if that ever gets in the way.
  const win = new BrowserWindow({
    x: Math.round(game.ball.x - BALL / 2),
    y: Math.round(game.ball.y - BALL / 2),
    width: BALL,
    height: BALL,
    transparent: true,
    frame: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    acceptFirstMouse: true,
    webPreferences: { preload: join(here, 'preload.cjs') },
  })
  win.setAlwaysOnTop(true, 'screen-saver')
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  void win.loadFile(join(here, 'ui/ball.html'))
  win.once('ready-to-show', () => win.showInactive())
  // Closed some other way (Cmd/Ctrl+W): the same as putting the ball away.
  win.on('closed', () => {
    if (ballWindow !== win || quitting) return
    ballWindow = undefined
    toggleFetch()
  })
  ballWindow = win
  runGame()
}

function openChat() {
  if (!petWindow) return
  petWindow.show()
  petWindow.focus()
  petWindow.webContents.send('open-chat')
}

function openSetup() {
  if (setupWindow) return setupWindow.focus()
  setupWindow = new BrowserWindow({
    width: 560,
    height: 830,
    resizable: false,
    title: 'Pet setup',
    webPreferences: { preload: join(here, 'preload.cjs') },
  })
  setupWindow.setMenuBarVisibility(false)
  void setupWindow.loadFile(join(here, 'ui/setup.html'))
  setupWindow.on('closed', () => {
    setupWindow = undefined
    if (!agents) app.quit()
  })
}

function buildMenu(): Menu {
  const workers = agents?.workers.list() ?? []
  const mark = { running: '●', done: '✓', failed: '✕', stopped: '■', interrupted: '…' } as const
  const agentItems: MenuItemConstructorOptions[] = workers.length
    ? workers
        .slice(-8)
        .reverse()
        .map(w => ({
          label: `${mark[w.status]} ${w.label}`,
          submenu: [
            { label: w.cwd, enabled: false },
            { label: 'Stop', enabled: w.status === 'running', click: () => agents?.workers.stop(w.id) },
            {
              label: 'Open in terminal',
              enabled: Boolean(claude && w.sessionId && w.status !== 'running'),
              click: () => openInTerminal(claude!, w.cwd, ['--resume', w.sessionId!]),
            },
          ],
        }))
    : [{ label: 'No agents yet', enabled: false }]

  return Menu.buildFromTemplate([
    { label: `Talk to ${config?.petName ?? 'your pet'}`, accelerator: 'CommandOrControl+Shift+Space', click: openChat },
    { label: 'Play', submenu: [{ label: 'Fetch', type: 'checkbox', checked: Boolean(ballWindow), click: toggleFetch }] },
    { type: 'separator' },
    ...agentItems,
    { type: 'separator' },
    petWindow?.isVisible()
      ? { label: 'Hide', click: () => (petWindow?.hide(), push()) }
      : { label: 'Show', click: () => (petWindow?.showInactive(), push()) },
    { label: 'Settings…', click: openSetup },
    { label: 'Quit', click: () => app.quit() },
  ])
}

function wireIpc() {
  let drag: NodeJS.Timeout | undefined

  ipcMain.on('ready', push)
  ipcMain.on('chat', (_e, text: string) => agents?.manager.send(text))
  ipcMain.on('close-agent', (_e, id: string) => agents?.workers.remove(id))
  ipcMain.on('reply', (_e, id: string, reply: Reply) => {
    const item = agents?.attention.items.find(i => i.id === id)
    if (reply.action === 'open' && item?.open && claude) openInTerminal(claude, item.open.cwd, item.open.args)
    agents?.attention.reply(id, reply)
  })
  ipcMain.on('interactive', (_e, interactive: boolean) => {
    if (process.platform !== 'linux') petWindow?.setIgnoreMouseEvents(!interactive, { forward: true })
  })
  ipcMain.on('shape', (_e, rects: Electron.Rectangle[]) => {
    if (process.platform === 'linux') petWindow?.setShape(rects)
  })
  ipcMain.on('ball-grab', () => {
    if (!game || !ballWindow) return
    game = grab(game)
    runGame()
  })
  ipcMain.on('ball-release', () => {
    if (game?.phase === 'held') game = release(game, Date.now())
  })
  ipcMain.on('drag-start', () => {
    // While the pet is running after the ball, the game is moving its window.
    if (!petWindow || (game && pose(game) !== 'watch')) return
    const cursor = screen.getCursorScreenPoint()
    const [x, y] = petWindow.getPosition()
    const offset = { x: cursor.x - x, y: cursor.y - y }
    clearInterval(drag)
    drag = setInterval(() => {
      const p = screen.getCursorScreenPoint()
      petWindow?.setPosition(p.x - offset.x, p.y - offset.y)
    }, 16)
  })
  ipcMain.on('drag-end', () => {
    if (!drag) return
    clearInterval(drag)
    drag = undefined
    if (!petWindow || !config) return
    const [x, y] = petWindow.getPosition()
    config = { ...config, position: { x, y } }
    writeJson(configPath(), config)
    // Moved while a ball is out: this is now where it brings the ball back to.
    if (game) game = { ...game, pet: { x: x + REACH.x, y: y + REACH.y }, home: { x: x + REACH.x, y: y + REACH.y } }
  })
  ipcMain.on('context-menu', () => buildMenu().popup({ window: petWindow }))

  ipcMain.handle('get-setup', async () => {
    claude = findClaude() // it may have been installed since we last looked
    return { config: config ?? null, claude: await claudeStatus(claude) }
  })
  ipcMain.on('install-claude', openInstaller)
  ipcMain.on('sign-in', () => claude && openInTerminal(claude, homedir(), ['auth', 'login']))
  ipcMain.handle('pick-folder', async () => {
    const result = await dialog.showOpenDialog(setupWindow!, { properties: ['openDirectory', 'createDirectory'] })
    return result.filePaths[0] ?? null
  })
  ipcMain.on('save-setup', (_e, next: unknown) => {
    if (!isConfig(next) || !claude) return
    const { petId, projectRoots, verbosity, technicality } = next
    config = { petId, petName: next.petName.trim(), projectRoots, verbosity, technicality, position: config?.position }
    writeJson(configPath(), config)
    if (agents) push()
    else start()
    setupWindow?.close()
  })
}

/** Tells the pet where the cursor is so its eyes can follow it. With a ball out, they follow the ball. */
function trackCursor() {
  let last = { x: 0, y: 0 }
  const clamp = (v: number) => Math.max(-1, Math.min(1, v))
  setInterval(() => {
    if (!petWindow?.isVisible()) return
    const cursor = game && ballWindow ? game.ball : screen.getCursorScreenPoint()
    const b = petWindow.getBounds()
    const look = { x: clamp((cursor.x - (b.x + b.width / 2)) / 350), y: clamp((cursor.y - (b.y + b.height - 150)) / 350) }
    if (Math.abs(look.x - last.x) < 0.02 && Math.abs(look.y - last.y) < 0.02) return
    last = look
    petWindow.webContents.send('look', look)
  }, 80)
}

function start() {
  startAgents()
  createPetWindow()
  const icon = nativeImage.createFromPath(join(here, 'ui/tray.png')).resize({ width: 18, height: 18 })
  tray = new Tray(icon)
  tray.setToolTip(config!.petName)
  tray.setContextMenu(buildMenu())
  globalShortcut.register('CommandOrControl+Shift+Space', openChat)
  trackCursor()
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', openChat)
  // Hiding the pet must not quit the app; it lives in the tray.
  app.on('window-all-closed', () => {})
  app.on('before-quit', () => {
    quitting = true
    agents?.workers.stopAll()
    agents?.manager.close()
    persist()
  })

  void app.whenReady().then(() => {
    if (app.isPackaged) adoptShellPath()
    claude = findClaude()
    app.dock?.hide()
    wireIpc()
    const saved = readJson<unknown>(configPath())
    if (isConfig(saved)) config = saved
    // Agents run on the user's own Claude Code; without it, setup offers to install it.
    if (config && claude) start()
    else openSetup()
  })
}
