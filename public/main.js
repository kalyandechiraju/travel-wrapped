import { country } from './places.js'
import { photoControl } from './photos.js'
import { renderer } from './film.js'
import { demo, sampleTitle, kilometres } from './story.js'
import { movie, fps } from './export.js'
import { cityIndex, parse, selectPlace, key } from './trips.js'
import { effects, sampleRate } from './sound.js'

import { productName } from './brand.js'
const $ = (id) => document.getElementById(id)
const trip = $('trip'),
  title = $('title'),
  status = $('status'),
  button = $('export'),
  play = $('play'),
  seek = $('seek')
const preview = $('preview').getContext('2d', { alpha: false })
const clock = (f) =>
  Math.floor(f / fps / 60) + ':' + String(Math.floor(f / fps) % 60).padStart(2, '0')
$('brand').textContent = document.title = productName
let prepare,
  find,
  current,
  playing,
  source,
  audio,
  job,
  timer,
  generation = 0

const photos = new Map()
let example
function reset() {
  example = true
  $('credit').checked = true
  photos.clear()
  $('style').value = 'daylight'
  title.value = sampleTitle
  trip.value = demo
}
function clearExample() {
  if (example && trip.value !== demo) {
    if (title.value === sampleTitle) title.value = ''
    $('credit').checked = false
    example = false
  }
}
function stop() {
  if (playing) cancelAnimationFrame(playing)
  if (source) source.stop()
  playing = source = null
  play.textContent = '▶'
  play.setAttribute('aria-label', 'Play preview')
}
function updateTime(frame) {
  seek.value = frame
  $('time').textContent = clock(frame) + ' / ' + clock(current.plan.frames)
}
function show(frame) {
  current.draw(preview, frame)
  updateTime(frame)
}
function soundtrack() {
  return (current.audio ??= effects(current.plan))
}
play.onclick = async () => {
  if (playing) return stop()
  const film = current
  const id = generation
  const start = +seek.value >= film.plan.frames - 1 ? 0 : +seek.value
  if ($('sound').checked) {
    audio ??= new AudioContext()
    await audio.resume()
    if (film !== current || id !== generation || job || playing || !$('sound').checked) return
    const data = soundtrack(),
      buffer = audio.createBuffer(1, data.length, sampleRate)
    buffer.copyToChannel(data, 0)
    source = audio.createBufferSource()
    source.buffer = buffer
    source.connect(audio.destination)
    source.start(0, start / fps)
  }
  play.textContent = 'Ⅱ'
  play.setAttribute('aria-label', 'Pause preview')
  const then = performance.now()
  function step(now) {
    const f = start + Math.floor(((now - then) * fps) / 1000)
    if (f >= film.plan.frames - 1) {
      show(film.plan.frames - 1)
      return stop()
    }
    if (f >= 0 && f !== +seek.value) show(f)
    playing = requestAnimationFrame(step)
  }
  playing = requestAnimationFrame(step)
}
seek.oninput = () => {
  stop()
  show(+seek.value)
}
function setReady(ok) {
  play.disabled = seek.disabled = button.disabled = !ok
}
function clearDownload() {
  if ($('save').hasAttribute('href')) URL.revokeObjectURL($('save').href)
  $('save').removeAttribute('href')
  $('save').hidden = true
}
function review(pairs, plan) {
  const stops = []
  let previous
  for (const { from, to } of pairs) {
    if (previous?.id !== from.id) stops.push(from)
    stops.push(to)
    previous = to
  }
  $('matched').replaceChildren()
  for (const [i, city] of stops.entries()) {
    const place = document.createElement('span')
    place.textContent = city.city + ', ' + country(city.cc)
    if (i) $('matched').append(' · ')
    $('matched').append(place)
  }
  const choices = $('choices')
  choices.replaceChildren()
  let ambiguous = 0,
    tied = false
  pairs.forEach((pair, i) => {
    const row = document.createElement('article')
    for (const [j, side] of ['from', 'to'].entries()) {
      if (j) row.append('→')
      const options = pair.options[j]
      if (options.length === 1) {
        const label = document.createElement('span')
        label.textContent = key(pair[side])
        row.append(label)
      } else {
        ambiguous++
        const select = document.createElement('select')
        select.dataset.typed = pair.raw[j]
        if (options[0].tie) {
          tied = true
          select.dataset.tie = 'true'
        }
        select.setAttribute('aria-label', 'Leg ' + (i + 1) + ' ' + side + ' · ' + pair.raw[j])
        options.forEach((city, k) => select.add(new Option(key(city) + ' · ' + city.id, k)))
        select.onchange = () => {
          trip.value = selectPlace(pairs, i, j, options[select.value])
          clearExample()
          refresh()
        }
        const choice = document.createElement('label')
        choice.textContent = options[0].tie
          ? 'Close match for “' + pair.raw[j] + '”. Choose a place.'
          : 'Auto-selected for “' + pair.raw[j] + '”'
        choice.append(select)
        row.append(choice)
      }
    }
    const note = document.createElement('small')
    note.textContent = i + 1 + ' · ' + pair.mode + ' · ' + kilometres(plan.legs[i].km)
    row.append(note)
    photoControl(
      row,
      pair.to,
      photos,
      (id, image) => {
        if (job) return
        if (image) photos.set(id, image)
        else photos.delete(id)
        refresh()
      },
      (message) => (status.textContent = message),
    )
    choices.append(row)
  })
  $('summary').textContent =
    'Check route & photos · ' +
    pairs.length +
    (pairs.length === 1 ? ' leg' : ' legs') +
    ' · ' +
    kilometres(plan.km) +
    (tied ? ' · Choose a country or state' : ambiguous ? ' · Check automatic choices' : '')
  $('review').hidden = false
  if (ambiguous) $('review').open = true
}
function fail(message) {
  $('errors').textContent = message
  preview.clearRect(0, 0, 432, 768)
  $('time').textContent = ''
  status.textContent = ''
  setReady(false)
}
async function refresh() {
  if (job) return
  stop()
  clearDownload()
  clearTimeout(timer)
  const id = ++generation
  current = null
  setReady(false)
  $('matched').replaceChildren()
  $('review').hidden = true
  $('errors').textContent = ''
  status.textContent = 'Checking places…'
  try {
    const { plan, errors, pairs } = parse(trip.value, find, title.value)
    if (errors.length) return fail(errors.join('\n'))
    plan.credit = $('credit').checked
    review(pairs, plan)
    for (const id of photos.keys()) if (!pairs.some((pair) => pair.to.id === id)) photos.delete(id)
    const draw = await prepare(plan, new Map(photos), $('style').value)
    if (id !== generation) return
    current = { plan, draw }
    seek.max = plan.frames - 1
    show(0)
    setReady(true)
    status.textContent = 'Preview ready · ' + (plan.frames / fps).toFixed(1) + ' seconds'
  } catch (e) {
    if (id === generation) fail(e.message)
  }
}
export async function getFilm() {
  if (!current) throw Error($('errors').textContent || 'Preview not ready')
  return current
}
function edited() {
  $('errors').textContent = ''
  $('matched').replaceChildren()
  $('review').hidden = true
  status.textContent = 'Checking places…'
  stop()
  clearDownload()
  setReady(false)
  generation++
  clearTimeout(timer)
  timer = setTimeout(refresh, 170)
}
function lock(busy) {
  for (const item of document.querySelectorAll('input, select, textarea, #demo, #play, .photo'))
    item.disabled = busy
  button.textContent = busy ? 'Cancel export' : 'Export MP4'
  $('progress').hidden = !busy
}
button.onclick = async () => {
  if (job) return job.abort()
  if (!current) return
  stop()
  clearDownload()
  clearTimeout(timer)
  const { plan, draw } = current
  job = new AbortController()
  lock(true)
  $('progress').value = 0
  status.textContent = 'Starting the encoder…'
  function progress(frame, canvas) {
    $('progress').value = frame / plan.frames
    status.textContent = 'Rendering frame ' + frame + ' of ' + plan.frames + '…'
    preview.drawImage(canvas, 0, 0, 432, 768)
    updateTime(frame - 1)
  }
  try {
    const url = await movie(
      plan.frames,
      draw,
      progress,
      job.signal,
      $('sound').checked ? soundtrack() : null,
    )
    $('save').href = url
    $('save').hidden = false
    $('save').click()
    status.textContent = 'MP4 ready · ' + plan.frames + ' frames'
    show(plan.frames - 1)
  } catch (e) {
    if (e.name === 'AbortError') status.textContent = 'Export cancelled.'
    else {
      status.textContent = 'Export failed. ' + e.message
      console.error(e)
    }
  } finally {
    job = null
    lock(false)
  }
}
reset()
try {
  const [rows, render] = await Promise.all([
    fetch('/assets/cities.json').then((r) => r.json()),
    renderer(),
  ])
  find = cityIndex(rows)
  prepare = render
  trip.oninput = () => {
    clearExample()
    edited()
  }
  title.oninput = edited
  $('credit').onchange = refresh
  $('style').onchange = refresh
  $('sound').onchange = () => {
    stop()
    clearDownload()
  }
  $('demo').onclick = () => {
    reset()
    $('review').open = false
    refresh()
  }
  await refresh()
} catch (e) {
  fail('Could not load the atlas. ' + e.message)
}
