import { dot, xyz } from './geo.js'
import { subdivisions } from './regions.js'
const countries = new Intl.DisplayNames('en', { type: 'region' })
export const country = (cc) =>
  ({ AE: 'United Arab Emirates', GB: 'United Kingdom', US: 'United States' })[cc] ||
  countries.of(cc)
const regionNames = new Map(subdivisions.map(({ key, name }) => [key, name]))
// GeoNames admin codes differ from ISO subdivision numbers.
for (const [code, name] of Object.entries({
  'GB-ENG': 'England',
  'GB-SCT': 'Scotland',
  'GB-WLS': 'Wales',
  'GB-NIR': 'Northern Ireland',
  'JP-20': 'Kōchi',
  'JP-40': 'Tokyo',
  'JP-22': 'Kyoto',
  'FR-11': 'Île-de-France',
  'BR-27': 'São Paulo',
  'PK-05': 'Sindh',
}))
  regionNames.set(code, name)

const keyForRegion = (city) => city.cc + '-' + city.admin
export function locationName(city) {
  const region = regionNames.get(keyForRegion(city))
  const area = [region, country(city.cc)].filter(Boolean).join(', ')
  return city.near ? area + ' · ' + city.near : area
}

const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[.’']/g, '')
    .trim()
    .replace(/\s+/g, ' ')
const aliases = new Map(
  Object.entries({
    'new york': 'new york city',
    nyc: 'new york city',
    bangalore: 'bengaluru',
    bombay: 'mumbai',
    calcutta: 'kolkata',
    saigon: 'ho chi minh city',
    la: 'los angeles',
    'san fran': 'san francisco',
    sf: 'san francisco',
  }),
)
const states = new Map()
for (const { key, code, name } of subdivisions) {
  for (const text of [name, code]) {
    if (text === '-') continue
    const k = normalize(text)
    if (!states.has(k)) states.set(k, new Set())
    states.get(k).add(key)
  }
}
states.set('andaman and nicobar islands', states.get('andaman and nicobar'))

// Keep the traveller's spelling, separate from the place used for geometry.
function filmName(raw) {
  const name = raw.trim().replace(/\s+/g, ' ')
  if (['nyc', 'la', 'sf'].includes(name.toLowerCase())) return name.toUpperCase()
  return name
    .split(/([ -])/)
    .map((part, i) => {
      if (/^dc$/i.test(part)) return 'DC'
      if (i && /^(de|del|la|of|am|and|di|da|du|el|der|des|van|le|sur)$/i.test(part))
        return part.toLowerCase()
      if (part === part.toUpperCase()) part = part.toLowerCase()
      return part.charAt(0).toUpperCase() + part.slice(1)
    })
    .join('')
}
export const key = (c) => c.city + ', ' + c.cc + (c.admin ? '-' + c.admin : '')
export const exact = (c) => (c.label || c.city) + ' [' + c.id + ']'

export function cityIndex(rows) {
  return buildIndex(rows, false).next().value
}

// Share the same lookup logic with synchronous callers. In the editor,
// yield between batches so the page can paint and process input.
export async function loadCityIndex(rows) {
  const steps = buildIndex(rows, true)
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}

function* buildIndex(rows, incremental) {
  const byCountry = new Map(),
    main = new Map(),
    variants = new Map(),
    preferred = new Map()
  const regions = new Map(
    Object.entries({
      uk: 'GB',
      britain: 'GB',
      'great britain': 'GB',
      england: 'GB',
      scotland: 'GB',
      wales: 'GB',
      usa: 'US',
      'united states of america': 'US',
      uae: 'AE',
      turkey: 'TR',
      czechia: 'CZ',
      'republic of korea': 'KR',
      'viet nam': 'VN',
    }),
  )
  function add(map, k, item) {
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(item)
  }
  let count = 0,
    deadline = 0
  for (const [city, cc, admin, lat, lon, id, ascii, ...other] of rows) {
    if (incremental && ++count % 128 === 0 && performance.now() >= deadline) {
      yield
      deadline = performance.now() + 12
    }
    const item = { city, cc, admin, lat, lon, id }
    add(byCountry, cc, item)
    if (typeof other.at(-1) === 'object') {
      const { prefer = [], peers } = other.pop()
      for (const term of prefer) preferred.set(normalize(term), item)
      if (peers) item.peers = peers
    }
    if (!regions.has(cc.toLowerCase())) {
      regions.set(cc.toLowerCase(), cc)
      regions.set(normalize(country(cc)), cc)
    }
    for (const k of new Set([city, ascii].filter(Boolean).map(normalize))) add(main, k, item)
    for (const name of other) add(variants, normalize(name), item)
  }
  // Compare only namesakes with the same visible region and country.
  // Use the nearest differently named town in this atlas as a reference.
  function distinguish(cities) {
    const groups = new Map()
    for (const city of cities) {
      const area = regionNames.get(keyForRegion(city)) || ''
      add(groups, [city.city, city.cc, area].join('|'), city)
    }
    for (const group of groups.values()) {
      if (group.length < 2) continue
      for (const city of group) {
        if (city.near) continue
        const point = xyz(city)
        let nearest,
          best = -Infinity
        for (const other of byCountry.get(city.cc)) {
          if (other.city === city.city) continue
          const score = dot(point, xyz(other))
          if (score > best) {
            nearest = other.city
            best = score
          }
        }
        if (nearest) {
          const km = Math.round(6371.0088 * Math.acos(Math.min(1, best)))
          city.near = km + ' km from ' + nearest
        }
      }
      const labels = group.map((c) => c.near)
      for (const city of group) {
        if (!city.near || labels.indexOf(city.near) !== labels.lastIndexOf(city.near))
          city.near = city.lat + '°, ' + city.lon + '°'
      }
    }
    return cities
  }

  function find(raw) {
    let flag
    const text = raw
      .replace(/\p{Regional_Indicator}{2}/gu, (pair) => {
        const cc = Array.from(pair, (c) =>
          String.fromCharCode(c.codePointAt(0) - 0x1f1e6 + 65),
        ).join('')
        if (flag && flag !== cc) throw Error('Use one flag per city.')
        flag = cc
        return ' '
      })
      .trim()
      .replace(/\s*\(([^()]+)\)$/, ', $1')
      .replace(/,\s*$/g, (m) => (flag ? '' : m))
    const match = text.match(
      /^([^,\[\]]+?)(?:\s*,\s*([^,\[\]]+)(?:\s*,\s*([^,\[\]]+))?|\s*\[(\d+)\])?$/,
    )
    if (!match) throw Error('Use a city, optionally followed by a state and country.')
    const [, name, region = '', nation = '', id] = match
    const term = normalize(name)
    const k = aliases.get(term) || term
    const pref = preferred.get(term) || preferred.get(k)
    const all = [
      ...new Set([pref, ...(main.get(k) || []), ...(variants.get(k) || [])].filter(Boolean)),
    ]
    const q = normalize(region)
    const code = q.match(/^([a-z]{2})-(\w+)$/)
    const cc = regions.get(code?.[1] || q)
    const eligible = all.filter(
      (c) =>
        (!flag || flag === c.cc) &&
        (!id || Number(id) === c.id) &&
        (!nation || regions.get(normalize(nation)) === c.cc),
    )
    // An explicit country after a state disambiguates e.g. CA (California or Canada).
    let matches = eligible.filter((c) => !q || (!nation && !code && cc === c.cc))
    if (!matches.length && q) {
      const admins = states.get(code?.[2] || q)
      matches = eligible.filter(
        (c) =>
          (!code || cc === c.cc) &&
          (admins?.has(c.cc + '-' + c.admin) || (code && code[2].toUpperCase() === c.admin)),
      )
    }
    if (!matches.length) {
      if (all.length && (q || flag || id)) {
        const examples = [...new Set(all.slice(0, 3).map(key))].join(' or ')
        throw Error(
          'No match for “' +
            raw.trim() +
            '”. Check the qualifier. Available matches include ' +
            examples +
            '.',
        )
      }
      let hint
      if (k.length >= 3)
        for (const [name, list] of main)
          if (name.startsWith(k) && name !== k) {
            hint = key(list[0])
            break
          }
      throw Error('Unknown place “' + raw.trim() + '”.' + (hint ? ' Try ' + hint + '.' : ''))
    }
    const label = filmName(name)
    const direct = main.get(k) || []
    const qualified = Boolean(q || flag || id)
    return distinguish(matches).map((c) => ({ ...c, label, direct: direct.includes(c), qualified }))
  }
  // Reuse the atlas order (population) for prefixes. Exact matches and
  // preferred spellings come first, with one result per GeoNames record.
  find.suggest = (input, limit = 12) => {
    const [term, ...parts] = input.split(',').map(normalize)
    if (!term) return []
    // Try the paste parser first for complete qualifiers, e.g. NSW or US-TX.
    // A partial country or city can still be a useful prefix.
    if (parts.length && parts.at(-1)) {
      try {
        return find(input)
          .slice(0, limit)
          .map(({ label, ...city }) => city)
      } catch {
        // Still typing.
      }
    }
    const results = new Map()
    function include(city) {
      if (!city || results.has(city.id)) return
      if (parts.length) {
        const area = normalize(locationName(city) + ', ' + city.cc + ', ' + city.admin)
        if (!parts.every((part) => area.split(', ').some((name) => name.startsWith(part)))) return
      }
      results.set(city.id, city)
    }
    const k = aliases.get(term) || term
    include(preferred.get(term) || preferred.get(k))
    for (const city of main.get(k) || []) include(city)
    for (const [name, cities] of main) {
      if (results.size >= limit) break
      if (name.startsWith(term)) for (const city of cities) include(city)
    }
    for (const city of variants.get(k) || []) include(city)
    if (term.length >= 3 && results.size < limit) {
      for (const [name, city] of preferred) if (name.startsWith(term)) include(city)
      if (!results.size)
        for (const [name, cities] of variants) {
          if (name.startsWith(term)) for (const city of cities) include(city)
          if (results.size >= limit) break
        }
    }
    return distinguish([...results.values()].slice(0, limit))
  }
  // Distinguish “Paris, France” from an unquoted two-column CSV journey.
  find.isQualifier = (s) => {
    const k = normalize(s)
    // Singapore is both a country and a common destination in CSV. An arrow
    // unambiguously delimits a qualified city on either side.
    if (['singapore', 'monaco', 'luxembourg', 'vatican city', 'hong kong', 'sf', 'la'].includes(k))
      return false
    return (
      states.has(k) ||
      regions.has(k) ||
      /^[a-z]{2}(?:-\w+)?$/i.test(k) ||
      /^\p{Regional_Indicator}{2}$/u.test(k)
    )
  }
  return find
}
