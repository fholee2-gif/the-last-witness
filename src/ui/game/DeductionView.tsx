import { useState } from 'react'
import type { DeductionScene, Effect, Episode } from '../../game/types'
import type { RunState } from '../../game/run'
import { Badge, Button } from '../common'

interface DeductionViewProps {
  scene: DeductionScene
  episode: Episode
  run: RunState
  onEffects: (effects?: Effect[]) => void
  onDone: (effects?: Effect[]) => void
  onFail: (reason: string) => void
  onDeductionResult: (solved: boolean) => void
}

export function DeductionView({ scene, episode, run, onEffects, onDone, onFail, onDeductionResult }: DeductionViewProps) {
  const [selected, setSelected] = useState<string[]>([])
  const [attemptsLeft, setAttemptsLeft] = useState<number>(scene.attempts ?? Number.POSITIVE_INFINITY)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [solved, setSolved] = useState(false)

  const missingEvidence = (scene.requiredEvidence ?? []).filter((id) => !run.evidence.includes(id))
  const ready = missingEvidence.length === 0

  const toggle = (id: string) => {
    if (solved) return
    setSelected((previous) => {
      if (scene.multiple) return previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]
      return [id]
    })
  }

  const submit = () => {
    if (!ready || selected.length === 0 || solved) return
    const correct = selected.length === scene.correct.length && selected.every((id) => scene.correct.includes(id))
    if (correct) {
      setSolved(true)
      setFeedback(null)
      onDeductionResult(true)
      onEffects(scene.effects)
      return
    }
    const left = attemptsLeft - 1
    setAttemptsLeft(left)
    onDeductionResult(false)
    if (left <= 0) {
      onFail('Too many wrong conclusions. The case collapsed before you could prove it.')
    } else {
      setFeedback(scene.attemptFeedback ?? 'That does not fit the evidence.')
    }
  }

  return (
    <section className="deduction-view" aria-label={scene.title}>
      <div className="deduction-sheet">
        <header>
          <p className="eyebrow">Deduction</p>
          <h2>{scene.title}</h2>
          <p className="deduction-prompt">{scene.prompt}</p>
        </header>

        {scene.requiredEvidence && scene.requiredEvidence.length > 0 && (
          <div className="deduction-requirements">
            <span className="eyebrow">On the table</span>
            <div className="requirement-chips">
              {scene.requiredEvidence.map((id) => {
                const has = run.evidence.includes(id)
                return (
                  <span key={id} className={`requirement ${has ? 'has' : 'missing'}`}>
                    {has ? '✓' : '○'} {episode.evidence[id]?.name ?? id}
                  </span>
                )
              })}
            </div>
            {!ready && <p className="muted">You still need the missing evidence above. Search the scene before drawing a conclusion.</p>}
          </div>
        )}

        <div className="deduction-options" role="group" aria-label="Possible conclusions">
          {scene.options.map((option) => {
            const active = selected.includes(option.id)
            return (
              <button key={option.id} className={`deduction-option ${active ? 'selected' : ''}`} onClick={() => toggle(option.id)} disabled={solved}>
                <span className="option-marker">{active ? '◆' : '◇'}</span>
                <span>
                  <strong>{option.label}</strong>
                  {option.detail && <small>{option.detail}</small>}
                </span>
              </button>
            )
          })}
        </div>

        {feedback && !solved && <p className="deduction-feedback">{feedback}{Number.isFinite(attemptsLeft) && ` ${attemptsLeft} attempt${attemptsLeft === 1 ? '' : 's'} left.`}</p>}

        {!solved ? (
          <Button full onClick={submit} disabled={!ready || selected.length === 0}>
            Submit conclusion
          </Button>
        ) : (
          <div className="deduction-solved">
            <Badge tone="green">Conclusion confirmed</Badge>
            <p>{scene.explanation}</p>
            {scene.successLines && (
              <div className="hotspot-lines">
                {scene.successLines.map((line, index) => (
                  <p key={index}>{line.text}</p>
                ))}
              </div>
            )}
            <Button full onClick={() => onDone()}>Continue</Button>
          </div>
        )}
      </div>
    </section>
  )
}
