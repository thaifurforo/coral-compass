import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { copy } from './copy.ts'
import { isTabId, TAB_ORDER, tabLabel } from './tabs.ts'

const here = dirname(fileURLToPath(import.meta.url))

const GIFTS_HINT_PT =
  'Escolha um NPC para ver o que ele ama, gosta, não gosta e odeia.'
const GIFTS_HINT_EN = 'Choose an NPC to see what they love, like, dislike, and hate.'
const SAVE_NOTICE_PT =
  'Para ver só os presentes conhecidos, é preciso a leitura de save, que ainda não está nesta versão.'
const SAVE_NOTICE_EN =
  'To see only known gifts, save reading is required, and it is not in this version yet.'

function source(fileName: string): string {
  return readFileSync(join(here, fileName), 'utf8')
}

function css(): string {
  return readFileSync(join(here, 'index.css'), 'utf8')
}

function cssRule(className: string): string {
  const match = css().match(new RegExp(`\\.${className}\\s*\\{[^}]*\\}`))
  expect(match, `regra .${className}`).toBeTruthy()
  return match?.[0] ?? ''
}

function mobileTabsRule(): string {
  const match = css().match(/@media \(max-width: 640px\) \{[\s\S]*?^\}\n/m)
  expect(match, 'bloco mobile 640px').toBeTruthy()
  return match?.[0] ?? ''
}

test('RF-PM-06a.4 e CA-PM-06a.4 feliz: a aba Presentes existe e em inglês se chama Gifts', () => {
  expect(TAB_ORDER.some((tab) => tab.id === 'presentes')).toBe(true)
  expect(tabLabel('presentes', 'pt-BR')).toBe('Presentes')
  expect(tabLabel('presentes', 'en')).toBe('Gifts')
  expect(copy['pt-BR'].giftsTitle).toBe('Presentes')
  expect(copy.en.giftsTitle).toBe('Gifts')
})

test('RF-PM-06a.4 falha: o id da aba não é o rótulo em inglês', () => {
  expect(isTabId('Gifts')).toBe(false)
  expect(isTabId('gifts')).toBe(false)
  expect(isTabId('presentes')).toBe(true)
})

test('RF-PM-06a.4 limite: o casco tem exatamente cinco abas', () => {
  expect(TAB_ORDER).toHaveLength(5)
  expect(TAB_ORDER.map((tab) => tab.id)).toEqual([
    'busca',
    'presentes',
    'receitas',
    'inventario',
    'calendario',
  ])
})

test('RF-PM-06a.5 e CA-PM-06a.4 feliz: Presentes fica depois de Busca', () => {
  expect(TAB_ORDER.map((tab) => tab.id)).toEqual([
    'busca',
    'presentes',
    'receitas',
    'inventario',
    'calendario',
  ])
  expect(TAB_ORDER.map((tab) => tabLabel(tab.id, 'pt-BR'))).toEqual([
    'Busca',
    'Presentes',
    'Receitas',
    'Inventário',
    'Calendário',
  ])
  expect(TAB_ORDER.findIndex((tab) => tab.id === 'presentes')).toBe(1)
})

test('RF-PM-06a.5 falha: Presentes não ocupa o lugar da Busca nem o fim do casco', () => {
  expect(TAB_ORDER[0]?.id).toBe('busca')
  expect(TAB_ORDER[TAB_ORDER.length - 1]?.id).not.toBe('presentes')
  expect(TAB_ORDER.map((tab) => tab.id).indexOf('presentes')).toBeGreaterThan(
    TAB_ORDER.map((tab) => tab.id).indexOf('busca'),
  )
})

test('RF-PM-06a.5 limite: o casco no App percorre TAB_ORDER e abre GiftsScreen em Presentes', () => {
  const app = source('App.tsx')
  expect(app).toContain('TAB_ORDER.map')
  expect(app).toContain("tab === 'presentes'")
  expect(app).toContain('<GiftsScreen')
  expect(app).not.toMatch(/id:\s*'missoes'/)
})

test('RF-PM-06a.6 feliz: a aba Presentes pede a escolha de um NPC', () => {
  const gifts = source('GiftsScreen.tsx')
  expect(gifts).toContain('listGiftNpcs(language)')
  expect(gifts).toContain('text.giftNpcLabel')
  expect(gifts).toContain('<select')
  expect(gifts).toContain('npc.displayName.text')
})

test('RF-PM-06a.6 falha: sem NPC escolhido a lista de grupos não aparece', () => {
  const gifts = source('GiftsScreen.tsx')
  expect(gifts).toMatch(/useState\(''\)/)
  expect(gifts).toContain("npcId ? getNpcGifts({ npcId, language }) : null")
  expect(gifts).toContain('text.giftNpcPlaceholder')
})

test('RF-PM-06a.6 limite: o seletor mostra o nome já resolvido e não traduz pelo id', () => {
  const gifts = source('GiftsScreen.tsx')
  expect(gifts).toContain('{npc.displayName.text}')
  expect(gifts).not.toMatch(/ben:\s*['"]Ben['"]/)
  expect(gifts).not.toMatch(/npcNames\s*=/)
})

test('RF-PM-06a.9 e CA-PM-06a.6 feliz: item em estoque usa cor plena e 100% de opacidade', () => {
  const inStock = cssRule('gift-item-in-stock')
  expect(inStock).toMatch(/opacity:\s*1/)
  expect(inStock).not.toMatch(/grayscale/)
  expect(source('GiftsScreen.tsx')).toContain("stockAppearance === 'in-stock' ? 'gift-item-in-stock'")
})

test('RF-PM-06a.9 e CA-PM-06a.6 falha: item fora do estoque fica em escala de cinza ou bem transparente', () => {
  const outOfStock = cssRule('gift-item-out-of-stock')
  const grayscale = /grayscale\(/.test(outOfStock)
  const faded = /opacity:\s*0?\.([0-4]\d*|5)/.test(outOfStock)
  expect(grayscale || faded).toBe(true)
  expect(outOfStock).not.toMatch(/opacity:\s*1\b/)
})

test('RF-PM-06a.9 limite: a UI não calcula estoque; usa a marca devolvida', () => {
  const gifts = source('GiftsScreen.tsx')
  expect(gifts).toContain('item.stockAppearance')
  expect(gifts).not.toMatch(/quantity\s*>\s*0/)
  expect(gifts).not.toMatch(/inventory\[/)
})

test('RF-PM-06a.10 e CA-PM-06a.7 feliz: escolher o item da lista abre a ficha', () => {
  const gifts = source('GiftsScreen.tsx')
  expect(gifts).toContain('onOpen(item.itemId, controlKey)')
  expect(gifts).toContain('onOpen={sheets.openItem}')
  expect(source('sheet-stack-view.tsx')).toContain('<ItemSheetScreen')
  expect(source('sheet-stack-view.tsx')).toContain('itemId={top.id}')
  expect(gifts).toContain('rootLabel={text.backToGifts}')
})

test('RF-PM-06a.10 e RF-PM-06a.21 falha: o voltar da ficha de Presentes não devolve Busca', () => {
  const gifts = source('GiftsScreen.tsx')
  expect(gifts).not.toContain('backToSearch')
  expect(gifts).not.toContain('backToInventory')
  expect(copy['pt-BR'].backToGifts).not.toBe(copy['pt-BR'].backToSearch)
  expect(copy.en.backToGifts).not.toBe(copy.en.backToSearch)
})

test('RF-PM-06a.21 e CA-PM-06a.7 limite: voltar tira a ficha do topo e, sem ficha, devolve Presentes', () => {
  const gifts = source('GiftsScreen.tsx')
  expect(gifts).toContain('onBack={sheets.back}')
  expect(gifts).toContain('if (sheets.top)')
  expect(copy['pt-BR'].backToGifts.length).toBeGreaterThan(0)
  expect(copy.en.backToGifts.length).toBeGreaterThan(0)
})

test('RF-PM-06a.13 e CA-PM-06a.9 feliz: a tela mostra o nome e o grau já resolvidos', () => {
  const gifts = source('GiftsScreen.tsx')
  const sheet = source('item-sheet.tsx')
  expect(gifts).toContain('item.displayName.text')
  expect(gifts).toContain('group.gradeName.text')
  expect(sheet).toContain('row.npcName.text')
  expect(sheet).toContain('row.gradeName.text')
})

test('RF-PM-06a.13 falha: a UI não traduz nome nem classifica grau pelo id', () => {
  const gifts = source('GiftsScreen.tsx')
  const sheet = source('item-sheet.tsx')
  const combined = `${gifts}\n${sheet}`
  expect(combined).not.toMatch(/love:\s*['"]Ama['"]/)
  expect(combined).not.toMatch(/like:\s*['"]Gosta['"]/)
  expect(combined).not.toMatch(/hate:\s*['"]Odeia['"]/)
  expect(combined).not.toMatch(/grade === ['"]love['"]\s*\?/)
  expect(combined).not.toMatch(/itemId === ['"]banana['"]/)
})

test('RF-PM-06a.13 limite: o ícone vem do catálogo resolvido, não de um caminho pelo id', () => {
  const gifts = source('GiftsScreen.tsx')
  expect(gifts).toContain('item.icon.path')
  expect(gifts).toContain("item.icon.status === 'informed'")
  expect(gifts).not.toMatch(/icons\/\$\{/)
  expect(gifts).not.toMatch(/\$\{item\.itemId\}/)
  expect(gifts).not.toMatch(/resolveGameIcon/)
})

test('RF-PM-06a.18, RF-PM-06a.20 e CA-PM-06a.12 feliz: o pedido aprovado existe e o interruptor de save não', () => {
  expect(copy['pt-BR'].saveReadingRequired).toBe(SAVE_NOTICE_PT)
  expect(copy.en.saveReadingRequired).toBe(SAVE_NOTICE_EN)

  const settings = source('SettingsScreen.tsx')
  const app = source('App.tsx')
  expect(settings).not.toMatch(/Sincronizar|Sync/)
  expect(settings).not.toMatch(/type=["']file["']/)
  expect(settings).not.toMatch(/ler o save|read the save|save reading/i)
  expect(app).not.toMatch(/Sincronizar/)
  expect(app).not.toMatch(/save-reading|readSave|lerSave/)
})

test('RF-PM-06a.18 falha: Configurações não ganha escolha de arquivo de save nesta release', () => {
  const settings = source('SettingsScreen.tsx')
  expect(settings).toContain('gift-scope')
  expect(settings).not.toContain('save-file')
  expect(settings).not.toContain('input type="checkbox"')
  expect(settings.match(/<input/g)?.length).toBe(2)
})

test('RF-PM-06a.20 e CA-PM-06a.14 feliz: o painel se chama Configurações / Settings e mostra só a escolha de presentes', () => {
  expect(copy['pt-BR'].settingsTitle).toBe('Configurações')
  expect(copy.en.settingsTitle).toBe('Settings')
  expect(copy['pt-BR'].giftScopeWiki).toBe('Todos os presentes da wiki')
  expect(copy.en.giftScopeWiki).toBe('All wiki gifts')
  expect(copy['pt-BR'].giftScopeSave).toBe('Só presentes conhecidos do save')
  expect(copy.en.giftScopeSave).toBe('Only gifts known from the save')

  const settings = source('SettingsScreen.tsx')
  expect(settings).toContain('text.settingsTitle')
  expect(settings).toContain('text.giftScopeWiki')
  expect(settings).toContain('text.giftScopeSave')
  expect(settings).toContain("chooseScope('wiki')")
  expect(settings).toContain("chooseScope('save-known')")
  expect(settings).not.toContain('InventoryScreen')
  expect(settings).not.toContain('CalendarScreen')
})

test('RF-PM-06a.20 falha: o painel não mistura exportação nem calendário com a escolha de presentes', () => {
  const settings = source('SettingsScreen.tsx')
  expect(settings).not.toContain('personal-import')
  expect(settings).not.toContain('clearState')
  expect(settings).not.toContain('calendar')
  expect(source('App.tsx')).toContain('<SettingsScreen')
  expect(source('App.tsx')).toContain('{text.settingsTitle}')
})

test('RF-PM-06a.20 limite: a escolha de presentes no painel são só as duas opções aprovadas', () => {
  const settings = source('SettingsScreen.tsx')
  expect(settings.match(/type="radio"/g)?.length).toBe(2)
  expect(settings).toContain('name="gift-scope"')
  expect(settings).not.toContain('gift-scope-neutral')
})

test('RF-PM-06a.22 e CA-PM-06a.15 feliz: a aba Presentes usa o apoio aprovado nos dois idiomas', () => {
  expect(copy['pt-BR'].giftsHint).toBe(GIFTS_HINT_PT)
  expect(copy.en.giftsHint).toBe(GIFTS_HINT_EN)
  expect(source('GiftsScreen.tsx')).toContain('text.giftsHint')
})

test('RF-PM-06a.22 falha: o apoio de Presentes não reutiliza o texto da Busca', () => {
  expect(copy['pt-BR'].giftsHint).not.toBe(copy['pt-BR'].searchHint)
  expect(copy.en.giftsHint).not.toBe(copy.en.searchHint)
  expect(copy['pt-BR'].giftsHint).not.toContain('primeira letra')
})

test('RF-PM-06a.22 limite: o apoio aprovado é o texto escrito, sem paráfrase', () => {
  expect(copy['pt-BR'].giftsHint).toBe(
    'Escolha um NPC para ver o que ele ama, gosta, não gosta e odeia.',
  )
  expect(copy.en.giftsHint).toBe(
    'Choose an NPC to see what they love, like, dislike, and hate.',
  )
})

test('CA-PM-06a.4 limite: no celular o casco continua com cinco colunas', () => {
  const mobile = mobileTabsRule()
  expect(mobile).toContain('grid-template-columns: repeat(5, minmax(0, 1fr))')
  expect(mobile).not.toContain('repeat(4,')
  expect(TAB_ORDER).toHaveLength(5)
})

test('CA-PM-06a.1 limite: a ficha lista NPC e grau devolvidos, sem inventar rótulo', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet).toContain('item.giftPreferences.map')
  expect(sheet).toContain('{row.npcName.text} · {row.gradeName.text}')
  expect(sheet).toContain('item.giftSaveReadingNotice')
  expect(sheet).not.toMatch(/NPCs?\s*=\s*\[/)
})
