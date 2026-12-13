import { expect, test } from '@playwright/test'

test('pause, save & exit, then continue returns to the same scene', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'tlw-settings-v1',
      JSON.stringify({
        music: 0,
        sfx: 0,
        voice: false,
        subtitles: true,
        textSpeed: 'instant',
        camera: 'first',
        reduceMotion: true,
        leftHanded: false,
      }),
    )
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'New Game' }).click()
  await page.getByLabel('Detective name').fill('Resume Test')
  await page.getByRole('button', { name: /Begin the investigation/ }).click()

  await expect(page.locator('.cinematic-view')).toBeVisible({ timeout: 30_000 })
  for (let i = 0; i < 30; i++) {
    if (await page.locator('.explore-view').count()) break
    await page.locator('.cinematic-subtitle').click()
    await page.waitForTimeout(80)
  }
  await expect(page.locator('.explore-view')).toBeVisible()
  await expect(page.locator('.game-stage')).toHaveAttribute('data-scene-id', 'sc-pier-search')

  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.locator('.sheet')).toBeVisible()
  await page.getByRole('button', { name: 'Save & exit' }).click()

  await expect(page.getByRole('button', { name: 'Continue case' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue case' }).click()
  await expect(page.locator('.explore-view')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.game-stage')).toHaveAttribute('data-scene-id', 'sc-pier-search')
})
