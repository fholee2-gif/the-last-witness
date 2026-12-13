import { useEffect, useRef, useState } from 'react'
import type { Catalogue, EpisodeMeta, SaveData, Settings, TextSpeed, CameraMode } from '../game/types'
import { ACHIEVEMENTS, ACHIEVEMENT_MAP, APP_VERSION } from '../game/constants'
import { isNewerVersion } from '../game/progress'
import { formatDate, formatDuration, Badge, Button, EmptyState, Panel, Segmented, Sheet, Slider, Toggle } from './common'

/* ================================ Main menu ============================== */

interface MainMenuProps {
  save: SaveData | null
  catalogue: Catalogue | null
  catalogueError: string | null
  hasNewContent: boolean
  updateReady: boolean
  checkingUpdates: boolean
  onNewGame: (name?: string) => void
  onContinue: () => void
  onEpisodes: () => void
  onProfile: () => void
  onSettings: () => void
  onAchievements: () => void
  onAbout: () => void
  onApplyUpdate: () => void
  onCheckUpdates: () => void
}

export function MainMenu(props: MainMenuProps) {
  const { save, catalogue, catalogueError, hasNewContent, updateReady } = props
  const [namePrompt, setNamePrompt] = useState(false)
  const [confirmNew, setConfirmNew] = useState(false)
  const [name, setName] = useState('')
  const completed = save ? Object.values(save.records).filter((r) => r.status === 'completed').length : 0
  const total = catalogue?.episodes.length ?? 0
  const hasRun = Boolean(save?.currentRun)

  const startNew = () => {
    if (!save) setNamePrompt(true)
    else if (save.currentRun) setConfirmNew(true)
    else props.onNewGame()
  }

  return (
    <main className="screen menu-screen">
      <header className="menu-hero">
        <div className="case-stamp">SEASON ONE</div>
        <p className="eyebrow">A Harbor City case file</p>
        <h1 className="game-title">
          THE LAST
          <span>WITNESS</span>
        </h1>
        <p className="tagline">One woman is missing. Everyone tells a different story.</p>
      </header>

      {(updateReady || hasNewContent) && (
        <div className="notice notice-update">
          <div>
            <strong>{updateReady ? 'An app update is ready.' : 'New case material is available.'}</strong>
            <p>{updateReady ? 'Restart to finish installing it. Your progress is safe.' : 'Open Episodes to see what is new.'}</p>
          </div>
          {updateReady && <Button variant="subtle" onClick={props.onApplyUpdate}>Restart now</Button>}
        </div>
      )}

      {save && (
        <div className="profile-chip">
          <span className="avatar">{save.profile.name.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{save.profile.name}</strong>
            <small>
              {completed} of {total || '—'} episodes closed · {save.achievements.length} achievements
            </small>
          </div>
        </div>
      )}

      <nav className="menu-actions">
        {hasRun ? (
          <Button full onClick={props.onContinue}>
            Continue case
          </Button>
        ) : (
          <Button full onClick={startNew}>
            New Game
          </Button>
        )}
        {hasRun && (
          <Button variant="ghost" full onClick={startNew}>
            New Game
          </Button>
        )}
        <Button variant="ghost" full onClick={props.onEpisodes}>
          Episodes
          {hasNewContent && <span className="dot" aria-label="new content" />}
        </Button>
        <div className="menu-grid">
          <Button variant="subtle" onClick={props.onProfile}>Profile</Button>
          <Button variant="subtle" onClick={props.onAchievements}>Achievements</Button>
          <Button variant="subtle" onClick={props.onSettings}>Settings</Button>
          <Button variant="subtle" onClick={props.onAbout}>About</Button>
        </div>
      </nav>

      {catalogueError && (
        <div className="notice">
          <p>{catalogueError}</p>
          <Button variant="subtle" onClick={props.onCheckUpdates} disabled={props.checkingUpdates}>
            {props.checkingUpdates ? 'Checking…' : 'Try again'}
          </Button>
        </div>
      )}

      <footer className="menu-footer">
        <p>Free to play · No account · No purchases</p>
        <p className="muted">Version {APP_VERSION} · Your progress stays on this device</p>
      </footer>

      {confirmNew && (
        <Sheet
          title="A case is still open"
          subtitle="Starting a new game replaces the current in-progress episode. Completed episodes are never lost."
          onClose={() => setConfirmNew(false)}
          footer={
            <div className="row-actions">
              <Button variant="ghost" onClick={() => { setConfirmNew(false); props.onContinue() }}>Continue case</Button>
              <Button onClick={() => { setConfirmNew(false); props.onNewGame() }}>Start new game</Button>
            </div>
          }
        >
          <p className="muted">You can replay any completed episode from the episode list.</p>
        </Sheet>
      )}

      {namePrompt && (
        <Sheet
          title="Who is on the case?"
          subtitle="This name is stored only on this device. You can change profiles later."
          onClose={() => setNamePrompt(false)}
          footer={
            <Button
              full
              disabled={!name.trim()}
              onClick={() => {
                setNamePrompt(false)
                props.onNewGame(name.trim())
              }}
            >
              Begin the investigation
            </Button>
          }
        >
          <label className="field">
            <span>Detective name</span>
            <input
              autoFocus
              maxLength={24}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Alex Mercer"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && name.trim()) {
                  setNamePrompt(false)
                  props.onNewGame(name.trim())
                }
              }}
            />
          </label>
        </Sheet>
      )}
    </main>
  )
}

/* ============================== Episode select =========================== */

interface EpisodeSelectProps {
  catalogue: Catalogue | null
  save: SaveData | null
  highlightId?: string | null
  onPlay: (meta: EpisodeMeta) => void
  onBack: () => void
  onRefresh: () => void
  onStudio?: () => void
}

export function EpisodeSelect({ catalogue, save, highlightId, onPlay, onBack, onRefresh, onStudio }: EpisodeSelectProps) {
  const highlightRef = useRef<HTMLDivElement>(null)
  const episodes = [...(catalogue?.episodes ?? [])].sort((a, b) => a.number - b.number)

  useEffect(() => {
    if (highlightId) highlightRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [highlightId])

  return (
    <main className="screen">
      <header className="screen-head">
        <button className="back-btn" onClick={onBack} aria-label="Back to main menu">←</button>
        <div>
          <p className="eyebrow">The Last Witness</p>
          <h1>Episodes</h1>
        </div>
        <button className="icon-btn" onClick={onRefresh} aria-label="Check for new episodes">⟳</button>
      </header>

      <p className="lead">Season One follows a single investigation from the night a young woman disappears. New episodes appear here in the same app.</p>

      {!catalogue && (
        <Panel>
          <EmptyState title="The episode list is unavailable">Check your connection and tap refresh. Once installed, the game also works offline.</EmptyState>
        </Panel>
      )}

      <div className="episode-list">
        {episodes.map((meta) => {
          const record = save?.records[meta.id]
          const done = record?.status === 'completed'
          const unlocked = Boolean(save && (save.unlocked.includes(meta.id) || done))
          const previous = episodes.find((e) => e.number === meta.number - 1)
          const canPlay = unlocked && !meta.comingSoon
          const needsUpdate = isNewerVersion(meta.minAppVersion, APP_VERSION)
          return (
            <article key={meta.id} className={`episode-card ${done ? 'done' : ''} ${!unlocked ? 'locked' : ''}`} ref={meta.id === highlightId ? highlightRef : undefined}>
              <div className="episode-number">
                <span>{String(meta.number).padStart(2, '0')}</span>
                {done ? <small>CLOSED</small> : unlocked ? <small>OPEN</small> : <small>LOCKED</small>}
              </div>
              <div className="episode-info">
                <h2>{meta.title}</h2>
                <p className="episode-sub">{meta.subtitle}</p>
                <p className="episode-synopsis">{meta.synopsis}</p>
                <div className="episode-meta">
                  <span>≈ {meta.estimatedMinutes} min</span>
                  {done && record.evidenceFound.length > 0 && <span>{record.evidenceFound.length} evidence logged</span>}
                  {done && record.bestTimeMs && <span>Best {formatDuration(record.bestTimeMs)}</span>}
                  {!unlocked && previous && <span>Finish Ep. {previous.number} to unlock</span>}
                </div>
              </div>
              <div className="episode-action">
                {meta.comingSoon ? (
                  <Badge>Coming soon</Badge>
                ) : needsUpdate ? (
                  <Badge tone="gold">Update app</Badge>
                ) : canPlay ? (
                  <Button onClick={() => onPlay(meta)}>{done ? 'Replay' : 'Play'}</Button>
                ) : (
                  <Badge>Locked</Badge>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {episodes.length === 0 && catalogue && <EmptyState title="No episodes published yet">Watch the Facebook page for announcements.</EmptyState>}

      <div className="screen-footer">
        <p className="muted">Updates are delivered through the app. Reinstalling is never required, and your completed episodes are never erased by a new release.</p>
        {onStudio && <button className="text-link" onClick={onStudio}>Creator tools</button>}
      </div>
    </main>
  )
}

/* ================================= Profile =============================== */

interface ProfileScreenProps {
  profiles: SaveData[]
  active: SaveData | null
  onSwitch: (id: string) => void
  onCreate: (name: string) => void
  onDelete: (id: string) => void
  onExport: (save: SaveData) => void
  onImport: (file: File) => void
  onBack: () => void
  onAchievements: () => void
  onEpisodes: () => void
}

export function ProfileScreen({ profiles, active, onSwitch, onCreate, onDelete, onExport, onImport, onBack, onAchievements, onEpisodes }: ProfileScreenProps) {
  const [newName, setNewName] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const stats = active?.stats
  const accuracy =
    stats && stats.evidenceDiscovered + stats.evidenceMissed > 0
      ? `${Math.round((100 * stats.evidenceDiscovered) / (stats.evidenceDiscovered + stats.evidenceMissed))}%`
      : '—'

  return (
    <main className="screen">
      <header className="screen-head">
        <button className="back-btn" onClick={onBack} aria-label="Back">←</button>
        <div>
          <p className="eyebrow">Local profiles</p>
          <h1>Profile</h1>
        </div>
      </header>

      {active ? (
        <Panel className="profile-panel" eyebrow="Active detective" title={active.profile.name}>
          <p className="muted">Created {formatDate(active.profile.createdAt)} · stored only on this device</p>
          <div className="stat-grid">
            <div><strong>{stats?.episodesCompleted ?? 0}</strong><span>Episodes closed</span></div>
            <div><strong>{stats?.evidenceDiscovered ?? 0}</strong><span>Evidence found</span></div>
            <div><strong>{stats?.suspectsInterviewed ?? 0}</strong><span>Suspects heard</span></div>
            <div><strong>{active.achievements.length}</strong><span>Achievements</span></div>
            <div><strong>{accuracy}</strong><span>Evidence accuracy</span></div>
            <div><strong>{stats?.episodesFailed ?? 0}</strong><span>Failed attempts</span></div>
          </div>
          <div className="row-actions">
            <Button variant="ghost" onClick={() => onExport(active)}>Export save</Button>
            <Button variant="ghost" onClick={onAchievements}>Achievements</Button>
            <Button variant="ghost" onClick={onEpisodes}>Episodes</Button>
          </div>
        </Panel>
      ) : (
        <Panel>
          <EmptyState title="No active profile">Create a profile to begin, or import a previous save file.</EmptyState>
        </Panel>
      )}

      {profiles.length > 1 && (
        <Panel eyebrow="On this device" title="Switch profile">
          <ul className="profile-list">
            {profiles.map((profile) => (
              <li key={profile.profile.id} className={profile.profile.id === active?.profile.id ? 'active' : ''}>
                <button className="profile-row" onClick={() => onSwitch(profile.profile.id)} disabled={profile.profile.id === active?.profile.id}>
                  <span className="avatar small">{profile.profile.name.slice(0, 1).toUpperCase()}</span>
                  <span className="profile-row-name">{profile.profile.name}</span>
                  <span className="muted">{profile.stats.episodesCompleted} closed</span>
                </button>
                <button className="icon-btn danger" aria-label={`Delete ${profile.profile.name}`} onClick={() => setConfirmDelete(profile.profile.id)}>✕</button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel eyebrow="New detective" title="Create a profile">
        <label className="field">
          <span>Name</span>
          <input value={newName} maxLength={24} onChange={(event) => setNewName(event.target.value)} placeholder="Detective name" />
        </label>
        <Button
          disabled={!newName.trim()}
          onClick={() => {
            onCreate(newName.trim())
            setNewName('')
          }}
        >
          Create profile
        </Button>
      </Panel>

      <Panel eyebrow="Move between devices" title="Backup and restore">
        <p className="muted">Saves do not sync automatically. Export a save file, keep it safe, then import it on another device.</p>
        <div className="row-actions">
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>Import save</Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onImport(file)
              event.target.value = ''
            }}
          />
          {active && <Button variant="ghost" onClick={() => onExport(active)}>Export current</Button>}
        </div>
      </Panel>

      {confirmDelete && (
        <Sheet
          title="Delete this profile?"
          subtitle="Its episodes, evidence and achievements will be removed from this device. Export a save first if you might want it back."
          onClose={() => setConfirmDelete(null)}
          footer={
            <div className="row-actions">
              <Button variant="ghost" onClick={() => setConfirmDelete(null)}>Keep profile</Button>
              <Button variant="danger" onClick={() => { onDelete(confirmDelete); setConfirmDelete(null) }}>
                Delete permanently
              </Button>
            </div>
          }
        >
          <p className="muted">This cannot be undone.</p>
        </Sheet>
      )}
    </main>
  )
}

/* ================================= Settings ============================== */

interface SettingsScreenProps {
  settings: Settings
  onChange: (settings: Settings) => void
  onBack: () => void
  onCheckUpdates: () => void
  onApplyUpdate: () => void
  updateReady: boolean
  checkingUpdates: boolean
  onStudio: () => void
  onInstall: () => void
  canInstall: boolean
}

export function SettingsPanel({ settings, onChange }: { settings: Settings; onChange: (settings: Settings) => void }) {
  const patch = (part: Partial<Settings>) => onChange({ ...settings, ...part })
  return (
    <div className="settings-groups">
      <fieldset>
        <legend>Sound</legend>
        <Slider label="Music & ambience" value={settings.music} onChange={(music) => patch({ music })} />
        <Slider label="Sound effects" value={settings.sfx} onChange={(sfx) => patch({ sfx })} />
        <Toggle
          label="Character voice"
          hint="Uses your device's built-in voice. Quality varies by device."
          checked={settings.voice}
          onChange={(voice) => patch({ voice })}
        />
      </fieldset>
      <fieldset>
        <legend>Reading</legend>
        <Toggle label="Subtitles" checked={settings.subtitles} onChange={(subtitles) => patch({ subtitles })} />
        <Segmented<TextSpeed>
          label="Text speed"
          value={settings.textSpeed}
          onChange={(textSpeed) => patch({ textSpeed })}
          options={[
            { value: 'slow', label: 'Slow' },
            { value: 'normal', label: 'Normal' },
            { value: 'fast', label: 'Fast' },
            { value: 'instant', label: 'Instant' },
          ]}
        />
      </fieldset>
      <fieldset>
        <legend>Controls & display</legend>
        <Segmented<CameraMode>
          label="Investigation camera"
          value={settings.camera}
          onChange={(camera) => patch({ camera })}
          options={[
            { value: 'first', label: 'First person' },
            { value: 'third', label: 'Third person' },
          ]}
        />
        <Toggle label="Reduce motion" hint="Calms camera moves and transitions." checked={settings.reduceMotion} onChange={(reduceMotion) => patch({ reduceMotion })} />
        <Toggle label="Left-handed controls" hint="Moves the touch stick to the right." checked={settings.leftHanded} onChange={(leftHanded) => patch({ leftHanded })} />
      </fieldset>
    </div>
  )
}

export function SettingsScreen(props: SettingsScreenProps) {
  return (
    <main className="screen">
      <header className="screen-head">
        <button className="back-btn" onClick={props.onBack} aria-label="Back">←</button>
        <div>
          <p className="eyebrow">Make it yours</p>
          <h1>Settings</h1>
        </div>
      </header>

      <Panel>
        <SettingsPanel settings={props.settings} onChange={props.onChange} />
      </Panel>

      <Panel eyebrow="Application" title="App & updates">
        <p className="muted">Installed version {APP_VERSION}. Updates arrive inside this app; you never reinstall for a new episode.</p>
        <div className="row-actions">
          <Button variant="ghost" onClick={props.onCheckUpdates} disabled={props.checkingUpdates}>
            {props.checkingUpdates ? 'Checking…' : 'Check for updates'}
          </Button>
          {props.updateReady && <Button onClick={props.onApplyUpdate}>Restart to update</Button>}
          {props.canInstall && <Button variant="ghost" onClick={props.onInstall}>Install app</Button>}
        </div>
      </Panel>

      <Panel eyebrow="For the owner" title="Creator tools">
        <p className="muted">Validate and prepare episode content without touching code.</p>
        <Button variant="subtle" onClick={props.onStudio}>Open Creator tools</Button>
      </Panel>
    </main>
  )
}

/* =============================== Achievements =========================== */

export function AchievementsScreen({ save, onBack }: { save: SaveData | null; onBack: () => void }) {
  const unlocked = new Set(save?.achievements ?? [])
  return (
    <main className="screen">
      <header className="screen-head">
        <button className="back-btn" onClick={onBack} aria-label="Back">←</button>
        <div>
          <p className="eyebrow">Record of service</p>
          <h1>Achievements</h1>
        </div>
      </header>
      <div className="achievement-grid">
        {ACHIEVEMENTS.map((achievement) => {
          const has = unlocked.has(achievement.id)
          return (
            <article key={achievement.id} className={`achievement ${has ? 'unlocked' : 'locked'} ${achievement.hidden ? 'hidden-achievement' : ''}`}>
              <span className="achievement-mark">{has ? '◆' : '◇'}</span>
              <div>
                <h3>{has || !achievement.hidden ? achievement.name : 'Hidden achievement'}</h3>
                <p>{has || !achievement.hidden ? achievement.description : 'Keep investigating to reveal this one.'}</p>
              </div>
            </article>
          )
        })}
      </div>
      <p className="muted centered">{unlocked.size} of {ACHIEVEMENTS.length} earned</p>
    </main>
  )
}

/* ================================== About =============================== */

interface AboutScreenProps {
  onBack: () => void
  onStudio: () => void
  onInstall: () => void
  canInstall: boolean
}

export function AboutScreen({ onBack, onStudio, onInstall, canInstall }: AboutScreenProps) {
  return (
    <main className="screen prose-screen">
      <header className="screen-head">
        <button className="back-btn" onClick={onBack} aria-label="Back">←</button>
        <div>
          <p className="eyebrow">Harbor City</p>
          <h1>About</h1>
        </div>
      </header>

      <Panel eyebrow="The game" title="The Last Witness">
        <p>
          An interactive crime thriller told in episodes. You are the investigator. Follow the evidence, question people who have reasons to lie,
          and live with what your decisions cost. The whole season is one continuous case.
        </p>
        <p className="muted">Crime, psychological mystery, mature themes. No graphic content.</p>
      </Panel>

      <Panel eyebrow="Install" title="Put it on your home screen">
        <p>This game installs from your browser. There is no app store and no purchase.</p>
        <ul className="plain-list">
          <li><strong>Android / Chrome:</strong> open the game link, tap the browser menu, choose <em>Install app</em> (or <em>Add to Home screen</em>).</li>
          <li><strong>iPhone / iPad / Safari:</strong> open the link in Safari, tap Share, then <em>Add to Home Screen</em>.</li>
          <li><strong>Windows / desktop:</strong> open the link in Chrome or Edge and use the install icon in the address bar.</li>
        </ul>
        {canInstall && <Button onClick={onInstall}>Install now</Button>}
      </Panel>

      <Panel eyebrow="Privacy" title="Your data">
        <p>
          No account is required. Profiles, progress and settings are stored on your own device. There are no trackers, no ads, and nothing is
          purchased in the game. You can export a backup from the Profile screen.
        </p>
      </Panel>

      <Panel eyebrow="Credits" title="How it was made">
        <p>
          Built with free and open-source software: React, TypeScript, Vite, Three.js and the Web Audio API. All story, characters, locations,
          sound and artwork were created for this project.
        </p>
      </Panel>

      <div className="screen-footer">
        <p className="muted">Version {APP_VERSION}</p>
        <button className="text-link" onClick={onStudio}>Creator tools</button>
      </div>
    </main>
  )
}

/* Small helper re-exported for other screens that show achievement names. */
export function achievementName(id: string): string {
  return ACHIEVEMENT_MAP[id]?.name ?? id
}
