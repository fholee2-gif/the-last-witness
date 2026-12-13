import type { AchievementDef, SaveData, Settings, Stats } from './types'

export const APP_NAME = 'The Last Witness'
export const APP_VERSION = '0.1.0'
export const SAVE_SCHEMA_VERSION = 1

export const SETTINGS_KEY = 'tlw-settings-v1'
export const ACTIVE_PROFILE_KEY = 'tlw-active-profile-v1'
export const KNOWN_CATALOGUE_KEY = 'tlw-known-catalogue-v1'

export const DEFAULT_SETTINGS: Settings = {
  music: 0.5,
  sfx: 0.7,
  voice: false,
  subtitles: true,
  textSpeed: 'normal',
  camera: 'first',
  reduceMotion: false,
  leftHanded: false,
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-witness', name: 'First Witness', description: 'Complete your first episode.' },
  { id: 'clean-hands', name: 'Clean Hands', description: 'Complete an episode without failing once.' },
  { id: 'every-thread', name: 'Every Thread', description: 'Find every piece of evidence in an episode.' },
  { id: 'hard-press', name: 'Hard Press', description: 'Break a suspect during an interrogation.' },
  { id: 'right-question', name: 'The Right Question', description: 'Solve every deduction in an episode.' },
  { id: 'read-the-room', name: 'Read the Room', description: 'Interview every suspect in an episode.' },
  { id: 'no-turning-back', name: 'No Turning Back', description: 'Make a decision that changes the season.' },
  { id: 'night-owl', name: 'Night Owl', description: 'Complete an episode after midnight.' },
  { id: 'case-closed', name: 'Case Closed', description: 'Complete the whole season.', hidden: true },
  { id: 'second-look', name: 'Second Look', description: 'Return to a completed episode and find something new.', hidden: true },
]

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a]),
)

export function emptyStats(): Stats {
  return {
    episodesCompleted: 0,
    episodesFailed: 0,
    evidenceDiscovered: 0,
    evidenceMissed: 0,
    suspectsInterviewed: 0,
    decisionsMade: 0,
    deductionsSolved: 0,
    deductionsFailed: 0,
  }
}

export function createSaveData(name: string): SaveData {
  const id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
  const now = Date.now()
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    profile: { id, name: name.trim() || 'Investigator', createdAt: now },
    createdAt: now,
    updatedAt: now,
    unlocked: [],
    records: {},
    stats: emptyStats(),
    achievements: [],
    seasonFlags: {},
  }
}

/** Fill in any fields a save from an older app version might be missing. */
export function migrateSave(raw: Partial<SaveData>): SaveData {
  const base = createSaveData(raw.profile?.name ?? 'Investigator')
  return {
    ...base,
    ...raw,
    schemaVersion: SAVE_SCHEMA_VERSION,
    profile: { ...base.profile, ...raw.profile },
    stats: { ...emptyStats(), ...raw.stats },
    records: raw.records ?? {},
    achievements: raw.achievements ?? [],
    seasonFlags: raw.seasonFlags ?? {},
    unlocked: raw.unlocked ?? [],
  }
}
