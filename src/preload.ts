import { contextBridge, ipcRenderer } from 'electron'
import type { Config, Reply, Snapshot } from './shared/types'

const on =
  <T>(channel: string) =>
  (callback: (value: T) => void) =>
    ipcRenderer.on(channel, (_event, value: T) => callback(value))

const api = {
  platform: process.platform,

  // pet window
  onSnapshot: on<Snapshot>('snapshot'),
  /** Where the cursor is relative to the pet, each axis in -1..1. */
  onLook: on<{ x: number; y: number }>('look'),
  onOpenChat: on<void>('open-chat'),
  ready: () => ipcRenderer.send('ready'),
  send: (text: string) => ipcRenderer.send('chat', text),
  reply: (id: string, reply: Reply) => ipcRenderer.send('reply', id, reply),
  /** Whether the pointer is over something solid. Elsewhere, clicks fall through to the desktop. */
  setInteractive: (interactive: boolean) => ipcRenderer.send('interactive', interactive),
  setShape: (rects: { x: number; y: number; width: number; height: number }[]) => ipcRenderer.send('shape', rects),
  dragStart: () => ipcRenderer.send('drag-start'),
  dragEnd: () => ipcRenderer.send('drag-end'),
  contextMenu: () => ipcRenderer.send('context-menu'),
  closeAgent: (id: string) => ipcRenderer.send('close-agent', id),
  ballGrab: () => ipcRenderer.send('ball-grab'),
  ballRelease: () => ipcRenderer.send('ball-release'),

  // setup window
  getSetup: (): Promise<{ config: Config | null; claude: string }> => ipcRenderer.invoke('get-setup'),
  pickFolder: (): Promise<string | null> => ipcRenderer.invoke('pick-folder'),
  /** Opens a terminal running Anthropic's installer for Claude Code. */
  installClaude: () => ipcRenderer.send('install-claude'),
  /** Opens a terminal running `claude auth login`. */
  signIn: () => ipcRenderer.send('sign-in'),
  saveSetup: (config: Config) => ipcRenderer.send('save-setup', config),
}

export type PetApi = typeof api

contextBridge.exposeInMainWorld('petApi', api)
