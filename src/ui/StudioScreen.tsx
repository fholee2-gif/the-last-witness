import { useMemo, useRef, useState } from 'react'
import type { Catalogue, Episode, EpisodeMeta, LocationPreset, SaveData, Settings } from '../game/types'
import { APP_VERSION } from '../game/constants'
import { fetchEpisode, summariseEpisode, validateEpisode } from '../game/content'
import { downloadFile, exportSave } from '../game/storage'
import { Scene3D } from '../three/Scene3D'
import { Badge, Button, Panel } from './common'

interface StudioScreenProps {
  catalogue: Catalogue | null
  save: SaveData | null
  settings: Settings
  onBack: () => void
  onToast: (message: string) => void
}

type Tab = 'publish' | 'preview' | 'backup' | 'guide'

interface LoadedEpisode {
  episode: Episode
  errors: string[]
  source: string
}

const LOCATION_PRESETS: Array<{ id: LocationPreset; label: string; note: string }> = [
  { id: 'pier', label: 'Kestrel pier', note: 'Rain, dock lights, water' },
  { id: 'hotel-lobby', label: 'Meridian hotel lobby', note: 'Warm brass, checkered floor' },
  { id: 'hotel-office', label: 'Hotel back office', note: 'Cramped, files, desk lamp' },
  { id: 'hotel-room', label: 'Hotel room 214', note: 'Bed, window, wardrobe' },
  { id: 'precinct', label: 'Harbor City precinct', note: 'Bullpen, desks, corkboard' },
  { id: 'interrogation', label: 'Interrogation room', note: 'Mirror, lamp, steel table' },
  { id: 'corridor', label: 'Service corridor', note: 'Flickering light, elevator' },
  { id: 'docks', label: 'Northline docks', note: 'Containers, fog, crane' },
  { id: 'ferry', label: 'Kestrel ferry', note: 'Deck, railing, night water' },
]

function buildAnnouncement(meta: EpisodeMeta): string {
  return [
    `THE LAST WITNESS`,
    ``,
    `Episode ${meta.number}: "${meta.title}" is live.`,
    ``,
    meta.subtitle,
    meta.synopsis,
    ``,
    `Play free in your browser or install the app: [your game link]`,
    ``,
    `No account. No purchases. Your progress stays on your device.`,
  ].join('\n')
}

export function StudioScreen({ catalogue, save, settings, onBack, onToast }: StudioScreenProps) {
  const [tab, setTab] = useState<Tab>('publish')
  const [loaded, setLoaded] = useState<LoadedEpisode | null>(null)
  const [previewPreset, setPreviewPreset] = useState<LocationPreset | null>(null)
  const [loadingPublished, setLoadingPublished] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const summary = loaded ? summariseEpisode(loaded.episode) : null

  const release = useMemo(() => {
    if (!loaded || loaded.errors.length > 0) return null
    const episode = loaded.episode
    const existing = catalogue?.episodes.find((item) => item.id === episode.id)
    const meta: EpisodeMeta = {
      id: episode.id,
      number: episode.number,
      title: episode.title,
      subtitle: episode.subtitle,
      synopsis: episode.synopsis,
      estimatedMinutes: episode.estimatedMinutes,
      contentVersion: episode.version,
      minAppVersion: existing?.minAppVersion ?? APP_VERSION,
      file: existing?.file ?? `episodes/${episode.id}.json`,
      comingSoon: false,
    }
    const others = (catalogue?.episodes ?? []).filter((item) => item.id !== meta.id)
    const numberClash = others.find((item) => item.number === meta.number)
    const episodes = [...others, meta].sort((a, b) => a.number - b.number)
    const updatedCatalogue: Catalogue = {
      schemaVersion: catalogue?.schemaVersion ?? 1,
      appVersion: catalogue?.appVersion ?? APP_VERSION,
      publishedAt: new Date().toISOString(),
      seasonComplete: catalogue?.seasonComplete ?? false,
      episodes,
    }
    return { meta, catalogue: updatedCatalogue, numberClash, announcement: buildAnnouncement(meta) }
  }, [loaded, catalogue])

  const loadFile = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      const errors = validateEpisode(parsed)
      setLoaded({ episode: parsed as Episode, errors, source: file.name })
      if (errors.length === 0) onToast('Episode file is valid.')
      else onToast(`${errors.length} problem${errors.length === 1 ? '' : 's'} found.`)
    } catch {
      setLoaded(null)
      onToast('That file is not valid JSON. Ask the developer for a fresh episode file.')
    }
  }

  const loadPublished = async (meta: EpisodeMeta) => {
    setLoadingPublished(meta.id)
    try {
      const episode = await fetchEpisode(meta)
      setLoaded({ episode, errors: validateEpisode(episode), source: `${meta.id} (published)` })
      onToast(`Loaded Episode ${meta.number}: ${meta.title}.`)
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Could not load that episode.')
    } finally {
      setLoadingPublished(null)
    }
  }

  const copyAnnouncement = async () => {
    if (!release) return
    try {
      await navigator.clipboard.writeText(release.announcement)
      onToast('Announcement copied. Paste it into Facebook.')
    } catch {
      onToast('Copy failed. Use the download button instead.')
    }
  }

  return (
    <main className="screen studio-screen">
      <header className="screen-head">
        <button className="back-btn" onClick={onBack} aria-label="Back">←</button>
        <div>
          <p className="eyebrow">For the owner</p>
          <h1>Creator tools</h1>
        </div>
        <Badge tone="gold">No code</Badge>
      </header>

      <p className="lead">
        Prepare, check and hand off a new episode. Nothing here changes the live game by itself; you review first, then publish the files the
        same way you would upload photos to a folder.
      </p>

      <nav className="studio-tabs" role="tablist">
        {([
          ['publish', 'Validate & publish'],
          ['preview', 'Location previews'],
          ['backup', 'Backups'],
          ['guide', 'Owner guide'],
        ] as Array<[Tab, string]>).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {tab === 'publish' && (
        <div className="studio-stack">
          <Panel eyebrow="Step 1" title="Load an episode file">
            <p className="muted">Choose the episode JSON file the developer sent you, or open a published episode to check it.</p>
            <div className="row-actions">
              <Button onClick={() => fileRef.current?.click()}>Choose episode file</Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void loadFile(file)
                  event.target.value = ''
                }}
              />
            </div>
            {catalogue && catalogue.episodes.length > 0 && (
              <div className="published-loader">
                <span className="eyebrow">Or open a published episode</span>
                <div className="requirement-chips">
                  {[...catalogue.episodes].sort((a, b) => a.number - b.number).map((meta) => (
                    <button key={meta.id} className="requirement" onClick={() => void loadPublished(meta)} disabled={loadingPublished === meta.id}>
                      {loadingPublished === meta.id ? 'Opening…' : `Ep. ${meta.number} · ${meta.title}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          {loaded && (
            <Panel eyebrow="Step 2" title={loaded.errors.length === 0 ? 'File checked' : 'Problems found'}>
              <div className="studio-file-head">
                <Badge tone={loaded.errors.length === 0 ? 'green' : 'red'}>
                  {loaded.errors.length === 0 ? 'READY' : `${loaded.errors.length} PROBLEM${loaded.errors.length === 1 ? '' : 'S'}`}
                </Badge>
                <span className="muted">{loaded.source}</span>
              </div>
              <h3>
                Ep. {loaded.episode.number} · {loaded.episode.title}
              </h3>
              <p className="muted">{loaded.episode.subtitle}</p>
              {summary && (
                <div className="studio-stats">
                  <span><strong>{summary.scenes}</strong> scenes</span>
                  <span><strong>{summary.evidence}</strong> evidence</span>
                  <span><strong>{summary.objectives}</strong> objectives</span>
                  <span><strong>{summary.words}</strong> words</span>
                  <span><strong>{loaded.episode.estimatedMinutes}</strong> min target</span>
                </div>
              )}
              {loaded.errors.length > 0 && (
                <ul className="error-list">
                  {loaded.errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              )}
              {loaded.errors.length === 0 && (
                <p className="muted">The story graph, evidence references and scene structure all check out.</p>
              )}
            </Panel>
          )}

          {release && (
            <Panel eyebrow="Step 3" title="Prepare the release">
              {release.numberClash && (
                <p className="warning-box">Episode number {release.meta.number} is already used by “{release.numberClash.title}”. Choose a different number before publishing.</p>
              )}
              <div className="release-actions">
                <Button
                  variant="ghost"
                  onClick={() => {
                    downloadFile(`catalogue.json`, JSON.stringify(release.catalogue, null, 2))
                    onToast('catalogue.json downloaded. This goes next to the episode file.')
                  }}
                >
                  Download catalogue.json
                </Button>
                <Button variant="ghost" onClick={() => downloadFile(`${release.meta.id}-announcement.txt`, release.announcement, 'text/plain')}>
                  Download Facebook post
                </Button>
                <Button variant="ghost" onClick={() => void copyAnnouncement()}>Copy Facebook post</Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    if (!loaded) return
                    downloadFile(`${release.meta.id}.json`, JSON.stringify(loaded.episode, null, 2))
                    onToast('Episode file downloaded.')
                  }}
                >
                  Download episode file
                </Button>
              </div>

              <div className="announcement-preview">
                <span className="eyebrow">Facebook announcement</span>
                <pre>{release.announcement}</pre>
              </div>

              <div className="publish-checklist">
                <h3>Publishing checklist</h3>
                <ol>
                  <li>Confirm the episode is approved and the file shows <strong>READY</strong>.</li>
                  <li>Download the episode file and the updated <strong>catalogue.json</strong>.</li>
                  <li>Upload both files to the game's hosting folder, keeping the episode file inside the <strong>episodes</strong> folder. The owner guide has the exact clicks.</li>
                  <li>Wait two minutes, open the game, and tap refresh on the Episodes screen.</li>
                  <li>Post the announcement on Facebook with your game link.</li>
                  <li>Download a backup of your save and keep it somewhere safe.</li>
                </ol>
              </div>
            </Panel>
          )}

          <Panel eyebrow="Current status" title="What players can see now">
            {catalogue ? (
              <>
                <p className="muted">Catalogue published {new Date(catalogue.publishedAt).toLocaleString()} · {catalogue.episodes.length} episode{catalogue.episodes.length === 1 ? '' : 's'} listed.</p>
                <ul className="plain-list">
                  {[...catalogue.episodes].sort((a, b) => a.number - b.number).map((meta) => (
                    <li key={meta.id}>
                      <strong>Ep. {meta.number} · {meta.title}</strong> <span className="muted">v{meta.contentVersion} · {meta.estimatedMinutes} min</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="muted">The catalogue is not available right now. Check your connection.</p>
            )}
          </Panel>
        </div>
      )}

      {tab === 'preview' && (
        <div className="studio-stack">
          <Panel eyebrow="Look check" title="Location previews">
            <p className="muted">Open any of the reusable 3D sets to check the atmosphere before an episode ships.</p>
            <div className="preset-grid">
              {LOCATION_PRESETS.map((preset) => (
                <button key={preset.id} className={previewPreset === preset.id ? 'preset-card active' : 'preset-card'} onClick={() => setPreviewPreset(preset.id)}>
                  <strong>{preset.label}</strong>
                  <small>{preset.note}</small>
                </button>
              ))}
            </div>
          </Panel>
          {previewPreset && (
            <Panel
              eyebrow="Live 3D preview"
              title={LOCATION_PRESETS.find((p) => p.id === previewPreset)?.label ?? 'Preview'}
            >
              <div className="location-preview">
                <Scene3D
                  key={previewPreset}
                  className="scene-fill"
                  location={{ preset: previewPreset, time: 'night', weather: previewPreset === 'pier' || previewPreset === 'docks' || previewPreset === 'ferry' ? 'rain' : 'clear' }}
                  mode="explore"
                  cameraMode={settings.camera}
                  reduceMotion={settings.reduceMotion}
                />
              </div>
              <p className="muted">Drag to look around. On desktop, use WASD to walk. This preview is not part of the story.</p>
              <Button variant="ghost" onClick={() => setPreviewPreset(null)}>Close preview</Button>
            </Panel>
          )}
        </div>
      )}

      {tab === 'backup' && (
        <div className="studio-stack">
          <Panel eyebrow="Safety" title="Keep a copy">
            <p className="muted">Saves live on this device. Export after every playthrough you care about, and keep the file somewhere you can find it.</p>
            <div className="row-actions">
              {save ? <Button variant="ghost" onClick={() => { exportSave(save); onToast('Save file downloaded.') }}>Export current profile</Button> : <span className="muted">No active profile.</span>}
              {catalogue && (
                <Button variant="ghost" onClick={() => { downloadFile('catalogue-backup.json', JSON.stringify(catalogue, null, 2)); onToast('Catalogue backup downloaded.') }}>
                  Download catalogue backup
                </Button>
              )}
            </div>
          </Panel>
          <Panel eyebrow="What is stored" title="Where the data lives">
            <ul className="plain-list">
              <li><strong>Profiles and progress:</strong> in this browser's local database on your device.</li>
              <li><strong>Settings:</strong> in this browser on your device.</li>
              <li><strong>Episodes:</strong> downloaded with the app and refreshed from the game website.</li>
            </ul>
            <p className="muted">Clearing browser data for this site will delete local progress. Export a backup first.</p>
          </Panel>
        </div>
      )}

      {tab === 'guide' && (
        <div className="studio-stack">
          <Panel eyebrow="Plain language" title="Your job as owner">
            <ol className="guide-steps">
              <li><strong>Review.</strong> Open Creator tools → Validate &amp; publish and load the new episode file. Read the title, synopsis and statistics. Open Location previews if you want to check the look.</li>
              <li><strong>Check.</strong> Green READY means nothing is broken. Red problems must go back to the developer; do not publish until they are fixed.</li>
              <li><strong>Prepare.</strong> Download the episode file, the updated catalogue.json and the Facebook post.</li>
              <li><strong>Publish.</strong> Upload the episode file and catalogue.json to your game's folder on GitHub. Exact steps are in the deployment guide. There is no payment and no plan upgrade.</li>
              <li><strong>Announce.</strong> Post the prepared text on your Facebook page with the game link.</li>
              <li><strong>Back up.</strong> Export your save from the Backups tab and keep it safe.</li>
            </ol>
          </Panel>
          <Panel eyebrow="Important" title="Rules that keep players safe">
            <ul className="plain-list">
              <li>Never delete an old episode file; players' saves refer to it.</li>
              <li>Never edit catalogue.json by hand. Let Creator tools generate it.</li>
              <li>Always upload the episode file before the new catalogue.</li>
              <li>Your app never needs reinstalling for a new episode.</li>
              <li>If something goes wrong, the previous files still work until you replace them.</li>
            </ul>
          </Panel>
        </div>
      )}
    </main>
  )
}
