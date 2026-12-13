import { createStore, get, set } from 'idb-keyval'
import type { SaveData, Settings } from './types'
import {
  ACTIVE_PROFILE_KEY,
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  migrateSave,
} from './constants'

/* The whole profile collection is small (text only), so one IndexedDB record
   holds it and writes stay atomic. */
const store = createStore('the-last-witness', 'game-data')
const PROFILES_KEY = 'profiles-v1'

type ProfileMap = Record<string, SaveData>

async function readProfiles(): Promise<ProfileMap> {
  try {
    const value = await get<ProfileMap>(PROFILES_KEY, store)
    if (!value || typeof value !== 'object') return {}
    const migrated: ProfileMap = {}
    for (const [id, save] of Object.entries(value)) migrated[id] = migrateSave(save)
    return migrated
  } catch {
    return {}
  }
}

export async function loadProfiles(): Promise<SaveData[]> {
  const map = await readProfiles()
  return Object.values(map).sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function loadProfile(id: string): Promise<SaveData | null> {
  const map = await readProfiles()
  return map[id] ?? null
}

export async function saveProfile(save: SaveData): Promise<void> {
  const map = await readProfiles()
  map[save.profile.id] = { ...save, updatedAt: Date.now() }
  await set(PROFILES_KEY, map, store)
}

export async function deleteProfile(id: string): Promise<void> {
  const map = await readProfiles()
  delete map[id]
  await set(PROFILES_KEY, map, store)
  if (getActiveProfileId() === id) localStorage.removeItem(ACTIVE_PROFILE_KEY)
}

export async function replaceAllProfiles(saves: SaveData[]): Promise<void> {
  const map: ProfileMap = {}
  for (const save of saves) map[save.profile.id] = migrateSave(save)
  await set(PROFILES_KEY, map, store)
}

export function getActiveProfileId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PROFILE_KEY)
  } catch {
    return null
  }
}

export function setActiveProfileId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_PROFILE_KEY, id)
  } catch {
    /* storage may be unavailable in private mode; the app still runs */
  }
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* ignore */
  }
}

export function downloadFile(filename: string, contents: string, type = 'application/json'): void {
  const blob = new Blob([contents], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportSave(save: SaveData): void {
  const payload = JSON.stringify(
    { kind: 'the-last-witness-save', exportedAt: new Date().toISOString(), save },
    null,
    2,
  )
  const safeName = save.profile.name.replace(/[^\w-]+/g, '-').toLowerCase() || 'investigator'
  downloadFile(`the-last-witness-${safeName}.json`, payload)
}

export function parseImportedSave(text: string): SaveData {
  const parsed: unknown = JSON.parse(text)
  if (!parsed || typeof parsed !== 'object') throw new Error('This file is not a save file.')
  const obj = parsed as { kind?: string; save?: SaveData }
  const raw = obj.kind === 'the-last-witness-save' ? obj.save : (parsed as SaveData)
  if (!raw || !raw.profile || typeof raw.profile.name !== 'string') {
    throw new Error('This file is not a valid Last Witness save.')
  }
  return migrateSave(raw)
}
