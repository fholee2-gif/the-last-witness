/* =========================================================================
   THE LAST WITNESS - content and save data types
   These describe the episode format the owner-facing Studio validates.
   ========================================================================= */

export type FlagValue = string | number | boolean

/* ------------------------------- Story content -------------------------- */

export interface StoryLine {
  /** Character id, "player" or "narrator". Omit for narration. */
  speaker?: string
  text: string
}

export interface CharacterDef {
  id: string
  name: string
  role: string
  age?: number
  bio: string
  color?: string
  /** Optional device-voice profile used when narration voice is enabled. */
  voice?: { pitch: number; rate: number }
}

export type EvidenceCategory = 'physical' | 'document' | 'testimony' | 'digital'

export interface EvidenceDef {
  id: string
  name: string
  category: EvidenceCategory
  /** One line shown on the card. */
  summary: string
  /** Full notebook text. */
  detail: string
  /** Where it came from, shown in the notebook. */
  source?: string
}

export interface SuspectNote {
  text: string
  requiresEvidence?: string[]
  requiresFlag?: string
}

export interface SuspectDef {
  id: string
  name: string
  role: string
  age?: number
  summary: string
  alibi: string
  notes: SuspectNote[]
}

export interface ObjectiveDef {
  id: string
  title: string
  hint?: string
  /** Required objectives gate episode completion. */
  required?: boolean
}

export type LocationPreset =
  | 'pier'
  | 'hotel-lobby'
  | 'hotel-office'
  | 'hotel-room'
  | 'precinct'
  | 'interrogation'
  | 'corridor'
  | 'docks'
  | 'ferry'

export type TimeOfDay = 'night' | 'dusk' | 'day'
export type Weather = 'rain' | 'fog' | 'clear'

export interface LocationDef {
  preset: LocationPreset
  time?: TimeOfDay
  weather?: Weather
  /** Player spawn in explore scenes. */
  spawn?: [number, number, number]
  /** Initial look direction. */
  look?: [number, number, number]
  bounds?: { minX: number; maxX: number; minZ: number; maxZ: number }
  /** Short atmosphere caption shown once when entering. */
  caption?: string
}

export interface CameraShot {
  from: [number, number, number]
  to: [number, number, number]
  lookFrom: [number, number, number]
  lookTo: [number, number, number]
  /** Seconds for the full move. */
  seconds?: number
}

/* --------------------------------- Effects ------------------------------ */

export type Effect =
  | { type: 'evidence'; id: string }
  | { type: 'flag'; flag: string; value: FlagValue }
  | { type: 'objective'; id: string }
  | { type: 'suspect'; id: string }
  | { type: 'credibility'; delta: number }
  | { type: 'decision'; id: string; value: string }
  | { type: 'achievement'; id: string }
  | { type: 'fail'; reason: string }

/* --------------------------------- Scenes ------------------------------- */

export interface HotspotDef {
  id: string
  label: string
  position: [number, number, number]
  kind?: 'evidence' | 'detail' | 'person'
  evidenceId?: string
  lines: StoryLine[]
  effects?: Effect[]
  /** Hide the marker after it has been used (default true). */
  once?: boolean
}

export interface ExploreScene {
  type: 'explore'
  id: string
  title: string
  locationKey: string
  briefing?: string
  /** Leave button is available once every hotspot with required=true is used. */
  hotspots: HotspotDef[]
  requireEvidence?: string[]
  exitLabel?: string
  exitLines?: StoryLine[]
  effects?: Effect[]
}

export interface CinematicScene {
  type: 'cinematic'
  id: string
  title?: string
  locationKey: string
  shot: CameraShot
  lines: StoryLine[]
  effects?: Effect[]
}

export interface DialogueChoice {
  text: string
  next: string
  /** Only shown when the player owns all of these pieces of evidence. */
  requiresEvidence?: string[]
  /** Hint shown on the disabled choice. */
  lockedHint?: string
  /** If set, choosing this asks the player to present evidence. Any id in the list is correct. */
  correctEvidence?: string[]
  evidencePrompt?: string
  /** Node reached when the wrong evidence is presented. */
  onWrong?: string
  /** Credibility lost when wrong evidence is presented (default 1). */
  wrongPenalty?: number
  effects?: Effect[]
  tone?: 'neutral' | 'soft' | 'hard' | 'smart'
}

export interface DialogueNode {
  id: string
  /** Character id, "player" or "narrator". */
  speaker?: string
  text: string
  effects?: Effect[]
  next?: string
  /** Ends the scene. */
  end?: boolean
  choices?: DialogueChoice[]
}

export interface CredibilityRule {
  start: number
  failAt: number
  failReason: string
}

export interface DialogueScene {
  type: 'dialogue'
  id: string
  title: string
  locationKey?: string
  background?: LocationPreset
  start: string
  nodes: Record<string, DialogueNode>
  credibility?: CredibilityRule
}

export interface DeductionOption {
  id: string
  label: string
  detail?: string
}

export interface DeductionScene {
  type: 'deduction'
  id: string
  title: string
  prompt: string
  /** Only enable Submit once these are collected. */
  requiredEvidence?: string[]
  options: DeductionOption[]
  /** Ids of the correct option(s). */
  correct: string[]
  multiple?: boolean
  /** Wrong submissions allowed before the episode fails. Omit to allow retries. */
  attempts?: number
  attemptFeedback?: string
  explanation: string
  successLines?: StoryLine[]
  effects?: Effect[]
}

export type Scene = CinematicScene | ExploreScene | DialogueScene | DeductionScene

export interface Episode {
  schemaVersion: number
  id: string
  number: number
  version: number
  title: string
  subtitle: string
  synopsis: string
  estimatedMinutes: number
  contentWarning?: string
  locations: Record<string, LocationDef>
  characters: Record<string, CharacterDef>
  evidence: Record<string, EvidenceDef>
  suspects: Record<string, SuspectDef>
  objectives: ObjectiveDef[]
  scenes: Scene[]
  /** Objectives that must be complete for a successful episode. */
  passRequires?: { objectives?: string[] }
}

/* ------------------------------- Catalogue ------------------------------ */

export interface EpisodeMeta {
  id: string
  number: number
  title: string
  subtitle: string
  synopsis: string
  estimatedMinutes: number
  contentVersion: number
  /** Minimum app version that can read this episode. */
  minAppVersion: string
  /** Path relative to the app root. */
  file: string
  comingSoon?: boolean
}

export interface Catalogue {
  schemaVersion: number
  appVersion: string
  publishedAt: string
  /** Set to true only when the whole season has shipped. */
  seasonComplete?: boolean
  episodes: EpisodeMeta[]
}

/* --------------------------------- Saves -------------------------------- */

export type TextSpeed = 'slow' | 'normal' | 'fast' | 'instant'
export type CameraMode = 'first' | 'third'

export interface Settings {
  music: number
  sfx: number
  voice: boolean
  subtitles: boolean
  textSpeed: TextSpeed
  camera: CameraMode
  reduceMotion: boolean
  leftHanded: boolean
}

export interface Profile {
  id: string
  name: string
  createdAt: number
}

export interface EpisodeRecord {
  status: 'unlocked' | 'completed'
  attempts: number
  completions: number
  lastPlayedAt?: number
  bestTimeMs?: number
  evidenceFound: string[]
  decisions: Record<string, string>
  endingId?: string
}

export interface Stats {
  episodesCompleted: number
  episodesFailed: number
  evidenceDiscovered: number
  evidenceMissed: number
  suspectsInterviewed: number
  decisionsMade: number
  deductionsSolved: number
  deductionsFailed: number
}

export interface RunSnapshot {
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
}

export interface SaveData {
  schemaVersion: number
  profile: Profile
  createdAt: number
  updatedAt: number
  /** Episode ids the player may start. */
  unlocked: string[]
  records: Record<string, EpisodeRecord>
  stats: Stats
  achievements: string[]
  seasonFlags: Record<string, FlagValue>
  currentRun?: RunSnapshot
}

/* ------------------------------ Achievements ----------------------------- */

export interface AchievementDef {
  id: string
  name: string
  description: string
  hidden?: boolean
}
