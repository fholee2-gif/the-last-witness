import { expect, test } from '@playwright/test'

test.use({ serviceWorkers: 'block' })

test('a newly published episode appears after refreshing, without reinstalling', async ({ page }) => {
  let updated = false
  await page.route('**/episodes/catalogue.json', async (route) => {
    const response = await route.fetch()
    const json = await response.json()
    if (updated) {
      json.episodes.push({
        id: 'ep02',
        number: 2,
        title: 'The Quiet Floor',
        subtitle: 'A placeholder episode used to verify updates.',
        synopsis: 'This episode exists only in the update test.',
        estimatedMinutes: 15,
        contentVersion: 1,
        minAppVersion: '0.1.0',
        file: 'episodes/ep02.json',
      })
      json.publishedAt = new Date().toISOString()
    }
    await route.fulfill({ response, json })
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Episodes' }).click()
  await expect(page.locator('.episode-card')).toHaveCount(1)

  updated = true
  await page.getByRole('button', { name: 'Check for new episodes' }).click()
  await expect(page.locator('.episode-card')).toHaveCount(2)
  await expect(page.locator('.episode-card').nth(1)).toContainText('The Quiet Floor')
})
