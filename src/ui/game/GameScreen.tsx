import { useEffect, useReducer, useRef, useState } from 'react'
import type { Effect, Episode, EpisodeMeta, SaveData, Settings } from '../../game/types'
import { advanceScene, applyEffects, createRun, missingObjectives, objectiveTitle, type RunState } from '../../game/run'
import { audio } from '../../game/audio'
import { Button, Meter, Sheet } from '../common'
import { SettingsPanel } from '../MenuScreens'
import { CinematicView } from './CinematicView'
import { ExploreView } from './ExploreView'
import { DialogueView } from './DialogueView'
import { DeductionView } from './DeductionView'

interface GameScreenProps {
  meta: EpisodeMeta
  episode: Episode
  save: SaveData | null
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onCheckpoint: (run: RunState) => void
  onFail: (run: RunState, reason: string) => void
  onComplete: (run: RunState) => void
  onExit: (run: RunState | null) => void
  onRestart: () => void
}

interface GameState {
  run: RunState
  phase: 'playing' | 'failed' | 'complete'
  failureReason?: string
}

type GameAction =
  | { type: 'effects'; effects: Effect[] }
  | { type: 'sceneDone'; effects?: Effect[] }
  | { type: 'fail'; reason: string }
  | { type: 'deduction'; solved: boolean }
  | { type: 'reset'; run: RunState }

function makeReducer(episode: Episode) {
  return function reducer(state: GameState, action: GameAction): GameState {
    switch (action.type) {
      case 'effects': {
        const run = applyEffects(state.run, action.effects)
        if (run.failed) return { run, phase: 'failed', failureReason: run.failed }
        return { ...state, run }
      }
      case 'sceneDone': {
        const run = applyEffects(state.run, action.effects)
        if (run.failed) return { run, phase: 'failed', failureReason: run.failed }
        if (run.sceneIndex + 1 >= episode.scenes.length) {
          const missing = missingObjectives(episode, run)
          if (missing.length > 0) {
            return {
              run,
              phase: 'failed',
              failureReason: `The case slipped away. You never resolved: ${missing
                .map((id) => objectiveTitle(episode, id))
                .join(', ')}.`,
            }
          }
          return { run, phase: 'complete' }
        }
        return { run: advanceScene(run), phase: 'playing' }
      }
      case 'fail':
        return { ...state, phase: 'failed', failureReason: action.reason }
      case 'deduction':
        return {
          ...state,
          run: {
            ...state.run,
            counters: {
              deductionsSolved: state.run.counters.deductionsSolved + (action.solved ? 1 : 0),
              deductionsFailed: state.run.counters.deductionsFailed + (action.solved ? 0 : 1),
            },
          },
        }
      case 'reset':
        return { run: action.run, phase: 'playing' }
    }
  }
}

type CaseTab = 'evidence' | 'board' | 'suspects' | 'objectives'

export function GameScreen({
  meta,
  episode,
  save,
  settings,
  onSettingsChange,
  onCheckpoint,
  onFail,
  onComplete,
  onExit,
  onRestart,
}: GameScreenProps) {
  const [state, dispatch] = useReducer(makeReducer(episode), undefined, () => ({
    run: createRun(episode, save?.currentRun),
    phase: 'playing' as const,
  }))
  const [caseTab, setCaseTab] = useState<CaseTab | null>(null)
  const [paused, setPaused] = useState(false)
  const [confirmRestart, setConfirmRestart] = useState(false)
  const callbacks = useRef({ onFail, onComplete })
  callbacks.current = { onFail, onComplete }
  const reported = useRef(false)
  const checkpointed = useRef<number | null>(null)

  /* Checkpoint at the start of every scene. */
  useEffect(() => {
    if (state.phase !== 'playing') return
    if (checkpointed.current === state.run.sceneIndex) return
    checkpointed.current = state.run.sceneIndex
    onCheckpoint(state.run)
  }, [state.phase, state.run, onCheckpoint])

  /* Hand failure or completion to the app exactly once. */
  useEffect(() => {
    if (reported.current) return
    if (state.phase === 'failed') {
      reported.current = true
      callbacks.current.onFail(state.run, state.failureReason ?? 'The investigation failed.')
    } else if (state.phase === 'complete') {
      reported.current = true
      callbacks.current.onComplete(state.run)
    }
  }, [state.phase, state.run])

  /* Ambience follows the scene. */
  const scene = episode.scenes[Math.min(state.run.sceneIndex, episode.scenes.length - 1)]
  const scenePreset =
    scene.type === 'dialogue'
      ? scene.background ?? (scene.locationKey ? episode.locations[scene.locationKey]?.preset : undefined)
      : 'locationKey' in scene
        ? episode.locations[scene.locationKey]?.preset
        : undefined
  useEffect(() => {
    if (!scenePreset) {
      audio.setAmbience('room')
      return
    }
    const mood =
      scenePreset === 'pier' || scenePreset === 'docks' || scenePreset === 'ferry'
        ? 'rain'
        : scenePreset === 'interrogation'
          ? 'tension'
          : 'room'
    audio.setAmbience(mood)
  }, [scenePreset])

  const applyFx = (effects?: Effect[]) => {
    if (effects && effects.length > 0) dispatch({ type: 'effects', effects })
  }
  const finishScene = (effects?: Effect[]) => dispatch({ type: 'sceneDone', effects })

  const requiredObjectives = episode.passRequires?.objectives ?? episode.objectives.filter((o) => o.required).map((o) => o.id)
  const objectivesDone = requiredObjectives.filter((id) => state.run.objectives[id]).length

  if (state.phase !== 'playing') {
    return <div className="game-blank" aria-hidden="true" />
  }

  return (
    <div className={`game-root ${paused || caseTab ? 'game-paused' : ''} ${settings.leftHanded ? 'left-handed' : ''}`}>
      <header className="hud">
        <div className="hud-case">
          <span>EP {String(meta.number).padStart(2, '0')}</span>
          <strong>{meta.title}</strong>
        </div>
        <div className="hud-actions">
          <button onClick={() => setCaseTab('objectives')} aria-label="Case file">
            <span className="hud-icon">▤</span>
            <em>
              {objectivesDone}/{requiredObjectives.length || 0}
            </em>
          </button>
          <button onClick={() => setCaseTab('evidence')} aria-label="Evidence">
            <span className="hud-icon">◆</span>
            <em>{state.run.evidence.length}</em>
          </button>
          <button onClick={() => setPaused(true)} aria-label="Pause">
            <span className="hud-icon">❚❚</span>
          </button>
        </div>
      </header>

      <div className="game-stage" data-scene-id={scene.id} data-scene-index={state.run.sceneIndex}>
        {scene.type === 'cinematic' && (
          <CinematicView
            key={scene.id}
            scene={scene}
            episode={episode}
            settings={settings}
            paused={Boolean(caseTab) || paused}
            onEffects={applyFx}
            onDone={finishScene}
          />
        )}
        {scene.type === 'explore' && (
          <ExploreView
            key={scene.id}
            scene={scene}
            episode={episode}
            run={state.run}
            settings={settings}
            paused={Boolean(caseTab) || paused}
            onEffects={applyFx}
            onDone={finishScene}
          />
        )}
        {scene.type === 'dialogue' && (
          <DialogueView
            key={scene.id}
            scene={scene}
            episode={episode}
            run={state.run}
            settings={settings}
            onEffects={applyFx}
            onDone={finishScene}
            onFail={(reason) => dispatch({ type: 'fail', reason })}
          />
        )}
        {scene.type === 'deduction' && (
          <DeductionView
            key={scene.id}
            scene={scene}
            episode={episode}
            run={state.run}
            onEffects={applyFx}
            onDone={finishScene}
            onFail={(reason) => dispatch({ type: 'fail', reason })}
            onDeductionResult={(solved) => dispatch({ type: 'deduction', solved })}
          />
        )}
      </div>

      {caseTab && (
        <CaseFileOverlay
          episode={episode}
          run={state.run}
          tab={caseTab}
          onTab={setCaseTab}
          onClose={() => setCaseTab(null)}
        />
      )}

      {paused && (
        <Sheet title="Paused" subtitle={`Episode ${meta.number}: ${meta.title}`} onClose={() => setPaused(false)} size="wide">
          <div className="row-actions pause-actions">
            <Button onClick={() => setPaused(false)}>Resume</Button>
            <Button variant="ghost" onClick={() => setCaseTab('evidence')}>Case file</Button>
            <Button variant="ghost" onClick={() => setConfirmRestart(true)}>Restart episode</Button>
            <Button variant="ghost" onClick={() => onExit(state.run)}>Save &amp; exit</Button>
          </div>

          {confirmRestart ? (
            <div className="confirm-box">
              <p><strong>Restart this episode from the beginning?</strong> The current attempt will be discarded.</p>
              <div className="row-actions">
                <Button variant="ghost" onClick={() => setConfirmRestart(false)}>Keep playing</Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    onRestart()
                    setConfirmRestart(false)
                    setPaused(false)
                    checkpointed.current = null
                    dispatch({ type: 'reset', run: createRun(episode) })
                  }}
                >
                  Restart
                </Button>
              </div>
            </div>
          ) : null}

          <div className="pause-settings">
            <h3>Settings</h3>
            <SettingsPanel settings={settings} onChange={onSettingsChange} />
          </div>
        </Sheet>
      )}
    </div>
  )
}

/* ------------------------------ Case file ------------------------------- */

function CaseFileOverlay({
  episode,
  run,
  tab,
  onTab,
  onClose,
}: {
  episode: Episode
  run: RunState
  tab: CaseTab
  onTab: (tab: CaseTab) => void
  onClose: () => void
}) {
  const evidence = run.evidence.map((id) => episode.evidence[id]).filter(Boolean)
  const tabs: Array<{ id: CaseTab; label: string; count?: number }> = [
    { id: 'evidence', label: 'Evidence', count: evidence.length },
    { id: 'board', label: 'Board' },
    { id: 'suspects', label: 'People', count: run.suspects.length },
    { id: 'objectives', label: 'Objectives' },
  ]

  return (
    <Sheet title="Case file" subtitle={episode.title} onClose={onClose} size="tall">
      <div className="case-tabs" role="tablist">
        {tabs.map((item) => (
          <button key={item.id} role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'active' : ''} onClick={() => onTab(item.id)}>
            {item.label}
            {typeof item.count === 'number' && <em>{item.count}</em>}
          </button>
        ))}
      </div>

      {tab === 'evidence' && (
        <div className="case-content">
          {evidence.length === 0 && <p className="muted">Nothing logged yet. Search the locations and listen carefully.</p>}
          {evidence.map((item) => (
            <article key={item.id} className="evidence-card">
              <header>
                <span className={`evidence-kind ${item.category}`}>{item.category}</span>
                <h3>{item.name}</h3>
              </header>
              <p className="evidence-summary">{item.summary}</p>
              <p>{item.detail}</p>
              {item.source && <p className="evidence-source">Source: {item.source}</p>}
            </article>
          ))}
        </div>
      )}

      {tab === 'board' && (
        <div className="case-content board-content">
          <h3 className="board-heading">Evidence</h3>
          <div className="board-grid">
            {evidence.map((item) => (
              <article key={item.id} className="board-card evidence">
                <span className={`evidence-kind ${item.category}`}>{item.category}</span>
                <strong>{item.name}</strong>
                <p>{item.summary}</p>
              </article>
            ))}
            {evidence.length === 0 && <p className="muted">The board is empty.</p>}
          </div>
          <h3 className="board-heading">People of interest</h3>
          <div className="board-grid">
            {Object.values(episode.suspects).map((suspect) => {
              const known = run.suspects.includes(suspect.id)
              return (
                <article key={suspect.id} className={`board-card suspect ${known ? '' : 'unknown'}`}>
                  <strong>{known ? suspect.name : 'Unidentified'}</strong>
                  <p>{known ? suspect.role : 'Not yet interviewed.'}</p>
                </article>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'suspects' && (
        <div className="case-content">
          {Object.values(episode.suspects).map((suspect) => {
            const known = run.suspects.includes(suspect.id)
            const notes = suspect.notes.filter((note) => {
              if (note.requiresEvidence && !note.requiresEvidence.every((id) => run.evidence.includes(id))) return false
              if (note.requiresFlag && !run.flags[note.requiresFlag]) return false
              return true
            })
            return (
              <article key={suspect.id} className={`suspect-card ${known ? '' : 'unknown'}`}>
                <header>
                  <div className="avatar">{known ? suspect.name.slice(0, 1) : '?'}</div>
                  <div>
                    <h3>{known ? suspect.name : 'Unidentified person'}</h3>
                    <p className="muted">{known ? suspect.role : 'Not yet interviewed.'}</p>
                  </div>
                </header>
                {known && (
                  <>
                    <p>{suspect.summary}</p>
                    <p className="muted"><strong>Claims:</strong> {suspect.alibi}</p>
                    {notes.length > 0 && (
                      <ul className="note-list">
                        {notes.map((note, index) => (
                          <li key={index}>{note.text}</li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </article>
            )
          })}
        </div>
      )}

      {tab === 'objectives' && (
        <div className="case-content">
          <ul className="objective-list">
            {episode.objectives.map((objective) => {
              const done = Boolean(run.objectives[objective.id])
              const required = requiredObjective(episode, objective.id)
              return (
                <li key={objective.id} className={done ? 'done' : ''}>
                  <span className="objective-mark">{done ? '✓' : required ? '◆' : '·'}</span>
                  <div>
                    <strong>{objective.title}</strong>
                    {objective.hint && <p className="muted">{objective.hint}</p>}
                    {!done && required && <p className="objective-required">Required to close the episode</p>}
                  </div>
                </li>
              )
            })}
          </ul>
          <Meter
            label="Required objectives"
            value={episode.objectives.filter((o) => requiredObjective(episode, o.id) && run.objectives[o.id]).length}
            max={episode.objectives.filter((o) => requiredObjective(episode, o.id)).length || 1}
          />
        </div>
      )}
    </Sheet>
  )
}

function requiredObjective(episode: Episode, id: string): boolean {
  const pass = episode.passRequires?.objectives
  if (pass) return pass.includes(id)
  return Boolean(episode.objectives.find((o) => o.id === id)?.required)
}
