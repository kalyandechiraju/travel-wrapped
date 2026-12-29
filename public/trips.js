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
function clean(raw) {
  return raw
    .trim()
    .replace(/^(?:[-*•]+|\d+[.)])\s*/, '')
    .replace(
      /^"?(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4})"?(?:\s*[:,–—-]\s*|\s+)/,
      '',
    )
    .replace(/\s+#.*$/, '')
    .replace(/\ufe0f/g, '')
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
  /^(?:(?:date|day)[,\t;]\s*)?(?:from|origin|departure)\s*[,\t;]\s*(?:to|destination|arrival)(?:\s*[,\t;]\s*(?:mode|transport|type))?$|^(?:cities|city|stops?|places?)$/i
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
    if (!csv && !route.includes('"') && parts.length === 2 && find.isQualifier?.(parts[1])) {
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
  for (const { places, mode, number } of lines) {
    try {
      if (places.length < 2) throw Error('Add a destination or put one city on each line.')
      const choices = places.map(find)
      for (let j = 1; j < choices.length; j++) {
        const from = choices[j - 1][0],
          to = choices[j][0]
        if (from.id === to.id || (from.lat === to.lat && from.lon === to.lon))
          throw Error('These stops coincide. Choose different places.')
        pairs.push({
          from,
          to,
          mode,
          raw: [places[j - 1], places[j]],
          options: [choices[j - 1], choices[j]],
          line: number,
        })
      }
    } catch (e) {
      errors.push('Line ' + number + ' · ' + e.message)
    }
    if (errors.length === 5) break
  }
  if (!pairs.length && !errors.length) errors.push('Add a trip to begin. Try Seoul > Tokyo.')
  return errors.length
    ? { errors }
    : { errors, pairs, plan: story(pairs, title.trim() || 'My travels') }
}
export function canonical(pairs) {
  return pairs
    .map((p) => (p.raw?.[0] ?? exact(p.from)) + ' > ' + (p.raw?.[1] ?? exact(p.to)) + ' | ' + p.mode)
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
