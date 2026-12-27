import { chromium } from 'playwright'

export const CHROME_CDP_URL = process.env.CHROME_CDP_URL ?? 'http://127.0.0.1:9222'

export async function connectOfficialWiki(cdpUrl = CHROME_CDP_URL) {
  let browser
  try {
    browser = await chromium.connectOverCDP(cdpUrl)
  } catch {
    throw new Error(
      'Não há Chrome local com depuração remota. Abra o Chrome real com a porta de depuração, passe pelo Cloudflare na wiki e rode de novo.',
    )
  }

  const context = browser.contexts()[0]
  if (!context) {
    throw new Error('A sessão do Chrome não tem contexto aberto.')
  }

  let page = context.pages().find((entry) => entry.url().includes('coralisland.wiki'))
  if (!page) {
    page = context.pages()[0] ?? (await context.newPage())
  }
  if (!page.url().includes('/wiki/')) {
    await page.goto('https://coralisland.wiki/wiki/Main_Page', { waitUntil: 'domcontentloaded' })
  }

  const title = await page.title()
  if (/just a moment|um momento|attention required|verify you are human/i.test(title)) {
    throw new Error(
      'A wiki oficial ainda está na verificação do Cloudflare. Passe pela checagem na janela do Chrome e rode de novo.',
    )
  }

  return { browser, page }
}
