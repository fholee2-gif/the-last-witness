import { useEffect, useMemo, useState } from 'react'
import type { Effect, Episode, ExploreScene, HotspotDef, Settings } from '../../game/types'
import type { RunState } from '../../game/run'
import { Scene3D, type HotspotMarker } from '../../three/Scene3D'
import { audio } from '../../game/audio'
import { Button, Sheet } from '../common'
import { speakerName } from './helpers'

interface ExploreViewProps {
  scene: ExploreScene
  episode: Episode
  run: RunState
  settings: Settings
  paused: boolean
  onEffects: (effects?: Effect[]) => void
  onDone: (effects?: Effect[]) => void
}

const seenFlag = (sceneId: string, hotspotId: string) => `seen:${sceneId}:${hotspotId}`

export function ExploreView({ scene, episode, run, settings, paused, onEffects, onDone }: ExploreViewProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [exitOpen, setExitOpen] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)
  const location = episode.locations[scene.locationKey]

  useEffect(() => {
    if (!flash) return
    const timer = window.setTimeout(() => setFlash(null), 2600)
    return () => window.clearTimeout(timer)
  }, [flash])

  const isUsed = (hotspot: HotspotDef) =>
    Boolean(run.flags[seenFlag(scene.id, hotspot.id)]) || Boolean(hotspot.evidenceId && run.evidence.includes(hotspot.evidenceId))

  const unused = scene.hotspots.filter((hotspot) => !isUsed(hotspot))
  const active = scene.hotspots.find((hotspot) => hotspot.id === activeId) ?? null
  const missingEvidence = (scene.requireEvidence ?? []).filter((id) => !run.evidence.includes(id))
  const canLeave = missingEvidence.length === 0

  const markers: HotspotMarker[] = useMemo(
    () =>
      unused.map((hotspot) => ({
        id: hotspot.id,
        label: hotspot.label,
        position: hotspot.position,
      })),
    [unused],
  )

  const openHotspot = (id: string) => {
    audio.sfx('page')
    setActiveId(id)
  }

  const closeHotspot = () => {
    if (!active) return
    if (!isUsed(active)) {
      const effects: Effect[] = [...(active.effects ?? [])]
      if (active.evidenceId) effects.push({ type: 'evidence', id: active.evidenceId })
      effects.push({ type: 'flag', flag: seenFlag(scene.id, active.id), value: true })
      onEffects(effects)
      if (active.evidenceId && episode.evidence[active.evidenceId]) {
        setFlash(`Evidence logged: ${episode.evidence[active.evidenceId].name}`)
        audio.sfx('evidence')
      }
    }
    setActiveId(null)
  }

  const leave = () => {
    setExitOpen(false)
    onDone(scene.effects)
  }

  return (
    <section className="explore-view" aria-label={scene.title}>
      {location ? (
        <Scene3D
          className="scene-fill"
          location={location}
          mode="explore"
          hotspots={markers}
          onHotspot={openHotspot}
          cameraMode={settings.camera}
          reduceMotion={settings.reduceMotion}
          paused={paused}
        />
      ) : (
        <div className="scene-fill cinematic-fallback" />
      )}

      <div className="explore-top">
        <div className="explore-brief">
          <p className="eyebrow">Investigation</p>
          <h2>{scene.title}</h2>
          {scene.briefing && <p>{scene.briefing}</p>}
          {location?.caption && <p className="muted">{location.caption}</p>}
        </div>
        <Button variant={canLeave ? 'primary' : 'ghost'} onClick={() => setExitOpen(true)}>
          {canLeave ? 'Leave' : 'Search'}
        </Button>
      </div>

      <div className="explore-bottom">
        <div className="hotspot-chips" role="list" aria-label="Points of interest">
          {scene.hotspots.map((hotspot) => {
            const used = isUsed(hotspot)
            return (
              <button
                key={hotspot.id}
                role="listitem"
                className={`hotspot-chip ${used ? 'used' : ''}`}
                onClick={() => openHotspot(hotspot.id)}
              >
                <span className="chip-dot" />
                {hotspot.label}
                {used && <span className="chip-check">✓</span>}
              </button>
            )
          })}
        </div>
        <p className="control-hint">
          <span className="desktop-hint">Drag to look · WASD or arrows to walk</span>
          <span className="touch-hint">Drag to look · use the stick to walk</span>
        </p>
      </div>

      {flash && <div className="in-scene-toast" role="status">{flash}</div>}

      {active && (
        <Sheet
          title={active.label}
          subtitle="Point of interest"
          onClose={closeHotspot}
          footer={<Button full onClick={closeHotspot}>Continue</Button>}
        >
          <div className="hotspot-lines">
            {active.lines.map((line, index) => {
              const name = speakerName(episode, line.speaker)
              return (
                <p key={index}>
                  {name && <strong>{name}: </strong>}
                  {line.text}
                </p>
              )
            })}
          </div>
          {active.evidenceId && episode.evidence[active.evidenceId] && (
            <div className="evidence-gained">
              <span className="evidence-kind">{episode.evidence[active.evidenceId].category}</span>
              <strong>{episode.evidence[active.evidenceId].name}</strong>
              <p>{episode.evidence[active.evidenceId].summary}</p>
            </div>
          )}
        </Sheet>
      )}

      {exitOpen && (
        <Sheet
          title={canLeave ? 'Leave this location?' : 'Not yet'}
          subtitle={canLeave ? 'You can return to the case file at any time.' : 'There is still something here you have not examined.'}
          onClose={() => setExitOpen(false)}
          footer={
            canLeave ? (
              <Button full onClick={leave}>{scene.exitLabel ?? 'Leave location'}</Button>
            ) : (
              <Button full variant="ghost" onClick={() => setExitOpen(false)}>Keep searching</Button>
            )
          }
        >
          {scene.exitLines && canLeave && (
            <div className="hotspot-lines">
              {scene.exitLines.map((line, index) => (
                <p key={index}>{line.text}</p>
              ))}
            </div>
          )}
          {!canLeave && (
            <div className="missing-evidence">
              <p className="muted">Still missing:</p>
              <ul>
                {missingEvidence.map((id) => (
                  <li key={id}>{episode.evidence[id]?.name ?? id}</li>
                ))}
              </ul>
            </div>
          )}
        </Sheet>
      )}
    </section>
  )
}
