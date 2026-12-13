import type { Effect, Episode, FlagValue, RunSnapshot } from './types'

export interface RunState {
  episodeId: string
  episodeVersion: number
  sceneIndex: number
  startedAt: number
  evidence: string[]
  flags: Record<string, FlagValue>
  objectives: Record<string, boolean>
  suspects: string[]
  decisions: Record<string, string>
  credibility?: number
  achievements: string[]
  counters: { deductionsSolved: number; deductionsFailed: number }
  failed?: string
}

export function createRun(episode: Episode, snapshot?: RunSnapshot | null): RunState {
  if (
    snapshot &&
    snapshot.episodeId === episode.id &&
    snapshot.episodeVersion === episode.version &&
    snapshot.sceneIndex < episode.scenes.length
  ) {
    return {
      episodeId: episode.id,
      episodeVersion: episode.version,
      sceneIndex: Math.max(0, snapshot.sceneIndex),
      startedAt: snapshot.startedAt,
      evidence: [...snapshot.evidence],
      flags: { ...snapshot.flags },
      objectives: { ...snapshot.objectives },
      suspects: [...snapshot.suspects],
      decisions: { ...snapshot.decisions },
      credibility: snapshot.credibility,
      achievements: [...(snapshot.achievements ?? [])],
      counters: { ...(snapshot.counters ?? { deductionsSolved: 0, deductionsFailed: 0 }) },
    }
  }
  return {
    episodeId: episode.id,
    episodeVersion: episode.version,
    sceneIndex: 0,
    startedAt: Date.now(),
    evidence: [],
    flags: {},
    objectives: {},
    suspects: [],
    decisions: {},
    achievements: [],
    counters: { deductionsSolved: 0, deductionsFailed: 0 },
  }
}

export function snapshotRun(run: RunState): RunSnapshot {
  return {
    episodeId: run.episodeId,
    episodeVersion: run.episodeVersion,
    sceneIndex: run.sceneIndex,
    startedAt: run.startedAt,
    evidence: [...run.evidence],
    flags: { ...run.flags },
    objectives: { ...run.objectives },
    suspects: [...run.suspects],
    decisions: { ...run.decisions },
    credibility: run.credibility,
    achievements: [...run.achievements],
    counters: { ...run.counters },
  }
}

export function applyEffects(run: RunState, effects?: Effect[]): RunState {
  if (!effects || effects.length === 0) return run
  let next: RunState = {
    ...run,
    evidence: [...run.evidence],
    flags: { ...run.flags },
    objectives: { ...run.objectives },
    suspects: [...run.suspects],
    decisions: { ...run.decisions },
    achievements: [...run.achievements],
    counters: { ...run.counters },
  }
  for (const effect of effects) {
    switch (effect.type) {
      case 'evidence':
        if (!next.evidence.includes(effect.id)) next.evidence.push(effect.id)
        break
      case 'flag':
        next.flags[effect.flag] = effect.value
        break
      case 'objective':
        next.objectives[effect.id] = true
        break
      case 'suspect':
        if (!next.suspects.includes(effect.id)) next.suspects.push(effect.id)
        break
      case 'credibility':
        next.credibility = Math.max(0, (next.credibility ?? 0) + effect.delta)
        break
      case 'decision':
        next.decisions[effect.id] = effect.value
        break
      case 'achievement':
        if (!next.achievements.includes(effect.id)) next.achievements.push(effect.id)
        break
      case 'fail':
        next.failed = effect.reason
        break
    }
  }
  return next
}

export function advanceScene(run: RunState): RunState {
  return { ...run, sceneIndex: run.sceneIndex + 1, credibility: undefined }
}

export function missingObjectives(episode: Episode, run: RunState): string[] {
  const required = episode.passRequires?.objectives ?? episode.objectives.filter((o) => o.required).map((o) => o.id)
  return required.filter((id) => !run.objectives[id])
}

export function objectiveTitle(episode: Episode, id: string): string {
  return episode.objectives.find((o) => o.id === id)?.title ?? id
}

export function runDurationMinutes(run: RunState): number {
  return Math.max(1, Math.round((Date.now() - run.startedAt) / 60000))
}
