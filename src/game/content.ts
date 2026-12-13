import type { Catalogue, Episode, EpisodeMeta, StoryLine } from './types'
import { ACHIEVEMENT_MAP } from './constants'

export class ContentError extends Error {}

const baseUrl = (): string => import.meta.env.BASE_URL

export async function fetchCatalogue(options: { fresh?: boolean } = {}): Promise<Catalogue> {
  const response = await fetch(`${baseUrl()}episodes/catalogue.json`, {
    cache: options.fresh ? 'reload' : 'default',
  })
  if (!response.ok) {
    throw new ContentError(`The episode list could not be loaded (${response.status}).`)
  }
  const data: unknown = await response.json()
  const errors = validateCatalogue(data)
  if (errors.length > 0) throw new ContentError(`The episode list is damaged: ${errors[0]}`)
  return data as Catalogue
}

export async function fetchEpisode(meta: EpisodeMeta): Promise<Episode> {
  const response = await fetch(`${baseUrl()}${meta.file}`, { cache: 'default' })
  if (!response.ok) {
    throw new ContentError(`Episode ${meta.number} could not be loaded (${response.status}).`)
  }
  const data: unknown = await response.json()
  const errors = validateEpisode(data)
  if (errors.length > 0) throw new ContentError(`Episode ${meta.number} is damaged: ${errors[0]}`)
  return data as Episode
}

/* ------------------------------ validation ------------------------------ */

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === 'string')
}

function validateLines(lines: unknown, where: string, errors: string[]): void {
  if (!Array.isArray(lines) || lines.length === 0) {
    errors.push(`${where}: needs at least one line of story text.`)
    return
  }
  lines.forEach((line, index) => {
    if (!isObject(line) || !isString(line.text)) {
      errors.push(`${where}: line ${index + 1} has no text.`)
    }
  })
}

export function validateCatalogue(input: unknown): string[] {
  const errors: string[] = []
  if (!isObject(input)) return ['The episode list is not an object.']
  if (!isNumber(input.schemaVersion)) errors.push('The episode list has no schema version.')
  if (!isString(input.appVersion)) errors.push('The episode list has no app version.')
  if (!Array.isArray(input.episodes) || input.episodes.length === 0) {
    errors.push('The episode list contains no episodes.')
    return errors
  }
  const ids = new Set<string>()
  input.episodes.forEach((raw, index) => {
    const where = `Episode entry ${index + 1}`
    if (!isObject(raw)) {
      errors.push(`${where} is not an object.`)
      return
    }
    if (!isString(raw.id)) errors.push(`${where} has no id.`)
    else if (ids.has(raw.id)) errors.push(`${where} uses the duplicate id "${raw.id}".`)
    else ids.add(raw.id)
    if (!isNumber(raw.number)) errors.push(`${where} has no episode number.`)
    if (!isString(raw.title)) errors.push(`${where} has no title.`)
    if (!isString(raw.subtitle)) errors.push(`${where} has no subtitle.`)
    if (!isString(raw.synopsis)) errors.push(`${where} has no synopsis.`)
    if (!isString(raw.file)) errors.push(`${where} has no content file.`)
    if (!isNumber(raw.contentVersion)) errors.push(`${where} has no content version.`)
    if (!isString(raw.minAppVersion)) errors.push(`${where} has no minimum app version.`)
  })
  return errors
}

export function validateEpisode(input: unknown): string[] {
  const errors: string[] = []
  if (!isObject(input)) return ['The episode is not an object.']

  if (!isNumber(input.schemaVersion)) errors.push('The episode has no schema version.')
  if (!isString(input.id)) errors.push('The episode has no id.')
  if (!isNumber(input.number)) errors.push('The episode has no number.')
  if (!isNumber(input.version)) errors.push('The episode has no version.')
  if (!isString(input.title)) errors.push('The episode has no title.')
  if (!isString(input.subtitle)) errors.push('The episode has no subtitle.')
  if (!isString(input.synopsis)) errors.push('The episode has no synopsis.')
  if (!isNumber(input.estimatedMinutes)) errors.push('The episode has no estimated play time.')

  const locations = isObject(input.locations) ? input.locations : {}
  const characters = isObject(input.characters) ? input.characters : {}
  const evidence = isObject(input.evidence) ? input.evidence : {}
  const suspects = isObject(input.suspects) ? input.suspects : {}
  const objectives = Array.isArray(input.objectives) ? input.objectives : []
  const scenes = Array.isArray(input.scenes) ? input.scenes : []

  if (Object.keys(locations).length === 0) errors.push('The episode has no locations.')
  if (Object.keys(characters).length === 0) errors.push('The episode has no characters.')
  if (Object.keys(evidence).length === 0) errors.push('The episode has no evidence definitions.')
  if (objectives.length === 0) errors.push('The episode has no objectives.')
  if (scenes.length === 0) errors.push('The episode has no scenes.')

  const objectiveIds = new Set<string>()
  objectives.forEach((raw, index) => {
    if (!isObject(raw) || !isString(raw.id) || !isString(raw.title)) {
      errors.push(`Objective ${index + 1} needs an id and a title.`)
      return
    }
    if (objectiveIds.has(raw.id)) errors.push(`Objective id "${raw.id}" is used twice.`)
    objectiveIds.add(raw.id)
  })

  const passRequires = isObject(input.passRequires) ? input.passRequires : {}
  if (Array.isArray(passRequires.objectives)) {
    for (const id of passRequires.objectives) {
      if (typeof id === 'string' && !objectiveIds.has(id)) {
        errors.push(`Pass requirement points at unknown objective "${id}".`)
      }
    }
  }

  const knownSpeakers = new Set<string>(Object.keys(characters))
  knownSpeakers.add('player')
  knownSpeakers.add('narrator')

  const checkSpeaker = (line: StoryLine, where: string) => {
    if (line.speaker && !knownSpeakers.has(line.speaker)) {
      errors.push(`${where}: unknown speaker "${line.speaker}".`)
    }
  }

  const checkEvidenceIds = (ids: unknown, where: string) => {
    if (ids === undefined) return
    if (!isStringArray(ids)) {
      errors.push(`${where}: evidence references must be a list of ids.`)
      return
    }
    for (const id of ids) if (!(id in evidence)) errors.push(`${where}: unknown evidence "${id}".`)
  }

  const checkEffectList = (effects: unknown, where: string) => {
    if (effects === undefined) return
    if (!Array.isArray(effects)) {
      errors.push(`${where}: effects must be a list.`)
      return
    }
    effects.forEach((effect, index) => {
      if (!isObject(effect) || !isString(effect.type)) {
        errors.push(`${where}: effect ${index + 1} has no type.`)
        return
      }
      if (effect.type === 'evidence' && !isString(effect.id)) errors.push(`${where}: evidence effect has no id.`)
      else if (effect.type === 'evidence' && isString(effect.id) && !(effect.id in evidence)) errors.push(`${where}: unknown evidence "${effect.id}".`)
      if (effect.type === 'objective' && (!isString(effect.id) || !objectiveIds.has(effect.id))) {
        errors.push(`${where}: unknown objective "${String(effect.id)}".`)
      }
      if (effect.type === 'suspect' && (!isString(effect.id) || !(effect.id in suspects))) {
        errors.push(`${where}: unknown suspect "${String(effect.id)}".`)
      }
      if (effect.type === 'achievement' && (!isString(effect.id) || !(effect.id in ACHIEVEMENT_MAP))) {
        errors.push(`${where}: unknown achievement "${String(effect.id)}".`)
      }
    })
  }

  const sceneIds = new Set<string>()
  scenes.forEach((raw, index) => {
    const where = `Scene ${index + 1}`
    if (!isObject(raw)) {
      errors.push(`${where} is not an object.`)
      return
    }
    if (!isString(raw.id)) errors.push(`${where} has no id.`)
    else if (sceneIds.has(raw.id)) errors.push(`${where} uses the duplicate id "${raw.id}".`)
    else sceneIds.add(raw.id)

    const type = raw.type
    if (type === 'cinematic') {
      if (!isString(raw.locationKey) || !(raw.locationKey in locations)) {
        errors.push(`${where}: unknown location "${String(raw.locationKey)}".`)
      }
      if (!isObject(raw.shot)) errors.push(`${where}: cinematic scene has no camera shot.`)
      validateLines(raw.lines, where, errors)
      if (Array.isArray(raw.lines)) raw.lines.forEach((line) => isObject(line) && checkSpeaker(line as unknown as StoryLine, where))
      checkEffectList(raw.effects, where)
    } else if (type === 'explore') {
      if (!isString(raw.locationKey) || !(raw.locationKey in locations)) {
        errors.push(`${where}: unknown location "${String(raw.locationKey)}".`)
      }
      if (!Array.isArray(raw.hotspots) || raw.hotspots.length === 0) {
        errors.push(`${where}: explore scene has no points of interest.`)
      } else {
        const hotspotIds = new Set<string>()
        raw.hotspots.forEach((hotspot, hi) => {
          const hWhere = `${where}, point of interest ${hi + 1}`
          if (!isObject(hotspot) || !isString(hotspot.id) || !isString(hotspot.label)) {
            errors.push(`${hWhere}: needs an id and a label.`)
            return
          }
          if (hotspotIds.has(hotspot.id)) errors.push(`${hWhere}: duplicate id "${hotspot.id}".`)
          hotspotIds.add(hotspot.id)
          if (!Array.isArray(hotspot.position) || hotspot.position.length !== 3) {
            errors.push(`${hWhere}: needs a 3D position.`)
          }
          if (hotspot.evidenceId !== undefined && (!isString(hotspot.evidenceId) || !(hotspot.evidenceId in evidence))) {
            errors.push(`${hWhere}: unknown evidence "${String(hotspot.evidenceId)}".`)
          }
          validateLines(hotspot.lines, hWhere, errors)
          checkEffectList(hotspot.effects, hWhere)
        })
      }
      checkEvidenceIds(raw.requireEvidence, where)
      if (raw.exitLines !== undefined) validateLines(raw.exitLines, `${where} exit`, errors)
    } else if (type === 'dialogue') {
      if (!isObject(raw.nodes)) {
        errors.push(`${where}: dialogue scene has no nodes.`)
        return
      }
      const nodes = raw.nodes
      if (!isString(raw.start) || !(raw.start in nodes)) {
        errors.push(`${where}: start node "${String(raw.start)}" does not exist.`)
      }
      const nodeIds = new Set(Object.keys(nodes))
      Object.entries(nodes).forEach(([nodeId, nodeRaw]) => {
        const nWhere = `${where}, node "${nodeId}"`
        if (!isObject(nodeRaw) || !isString(nodeRaw.text)) {
          errors.push(`${nWhere}: needs text.`)
          return
        }
        if (nodeRaw.speaker !== undefined && typeof nodeRaw.speaker === 'string' && !knownSpeakers.has(nodeRaw.speaker)) {
          errors.push(`${nWhere}: unknown speaker "${nodeRaw.speaker}".`)
        }
        if (nodeRaw.next !== undefined && (!isString(nodeRaw.next) || !nodeIds.has(nodeRaw.next))) {
          errors.push(`${nWhere}: next node "${String(nodeRaw.next)}" does not exist.`)
        }
        checkEffectList(nodeRaw.effects, nWhere)
        if (nodeRaw.choices !== undefined) {
          if (!Array.isArray(nodeRaw.choices) || nodeRaw.choices.length === 0) {
            errors.push(`${nWhere}: choices must be a non-empty list.`)
          } else {
            nodeRaw.choices.forEach((choice, ci) => {
              const cWhere = `${nWhere}, choice ${ci + 1}`
              if (!isObject(choice) || !isString(choice.text) || !isString(choice.next)) {
                errors.push(`${cWhere}: needs text and a next node.`)
                return
              }
              if (!nodeIds.has(choice.next)) errors.push(`${cWhere}: next node "${choice.next}" does not exist.`)
              if (choice.onWrong !== undefined && (!isString(choice.onWrong) || !nodeIds.has(choice.onWrong))) {
                errors.push(`${cWhere}: onWrong node "${String(choice.onWrong)}" does not exist.`)
              }
              checkEvidenceIds(choice.requiresEvidence, cWhere)
              checkEvidenceIds(choice.correctEvidence, cWhere)
              checkEffectList(choice.effects, cWhere)
            })
          }
        }
        if (nodeRaw.next === undefined && nodeRaw.choices === undefined && nodeRaw.end !== true) {
          errors.push(`${nWhere}: has no next node, choices or end marker.`)
        }
      })
      if (raw.credibility !== undefined) {
        if (!isObject(raw.credibility) || !isNumber(raw.credibility.start) || !isNumber(raw.credibility.failAt)) {
          errors.push(`${where}: credibility rule needs a start and failAt value.`)
        }
      }
    } else if (type === 'deduction') {
      if (!isString(raw.prompt)) errors.push(`${where}: deduction has no prompt.`)
      if (!Array.isArray(raw.options) || raw.options.length < 2) {
        errors.push(`${where}: deduction needs at least two options.`)
      } else {
        const optionIds = new Set<string>()
        raw.options.forEach((option, oi) => {
          if (!isObject(option) || !isString(option.id) || !isString(option.label)) {
            errors.push(`${where}: deduction option ${oi + 1} needs an id and a label.`)
            return
          }
          if (optionIds.has(option.id)) errors.push(`${where}: duplicate deduction option "${option.id}".`)
          optionIds.add(option.id)
        })
        if (!isStringArray(raw.correct) || raw.correct.length === 0) {
          errors.push(`${where}: deduction has no correct answer.`)
        } else {
          for (const id of raw.correct) {
            if (!optionIds.has(id)) errors.push(`${where}: correct answer "${id}" is not an option.`)
          }
        }
      }
      checkEvidenceIds(raw.requiredEvidence, where)
      if (raw.successLines !== undefined) validateLines(raw.successLines, `${where} success`, errors)
      checkEffectList(raw.effects, where)
    } else {
      errors.push(`${where}: unknown scene type "${String(type)}".`)
    }
  })

  return errors
}

export function summariseEpisode(episode: Episode): { scenes: number; words: number; evidence: number; objectives: number } {
  const json = JSON.stringify(episode)
  const words = (json.match(/"text":"([^"]*)"/g) ?? []).reduce((total, chunk) => {
    const text = chunk.slice(8, -1)
    return total + text.split(/\s+/).length
  }, 0)
  return {
    scenes: episode.scenes.length,
    words,
    evidence: Object.keys(episode.evidence).length,
    objectives: episode.objectives.length,
  }
}
