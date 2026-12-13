import { useCallback, useEffect, useRef, useState } from 'react'
import type { Catalogue, Episode, EpisodeMeta, SaveData, Settings } from './game/types'
import { APP_VERSION, createSaveData } from './game/constants'
import { ContentError, fetchCatalogue, fetchEpisode } from './game/content'
import {
  deleteProfile as deleteStoredProfile,
  exportSave,
  getActiveProfileId,
  loadProfiles,
  loadSettings,
  parseImportedSave,
  saveProfile,
  saveSettings,
  setActiveProfileId,
} from './game/storage'
import {
  beginEpisode,
  completeEpisode,
  failEpisode,
  isNewerVersion,
  reconcileUnlocks,
  type CompletionSummary,
} from './game/progress'
import { snapshotRun, type RunState } from './game/run'
import { audio, type AmbienceMood } from './game/audio'
import { initPwa, type PwaControls } from './pwa'
import { MainMenu, EpisodeSelect, ProfileScreen, SettingsScreen, AchievementsScreen, AboutScreen } from './ui/MenuScreens'
import { GameScreen } from './ui/game/GameScreen'
import { FailureScreen, SuccessScreen } from './ui/game/EndScreens'
import { StudioScreen } from './ui/StudioScreen'

type Screen =
  | { name: 'menu' }
  | { name: 'episodes' }
  | { name: 'profile' }
  | { name: 'settings' }
  | { name: 'achievements' }
  | { name: 'about' }
  | { name: 'studio' }
  | { name: 'game'; meta: EpisodeMeta; episode: Episode }
  | { name: 'failed'; meta: EpisodeMeta; episode: Episode; reason: string }
  | { name: 'success'; meta: EpisodeMeta; summary: CompletionSummary }

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function describeError(error: unknown): string {
  if (error instanceof ContentError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong.'
}

const sortedEpisodes = (catalogue: Catalogue | null): EpisodeMeta[] =>
  [...(catalogue?.episodes ?? [])].sort((a, b) => a.number - b.number)

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'menu' })
  const [profiles, setProfiles] = useState<SaveData[]>([])
  const [save, setSave] = useState<SaveData | null>(null)
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null)
  const [catalogueError, setCatalogueError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [updateReady, setUpdateReady] = useState(false)
  const [checkingUpdates, setCheckingUpdates] = useState(false)
  const [hasNewContent, setHasNewContent] = useState(false)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [highlightEpisode, setHighlightEpisode] = useState<string | null>(null)

  const saveRef = useRef<SaveData | null>(null)
  const catalogueRef = useRef<Catalogue | null>(null)
  const settingsRef = useRef(settings)
  const pwaRef = useRef<PwaControls | null>(null)
  const toastTimer = useRef<number | null>(null)

  settingsRef.current = settings

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3400)
  }, [])

  const commitSave = useCallback((next: SaveData) => {
    saveRef.current = next
    setSave(next)
    setProfiles((previous) => [next, ...previous.filter((p) => p.profile.id !== next.profile.id)])
    void saveProfile(next)
  }, [])

  const updateSave = useCallback(
    (updater: (current: SaveData) => SaveData) => {
      const current = saveRef.current
      if (!current) return
      commitSave(updater(current))
    },
    [commitSave],
  )

  /* ------------------------------- boot ------------------------------- */
  useEffect(() => {
    let cancelled = false
    void (async () => {
      const loaded = await loadProfiles()
      if (cancelled) return
      setProfiles(loaded)
      const activeId = getActiveProfileId()
      const chosen = loaded.find((p) => p.profile.id === activeId) ?? loaded[0] ?? null
      if (chosen) {
        saveRef.current = chosen
        setSave(chosen)
        setActiveProfileId(chosen.profile.id)
      }
      try {
        const loadedCatalogue = await fetchCatalogue()
        if (cancelled) return
        catalogueRef.current = loadedCatalogue
        setCatalogue(loadedCatalogue)
        if (chosen) {
          const reconciled = reconcileUnlocks(chosen, loadedCatalogue)
          if (
            reconciled.unlocked.length !== chosen.unlocked.length ||
            Object.keys(reconciled.records).length !== Object.keys(chosen.records).length
          ) {
            commitSave(reconciled)
          }
        }
      } catch (error) {
        if (!cancelled) setCatalogueError(describeError(error))
      }
      if (cancelled) return
      const hash = window.location.hash
      if (hash.startsWith('#/ep/')) {
        setHighlightEpisode(hash.slice(6))
        setScreen({ name: 'episodes' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  /* ------------------------------- audio ------------------------------ */
  useEffect(() => {
    const unlock = () => {
      audio.init()
      audio.configure(settingsRef.current)
    }
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    saveSettings(settings)
    audio.configure(settings)
  }, [settings])

  useEffect(() => {
    const moods: Record<string, AmbienceMood> = {
      menu: 'menu',
      episodes: 'menu',
      profile: 'menu',
      settings: 'menu',
      achievements: 'menu',
      about: 'menu',
      studio: 'room',
      failed: 'tension',
      success: 'room',
    }
    if (screen.name === 'game') return
    const mood = moods[screen.name]
    if (mood) audio.setAmbience(mood)
  }, [screen.name])

  /* -------------------------------- PWA ------------------------------- */
  useEffect(() => {
    if (!import.meta.env.PROD) return
    try {
      pwaRef.current = initPwa(() => setUpdateReady(true))
    } catch {
      /* Installing/updating is a bonus; the game still runs in a browser. */
    }
  }, [])

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screen.name])

  /* ------------------------------ actions ----------------------------- */

  const ensureCatalogue = async (): Promise<Catalogue | null> => {
    if (catalogueRef.current) return catalogueRef.current
    try {
      const loaded = await fetchCatalogue()
      catalogueRef.current = loaded
      setCatalogue(loaded)
      setCatalogueError(null)
      return loaded
    } catch (error) {
      showToast(describeError(error))
      return null
    }
  }

  const startEpisode = async (meta: EpisodeMeta, options: { fresh?: boolean } = {}) => {
    const current = saveRef.current
    if (!current) {
      showToast('Create a profile with New Game first.')
      return
    }
    if (isNewerVersion(meta.minAppVersion, APP_VERSION)) {
      showToast('This episode needs a newer version of the app. Restart the app to finish updating.')
      return
    }
    setBusy(`Opening Episode ${meta.number}…`)
    try {
      const episode = await fetchEpisode(meta)
      let next = beginEpisode(current, meta)
      const resuming = !options.fresh && next.currentRun?.episodeId === meta.id
      if (!resuming) next = { ...next, currentRun: undefined }
      commitSave(next)
      setScreen({ name: 'game', meta, episode })
    } catch (error) {
      showToast(describeError(error))
    } finally {
      setBusy(null)
    }
  }

  const handleNewGame = async (name?: string) => {
    let current = saveRef.current
    if (!current) {
      if (!name?.trim()) return
      let created = createSaveData(name)
      const loaded = catalogueRef.current
      if (loaded) created = reconcileUnlocks(created, loaded)
      commitSave(created)
      setActiveProfileId(created.profile.id)
      current = created
    }
    const loaded = await ensureCatalogue()
    if (!loaded) return
    const first = sortedEpisodes(loaded)[0]
    if (first) await startEpisode(first, { fresh: true })
    else setScreen({ name: 'episodes' })
  }

  const handleContinue = async () => {
    const current = saveRef.current
    if (!current) {
      setScreen({ name: 'episodes' })
      return
    }
    if (current.currentRun) {
      const loaded = await ensureCatalogue()
      const meta = loaded?.episodes.find((e) => e.id === current.currentRun?.episodeId)
      if (meta) {
        await startEpisode(meta)
        return
      }
    }
    setScreen({ name: 'episodes' })
  }

  const handleCheckpoint = (run: RunState) => {
    updateSave((current) => ({ ...current, currentRun: snapshotRun(run) }))
  }

  const handleFail = (meta: EpisodeMeta, episode: Episode, _run: RunState, reason: string) => {
    updateSave((current) => failEpisode(current, episode.id))
    audio.sfx('fail')
    setScreen({ name: 'failed', meta, episode, reason })
  }

  const handleComplete = (meta: EpisodeMeta, episode: Episode, run: RunState) => {
    const current = saveRef.current
    const loaded = catalogueRef.current
    if (!current || !loaded) return
    const { save: next, summary } = completeEpisode(current, episode, run, loaded)
    commitSave(next)
    audio.sfx('success')
    setScreen({ name: 'success', meta, summary })
  }

  const handleRetry = (meta: EpisodeMeta, episode: Episode) => {
    updateSave((current) => beginEpisode(current, meta))
    setScreen({ name: 'game', meta, episode })
  }

  const handleRestartFromPause = (meta: EpisodeMeta) => {
    updateSave((current) => beginEpisode({ ...current, currentRun: undefined }, meta))
  }

  const handleExitGame = (run: RunState | null) => {
    if (run) updateSave((current) => ({ ...current, currentRun: snapshotRun(run) }))
    setScreen({ name: 'menu' })
  }

  const handleNextEpisode = async () => {
    const loaded = catalogueRef.current
    if (!loaded) return
    const nextMeta = screen.name === 'success' && screen.summary.unlockedEpisode ? loaded.episodes.find((e) => e.id === screen.summary.unlockedEpisode?.id) : undefined
    if (nextMeta) await startEpisode(nextMeta, { fresh: true })
  }

  const refreshCatalogue = useCallback(
    async (announce: boolean) => {
      setCheckingUpdates(true)
      try {
        const fresh = await fetchCatalogue({ fresh: true })
        if (catalogueRef.current && fresh.publishedAt !== catalogueRef.current.publishedAt) setHasNewContent(true)
        catalogueRef.current = fresh
        setCatalogue(fresh)
        setCatalogueError(null)
        const currentSave = saveRef.current
        if (currentSave) {
          const reconciled = reconcileUnlocks(currentSave, fresh)
          if (reconciled.unlocked.length !== currentSave.unlocked.length) commitSave(reconciled)
        }
        if (announce) showToast('Episode list is up to date.')
      } catch (error) {
        setCatalogueError(describeError(error))
        if (announce) showToast('Could not reach the episode list. Check your connection.')
      } finally {
        setCheckingUpdates(false)
      }
    },
    [showToast],
  )

  const handleCheckUpdates = async () => {
    setCheckingUpdates(true)
    try {
      await refreshCatalogue(false)
      await pwaRef.current?.checkForUpdate()
      showToast('Checked for updates.')
    } finally {
      setCheckingUpdates(false)
    }
  }

  const handleInstall = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    setInstallEvent(null)
  }

  const handleSwitchProfile = (id: string) => {
    const next = profiles.find((p) => p.profile.id === id)
    if (!next) return
    saveRef.current = next
    setSave(next)
    setActiveProfileId(id)
  }

  const handleCreateProfile = (name: string) => {
    let created = createSaveData(name)
    if (catalogueRef.current) created = reconcileUnlocks(created, catalogueRef.current)
    commitSave(created)
    setActiveProfileId(created.profile.id)
  }

  const handleDeleteProfile = (id: string) => {
    void deleteStoredProfile(id)
    setProfiles((previous) => previous.filter((p) => p.profile.id !== id))
    if (saveRef.current?.profile.id === id) {
      saveRef.current = null
      setSave(null)
    }
  }

  const handleImport = async (file: File) => {
    try {
      const imported = parseImportedSave(await file.text())
      if (catalogueRef.current) {
        const merged = reconcileUnlocks(imported, catalogueRef.current)
        commitSave(merged)
      } else {
        commitSave(imported)
      }
      setActiveProfileId(imported.profile.id)
      showToast(`Imported ${imported.profile.name}'s save.`)
    } catch (error) {
      showToast(describeError(error))
    }
  }

  const handleSettings = (next: Settings) => setSettings(next)

  const activeProfiles = profiles
  const backToMenu = () => setScreen({ name: 'menu' })

  return (
    <div className="app-shell">
      <div className="atmosphere" aria-hidden="true" />
      {screen.name === 'menu' && (
        <MainMenu
          save={save}
          catalogue={catalogue}
          catalogueError={catalogueError}
          hasNewContent={hasNewContent}
          updateReady={updateReady}
          onNewGame={handleNewGame}
          onContinue={handleContinue}
          onEpisodes={() => {
            setHasNewContent(false)
            setScreen({ name: 'episodes' })
          }}
          onProfile={() => setScreen({ name: 'profile' })}
          onSettings={() => setScreen({ name: 'settings' })}
          onAchievements={() => setScreen({ name: 'achievements' })}
          onAbout={() => setScreen({ name: 'about' })}
          onApplyUpdate={() => pwaRef.current?.applyUpdate()}
          checkingUpdates={checkingUpdates}
          onCheckUpdates={handleCheckUpdates}
        />
      )}

      {screen.name === 'episodes' && (
        <EpisodeSelect
          catalogue={catalogue}
          save={save}
          highlightId={highlightEpisode}
          onPlay={(meta) => void startEpisode(meta)}
          onBack={backToMenu}
          onRefresh={() => void refreshCatalogue(true)}
          onStudio={() => setScreen({ name: 'studio' })}
        />
      )}

      {screen.name === 'profile' && (
        <ProfileScreen
          profiles={activeProfiles}
          active={save}
          onSwitch={handleSwitchProfile}
          onCreate={handleCreateProfile}
          onDelete={handleDeleteProfile}
          onExport={exportSave}
          onImport={(file) => void handleImport(file)}
          onBack={backToMenu}
          onAchievements={() => setScreen({ name: 'achievements' })}
          onEpisodes={() => setScreen({ name: 'episodes' })}
        />
      )}

      {screen.name === 'settings' && (
        <SettingsScreen
          settings={settings}
          onChange={handleSettings}
          onBack={backToMenu}
          onCheckUpdates={handleCheckUpdates}
          onApplyUpdate={() => pwaRef.current?.applyUpdate()}
          updateReady={updateReady}
          checkingUpdates={checkingUpdates}
          onStudio={() => setScreen({ name: 'studio' })}
          onInstall={() => void handleInstall()}
          canInstall={Boolean(installEvent)}
        />
      )}

      {screen.name === 'achievements' && <AchievementsScreen save={save} onBack={backToMenu} />}

      {screen.name === 'about' && (
        <AboutScreen
          onBack={backToMenu}
          onStudio={() => setScreen({ name: 'studio' })}
          onInstall={() => void handleInstall()}
          canInstall={Boolean(installEvent)}
        />
      )}

      {screen.name === 'studio' && (
        <StudioScreen
          catalogue={catalogue}
          save={save}
          settings={settings}
          onBack={backToMenu}
          onToast={showToast}
        />
      )}

      {screen.name === 'game' && (
        <GameScreen
          key={`${screen.meta.id}-${screen.episode.version}`}
          meta={screen.meta}
          episode={screen.episode}
          save={save}
          settings={settings}
          onSettingsChange={handleSettings}
          onCheckpoint={handleCheckpoint}
          onFail={(run, reason) => handleFail(screen.meta, screen.episode, run, reason)}
          onComplete={(run) => handleComplete(screen.meta, screen.episode, run)}
          onExit={handleExitGame}
          onRestart={() => handleRestartFromPause(screen.meta)}
        />
      )}

      {screen.name === 'failed' && (
        <FailureScreen
          meta={screen.meta}
          reason={screen.reason}
          onRetry={() => handleRetry(screen.meta, screen.episode)}
          onMenu={backToMenu}
        />
      )}

      {screen.name === 'success' && (
        <SuccessScreen
          meta={screen.meta}
          summary={screen.summary}
          onNext={() => void handleNextEpisode()}
          onEpisodes={() => setScreen({ name: 'episodes' })}
          onMenu={backToMenu}
        />
      )}

      {busy && (
        <div className="busy-overlay" role="status" aria-live="polite">
          <div className="spinner" />
          <p>{busy}</p>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}

      {updateReady && screen.name !== 'menu' && (
        <button className="update-pill" onClick={() => pwaRef.current?.applyUpdate()}>
          Update ready · Restart
        </button>
      )}

      <span className="app-version" aria-hidden="true">
        v{APP_VERSION}
      </span>
    </div>
  )
}
