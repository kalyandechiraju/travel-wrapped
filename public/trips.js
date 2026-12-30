import { dot, xyz } from './geo.js'
import { exact } from './places.js'
import { story } from './story.js'

const modes = {
  plane: 'plane',
  flight: 'plane',
  fly: 'plane',
  air: 'plane',
  train: 'train',
  rail: 'train',
  car: 'car',
  drive: 'car',
  road: 'car',
  boat: 'boat',
  ship: 'boat',
  ferry: 'boat',
}
export { cityIndex, key, exact } from './places.js'
const modePattern = Object.keys(modes).join('|')
const prefix = new RegExp('^(' + modePattern + ')(?:\\s*[:|,]\\s*|\\s+)', 'i')
const suffix = new RegExp('(?:\\s+by\\s+|\\s*[,|(]\\s*|\\s+)(' + modePattern + ')\\)?$', 'i')
const datePattern =
  '(?:\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}|\\d{1,2}[-/.]\\d{1,2}[-/.]\\d{4}|\\d{1,2}\\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\s+\\d{4})'
const leadingDate = new RegExp('^"?' + datePattern + '"?(?:\\s*[:,;–—-]\\s*|\\s+)', 'i')
const trailingDate = new RegExp('[,;\\t]\\s*"?' + datePattern + '"?$', 'i')
function clean(raw) {
  return raw
    .replace(/\s+#.*$/, '')
    .replace(/\ufe0f/g, '')
    .trim()
    .replace(/^(?:[-*•]+|\d+[.)](?!\d))\s*/, '')
    .replace(leadingDate, '')
    .replace(trailingDate, '')
    .trim()
}
function fields(line) {
  const output = []
  let rest = line.trim()
  for (;;) {
    const m = rest.match(/^(?:"((?:[^"]|"")*)"|([^",]*))\s*(,|$)/)
    if (!m) throw Error('Check CSV quotes and commas.')
    const field = (m[1] ?? m[2]).replaceAll('""', '"').trim()
    if (!field) throw Error('Fill in each CSV column.')
    output.push(field)
    if (!m[3]) return output
    rest = rest.slice(m[0].length).trimStart()
  }
}
const header =
  /^(?:(?:date|day)[,\t;]\s*)?(?:from|origin|departure)\s*[,\t;]\s*(?:to|destination|arrival)(?:\s*[,\t;]\s*(?:mode|transport|type))?(?:\s*[,\t;]\s*(?:date|day))?$|^(?:cities|city|stops?|places?)$/i
function readLine(line, find, csv) {
  let mode
  function use(m) {
    const selected = modes[m.toLowerCase()]
    if (mode && mode !== selected) throw Error('Use one travel mode per line.')
    mode = selected
    return ''
  }
  const route = line
    .replace(/[✈🛫🚆🚄🚗🚙⛴🚢🛥]/gu, (icon) => {
      use(
        /[🚆🚄]/u.test(icon)
          ? 'train'
          : /[🚗🚙]/u.test(icon)
            ? 'car'
            : /[⛴🚢🛥]/u.test(icon)
              ? 'boat'
              : 'plane',
      )
      return ' '
    })
    .trim()
    .replace(prefix, (_, m) => use(m))
    .replace(suffix, (_, m) => use(m))
    .trim()
    .replace(/^from\s+(?=.+\s+to\s+)/i, '')
  if (route.includes('|')) throw Error('Choose plane, train, car or boat after |.')
  const back = route.includes('↔') || route.includes('<->')
  let places = route.split(/\s*(?:<->|-+>|=>|[↔→➜➝➞➡>]|[–—]|\t+|;)\s*|\s+(?:to|-)\s+/i)
  if (places.length === 1) {
    const parts = fields(route)
    if (parts.length > 2 && Object.hasOwn(modes, parts.at(-1).toLowerCase())) use(parts.pop())
    if (
      !csv &&
      !route.includes('"') &&
      parts.length >= 2 &&
      parts.length <= 3 &&
      parts.slice(1).every((s) => find.isQualifier?.(s))
    ) {
      places = [parts.join(', ')]
    } else places = parts
  } else places = places.map((s) => (s.includes('"') ? fields(s).join(', ') : s))
  if (places.some((p) => !p.trim())) throw Error('Enter two cities, like Seoul > Tokyo.')
  if (back) {
    if (places.length !== 2) throw Error('Use two places for a round trip.')
    places.push(places[0])
  }
  return { places, mode: mode || 'plane' }
}
// The two deliberate exceptions to curated defaults are tied to specific
// neighbouring cities. Another town called Boston cannot trigger Portland, ME.
const localRoutes = new Map([
  [5746545, { neighbor: 4930956, local: 4975802 }], // Boston and Portland, Maine
  [2510409, { neighbor: 4990729, local: 5174035 }], // Detroit and Toledo, Ohio
])
const distance = (a, b) => 6371 * Math.acos(Math.max(-1, Math.min(1, dot(xyz(a), xyz(b)))))

// Return the default, one clear local choice, or null for an unresolved tie.
// Only direct namesakes of similar standing compete. A distant stop has no vote.
function nearby(options, neighbors) {
  const first = options[0]
  if (options.length < 2 || !first.direct) return first
  const route = localRoutes.get(first.id)
  if (route) {
    if (first.qualified || !neighbors.some((n) => n.id === route.neighbor)) return first
    if (neighbors.some((n) => distance(first, n) < 250)) return null
    return options.find((c) => c.id === route.local) ?? first
  }
  if (!first.peers) return first
  const peers = options.filter((c) => c.direct && first.peers.includes(c.id))
  if (!peers.length) return first
  const votes = new Set()
  for (const neighbor of neighbors) {
    const ranked = [first, ...peers]
      .map((city) => ({ city, km: distance(city, neighbor) }))
      .sort((a, b) => a.km - b.km)
    const [nearest, next] = ranked
    if (nearest.km > 250) continue
    if (nearest.km * 2 >= next.km || nearest.city.id === neighbor.id) return null
    votes.add(nearest.city)
  }
  if (votes.size !== 1) return null
  const [winner] = votes
  return first.qualified && winner !== first ? null : winner
}

// Decide against the original stops, never a guessed replacement. A leg
// cannot use two uncertain endpoints to justify moving either of them.
function resolveStops(pairs) {
  const stops = new Map()
  for (const { options } of pairs) {
    for (const side of [0, 1]) {
      const list = options[side]
      if (!stops.has(list)) stops.set(list, [])
      stops.get(list).push(options[1 - side])
    }
  }
  const pending = new Map()
  for (const [options, neighbors] of stops) {
    const choice = nearby(
      options,
      neighbors.map((list) => list[0]),
    )
    if (choice !== options[0]) pending.set(options, choice)
  }
  for (const [options, choice] of pending) {
    const neighbors = stops.get(options)
    const fixed = neighbors.filter((list) => !pending.has(list)).map((list) => list[0])
    if (
      !choice ||
      neighbors.some((list) => pending.get(list)) ||
      nearby(options, fixed) !== choice
    ) {
      options[0].tie = true
    } else {
      options.unshift(...options.splice(options.indexOf(choice), 1))
    }
  }
}

export const limit = 60
export function parse(text, find, title = 'My travels') {
  const pairs = [],
    errors = [],
    lines = []
  if (text.length > 30000) return { errors: ['Use up to 30,000 characters.'] }
  if (title.length > 32) return { errors: ['Keep the film title to 32 characters or fewer.'] }
  const tooMany = () => ({ errors: ['Split this trip into videos of up to ' + limit + ' legs.'] })
  let count = 0,
    csv = false
  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const line = clean(raw)
    if (!line || line.startsWith('#')) continue
    if (header.test(line.replaceAll('"', ''))) {
      csv = line.includes(',')
      continue
    }
    try {
      const row = readLine(line, find, csv)
      lines.push({ ...row, number: i + 1 })
      count += row.places.length - 1
      if (count > limit || lines.length > limit + 1) return tooMany()
    } catch (e) {
      errors.push('Line ' + (i + 1) + ' · ' + e.message)
    }
    if (errors.length === 5) break
  }
  if (errors.length) return { errors }
  if (lines.length > 1 && lines.every((l) => l.places.length === 1)) {
    // A list of single stops is a continuous itinerary. No implicit link is
    // ever added between independent pairs.
    for (let i = lines.length - 1; i > 0; i--) lines[i].places.unshift(lines[i - 1].places[0])
    lines.shift()
  }
  let previous
  for (const { places, mode, number } of lines) {
    try {
      if (places.length < 2) throw Error('Add a destination or put one city on each line.')
      const choices = places.map((name) => find(name))
      // Share a connected stop across lines. Independent pairs stay independent.
      if (previous?.name === places[0]) choices[0] = previous.options
      for (let j = 1; j < choices.length; j++) {
        pairs.push({
          mode,
          raw: [places[j - 1], places[j]],
          options: [choices[j - 1], choices[j]],
          line: number,
        })
      }
      previous = { name: places.at(-1), options: choices.at(-1) }
    } catch (e) {
      errors.push('Line ' + number + ' · ' + e.message)
    }
    if (errors.length === 5) break
  }
  resolveStops(pairs)
  for (const pair of pairs) {
    pair.from = pair.options[0][0]
    pair.to = pair.options[1][0]
    if (
      pair.from.id === pair.to.id ||
      (pair.from.lat === pair.to.lat && pair.from.lon === pair.to.lon)
    )
      errors.push('Line ' + pair.line + ' · These stops coincide. Choose different places.')
  }
  if (!pairs.length && !errors.length) errors.push('Add a trip to begin. Try Seoul > Tokyo.')
  return errors.length
    ? { errors }
    : { errors, pairs, plan: story(pairs, title.trim() || 'My travels') }
}
export function canonical(pairs) {
  return pairs
    .map(
      (p) => (p.raw?.[0] ?? exact(p.from)) + ' > ' + (p.raw?.[1] ?? exact(p.to)) + ' | ' + p.mode,
    )
    .join('\n')
}

// One stop in a chain appears twice in the pair editor. Keep its adjacent
// endpoint in sync without changing other visits to the same city.
export function selectPlace(pairs, i, j, city) {
  const pair = pairs[i],
    neighbor = pairs[i + (j === 0 ? -1 : 1)]
  const value = exact(city)
  if (neighbor && neighbor.raw[1 - j] === pair.raw[j]) neighbor.raw[1 - j] = value
  pair.raw[j] = value
  return canonical(pairs)
}
