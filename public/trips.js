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
const aliases = {
  'new york': 'new york city',
  nyc: 'new york city',
  bangalore: 'bengaluru',
  bombay: 'mumbai',
  calcutta: 'kolkata',
  saigon: 'ho chi minh city',
  la: 'los angeles',
  'san fran': 'san francisco',
  sf: 'san francisco',
}
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[.']/g, '')
    .trim()
    .replace(/\s+/g, ' ')
export const key = (c) => c.city + ', ' + c.cc + (c.admin ? '-' + c.admin : '')
export const exact = (c) => c.city + ' [' + c.id + ']'
export function cityIndex(rows) {
  const index = new Map()
  for (const [city, cc, admin, lat, lon, id, ascii] of rows) {
    const item = { city, cc, admin, lat, lon, id }
    for (const name of new Set([city, ascii].filter(Boolean).map(normalize))) {
      if (!index.has(name)) index.set(name, [])
      index.get(name).push(item)
    }
  }
  return function find(raw) {
    const match = raw.trim().match(/^([^,\[\]]+?)(?:\s*,\s*([A-Za-z]{2})(?:-([\w]+))?|\s*\[(\d+)\])?$/)
    if (!match) throw Error('Use a city name, optionally followed by a country code.')
    const [, name, cc, admin, id] = match
    const term = normalize(name)
    const list = (index.get(aliases[term] || term) || []).filter(
      (c) =>
        (!cc || cc.toUpperCase() === c.cc) &&
        (!admin || admin.toUpperCase() === c.admin) &&
        (!id || +id === c.id),
    )
    if (!list.length) {
      const hint = term.length >= 3 ? [...index.keys()].find((n) => n.startsWith(term)) : ''
      throw Error(
        'Unknown place “' + raw.trim() + '”.' + (hint ? ' Try ' + index.get(hint)[0].city + '.' : ''),
      )
    }
    return list
  }
}
const modePattern = Object.keys(modes).join('|')
const prefix = new RegExp('^(' + modePattern + ')(?:\\s*[:|,]\\s*|\\s+)', 'i')
const suffix = new RegExp('(?:\\s+by\\s+|\\s*[,|(]\\s*|\\s+)(' + modePattern + ')\\)?$', 'i')
function clean(raw) {
  return raw
    .trim()
    .replace(/^(?:[-*•]+|\d+[.)])\s*/, '')
    .replace(/^\d{4}[-/]\d\d[-/]\d\d\s*[:–—-]?\s*/, '')
    .replace(/\s+#.*$/, '')
    .replace(/\ufe0f/g, '')
    .trim()
}
function readLine(line) {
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
  if (route.includes('|')) throw Error('Choose plane, train, car or boat after |.')
  let places = route.split(/\s*(?:-+>|=>|[→➜➝➞➡>]|[–—]|\t+|;)\s*|\s+(?:to|-)\s+/i)
  if (places.length === 1) places = route.split(/\s*,\s*/)
  if (places.length < 2 || places.some((p) => !p.trim()))
    throw Error('Enter two cities, like Seoul > Tokyo.')
  return { places, mode: mode || 'plane' }
}
export const limit = 60
export function parse(text, find, title = 'My travels') {
  const pairs = [],
    errors = []
  if (text.length > 30000) return { errors: ['Use up to 30,000 characters.'] }
  for (const [i, raw] of text.split(/\r?\n/).entries()) {
    const line = clean(raw)
    if (!line || line.startsWith('#') || /^from[,\t] *to[,\t] *(mode|transport)$/i.test(line)) continue
    try {
      const { places, mode } = readLine(line)
      if (pairs.length + places.length - 1 > limit)
        return { errors: ['Split this trip into videos of up to ' + limit + ' legs.'] }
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
          line: i + 1,
        })
      }
    } catch (e) {
      errors.push('Line ' + (i + 1) + ' · ' + e.message)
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
