import type { EpisodeMeta } from '../../game/types'
import type { CompletionSummary } from '../../game/progress'
import { ACHIEVEMENT_MAP } from '../../game/constants'
import { Button, formatDuration } from '../common'

export function FailureScreen({ meta, reason, onRetry, onMenu }: { meta: EpisodeMeta; reason: string; onRetry: () => void; onMenu: () => void }) {
  return (
    <main className="screen end-screen failure-screen">
      <div className="end-stamp">CASE UNRESOLVED</div>
      <p className="eyebrow">Episode {meta.number}</p>
      <h1>{meta.title}</h1>
      <p className="end-reason">{reason}</p>
      <p className="muted">
        This attempt is over. Your completed episodes and evidence from earlier cases are untouched. The episode must be replayed from the
        beginning.
      </p>
      <div className="end-actions">
        <Button onClick={onRetry}>Restart episode</Button>
        <Button variant="ghost" onClick={onMenu}>Main menu</Button>
      </div>
    </main>
  )
}

export function SuccessScreen({
  meta,
  summary,
  onNext,
  onEpisodes,
  onMenu,
}: {
  meta: EpisodeMeta
  summary: CompletionSummary
  onNext: () => void
  onEpisodes: () => void
  onMenu: () => void
}) {
  return (
    <main className="screen end-screen success-screen">
      <div className="end-stamp success">CASE FILE CLOSED</div>
      <p className="eyebrow">Episode {meta.number}</p>
      <h1>{meta.title}</h1>
      <p className="lead">The file is signed. What you decided in this episode is now part of the season.</p>

      <div className="stat-grid end-stats">
        <div>
          <strong>{summary.evidenceFound}/{summary.evidenceTotal}</strong>
          <span>Evidence found</span>
        </div>
        <div>
          <strong>{formatDuration(summary.timeMs)}</strong>
          <span>Case time</span>
        </div>
        <div>
          <strong>{summary.newAchievements.length}</strong>
          <span>New achievements</span>
        </div>
      </div>

      {summary.newAchievements.length > 0 && (
        <div className="new-achievements">
          <p className="eyebrow">Earned</p>
          <ul>
            {summary.newAchievements.map((id) => (
              <li key={id}>
                <span>◆</span> {ACHIEVEMENT_MAP[id]?.name ?? id}
                {ACHIEVEMENT_MAP[id]?.description && <small>{ACHIEVEMENT_MAP[id].description}</small>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.unlockedEpisode && (
        <div className="unlock-card">
          <p className="eyebrow">Now unlocked</p>
          <h2>{summary.unlockedEpisode.title}</h2>
          <p className="muted">The next episode is waiting inside this same app.</p>
        </div>
      )}

      {summary.completedAll && <p className="season-complete">Every published episode is closed. The season is complete.</p>}

      <div className="end-actions">
        {summary.unlockedEpisode && <Button onClick={onNext}>Next episode</Button>}
        <Button variant="ghost" onClick={onEpisodes}>Episode list</Button>
        <Button variant="ghost" onClick={onMenu}>Main menu</Button>
      </div>
    </main>
  )
}
