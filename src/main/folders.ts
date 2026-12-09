import { existsSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { join, relative, resolve, isAbsolute } from 'node:path'

export type Folder = { name: string; path: string; git: boolean }

/** True when `path` is one of the roots or sits beneath one. Paths come from the model, so this is a trust boundary. */
export function isInsideRoots(path: string, roots: string[]): boolean {
  return roots.some(root => {
    const rel = relative(resolve(root), resolve(path))
    return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
  })
}

export async function listFolders(path: string, roots: string[]): Promise<Folder[]> {
  if (!isInsideRoots(path, roots)) throw new Error(`${path} is outside the configured project folders`)
  const entries = await readdir(path, { withFileTypes: true })
  return entries
    .filter(e => e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules')
    .map(e => ({ name: e.name, path: join(path, e.name), git: existsSync(join(path, e.name, '.git')) }))
    .sort((a, b) => a.name.localeCompare(b.name))
}
