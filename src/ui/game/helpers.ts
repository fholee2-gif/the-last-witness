import type { CharacterDef, Episode, LocationPreset } from '../../game/types'

export const PLAYER_NAME = 'Kade'

export function speakerName(episode: Episode, speaker?: string): string | null {
  if (!speaker || speaker === 'narrator') return null
  if (speaker === 'player') return PLAYER_NAME
  return episode.characters[speaker]?.name ?? speaker
}

export function speakerCharacter(episode: Episode, speaker?: string): CharacterDef | undefined {
  if (!speaker || speaker === 'player' || speaker === 'narrator') return undefined
  return episode.characters[speaker]
}

export function backgroundClass(preset?: LocationPreset): string {
  return `loc-${preset ?? 'interrogation'}`
}
