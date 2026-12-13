import { useEffect, useRef, useState } from 'react'
import type { DialogueChoice, DialogueNode, DialogueScene, Effect, Episode, Settings } from '../../game/types'
import type { RunState } from '../../game/run'
import { audio } from '../../game/audio'
import { Meter, Sheet, useTypewriter } from '../common'
import { backgroundClass, speakerCharacter, speakerName } from './helpers'

interface DialogueViewProps {
  scene: DialogueScene
  episode: Episode
  run: RunState
  settings: Settings
  onEffects: (effects?: Effect[]) => void
  onDone: (effects?: Effect[]) => void
  onFail: (reason: string) => void
}

export function DialogueView({ scene, episode, run, settings, onEffects, onDone, onFail }: DialogueViewProps) {
  const [nodeId, setNodeId] = useState(scene.start)
  const [credibility, setCredibility] = useState(scene.credibility?.start ?? 0)
  const [picker, setPicker] = useState<DialogueChoice | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const applied = useRef<Set<string>>(new Set())
  const node: DialogueNode = scene.nodes[nodeId] ?? scene.nodes[scene.start]
  const { shown, done, skip } = useTypewriter(node.text, settings.textSpeed)
  const name = speakerName(episode, node.speaker)
  const character = speakerCharacter(episode, node.speaker)
  const preset = scene.background ?? (scene.locationKey ? episode.locations[scene.locationKey]?.preset : undefined)

  useEffect(() => {
    const currentNode = scene.nodes[nodeId]
    if (currentNode && !applied.current.has(currentNode.id)) {
      applied.current.add(currentNode.id)
      if (currentNode.effects) onEffects(currentNode.effects)
    }
    if (settings.voice) audio.speak(node.text, character?.voice)
    return () => audio.stopSpeaking()
    // Effects are applied once per node; revisiting a node through a loop must not double-count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId])

  const goTo = (id: string) => {
    setFeedback(null)
    setNodeId(id)
  }

  const advance = () => {
    if (!done) {
      skip()
      return
    }
    if (node.choices && node.choices.length > 0) return
    if (node.next) goTo(node.next)
    else if (node.end) onDone()
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (picker) return
      if ((event.key === 'Enter' || event.key === ' ') && !node.choices) {
        event.preventDefault()
        advance()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const choose = (choice: DialogueChoice) => {
    const missing = choice.requiresEvidence?.filter((id) => !run.evidence.includes(id)) ?? []
    if (missing.length > 0) return
    if (choice.correctEvidence && choice.correctEvidence.length > 0) {
      setPicker(choice)
      return
    }
    if (choice.effects) onEffects(choice.effects)
    goTo(choice.next)
  }

  const presentEvidence = (evidenceId: string) => {
    if (!picker) return
    const isCorrect = picker.correctEvidence?.includes(evidenceId) ?? false
    if (isCorrect) {
      if (picker.effects) onEffects(picker.effects)
      setPicker(null)
      goTo(picker.next)
      return
    }
    const penalty = picker.wrongPenalty ?? 1
    const nextValue = Math.max(0, credibility - penalty)
    setCredibility(nextValue)
    setPicker(null)
    setFeedback('That evidence does not fit. The room turns colder.')
    if (scene.credibility && nextValue <= scene.credibility.failAt) {
      onFail(scene.credibility.failReason)
    } else if (picker.onWrong) {
      setNodeId(picker.onWrong)
    }
  }

  const choices = node.choices ?? []

  return (
    <section className={`dialogue-view ${backgroundClass(preset)}`} aria-label={scene.title}>
      <div className="dialogue-backdrop" aria-hidden="true" />
      <div className="dialogue-stage">
        <div className="scene-chip">{scene.title}</div>
        <div className="speaker-orbit" aria-hidden="true">
          <span className="speaker-initial">{name ? name.slice(0, 1) : '§'}</span>
          {character && <span className="speaker-role">{character.role}</span>}
        </div>
      </div>

      <div className="dialogue-panel" data-node-id={node.id}>
        <div className="dialogue-topline">
          <span className={`speaker-name ${name ? '' : 'narration'}`}>{name ?? 'Narration'}</span>
          {scene.credibility && (
            <Meter
              label="Composure"
              value={credibility}
              max={scene.credibility.start}
              tone={credibility <= scene.credibility.start * 0.4 ? 'red' : 'gold'}
            />
          )}
        </div>

        <p className="dialogue-text" onClick={advance}>
          {shown}
          {!done && <span className="caret" aria-hidden="true" />}
        </p>

        {feedback && <p className="dialogue-feedback">{feedback}</p>}

        {choices.length > 0 ? (
          <div className="dialogue-choices">
            {choices.map((choice, index) => {
              const missing = choice.requiresEvidence?.filter((id) => !run.evidence.includes(id)) ?? []
              const locked = missing.length > 0
              return (
                <button
                  key={`${choice.next}-${index}`}
                  className={`choice ${choice.tone ?? 'neutral'}`}
                  disabled={locked}
                  onClick={() => choose(choice)}
                >
                  <span>{choice.text}</span>
                  {locked && <small>{choice.lockedHint ?? `Requires: ${missing.map((id) => episode.evidence[id]?.name ?? id).join(', ')}`}</small>}
                  {!locked && choice.correctEvidence && choice.correctEvidence.length > 0 && <small className="present-hint">Present evidence</small>}
                </button>
              )
            })}
          </div>
        ) : (
          <button type="button" className="dialogue-next" onClick={advance}>
            {!done ? 'Reveal' : node.next ? 'Continue' : 'Close'}
            <span aria-hidden="true">›</span>
          </button>
        )}
      </div>

      {picker && (
        <Sheet
          title={picker.evidencePrompt ?? 'Present evidence'}
          subtitle="Choose what backs up your words. The wrong item will cost you."
          onClose={() => setPicker(null)}
          size="tall"
        >
          <div className="evidence-picker">
            {run.evidence.length === 0 && <p className="muted">You have nothing logged yet.</p>}
            {run.evidence.map((id) => {
              const item = episode.evidence[id]
              if (!item) return null
              return (
                <button key={id} className="evidence-option" onClick={() => presentEvidence(id)}>
                  <span className={`evidence-kind ${item.category}`}>{item.category}</span>
                  <strong>{item.name}</strong>
                  <p>{item.summary}</p>
                </button>
              )
            })}
          </div>
          <button className="text-link centered" onClick={() => setPicker(null)}>Step back</button>
        </Sheet>
      )}
    </section>
  )
}
