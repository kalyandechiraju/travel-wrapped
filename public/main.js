import { artwork } from './art.js'
import { country, locationName, key, loadCityIndex } from './places.js'
import { photoControl } from './photos.js'
import { renderer } from './film.js'
import { demo, sampleTitle, kilometres, story } from './story.js'
import { movie, fps } from './export.js'
import { parse } from './trips.js'
import { entry } from './entry.js'
import { legsFrom, problem } from './stops.js'
import { effects, sampleRate } from './sound.js'

import { productName } from './brand.js'
const $ = (id) => document.getElementById(id)
const title = $('title'),
  status = $('status'),
  button = $('export'),
  play = $('play'),
  seek = $('seek')
const preview = $('preview').getContext('2d', { alpha: false })
const clock = (f) =>
  Math.floor(f / fps / 60) + ':' + String(Math.floor(f / fps) % 60).padStart(2, '0')
$('brand').textContent = document.title = productName
let rendering,
  find,
  current,
  playing,
  source,
  audio,
  job,
  timer,
  generation = 0

const photos = new Map()
let stops = [],
  editor
function resetSettings() {
  $('credit').checked = true
  photos.clear()
  $('style').value = 'daylight'
  title.value = sampleTitle
  $('review').open = false
}
function reset() {
  resetSettings()
  editor.example(parse(demo, find).pairs)
}
function stop() {
  frameId++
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
// Only composite the latest requested frame. Playback, scrubbing and
// itinerary changes can all supersede a pending globe draw.
let frameId = 0
const buffer = document.createElement('canvas').getContext('2d', { alpha: false })
buffer.canvas.width = preview.canvas.width
buffer.canvas.height = preview.canvas.height
let drawing = Promise.resolve()
function show(frame) {
  const id = ++frameId,
    film = current
  const task = drawing.then(async () => {
    if (id !== frameId || film !== current) return
    await film.draw(buffer, frame)
    if (id !== frameId || film !== current) return
    preview.drawImage(buffer.canvas, 0, 0)
    updateTime(frame)
  })
  drawing = task.catch(() => {})
  return task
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
  async function step(now) {
    const run = playing
    try {
      const f = start + Math.floor(((now - then) * fps) / 1000)
      if (f >= film.plan.frames - 1) {
        await show(film.plan.frames - 1)
        if (playing === run) stop()
        return
      }
      if (f >= 0 && f !== +seek.value) await show(f)
      if (playing === run) playing = requestAnimationFrame(step)
    } catch (e) {
      if (playing === run) {
        stop()
        fail(e.message)
      }
    }
  }
  playing = requestAnimationFrame(step)
}
seek.oninput = () => {
  stop()
  show(+seek.value).catch((e) => fail(e.message))
}
let picking = false
function setReady(ok) {
  play.disabled = seek.disabled = !ok
  button.disabled = !ok || picking || stops.some((s) => s.options[0].tie)
}
function clearDownload() {
  if ($('save').hasAttribute('href')) URL.revokeObjectURL($('save').href)
  $('save').removeAttribute('href')
  $('save').hidden = true
}
function review(plan) {
  const choices = $('choices')
  let tied = false,
    leg = 0
  stops.forEach(({ options, typed, mode }, i) => {
    const city = options[0]
    const row = document.createElement('article')
    const label = document.createElement('label')
    if (options.length > 1) {
      const select = document.createElement('select')
      select.dataset.typed = typed
      if (city.tie) {
        tied = true
        select.dataset.tie = 'true'
        const prompt = new Option('Choose a place…', '')
        prompt.disabled = true
        select.add(prompt)
      }
      label.append((city.tie ? 'Close match for “' : 'Auto-selected for “') + typed + '”')
      options.forEach((place, k) => {
        const option = new Option(place.city + ', ' + locationName(place), k)
        option.dataset.description = key(place) + ' · ' + place.id
        select.add(option)
      })
      select.value = city.tie ? '' : '0'
      select.onchange = () => {
        if (!editor.confirm(i, options[select.value])) select.value = city.tie ? '' : '0'
      }
      label.append(select)
    } else label.textContent = city.city + ', ' + locationName(city)
    row.append(label)
    if (mode) {
      const note = document.createElement('small')
      note.textContent = mode + ' · ' + kilometres(plan.legs[leg++].km)
      label.append(note)
      photoControl(
        row,
        city,
        photos,
        (id, image) => {
          if (job) return
          if (image) photos.set(id, image)
          else photos.delete(id)
          refresh()
        },
        (message) => (status.textContent = message),
      )
    }
    choices.append(row)
  })
  $('totals').textContent =
    plan.legs.length + (plan.legs.length === 1 ? ' leg' : ' legs') + ' · ' + kilometres(plan.km)
  $('summary').textContent = tied
    ? 'Choose a country or state to export'
    : 'Check route & photos · ' + $('totals').textContent
  $('review').hidden = false
  $('review').classList.toggle('tied', tied)
  if (tied) $('review').open = true
}

// Match the command's output even when the editor shows localised region names.
export function matchedPlaces() {
  return stops.map(({ options: [c] }) => c.city + ', ' + country(c.cc)).join(' · ')
}
function fail(message) {
  $('errors').textContent = message
  preview.clearRect(0, 0, 432, 768)
  $('time').textContent = ''
  status.textContent = ''
  setReady(false)
}
export async function refresh() {
  if (job) return
  stop()
  clearDownload()
  clearTimeout(timer)
  const id = ++generation
  current = null
  setReady(false)
  $('review').hidden = true
  $('errors').textContent = ''
  status.textContent = 'Checking places…'
  try {
    const pairs = legsFrom(stops)
    // Drop detached photo controls and their crops even for an empty route.
    $('choices').replaceChildren()
    for (const id of photos.keys()) if (!pairs.some((pair) => pair.to.id === id)) photos.delete(id)
    $('filmName').textContent = title.value.trim() || 'My travels'
    $('totals').textContent = 'Pick two cities to preview'
    const issue = problem(stops)
    if (issue) return fail(issue)
    if (!pairs.length) {
      fail('')
      status.textContent = stops.length ? 'Pick your next city.' : 'Pick your first city.'
      return
    }
    const plan = story(pairs, $('filmName').textContent)
    plan.credit = $('credit').checked
    review(plan)
    status.textContent = 'Preparing the preview…'
    const prepare = await rendering
    if (id !== generation) return
    const { images, missing } = await artwork(plan.legs, photos)
    if (id !== generation) return
    const draw = await prepare(plan, images, $('style').value)
    if (id !== generation) return
    current = { plan, draw, missing }
    seek.max = plan.frames - 1
    await show(0)
    if (id !== generation) return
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
  $('entry').inert = busy
  for (const item of document.querySelectorAll('#title, #style, #sound, #credit, #play, #seek'))
    item.disabled = busy
  button.textContent = busy ? 'Cancel export' : 'Export MP4'
  $('progress').hidden = !busy
}
button.onclick = async () => {
  if (job) return job.abort()
  if (!current || button.disabled) return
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
    await show(plan.frames - 1)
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
try {
  resetSettings()
  const rows = await fetch('/assets/cities.json').then((r) => r.json())
  find = await loadCityIndex(rows)
  rendering = renderer()
  editor = entry(
    find,
    (next) => {
      stops = next
      refresh()
    },
    reset,
    (pending) => {
      picking = pending
      setReady(!play.disabled)
    },
  )
  $('entry').setAttribute('aria-busy', 'false')
  $('fresh').disabled = $('paste').disabled = false
  title.oninput = edited
  $('credit').onchange = refresh
  $('style').onchange = refresh
  $('sound').onchange = () => {
    if (playing) stop()
    clearDownload()
  }
  editor.example(parse(demo, find).pairs, $('city').value)
} catch (e) {
  fail('Could not load the atlas. ' + e.message)
}
