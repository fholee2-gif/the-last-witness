/* Compiles the story modules in content/ into the public episode JSON files
   and keeps the episode catalogue in sync. Run: npm run content */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ep01 from '../content/ep01.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const episodesDir = join(root, 'public', 'episodes')
const APP_VERSION = '0.1.0'
const MIN_APP_VERSION = '0.1.0'

mkdirSync(episodesDir, { recursive: true })

const sourceEpisodes = [ep01]

function prepare(episode) {
  const prepared = structuredClone(episode)
  for (const [id, item] of Object.entries(prepared.characters ?? {})) item.id = id
  for (const [id, item] of Object.entries(prepared.evidence ?? {})) item.id = id
  for (const [id, item] of Object.entries(prepared.suspects ?? {})) item.id = id
  for (const scene of prepared.scenes ?? []) {
    if (scene.type === 'dialogue') {
      for (const [id, node] of Object.entries(scene.nodes ?? {})) node.id = id
    }
  }
  return prepared
}

function check(episode) {
  const problems = []
  const evidence = new Set(Object.keys(episode.evidence ?? {}))
  const objectives = new Set((episode.objectives ?? []).map((o) => o.id))
  const suspects = new Set(Object.keys(episode.suspects ?? {}))
  const characters = new Set([...Object.keys(episode.characters ?? {}), 'player', 'narrator'])
  const locations = new Set(Object.keys(episode.locations ?? {}))
  const sceneIds = new Set()

  const checkEffects = (effects, where) => {
    for (const effect of effects ?? []) {
      if (effect.type === 'evidence' && !evidence.has(effect.id)) problems.push(`${where}: unknown evidence ${effect.id}`)
      if (effect.type === 'objective' && !objectives.has(effect.id)) problems.push(`${where}: unknown objective ${effect.id}`)
      if (effect.type === 'suspect' && !suspects.has(effect.id)) problems.push(`${where}: unknown suspect ${effect.id}`)
    }
  }

  for (const scene of episode.scenes ?? []) {
    const where = `scene ${scene.id}`
    if (sceneIds.has(scene.id)) problems.push(`${where}: duplicate scene id`)
    sceneIds.add(scene.id)
    if (scene.locationKey && !locations.has(scene.locationKey)) problems.push(`${where}: unknown location ${scene.locationKey}`)
    checkEffects(scene.effects, where)

    if (scene.type === 'explore') {
      for (const hotspot of scene.hotspots ?? []) {
        if (hotspot.evidenceId && !evidence.has(hotspot.evidenceId)) problems.push(`${where}/${hotspot.id}: unknown evidence ${hotspot.evidenceId}`)
        for (const line of hotspot.lines ?? []) if (line.speaker && !characters.has(line.speaker)) problems.push(`${where}/${hotspot.id}: unknown speaker ${line.speaker}`)
        checkEffects(hotspot.effects, `${where}/${hotspot.id}`)
      }
      for (const id of scene.requireEvidence ?? []) if (!evidence.has(id)) problems.push(`${where}: requires unknown evidence ${id}`)
    }

    if (scene.type === 'cinematic') {
      for (const line of scene.lines ?? []) if (line.speaker && !characters.has(line.speaker)) problems.push(`${where}: unknown speaker ${line.speaker}`)
    }

    if (scene.type === 'dialogue') {
      const nodes = scene.nodes ?? {}
      if (!nodes[scene.start]) problems.push(`${where}: start node ${scene.start} missing`)
      for (const [id, node] of Object.entries(nodes)) {
        const nWhere = `${where}/${id}`
        if (node.speaker && !characters.has(node.speaker)) problems.push(`${nWhere}: unknown speaker ${node.speaker}`)
        if (node.next && !nodes[node.next]) problems.push(`${nWhere}: next ${node.next} missing`)
        checkEffects(node.effects, nWhere)
        for (const choice of node.choices ?? []) {
          if (!nodes[choice.next]) problems.push(`${nWhere}: choice next ${choice.next} missing`)
          if (choice.onWrong && !nodes[choice.onWrong]) problems.push(`${nWhere}: onWrong ${choice.onWrong} missing`)
          for (const evidenceId of [...(choice.requiresEvidence ?? []), ...(choice.correctEvidence ?? [])]) {
            if (!evidence.has(evidenceId)) problems.push(`${nWhere}: unknown evidence ${evidenceId}`)
          }
          checkEffects(choice.effects, nWhere)
        }
      }
    }

    if (scene.type === 'deduction') {
      for (const id of scene.requiredEvidence ?? []) if (!evidence.has(id)) problems.push(`${where}: requires unknown evidence ${id}`)
      const optionIds = new Set((scene.options ?? []).map((o) => o.id))
      for (const id of scene.correct ?? []) if (!optionIds.has(id)) problems.push(`${where}: correct option ${id} missing`)
    }
  }

  for (const suspect of Object.values(episode.suspects ?? {})) {
    for (const note of suspect.notes ?? []) {
      for (const id of note.requiresEvidence ?? []) if (!evidence.has(id)) problems.push(`suspect ${suspect.id}: unknown evidence ${id}`)
    }
  }

  for (const id of episode.passRequires?.objectives ?? []) if (!objectives.has(id)) problems.push(`passRequires: unknown objective ${id}`)

  if (problems.length > 0) {
    console.error(`Episode ${episode.id} has ${problems.length} problem(s):`)
    for (const problem of problems) console.error(` - ${problem}`)
    process.exit(1)
  }
}

function countWords(value) {
  if (Array.isArray(value)) return value.reduce((total, item) => total + countWords(item), 0)
  if (value && typeof value === 'object') {
    return Object.entries(value).reduce((total, [key, item]) => {
      if (key === 'text' && typeof item === 'string') return total + item.trim().split(/\s+/).length
      return total + countWords(item)
    }, 0)
  }
  return 0
}

for (const source of sourceEpisodes) {
  const episode = prepare(source)
  check(episode)
  writeFileSync(join(episodesDir, `${episode.id}.json`), `${JSON.stringify(episode, null, 2)}\n`)
  console.log(`wrote episodes/${episode.id}.json (v${episode.version}, ${countWords(episode)} words of story text)`)
}

/* Build the catalogue. Keep publishedAt stable when nothing changed so players
   are not told there is an update on every local rebuild. */
const cataloguePath = join(episodesDir, 'catalogue.json')
const previous = existsSync(cataloguePath) ? JSON.parse(readFileSync(cataloguePath, 'utf8')) : null

const episodes = sourceEpisodes
  .map((episode) => ({
    id: episode.id,
    number: episode.number,
    title: episode.title,
    subtitle: episode.subtitle,
    synopsis: episode.synopsis,
    estimatedMinutes: episode.estimatedMinutes,
    contentVersion: episode.version,
    minAppVersion: MIN_APP_VERSION,
    file: `episodes/${episode.id}.json`,
  }))
  .sort((a, b) => a.number - b.number)

const unchanged = previous && JSON.stringify(previous.episodes) === JSON.stringify(episodes)
const catalogue = {
  schemaVersion: 1,
  appVersion: APP_VERSION,
  publishedAt: unchanged ? previous.publishedAt : new Date().toISOString(),
  seasonComplete: previous?.seasonComplete ?? false,
  episodes,
}
writeFileSync(cataloguePath, `${JSON.stringify(catalogue, null, 2)}\n`)
console.log(`wrote episodes/catalogue.json (${episodes.length} episode${episodes.length === 1 ? '' : 's'})`)
