import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { copy } from './copy.ts'
import { MarkStateButton } from './MarkStateButton.tsx'

const here = dirname(fileURLToPath(import.meta.url))

const TEXTS = {
  museumMarkPt: 'Marcar como doado',
  museumUnmarkPt: 'Desmarcar doação',
  offeringMarkPt: 'Marcar oferta',
  offeringUnmarkPt: 'Desmarcar oferta',
  museumMarkEn: 'Mark as donated',
  museumUnmarkEn: 'Unmark donation',
  offeringMarkEn: 'Mark offering',
  offeringUnmarkEn: 'Unmark offering',
} as const

const CHECK_PATH = 'M5 13l4 4L19 7'
const CROSS_PATH = 'M6 6l12 12M18 6L6 18'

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

function rootTokens(): Record<string, string> {
  const block = css().match(/:root\s*\{[\s\S]*?\n\}/)
  expect(block, ':root').toBeTruthy()
  const tokens: Record<string, string> = {}
  for (const match of block?.[0].matchAll(/--([a-z0-9-]+):\s*([^;]+);/g) ?? []) {
    tokens[match[1]] = match[2].trim()
  }
  return tokens
}

function resolveColor(value: string, tokens: Record<string, string>): string {
  const variable = value.match(/^var\(--([a-z0-9-]+)\)$/)
  if (variable) {
    const resolved = tokens[variable[1]]
    expect(resolved, `token --${variable[1]}`).toBeTruthy()
    return resolveColor(resolved ?? '', tokens)
  }
  return value
}

function parseHex(value: string): [number, number, number] {
  const hex = value.trim().replace('#', '')
  expect(hex.length).toBe(6)
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ]
}

function parseRgba(value: string): { rgb: [number, number, number]; alpha: number } {
  const match = value.trim().match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([0-9.]+)\s*\)$/)
  expect(match, `rgba ${value}`).toBeTruthy()
  return {
    rgb: [
      Number.parseInt(match?.[1] ?? '0', 10),
      Number.parseInt(match?.[2] ?? '0', 10),
      Number.parseInt(match?.[3] ?? '0', 10),
    ],
    alpha: Number.parseFloat(match?.[4] ?? '1'),
  }
}

function composite(
  foreground: [number, number, number],
  alpha: number,
  background: [number, number, number],
): [number, number, number] {
  return [
    foreground[0] * alpha + background[0] * (1 - alpha),
    foreground[1] * alpha + background[1] * (1 - alpha),
    foreground[2] * alpha + background[2] * (1 - alpha),
  ]
}

function linearChannel(channel: number): number {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(rgb: [number, number, number]): number {
  return (
    0.2126 * linearChannel(rgb[0]) +
    0.7152 * linearChannel(rgb[1]) +
    0.0722 * linearChannel(rgb[2])
  )
}

function contrastRatio(foreground: [number, number, number], background: [number, number, number]): number {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background))
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background))
  return (lighter + 0.05) / (darker + 0.05)
}

function hslSaturationAndLightness(rgb: [number, number, number]): { saturation: number; lightness: number } {
  const red = rgb[0] / 255
  const green = rgb[1] / 255
  const blue = rgb[2] / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const lightness = (max + min) / 2
  const delta = max - min
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1))
  return { saturation, lightness }
}

function renderMark(completed: boolean, label: string): string {
  return renderToStaticMarkup(
    createElement(MarkStateButton, { completed, label, onClick: () => undefined }),
  )
}

function softBackground(kind: 'pending' | 'completed'): {
  compositeRgb: [number, number, number]
  alpha: number
  ink: [number, number, number]
} {
  const tokens = rootTokens()
  const ink = parseHex(resolveColor('var(--ink)', tokens))
  const paper = parseHex(resolveColor('var(--paper)', tokens))
  const tokenName = kind === 'pending' ? 'mark-pending-bg' : 'mark-complete-bg'
  const parsed = parseRgba(tokens[tokenName] ?? '')
  return {
    compositeRgb: composite(parsed.rgb, parsed.alpha, paper),
    alpha: parsed.alpha,
    ink,
  }
}

test('RF-PM-13.1 feliz: os textos atuais de museu e oferta permanecem em pt-BR e em inglês', () => {
  expect(copy['pt-BR'].museumMark).toBe(TEXTS.museumMarkPt)
  expect(copy['pt-BR'].museumUnmark).toBe(TEXTS.museumUnmarkPt)
  expect(copy['pt-BR'].markOffering).toBe(TEXTS.offeringMarkPt)
  expect(copy['pt-BR'].unmarkOffering).toBe(TEXTS.offeringUnmarkPt)
  expect(copy.en.museumMark).toBe(TEXTS.museumMarkEn)
  expect(copy.en.museumUnmark).toBe(TEXTS.museumUnmarkEn)
  expect(copy.en.markOffering).toBe(TEXTS.offeringMarkEn)
  expect(copy.en.unmarkOffering).toBe(TEXTS.offeringUnmarkEn)
})

test('RF-PM-13.1 falha: o pendente não reutiliza o texto de desmarcar', () => {
  expect(copy['pt-BR'].museumMark).not.toBe(copy['pt-BR'].museumUnmark)
  expect(copy['pt-BR'].markOffering).not.toBe(copy['pt-BR'].unmarkOffering)
  expect(copy.en.museumMark).not.toBe(copy.en.museumUnmark)
  expect(copy.en.markOffering).not.toBe(copy.en.unmarkOffering)
})

test('RF-PM-13.1 limite: ícone e texto saem juntos no mesmo botão', () => {
  const html = renderMark(false, TEXTS.museumMarkPt)
  expect(html).toMatch(/^<button[^>]*class="[^"]*mark-button/)
  expect(html).toContain('<svg')
  expect(html).toContain(`<span>${TEXTS.museumMarkPt}</span>`)
  expect(html.indexOf('<svg')).toBeLessThan(html.indexOf(`<span>${TEXTS.museumMarkPt}</span>`))
  expect(html).toContain('</svg><span>')
})

test('RF-PM-13.4 e CA-PM-13.1 feliz: pendente mostra X, vermelho suave e o texto de marcar', () => {
  const museum = renderMark(false, TEXTS.museumMarkPt)
  const offering = renderMark(false, TEXTS.offeringMarkPt)
  const offeringEn = renderMark(false, TEXTS.offeringMarkEn)
  const museumEn = renderMark(false, TEXTS.museumMarkEn)

  for (const html of [museum, offering, offeringEn, museumEn]) {
    expect(html).toContain('mark-button--pending')
    expect(html).not.toContain('mark-button--completed')
    expect(html).toContain(CROSS_PATH)
    expect(html).not.toContain(CHECK_PATH)
  }
  expect(museum).toContain(TEXTS.museumMarkPt)
  expect(offering).toContain(TEXTS.offeringMarkPt)
  expect(museumEn).toContain(TEXTS.museumMarkEn)
  expect(offeringEn).toContain(TEXTS.offeringMarkEn)
  expect(cssRule('mark-button--pending')).toContain('var(--mark-pending-bg)')
  expect(cssRule('mark-button--pending')).toContain('color: var(--ink)')
})

test('RF-PM-13.3 e CA-PM-13.2 feliz: concluído mostra check, verde suave e o texto de desmarcar', () => {
  const museum = renderMark(true, TEXTS.museumUnmarkPt)
  const offering = renderMark(true, TEXTS.offeringUnmarkPt)
  const museumEn = renderMark(true, TEXTS.museumUnmarkEn)
  const offeringEn = renderMark(true, TEXTS.offeringUnmarkEn)

  for (const html of [museum, offering, museumEn, offeringEn]) {
    expect(html).toContain('mark-button--completed')
    expect(html).not.toContain('mark-button--pending')
    expect(html).toContain(CHECK_PATH)
    expect(html).not.toContain(CROSS_PATH)
  }
  expect(museum).toContain(TEXTS.museumUnmarkPt)
  expect(offering).toContain(TEXTS.offeringUnmarkPt)
  expect(museumEn).toContain(TEXTS.museumUnmarkEn)
  expect(offeringEn).toContain(TEXTS.offeringUnmarkEn)
  expect(cssRule('mark-button--completed')).toContain('var(--mark-complete-bg)')
  expect(cssRule('mark-button--completed')).toContain('color: var(--ink)')
})

test('RF-PM-13.2 feliz: o mesmo botão é o controle que alterna o estado', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet).toMatch(/donated:\s*!item\.museum\.donated/)
  expect(sheet).toMatch(/completed:\s*!offering\.completed/)
  expect(sheet.match(/<MarkStateButton/g)?.length).toBe(2)
  expect(sheet).not.toMatch(/Marcar como doado[\s\S]*Desmarcar doação/)
})

test('RF-PM-13.2 falha: não há um segundo botão só para desmarcar', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet.match(/<MarkStateButton/g)?.length).toBe(2)
  expect(sheet).not.toContain('text.museumMark</button>')
  expect(sheet).not.toContain('text.museumUnmark</button>')
  expect(sheet).not.toMatch(/<button[\s\S]*text\.museumMark[\s\S]*<button[\s\S]*text\.museumUnmark/)
})

test('RF-PM-13.5 e CA-PM-13.5 feliz: as cores são claras, transparentes e não saturadas', () => {
  const pending = softBackground('pending')
  const completed = softBackground('completed')
  expect(pending.alpha).toBeGreaterThan(0)
  expect(pending.alpha).toBeLessThan(1)
  expect(completed.alpha).toBeGreaterThan(0)
  expect(completed.alpha).toBeLessThan(1)

  const pendingHsl = hslSaturationAndLightness(pending.compositeRgb)
  const completedHsl = hslSaturationAndLightness(completed.compositeRgb)
  const pendingChroma =
    Math.max(...pending.compositeRgb) - Math.min(...pending.compositeRgb)
  const completedChroma =
    Math.max(...completed.compositeRgb) - Math.min(...completed.compositeRgb)
  expect(pendingHsl.lightness).toBeGreaterThan(0.85)
  expect(completedHsl.lightness).toBeGreaterThan(0.85)
  expect(pendingChroma / 255).toBeLessThan(0.2)
  expect(completedChroma / 255).toBeLessThan(0.2)
  expect(relativeLuminance(pending.compositeRgb)).toBeGreaterThan(0.75)
  expect(relativeLuminance(completed.compositeRgb)).toBeGreaterThan(0.75)
})

test('CA-PM-13.5 falha: o botão não usa coral saturado de alerta nem verde/vermelho puro', () => {
  const tokens = rootTokens()
  expect(tokens['mark-pending-bg']).not.toBe(tokens.rose)
  expect(tokens['mark-complete-bg']).not.toBe('#00ff00')
  expect(tokens['mark-pending-bg']).not.toBe('#ff0000')
  expect(tokens['mark-pending-bg']).not.toBe('#fb6c78')
  expect(cssRule('mark-button--pending')).not.toContain('var(--rose)')
  expect(cssRule('mark-button--completed')).not.toContain('var(--rose)')
})

test('RF-PM-13.5 limite: pendente é avermelhado e concluído é esverdeado', () => {
  const pending = softBackground('pending')
  const completed = softBackground('completed')
  expect(pending.compositeRgb[0]).toBeGreaterThan(pending.compositeRgb[1])
  expect(pending.compositeRgb[0]).toBeGreaterThan(pending.compositeRgb[2])
  expect(completed.compositeRgb[1]).toBeGreaterThan(completed.compositeRgb[0])
})

test('RF-PM-13.6 e CA-PM-13.6 feliz: contraste do texto e do ícone sobre a cor suave é >= 4,5:1', () => {
  const pending = softBackground('pending')
  const completed = softBackground('completed')
  expect(contrastRatio(pending.ink, pending.compositeRgb)).toBeGreaterThanOrEqual(4.5)
  expect(contrastRatio(completed.ink, completed.compositeRgb)).toBeGreaterThanOrEqual(4.5)
  expect(source('MarkStateButton.tsx')).toContain('stroke="currentColor"')
  expect(cssRule('mark-button--pending')).toContain('color: var(--ink)')
  expect(cssRule('mark-button--completed')).toContain('color: var(--ink)')
})

test('CA-PM-13.6 falha: o texto do botão não usa branco sobre fundo claro', () => {
  expect(cssRule('mark-button--pending')).not.toContain('color: #fff')
  expect(cssRule('mark-button--completed')).not.toContain('color: #ffffff')
  expect(cssRule('mark-button--pending')).toContain('color: var(--ink)')
})

test('RF-PM-13.7 feliz: os tons ficam em tokens do CSS da interface', () => {
  const tokens = rootTokens()
  expect(tokens['mark-pending-bg']).toMatch(/^rgba\(/)
  expect(tokens['mark-complete-bg']).toMatch(/^rgba\(/)
  expect(cssRule('mark-button--pending')).toContain('var(--mark-pending-bg)')
  expect(cssRule('mark-button--completed')).toContain('var(--mark-complete-bg)')
})

test('RF-PM-13.7 falha: o botão não inventa cor saturada inline', () => {
  const markButton = source('MarkStateButton.tsx')
  expect(markButton).not.toMatch(/style=\{\{/)
  expect(markButton).not.toMatch(/#[0-9a-fA-F]{3,8}/)
  expect(markButton).not.toContain('background:')
})

test('RF-PM-13.8 e CA-PM-13.9 feliz: o botão novo ocupa o lugar do controle de marcar na ficha', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet).toContain('import { MarkStateButton } from \'./MarkStateButton.tsx\'')
  expect(sheet).toContain('completed={item.museum.donated}')
  expect(sheet).toContain('label={item.museum.donated ? text.museumUnmark : text.museumMark}')
  expect(sheet).toContain('completed={offering.completed}')
  expect(sheet).toContain('label={offering.completed ? text.unmarkOffering : text.markOffering}')
  expect(sheet).toContain('setMuseumDonated')
  expect(sheet).toContain('setOfferingCompleted')
})

test('CA-PM-13.9 falha: o botão de museu só entra onde o item já pode ser doado', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet).toContain('!item.museum.donatable')
  expect(sheet).toContain('text.museumCannotDonate')
  const museumBlock = sheet.slice(sheet.indexOf('text.museumTitle'), sheet.indexOf('text.templeTitle'))
  expect(museumBlock).toContain('<MarkStateButton')
  expect(museumBlock).toContain('item.museum.donatable')
})

test('CA-PM-13.9 limite: o botão de oferta só entra onde já havia oferta para marcar', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet).toContain('item.offerings.length === 0')
  expect(sheet).toContain('text.templeNone')
  const templeBlock = sheet.slice(sheet.indexOf('text.templeTitle'), sheet.indexOf('text.giftPreferencesTitle'))
  expect(templeBlock).toContain('<MarkStateButton')
  expect(templeBlock).toContain('item.offerings.map')
})

test('RF-PM-13.8 falha: as outras telas não ganham o botão de museu ou de oferta', () => {
  const screens = readdirSync(here).filter((fileName) => fileName.endsWith('.tsx'))
  const allowed = new Set(['item-sheet.tsx', 'MarkStateButton.tsx'])
  for (const fileName of screens) {
    if (allowed.has(fileName)) {
      continue
    }
    const contents = source(fileName)
    expect(contents, fileName).not.toContain('MarkStateButton')
    expect(contents, fileName).not.toContain('setMuseumDonated')
    expect(contents, fileName).not.toContain('setOfferingCompleted')
    expect(contents, fileName).not.toContain('text.museumMark')
    expect(contents, fileName).not.toContain('text.markOffering')
  }
})

test('RF-PM-13.9 falha: a UI não grava museu nem templo; só mostra o estado devolvido', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet).not.toMatch(/museumMarks\s*=/)
  expect(sheet).not.toMatch(/offeringMarks\s*=/)
  expect(sheet).toContain('item.museum.donated')
  expect(sheet).toContain('offering.completed')
  expect(sheet).toContain('setMuseumDonated')
  expect(sheet).toContain('setOfferingCompleted')
})

test('CA-PM-13.7 limite: depois de recarregar, o botão usa o mesmo par estado/texto/classe', () => {
  const sheet = source('item-sheet.tsx')
  expect(sheet).toContain('completed={item.museum.donated}')
  expect(sheet).toContain('completed={offering.completed}')
  expect(source('MarkStateButton.tsx')).toMatch(
    /completed \? 'mark-button--completed' : 'mark-button--pending'/,
  )
  expect(copy['pt-BR'].museumMark).toBe(TEXTS.museumMarkPt)
  expect(copy['pt-BR'].museumUnmark).toBe(TEXTS.museumUnmarkPt)
})
