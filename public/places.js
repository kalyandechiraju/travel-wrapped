const countries = new Intl.DisplayNames('en', { type: 'region' })
export const country = (cc) =>
  ({ AE: 'United Arab Emirates', GB: 'United Kingdom', US: 'United States' })[cc] || countries.of(cc)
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
// Rank a few well-known destinations ahead of larger namesakes. The three
// regional nicknames resolve to actual cities, shown before the user exports.
const preferred = new Map(
  Object.entries({
    goa: 1260607,
    bali: 1645528,
    santorini: 252920,
    queenstown: 6204696,
    'st petersburg': 498817,
    medina: 109223,
    valencia: 2509954,
    mecca: 104515,
    frankfurt: 2925533,
    bruges: 2800931,
    lucerne: 2659811,
    cochin: 1273874,
    'washington dc': 4140963,
    'quebec city': 6325494,
    sevilla: 2510911,
    rome: 3169070,
    interlaken: 2660253,
    oia: 256344,
    kuta: 7378343,
    kochi: 1273874,
  }),
)
export const key = (c) => c.city + ', ' + c.cc + (c.admin ? '-' + c.admin : '')
export const exact = (c) => c.city + ' [' + c.id + ']'

export function cityIndex(rows) {
  const main = new Map(),
    variants = new Map(),
    byId = new Map()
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
  for (const [city, cc, admin, lat, lon, id, ascii, ...other] of rows) {
    const item = { city, cc, admin, lat, lon, id }
    byId.set(id, item)
    if (!regions.has(cc.toLowerCase())) {
      regions.set(cc.toLowerCase(), cc)
      regions.set(normalize(country(cc)), cc)
    }
    for (const k of new Set([city, ascii].filter(Boolean).map(normalize))) add(main, k, item)
    for (const name of other) add(variants, normalize(name), item)
  }
  function find(raw) {
    let flag
    const text = raw
      .replace(/\p{Regional_Indicator}{2}/gu, (pair) => {
        const cc = Array.from(pair, (c) => String.fromCharCode(c.codePointAt(0) - 0x1f1e6 + 65)).join(
          '',
        )
        if (flag && flag !== cc) throw Error('Use one flag per city.')
        flag = cc
        return ' '
      })
      .trim()
      .replace(/,\s*$/g, (m) => (flag ? '' : m))
    const match = text.match(/^([^,\[\]]+?)(?:\s*,\s*([^,\[\]]+)|\s*\[(\d+)\])?$/)
    if (!match) throw Error('Use a city, optionally followed by a country or state.')
    const [, name, region = '', id] = match
    const term = normalize(name)
    const k = aliases.get(term) || term
    const pref = byId.get(preferred.get(k))
    const all = [...new Set([pref, ...(main.get(k) || []), ...(variants.get(k) || [])].filter(Boolean))]
    const q = normalize(region)
    const code = q.match(/^([a-z]{2})-(\w+)$/)
    const cc = regions.get(code?.[1] || q)
    const eligible = all.filter((c) => (!flag || flag === c.cc) && (!id || Number(id) === c.id))
    let matches = eligible.filter(
      (c) => !q || (cc === c.cc && (!code || code[2].toUpperCase() === c.admin)),
    )
    if (!matches.length && /^[a-z]{2}$/.test(q)) {
      matches = eligible.filter((c) => c.cc === 'US' && c.admin === q.toUpperCase())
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
    return matches
  }
  // Distinguish “Paris, France” from an unquoted two-column CSV journey.
  find.isQualifier = (s) => {
    const k = normalize(s)
    // Singapore is both a country and a common destination in CSV. An arrow
    // unambiguously delimits a qualified city on either side.
    if (['singapore', 'monaco', 'luxembourg', 'vatican city', 'hong kong', 'sf', 'la'].includes(k))
      return false
    return regions.has(k) || /^[a-z]{2}(?:-\w+)?$/i.test(k) || /^\p{Regional_Indicator}{2}$/u.test(k)
  }
  return find
}
