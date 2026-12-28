import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

const here = dirname(fileURLToPath(import.meta.url))

function source(fileName: string): string {
  return readFileSync(join(here, fileName), 'utf8')
}

function css(): string {
  return readFileSync(join(here, 'index.css'), 'utf8')
}

function readCssVar(name: string): string {
  const match = css().match(new RegExp(`${name}:\\s*([^;]+);`))
  expect(match, `variável ${name}`).toBeTruthy()
  return (match?.[1] ?? '').trim()
}

function resolveCssColor(token: string): string {
  const rgba = token.match(/^rgba?\(([^)]+)\)$/)
  if (rgba) {
    return token
  }
  const varRef = token.match(/^var\((--[^)]+)\)$/)
  if (varRef) {
    return resolveCssColor(readCssVar(varRef[1]))
  }
  return token
}

function parseRgb(color: string): [number, number, number] {
  const hex = color.match(/^#([0-9a-f]{6})$/i)
  if (hex) {
    const value = hex[1]
    return [
      Number.parseInt(value.slice(0, 2), 16),
      Number.parseInt(value.slice(2, 4), 16),
      Number.parseInt(value.slice(4, 6), 16),
    ]
  }
  const rgba = color.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/i)
  if (rgba) {
    return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])]
  }
  throw new Error(`cor não suportada: ${color}`)
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (value: number) => {
    const scaled = value / 255
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(parseRgb(foreground))
  const l2 = relativeLuminance(parseRgb(background))
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

function cssRule(className: string): string {
  const match = css().match(new RegExp(`\\.${className}\\s*\\{[^}]*\\}`))
  expect(match, `regra .${className}`).toBeTruthy()
  return match?.[0] ?? ''
}

test('CA-PM-13.1 e CA-PM-13.3: pendente usa X, vermelho suave e os textos atuais na ficha', () => {
  const sheet = source('item-sheet.tsx')
  const markButton = source('MarkStateButton.tsx')

  expect(sheet).toContain('<MarkStateButton')
  expect(sheet).toContain('text.museumMark')
  expect(sheet).toContain('text.markOffering')
  expect(markButton).toContain('mark-button--pending')
  expect(markButton).toContain('d="M6 6l12 12M18 6L6 18"')
  expect(cssRule('mark-button--pending')).toContain('var(--mark-pending-bg)')
})

test('CA-PM-13.2 e CA-PM-13.4: concluído usa check, verde suave e os textos atuais na ficha', () => {
  const sheet = source('item-sheet.tsx')
  const markButton = source('MarkStateButton.tsx')

  expect(sheet).toContain('text.museumUnmark')
  expect(sheet).toContain('text.unmarkOffering')
  expect(markButton).toContain('mark-button--completed')
  expect(markButton).toContain('d="M5 13l4 4L19 7"')
  expect(cssRule('mark-button--completed')).toContain('var(--mark-complete-bg)')
})

test('RF-PM-13.2: o mesmo botão alterna entre as classes pendente e concluído', () => {
  const markButton = source('MarkStateButton.tsx')
  const sheet = source('item-sheet.tsx')
  expect(markButton).toMatch(
    /completed \? 'mark-button--completed' : 'mark-button--pending'/,
  )
  expect(sheet).toMatch(/completed=\{item\.museum\.donated\}/)
  expect(sheet).toMatch(/completed=\{offering\.completed\}/)
})

test('RF-PM-13.8: só a ficha usa o botão de marcação de museu e de oferta', () => {
  expect(source('item-sheet.tsx')).toContain('<MarkStateButton')
  for (const fileName of ['search-screen.tsx', 'InventoryScreen.tsx', 'GiftsScreen.tsx']) {
    expect(source(fileName)).not.toContain('MarkStateButton')
    expect(source(fileName)).not.toContain('museumMark')
    expect(source(fileName)).not.toContain('markOffering')
  }
})

test('CA-PM-13.5: o vermelho e o verde do botão são suaves, não saturados de alerta', () => {
  const pendingBg = resolveCssColor(readCssVar('--mark-pending-bg'))
  const completeBg = resolveCssColor(readCssVar('--mark-complete-bg'))
  const rose = resolveCssColor(readCssVar('--rose'))
  const [, , pendingB] = parseRgb(pendingBg)
  const [, completeG] = parseRgb(completeBg)
  const [, roseG] = parseRgb(rose)

  expect(pendingB).toBeGreaterThan(200)
  expect(completeG).toBeGreaterThan(200)
  expect(completeG).toBeGreaterThan(roseG)
})

test('CA-PM-13.6: texto e ícone permanecem legíveis sobre o vermelho e o verde suaves', () => {
  const ink = resolveCssColor(readCssVar('--ink'))
  const pendingBg = resolveCssColor(readCssVar('--mark-pending-bg'))
  const completeBg = resolveCssColor(readCssVar('--mark-complete-bg'))

  expect(contrastRatio(ink, pendingBg)).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio(ink, completeBg)).toBeGreaterThanOrEqual(4.5)
})

test('RF-PM-13.9: a ficha continua usando as ações de persistência do runtime', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet).toContain('setMuseumDonated')
  expect(sheet).toContain('setOfferingCompleted')
  expect(sheet).not.toMatch(/museumMarks\s*[=:]/)
  expect(sheet).not.toMatch(/offeringMarks\s*[=:]/)
})