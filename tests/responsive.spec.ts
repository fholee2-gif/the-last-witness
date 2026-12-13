import { expect, test } from '@playwright/test'

const sizes = [
  { name: 'android phone', width: 360, height: 740 },
  { name: 'iphone', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1280, height: 800 },
]

for (const size of sizes) {
  test(`layout holds on ${size.name} (${size.width}x${size.height})`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height })
    await page.goto('/')
    await expect(page.locator('.game-title')).toBeVisible()

    const menuOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(menuOverflow, 'main menu horizontal overflow').toBeLessThanOrEqual(1)

    await page.getByRole('button', { name: 'Episodes' }).click()
    await expect(page.locator('.screen-head h1')).toHaveText('Episodes')
    const episodeOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(episodeOverflow, 'episode screen horizontal overflow').toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: 'Back to main menu' }).click()

    await page.getByRole('button', { name: 'New Game' }).click()
    await page.getByLabel('Detective name').fill(`Layout ${size.name}`)
    await page.getByRole('button', { name: /Begin the investigation/ }).click()

    await expect(page.locator('.hud')).toBeVisible({ timeout: 30_000 })
    await expect(page.locator('.cinematic-subtitle')).toBeVisible()
    const hudBox = await page.locator('.hud').boundingBox()
    expect(hudBox?.width ?? 0).toBeLessThanOrEqual(size.width + 1)
    const subtitleBox = await page.locator('.cinematic-subtitle').boundingBox()
    expect(subtitleBox?.width ?? 0).toBeLessThanOrEqual(size.width + 1)
    const gameOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(gameOverflow, 'game screen horizontal overflow').toBeLessThanOrEqual(1)
  })
}
