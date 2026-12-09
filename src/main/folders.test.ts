import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { isInsideRoots, listFolders } from './folders'

function tree() {
  const root = mkdtempSync(join(tmpdir(), 'pet-folders-'))
  mkdirSync(join(root, 'portal', '.git'), { recursive: true })
  mkdirSync(join(root, 'ada', 'repos'), { recursive: true })
  mkdirSync(join(root, '.hidden'))
  writeFileSync(join(root, 'notes.txt'), '')
  return root
}

test('lists visible sub-folders of a root and flags git repositories', async () => {
  const root = tree()
  expect(await listFolders(root, [root])).toEqual([
    { name: 'ada', path: join(root, 'ada'), git: false },
    { name: 'portal', path: join(root, 'portal'), git: true },
  ])
})

test('refuses to list a folder outside the configured roots', async () => {
  const root = tree()
  await expect(listFolders(tmpdir(), [root])).rejects.toThrow(/outside/)
})

test('isInsideRoots accepts the root and its descendants only', () => {
  const root = join(tmpdir(), 'projects')
  expect(isInsideRoots(root, [root])).toBe(true)
  expect(isInsideRoots(join(root, 'a', 'b'), [root])).toBe(true)
  expect(isInsideRoots(join(root, '..', 'elsewhere'), [root])).toBe(false)
  expect(isInsideRoots(root + '-sibling', [root])).toBe(false)
})
