import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { copy } from './copy.ts'

const here = dirname(fileURLToPath(import.meta.url))

function source(fileName: string): string {
  return readFileSync(join(here, fileName), 'utf8')
}

test('textos da lista de itens do grupo acompanham o idioma da interface', () => {
  expect(copy['pt-BR'].groupItemsTitle).toBe('Itens do grupo')
  expect(copy.en.groupItemsTitle).toBe('Group items')
  expect(copy['pt-BR'].groupItemsEmpty).toBe('Nenhum item cadastrado neste grupo.')
  expect(copy.en.groupItemsEmpty).toBe('No item is registered in this group.')
  expect(copy['pt-BR'].groupItemStock).toBe('Estoque')
  expect(copy.en.groupItemStock).toBe('Stock')
})

test('CA-REC.19 e RF-REC.2: a lista mostra ícone, nome, estoque e link para a ficha do item', () => {
  const sheet = source('recipe-sheet.tsx')
  expect(sheet).toContain('members.map((member) => (')
  expect(sheet).toContain('<CatalogIcon icon={member.icon}')
  expect(sheet).toContain('name={member.displayName.text}')
  expect(sheet).toContain('{text.groupItemStock}: {member.ownedQuantity}')
  expect(sheet).toContain('<ItemNameLink')
  expect(sheet).toContain('itemId={member.itemId}')
})

test('RF-REC.4: grupo sem membro mostra a frase própria e não monta lista vazia', () => {
  const sheet = source('recipe-sheet.tsx')
  expect(sheet).toMatch(/members\.length === 0 \?[\s\S]*text\.groupItemsEmpty/)
  expect(sheet).toContain('members={ingredient.members ?? []}')
})

test('RF-REC.1 e acessibilidade: o nome do grupo é um botão com aria-expanded e aria-controls', () => {
  const sheet = source('recipe-sheet.tsx')
  expect(sheet).toContain('aria-expanded={groupOpen}')
  expect(sheet).toContain('aria-controls={groupListId}')
  expect(sheet).toMatch(/<button[\s\S]*aria-expanded=\{groupOpen\}/)
  expect(sheet).toContain('<div id={id} hidden={!open}>')
})

test('RF-REC.3: o grupo aberto mora na entrada da pilha da tela pai, para sobreviver ao voltar da ficha do membro', () => {
  for (const fileName of ['RecipesScreen.tsx', 'search-screen.tsx', 'GiftsScreen.tsx', 'InventoryScreen.tsx']) {
    const contents = source(fileName)
    expect(contents, fileName).toContain('useSheetStack()')
    expect(contents, fileName).toContain('stack={sheets.stack}')
    expect(contents, fileName).toContain('onToggleGroup={sheets.toggleGroup}')
    expect(contents, fileName).not.toContain('useState<OpenRecipeGroup>')
  }
  expect(source('sheet-stack-view.tsx')).toContain('openGroupId={top.openGroupId}')
})

test('RF-REC.6 falha: a UI não resolve membros, ícones nem ordena a lista', () => {
  const sheet = source('recipe-sheet.tsx')
  expect(sheet).not.toMatch(/from ['"]\.\.\/service\//)
  expect(sheet).not.toMatch(/\.sort\(/)
  expect(sheet).not.toMatch(/ingredientGroupMembers/)
  expect(sheet).not.toMatch(/resolveGameIcon/)
})
