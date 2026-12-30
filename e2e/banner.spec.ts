import { expect, test } from '@playwright/test'
import { openApp, resetPlayerState } from './support.ts'

test.describe('banner decorativo', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('limita a faixa a 72px no desktop sem deformação nem rolagem horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    const banner = page.locator('img.scene')
    await expect(banner).toBeVisible()
    await expect(banner).toHaveCSS('height', '72px')
    await expect(banner).toHaveCSS('object-fit', 'cover')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440)
  })

  test('carrega o JPEG decorativo no build com a base de produção', async ({ page }) => {
    const banner = page.locator('img.scene')
    await expect(banner).toHaveAttribute('alt', '')
    await expect(banner).not.toHaveAttribute('tabindex', '0')
    await expect(banner).not.toHaveAttribute('role', 'img')
    await expect(banner).toHaveAttribute('src', /^\/coral-compass\/.*\.jpe?g$/i)
    await expect.poll(() => banner.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    const src = await banner.getAttribute('src')
    const response = await page.request.get(src!)
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain('image/jpeg')
  })
})
