import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))

function source(fileName: string): string {
  return readFileSync(join(here, fileName), 'utf8')
}

test('RF-REC.6 falha: a UI não resolve membros, ícones nem ordena a lista', () => {
  const sheet = source('recipe-sheet.tsx')
  expect(sheet).not.toMatch(/from ['"]\.\.\/service\//)
  expect(sheet).not.toMatch(/\.sort\(/)
  expect(sheet).not.toMatch(/ingredientGroupMembers/)
  expect(sheet).not.toMatch(/resolveGameIcon/)
})
