import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/* A full black-box playthrough driven by the published episode JSON.
   It proves the episode can actually be completed, that the interrogation
   failure path restarts from the beginning, and that completion is saved. */

interface Choice {
  text: string
  next: string
  correctEvidence?: string[]
  requiresEvidence?: string[]
  onWrong?: string
}
interface DialogueNode {
  id: string
  text: string
  next?: string
  end?: boolean
  choices?: Choice[]
}
interface EpisodeScene {
  id: string
  type: 'cinematic' | 'explore' | 'dialogue' | 'deduction'
  lines?: Array<{ text: string }>
  hotspots?: Array<{ id: string; label: string }>
  nodes?: Record<string, DialogueNode>
  start?: string
  options?: Array<{ id: string; label: string }>
  correct?: string[]
  exitLabel?: string
}
interface Episode {
  evidence: Record<string, { name: string }>
  scenes: EpisodeScene[]
}

const episode: Episode = JSON.parse(readFileSync(join(process.cwd(), 'public', 'episodes', 'ep01.json'), 'utf8'))
const evidenceName = (id: string) => episode.evidence[id]?.name ?? id

const sceneId = async (page: Page) => {
  const stage = page.locator('.game-stage')
  if ((await stage.count()) === 0) return ''
  return (await stage.first().getAttribute('data-scene-id')) ?? ''
}

async function waitForDialogueChange(page: Page, previousNode: string) {
  await page.waitForFunction(
    (previous) => {
      if (document.querySelector('.failure-screen') || document.querySelector('.success-screen')) return true
      const panel = document.querySelector('.dialogue-panel')
      return !panel || panel.getAttribute('data-node-id') !== previous
    },
    previousNode,
    { timeout: 15_000 },
  )
}

async function waitForScene(page: Page, id: string) {
  await expect(page.locator('.game-stage')).toHaveAttribute('data-scene-id', id, { timeout: 30_000 })
}

async function playCinematic(page: Page, scene: EpisodeScene) {
  const clicks = scene.lines?.length ?? 1
  for (let i = 0; i < clicks; i++) {
    if ((await sceneId(page)) !== scene.id) return
    await page.locator('.cinematic-subtitle').click()
    await page.waitForTimeout(70)
  }
}

async function playExplore(page: Page, scene: EpisodeScene) {
  for (const hotspot of scene.hotspots ?? []) {
    await page.locator('.hotspot-chip', { hasText: hotspot.label }).first().click()
    await expect(page.locator('.sheet')).toBeVisible()
    await page.locator('.sheet-foot .btn').click()
    await expect(page.locator('.sheet')).toHaveCount(0)
  }
  await page.locator('.explore-top .btn').click()
  await expect(page.locator('.sheet')).toBeVisible()
  await page.locator('.sheet-foot .btn').click()
}

interface DialogueOptions {
  sabotageJonas: boolean
  wrongs: { count: number }
}

async function playDialogue(page: Page, scene: EpisodeScene, options: DialogueOptions) {
  const nodes = scene.nodes ?? {}
  let guard = 0
  while (guard++ < 400) {
    if ((await sceneId(page)) !== scene.id) return
    if (await page.locator('.failure-screen').count()) return
    const panel = page.locator('.dialogue-panel')
    const nodeId = await panel.getAttribute('data-node-id')
    if (!nodeId) return
    const node = nodes[nodeId]
    if (!node) throw new Error(`Test does not know dialogue node ${nodeId}`)

    const choices = node.choices ?? []
    if (choices.length > 0) {
      // Deliberately lose the interrogation three times to prove the fail path.
      if (options.sabotageJonas && scene.id === 'sc-jonas' && nodeId === 'askCamera' && options.wrongs.count < 3) {
        const evidenceChoice = choices.find((c) => c.correctEvidence?.length)
        if (evidenceChoice) {
          await page.locator('.choice', { hasText: evidenceChoice.text.slice(0, 18) }).first().click()
          await expect(page.locator('.sheet')).toBeVisible()
          await page.locator('.evidence-option', { hasText: evidenceName('ev-bike') }).click()
          options.wrongs.count++
          await waitForDialogueChange(page, nodeId)
          continue
        }
      }
      const preferred = choices.find((c) => c.correctEvidence?.length) ?? choices.find((c) => !c.onWrong) ?? choices[0]
      await page.locator('.choice', { hasText: preferred.text.slice(0, 18) }).first().click()
      if (preferred.correctEvidence?.length) {
        await expect(page.locator('.sheet')).toBeVisible()
        await page.locator('.evidence-option', { hasText: evidenceName(preferred.correctEvidence[0]) }).click()
      }
      await waitForDialogueChange(page, nodeId)
    } else if (node.next) {
      await page.locator('.dialogue-next').click()
      await waitForDialogueChange(page, nodeId)
    } else if (node.end) {
      await page.locator('.dialogue-next').click()
      return
    }
  }
  throw new Error(`Dialogue scene ${scene.id} did not finish`)
}

async function playDeduction(page: Page, scene: EpisodeScene) {
  for (const id of scene.correct ?? []) {
    const label = scene.options?.find((o) => o.id === id)?.label ?? id
    await page.locator('.deduction-option', { hasText: label }).click()
  }
  await page.getByRole('button', { name: 'Submit conclusion' }).click()
  await expect(page.locator('.deduction-solved')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
}

async function playEpisode(page: Page, sabotageJonas: boolean, captureShots = false) {
  const wrongs = { count: 0 }
  const captured = new Set<string>()
  for (const scene of episode.scenes) {
    await waitForScene(page, scene.id)
    if (captureShots && !captured.has(scene.type)) {
      captured.add(scene.type)
      await page.screenshot({ path: `test-results/shots/${scene.type}.png` })
    }
    if (scene.type === 'cinematic') await playCinematic(page, scene)
    else if (scene.type === 'explore') await playExplore(page, scene)
    else if (scene.type === 'dialogue') await playDialogue(page, scene, { sabotageJonas, wrongs })
    else if (scene.type === 'deduction') await playDeduction(page, scene)
    if (await page.locator('.failure-screen').count()) return
  }
}

test('episode 1: failure restarts, full playthrough succeeds, progress saves', async ({ page }) => {
  test.setTimeout(600_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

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
  await page.getByLabel('Detective name').fill('Test Investigator')
  await page.getByRole('button', { name: /Begin the investigation/ }).click()
  await expect(page.locator('.game-stage')).toBeVisible({ timeout: 30_000 })

  // First attempt: lose the Jonas interrogation on purpose.
  await playEpisode(page, true)
  await expect(page.locator('.failure-screen')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('CASE UNRESOLVED')).toBeVisible()
  await page.screenshot({ path: 'test-results/shots/failure.png', fullPage: true })

  // Restart must begin at scene one, not at the failed point.
  await page.getByRole('button', { name: 'Restart episode' }).click()
  await waitForScene(page, episode.scenes[0].id)

  // Second attempt: complete the whole episode.
  await playEpisode(page, false, true)
  await expect(page.locator('.success-screen')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText('CASE FILE CLOSED')).toBeVisible()
  await page.screenshot({ path: 'test-results/shots/success.png', fullPage: true })

  // Progress survives leaving the episode.
  await page.getByRole('button', { name: 'Episode list' }).click()
  await expect(page.locator('.episode-card').first()).toContainText('CLOSED')
  await expect(page.locator('.episode-card').first().getByRole('button', { name: 'Replay' })).toBeVisible()

  // ...and survives a full reload.
  await page.reload()
  await expect(page.getByRole('button', { name: 'Episodes' })).toBeVisible()
  await page.getByRole('button', { name: 'Episodes' }).click()
  await expect(page.locator('.episode-card').first()).toContainText('CLOSED')

  expect(errors, `page errors: ${errors.join(' | ')}`).toEqual([])
})
