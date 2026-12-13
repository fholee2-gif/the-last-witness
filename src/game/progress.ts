import type { Catalogue, Episode, EpisodeMeta, EpisodeRecord, SaveData } from './types'
import type { RunState } from './run'

export interface CompletionSummary {
  episodeId: string
  episodeTitle: string
  evidenceFound: number
  evidenceTotal: number
  newAchievements: string[]
  unlockedEpisode?: { id: string; title: string }
  completedAll: boolean
  failed: boolean
  timeMs: number
}

export function defaultRecord(): EpisodeRecord {
  return { status: 'unlocked', attempts: 0, completions: 0, evidenceFound: [], decisions: {} }
}

/** Makes sure every playable episode has the correct lock state, including episodes added after a save was created. */
export function reconcileUnlocks(save: SaveData, catalogue: Catalogue): SaveData {
  const sorted = [...catalogue.episodes].sort((a, b) => a.number - b.number)
  const unlocked = new Set(save.unlocked)
  const records = { ...save.records }
  for (const meta of sorted) {
    const previous = sorted.find((e) => e.number === meta.number - 1)
    if (!previous || records[previous.id]?.status === 'completed') unlocked.add(meta.id)
    if (!records[meta.id]) records[meta.id] = defaultRecord()
  }
  return { ...save, unlocked: [...unlocked], records }
}

export function isEpisodeUnlocked(save: SaveData, meta: EpisodeMeta): boolean {
  return save.unlocked.includes(meta.id)
}

export function beginEpisode(save: SaveData, meta: EpisodeMeta): SaveData {
  const record = save.records[meta.id] ?? defaultRecord()
  return {
    ...save,
    unlocked: save.unlocked.includes(meta.id) ? save.unlocked : [...save.unlocked, meta.id],
    records: {
      ...save.records,
      [meta.id]: { ...record, status: record.status, attempts: record.attempts + 1, lastPlayedAt: Date.now() },
    },
  }
}

export function failEpisode(save: SaveData, episodeId: string): SaveData {
  const record = save.records[episodeId] ?? defaultRecord()
  return {
    ...save,
    currentRun: undefined,
    stats: { ...save.stats, episodesFailed: save.stats.episodesFailed + 1 },
    records: { ...save.records, [episodeId]: { ...record, lastPlayedAt: Date.now() } },
  }
}

export function completeEpisode(
  save: SaveData,
  episode: Episode,
  run: RunState,
  catalogue: Catalogue,
): { save: SaveData; summary: CompletionSummary } {
  const record = save.records[episode.id] ?? defaultRecord()
  const evidenceTotal = Object.keys(episode.evidence).length
  const newlyFound = run.evidence.filter((id) => !record.evidenceFound.includes(id))
  const achievements = [...save.achievements]
  const freshAchievements: string[] = []
  const grantAchievement = (id: string) => {
    if (!achievements.includes(id)) {
      achievements.push(id)
      freshAchievements.push(id)
    }
  }

  grantAchievement('first-witness')
  if (record.attempts <= 1) grantAchievement('clean-hands')
  if (run.evidence.length >= evidenceTotal) grantAchievement('every-thread')
  if (run.counters.deductionsSolved >= episode.scenes.filter((s) => s.type === 'deduction').length && episode.scenes.some((s) => s.type === 'deduction')) {
    grantAchievement('right-question')
  }
  if (run.suspects.length >= Object.keys(episode.suspects).length && Object.keys(episode.suspects).length > 0) grantAchievement('read-the-room')
  if (new Date().getHours() < 5) grantAchievement('night-owl')
  if (record.completions > 0 && newlyFound.length > 0) grantAchievement('second-look')
  for (const id of run.achievements) grantAchievement(id)
  for (const flagAchievement of Object.values(run.flags)) {
    if (typeof flagAchievement === 'string' && flagAchievement.startsWith('achievement:')) grantAchievement(flagAchievement.slice(12))
  }

  const timeMs = Date.now() - run.startedAt
  const updatedRecord: EpisodeRecord = {
    ...record,
    status: 'completed',
    completions: record.completions + 1,
    lastPlayedAt: Date.now(),
    bestTimeMs: record.bestTimeMs ? Math.min(record.bestTimeMs, timeMs) : timeMs,
    evidenceFound: [...new Set([...record.evidenceFound, ...run.evidence])],
    decisions: { ...record.decisions, ...run.decisions },
    endingId: typeof run.flags['ending-id'] === 'string' ? run.flags['ending-id'] : record.endingId,
  }

  const completedIds = new Set(
    Object.entries({ ...save.records, [episode.id]: updatedRecord })
      .filter(([, r]) => r.status === 'completed')
      .map(([id]) => id),
  )
  const nextMeta = [...catalogue.episodes].sort((a, b) => a.number - b.number).find((m) => m.number === episode.number + 1)
  const unlocked = new Set(save.unlocked)
  if (nextMeta) unlocked.add(nextMeta.id)
  const completedAll = catalogue.episodes.every((m) => completedIds.has(m.id))
  if (completedAll && catalogue.seasonComplete) grantAchievement('case-closed')

  const updatedSave: SaveData = {
    ...save,
    unlocked: [...unlocked],
    records: { ...save.records, [episode.id]: updatedRecord },
    stats: {
      episodesCompleted: save.stats.episodesCompleted + 1,
      episodesFailed: save.stats.episodesFailed,
      evidenceDiscovered: save.stats.evidenceDiscovered + run.evidence.length,
      evidenceMissed: save.stats.evidenceMissed + Math.max(0, evidenceTotal - run.evidence.length),
      suspectsInterviewed: save.stats.suspectsInterviewed + run.suspects.length,
      decisionsMade: save.stats.decisionsMade + Object.keys(run.decisions).length,
      deductionsSolved: save.stats.deductionsSolved + run.counters.deductionsSolved,
      deductionsFailed: save.stats.deductionsFailed + run.counters.deductionsFailed,
    },
    achievements,
    seasonFlags: { ...save.seasonFlags, ...run.flags },
    currentRun: undefined,
  }

  return {
    save: updatedSave,
    summary: {
      episodeId: episode.id,
      episodeTitle: episode.title,
      evidenceFound: run.evidence.length,
      evidenceTotal,
      newAchievements: freshAchievements,
      unlockedEpisode: nextMeta ? { id: nextMeta.id, title: nextMeta.title } : undefined,
      completedAll,
      failed: false,
      timeMs,
    },
  }
}

/** Simple dotted-number comparison, enough for "1.2.0" style app versions. */
export function isNewerVersion(candidate: string, current: string): boolean {
  const a = candidate.split('.').map((n) => parseInt(n, 10) || 0)
  const b = current.split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) > (b[i] ?? 0)) return true
    if ((a[i] ?? 0) < (b[i] ?? 0)) return false
  }
  return false
}
