import { limit } from './trips.js'

// A null incoming mode marks the start of a separate journey in pasted data.
export function stopsFrom(pairs) {
  const stops = []
  for (const { options, raw, mode } of pairs) {
    if (stops.at(-1)?.options !== options[0])
      stops.push({ options: options[0], typed: raw[0], mode: null })
    stops.push({ options: options[1], typed: raw[1], mode })
  }
  return stops
}

export function legsFrom(stops) {
  const legs = []
  stops.forEach(({ options, mode }, i) => {
    if (!mode) return
    legs.push({ from: stops[i - 1].options[0], to: options[0], mode })
  })
  return legs
}

export function pick(stops, city, index = stops.length) {
  const next = stops.slice()
  const mode = index < stops.length ? stops[index].mode : index ? 'plane' : null
  next[index] = { options: [city], typed: city.city, mode }
  return next
}

export function move(stops, i, j) {
  // Modes belong to legs. Swapping cities keeps each leg's transport in place.
  const next = stops.slice()
  next[i] = { ...stops[j], mode: stops[i].mode }
  next[j] = { ...stops[i], mode: stops[j].mode }
  return next
}

export function remove(stops, i) {
  const next = stops.slice()
  next.splice(i, 1)
  if (!stops[i].mode && next[i]) next[i] = { ...next[i], mode: null }
  return next
}

export function problem(stops) {
  const legs = legsFrom(stops)
  if (legs.length > limit) return 'Use up to ' + limit + ' legs per film.'
  for (const { from, to } of legs)
    if (from.id === to.id || (from.lat === to.lat && from.lon === to.lon))
      return 'Two consecutive stops are the same. Choose a different city.'
  if (stops.length > 1 && stops.some((s, i) => !s.mode && !stops[i + 1]?.mode))
    return 'A separate trip needs two stops. Add a destination or remove the lone stop.'
}
