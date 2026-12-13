import { expect, test } from '@playwright/test'

test('the installable app manifest is complete', async ({ page }) => {
  await page.goto('/')
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
    if (!link) return null
    const response = await fetch(link.href)
    return (await response.json()) as Record<string, unknown>
  })
  expect(manifest).not.toBeNull()
  expect(manifest?.name).toBe('The Last Witness')
  expect(manifest?.display).toBe('standalone')
  expect(Array.isArray(manifest?.icons)).toBe(true)
  expect((manifest?.icons as unknown[]).length).toBeGreaterThanOrEqual(2)
  expect(manifest?.start_url).toBeTruthy()
})

test('the service worker caches the app and it opens offline', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) throw new Error('no service worker support')
    await navigator.serviceWorker.ready
  })
  await page.evaluate(async () => {
    const started = Date.now()
    while (Date.now() - started < 25_000) {
      const keys = await caches.keys()
      if (keys.length > 0) {
        const cache = await caches.open(keys[0])
        const entries = await cache.keys()
        if (entries.length > 3) return
      }
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    throw new Error('the app was not cached in time')
  })

  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.game-title')).toBeVisible()
  await context.setOffline(false)
})
