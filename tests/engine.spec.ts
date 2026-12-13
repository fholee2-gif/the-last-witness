import { expect, test } from '@playwright/test'
import type { Catalogue, Episode, EpisodeMeta, EpisodeRecord, RunSnapshot, SaveData } from '../src/game/types'
import { createSaveData } from '../src/game/constants'
import { applyEffects, createRun, missingObjectives, type RunState } from '../src/game/run'
import { completeEpisode, failEpisode, isNewerVersion, reconcileUnlocks } from '../src/game/progress'

const meta = (id: string, number: number): EpisodeMeta => ({
  id,
  number,
  title: `Episode ${number}`,
  subtitle: 'subtitle',
  synopsis: 'synopsis',
  estimatedMinutes: 15,
  contentVersion: 1,
  minAppVersion: '0.1.0',
  file: `episodes/${id}.json`,
})

const catalogue: Catalogue = {
  schemaVersion: 1,
  appVersion: '0.1.0',
  publishedAt: '2026-01-01T00:00:00.000Z',
  episodes: [meta('ep01', 1), meta('ep02', 2)],
}

const completedRecord = (overrides: Partial<EpisodeRecord> = {}): EpisodeRecord => ({
  status: 'completed',
  attempts: 1,
  completions: 1,
  evidenceFound: ['e1'],
  decisions: {},
  ...overrides,
})

function makeRun(overrides: Partial<RunState> = {}): RunState {
  return {
    episodeId: 'ep01',
    episodeVersion: 1,
    sceneIndex: 0,
    startedAt: Date.now() - 60_000,
    evidence: [],
    flags: {},
    objectives: {},
    suspects: [],
    decisions: {},
    achievements: [],
    counters: { deductionsSolved: 0, deductionsFailed: 0 },
    ...overrides,
  }
}

const snapshot = (run: RunState): RunSnapshot => ({
  episodeId: run.episodeId,
  episodeVersion: run.episodeVersion,
  sceneIndex: run.sceneIndex,
  startedAt: run.startedAt,
  evidence: run.evidence,
  flags: run.flags,
  objectives: run.objectives,
  suspects: run.suspects,
  decisions: run.decisions,
  credibility: run.credibility,
  achievements: run.achievements,
  counters: run.counters,
})

test('a new episode in the catalogue unlocks without touching existing progress', () => {
  const save: SaveData = {
    ...createSaveData('Tess'),
    unlocked: ['ep01'],
    records: { ep01: completedRecord() },
  }
  const updated = reconcileUnlocks(save, catalogue)
  expect(updated.unlocked).toContain('ep01')
  expect(updated.unlocked).toContain('ep02')
  expect(updated.records.ep01.status).toBe('completed')
  expect(updated.records.ep01.evidenceFound).toEqual(['e1'])
})

test('failing an episode clears the run but keeps completed episodes', () => {
  const run = makeRun({ episodeId: 'ep02', evidence: ['e9'] })
  const save: SaveData = {
    ...createSaveData('Tess'),
    unlocked: ['ep01', 'ep02'],
    records: { ep01: completedRecord(), ep02: { status: 'unlocked', attempts: 1, completions: 0, evidenceFound: [], decisions: {} } },
    currentRun: snapshot(run),
  }
  const afterFail = failEpisode(save, 'ep02')
  expect(afterFail.currentRun).toBeUndefined()
  expect(afterFail.records.ep01.status).toBe('completed')
  expect(afterFail.records.ep01.completions).toBe(1)
  expect(afterFail.stats.episodesFailed).toBe(1)
  expect(afterFail.stats.episodesCompleted).toBe(0)
})

test('completing an episode records the result, merges season flags and unlocks the next episode', () => {
  const episode = {
    id: 'ep01',
    number: 1,
    version: 1,
    title: 'Room 214',
    evidence: { e1: {}, e2: {} },
    suspects: { s1: {} },
    objectives: [],
    scenes: [{ type: 'cinematic' }],
  } as unknown as Episode
  const run = makeRun({
    evidence: ['e1', 'e2'],
    flags: { 'ep1-choice': 'kept-photo' },
    decisions: { sasha: 'kept' },
    suspects: ['s1'],
    counters: { deductionsSolved: 0, deductionsFailed: 0 },
  })
  const save: SaveData = {
    ...createSaveData('Tess'),
    unlocked: ['ep01'],
    records: { ep01: { status: 'unlocked', attempts: 2, completions: 0, evidenceFound: [], decisions: {} } },
    currentRun: snapshot(run),
  }
  const { save: after, summary } = completeEpisode(save, episode, run, catalogue)
  expect(after.currentRun).toBeUndefined()
  expect(after.unlocked).toContain('ep02')
  expect(after.records.ep01.status).toBe('completed')
  expect(after.records.ep01.completions).toBe(1)
  expect(after.records.ep01.evidenceFound).toEqual(['e1', 'e2'])
  expect(after.seasonFlags['ep1-choice']).toBe('kept-photo')
  expect(after.stats.episodesCompleted).toBe(1)
  expect(after.stats.evidenceDiscovered).toBe(2)
  expect(after.achievements).toContain('first-witness')
  expect(after.achievements).not.toContain('clean-hands')
  expect(summary.unlockedEpisode?.id).toBe('ep02')
})

test('a run resumes its scene but is discarded when the episode version changes', () => {
  const episode = { id: 'ep01', version: 1, scenes: [{}, {}, {}] } as unknown as Episode
  const saved = snapshot(makeRun({ sceneIndex: 2 }))
  expect(createRun(episode, saved).sceneIndex).toBe(2)
  const newer = { ...episode, version: 2 } as Episode
  expect(createRun(newer, saved).sceneIndex).toBe(0)
})

test('effects are idempotent for evidence and never push credibility below zero', () => {
  const episode = { id: 'ep01', version: 1, scenes: [{}] } as unknown as Episode
  const run = applyEffects(createRun(episode), [
    { type: 'evidence', id: 'e1' },
    { type: 'evidence', id: 'e1' },
    { type: 'credibility', delta: -5 },
    { type: 'flag', flag: 'x', value: 'y' },
  ])
  expect(run.evidence).toEqual(['e1'])
  expect(run.credibility).toBe(0)
  expect(run.flags.x).toBe('y')
})

test('required objectives gate the end of an episode', () => {
  const episode = {
    objectives: [
      { id: 'o1', title: 'One', required: true },
      { id: 'o2', title: 'Two' },
    ],
    passRequires: { objectives: ['o1'] },
  } as unknown as Episode
  expect(missingObjectives(episode, makeRun({ objectives: {} }))).toEqual(['o1'])
  expect(missingObjectives(episode, makeRun({ objectives: { o1: true } }))).toEqual([])
})

test('version comparison for catalogue compatibility', () => {
  expect(isNewerVersion('0.2.0', '0.1.0')).toBe(true)
  expect(isNewerVersion('0.1.1', '0.1.0')).toBe(true)
  expect(isNewerVersion('0.1.0', '0.1.0')).toBe(false)
  expect(isNewerVersion('0.1.0', '0.2.0')).toBe(false)
})
