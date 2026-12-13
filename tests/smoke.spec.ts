import { expect, test } from '@playwright/test'

test('menu loads and a new case starts', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/')
  await expect(page.locator('.game-title')).toBeVisible()
  await expect(page.getByRole('button', { name: 'New Game' })).toBeVisible()
  await page.screenshot({ path: 'test-results/shots/menu.png', fullPage: true })

  await page.getByRole('button', { name: 'New Game' }).click()
  await page.getByLabel('Detective name').fill('Test Detective')
  await page.getByRole('button', { name: /Begin the investigation/ }).click()

  await expect(page.locator('.cinematic-view')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('.cinematic-subtitle')).toBeVisible()
  await page.screenshot({ path: 'test-results/shots/cinematic.png' })

  expect(errors, `page errors: ${errors.join(' | ')}`).toEqual([])
})
