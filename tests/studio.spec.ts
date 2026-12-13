import { expect, test } from '@playwright/test'

test('creator tools validate a published episode and preview a 3D location', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Open Creator tools' }).click()
  await expect(page.getByRole('heading', { name: 'Creator tools' })).toBeVisible()

  await page.getByRole('button', { name: /Ep\. 1 · Room 214/ }).click()
  await expect(page.locator('.studio-file-head')).toContainText('READY')
  await expect(page.getByRole('heading', { name: /Ep\. 1 · Room 214/ })).toBeVisible()

  await page.getByRole('tab', { name: 'Location previews' }).click()
  await page.getByRole('button', { name: /Kestrel pier/ }).click()
  await expect(page.locator('.location-preview canvas')).toBeVisible()
  await page.getByRole('button', { name: 'Close preview' }).click()
  await expect(page.locator('.location-preview')).toHaveCount(0)
})
