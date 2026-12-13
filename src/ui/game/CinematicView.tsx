import { useEffect, useState } from 'react'
import type { CinematicScene, Effect, Episode, Settings } from '../../game/types'
import { Scene3D } from '../../three/Scene3D'
import { useTypewriter } from '../common'
import { audio } from '../../game/audio'
import { speakerCharacter, speakerName } from './helpers'

interface CinematicViewProps {
  scene: CinematicScene
  episode: Episode
  settings: Settings
  paused: boolean
  onEffects: (effects?: Effect[]) => void
  onDone: (effects?: Effect[]) => void
}

export function CinematicView({ scene, episode, settings, paused, onDone }: CinematicViewProps) {
  const [index, setIndex] = useState(0)
  const line = scene.lines[Math.min(index, scene.lines.length - 1)]
  const { shown, done, skip } = useTypewriter(line.text, settings.textSpeed)
  const name = speakerName(episode, line.speaker)
  const location = episode.locations[scene.locationKey]
  const isLast = index >= scene.lines.length - 1

  useEffect(() => {
    if (!settings.voice) return
    const character = speakerCharacter(episode, line.speaker)
    audio.speak(line.text, character?.voice)
    return () => audio.stopSpeaking()
  }, [index, line.text, line.speaker, settings.voice, episode])

  const advance = () => {
    if (!done) {
      skip()
      return
    }
    if (!isLast) setIndex((value) => value + 1)
    else onDone(scene.effects)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (paused) return
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        advance()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <section className="cinematic-view" aria-label={scene.title ?? 'Cinematic scene'}>
      {location ? (
        <Scene3D
          className="scene-fill"
          location={location}
          mode="cinematic"
          shot={scene.shot}
          cameraMode={settings.camera}
          reduceMotion={settings.reduceMotion}
          paused={paused}
        />
      ) : (
        <div className="scene-fill cinematic-fallback" />
      )}
      <div className="cinematic-shade" aria-hidden="true" />
      <div className="letterbox top" aria-hidden="true" />
      <div className="letterbox bottom" aria-hidden="true" />

      {scene.title && <div className="scene-chip">{scene.title}</div>}

      <button type="button" className="cinematic-subtitle" onClick={advance} aria-label="Advance story">
        {name && <span className="speaker">{name}</span>}
        <p className={name ? '' : 'narration'}>
          {shown}
          {!done && <span className="caret" aria-hidden="true" />}
        </p>
        <span className="advance-hint">{done ? (isLast ? 'Continue' : 'Next') : 'Tap to reveal'}</span>
      </button>
    </section>
  )
}
