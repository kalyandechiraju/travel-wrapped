import { locationName } from './places.js'
import { pick, move, remove, stopsFrom, problem } from './stops.js'
import { parse } from './trips.js'

const $ = (id) => document.getElementById(id)
function element(tag, text, className) {
  const el = document.createElement(tag)
  if (text) el.textContent = text
  if (className) el.className = className
  return el
}
function control(text, label, click) {
  const button = element('button', text)
  button.title = label
  button.setAttribute('aria-label', label)
  button.onclick = click
  return button
}
function place(el, city) {
  const flag = element('img')
  flag.src = '/flags/' + city.cc.toLowerCase() + '.svg'
  flag.alt = ''
  const name = element('span', city.label || city.city)
  const alias = city.label && city.label !== city.city ? city.city + ' · ' : ''
  name.append(element('small', alias + locationName(city)))
  el.append(flag, name)
}

export function entry(find, change, loadExample, pending) {
  const input = $('city'),
    results = $('results'),
    list = $('stops')
  let stops = [],
    matches = [],
    active = -1,
    replacing = null

  function hide() {
    results.hidden = true
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
    active = -1
  }
  function clear() {
    hide()
    replacing = null
    input.value = ''
    pending(false)
    input.placeholder = !stops.length ? 'Where did you start?' : 'Add next city'
    input.setAttribute('aria-label', input.placeholder)
    $('dismiss').hidden = true
    $('hint').textContent = ''
  }
  function highlight(i) {
    results.children[active]?.setAttribute('aria-selected', 'false')
    active = i
    const item = results.children[i]
    item.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', item.id)
    item.scrollIntoView({ block: 'nearest' })
  }
  function choose(i) {
    const city = matches[i]
    if (!city) return
    const adding = replacing === null
    const next = pick(stops, city, replacing ?? stops.length)
    if (!commit(next)) return
    if (adding) list.scrollTop = list.scrollHeight
    input.focus()
    $('notice').textContent = city.city + (adding ? ' added.' : ' selected.')
  }
  function search() {
    hide()
    pending(Boolean(input.value.trim()) || replacing !== null)
    $('dismiss').hidden = !input.value && replacing === null
    if (!input.value.trim()) return
    matches = find.suggest(input.value)
    results.replaceChildren()
    matches.forEach((city, i) => {
      const item = element('div')
      item.id = 'result-' + i
      item.setAttribute('role', 'option')
      item.setAttribute('aria-selected', 'false')
      place(item, city)
      item.onmousedown = (event) => event.preventDefault()
      item.onclick = () => choose(i)
      results.append(item)
    })
    const empty = 'No match. Try another spelling.'
    if (!matches.length) results.append(element('p', empty))
    $('notice').textContent = matches.length ? matches.length + ' matching cities' : empty
    results.hidden = false
    input.setAttribute('aria-expanded', 'true')
  }
  input.oninput = () => {
    if (replacing === null) $('hint').textContent = ''
    search()
  }
  input.onfocus = search
  input.onblur = hide
  input.onpaste = (event) => {
    const text = event.clipboardData.getData('text')
    if (!/[\n\t>→↔]| to /i.test(text.trim())) return
    event.preventDefault()
    $('paste').click()
    $('trip').value = text
  }
  input.onkeydown = (event) => {
    if (event.isComposing) return
    if (event.key === 'Escape') return clear()
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (results.hidden) search()
      if (!matches.length || results.hidden) return
      const down = event.key === 'ArrowDown'
      highlight(
        active < 0
          ? down
            ? 0
            : matches.length - 1
          : (active + (down ? 1 : -1) + matches.length) % matches.length,
      )
    } else if (event.key === 'Enter' && !results.hidden) {
      event.preventDefault()
      choose(Math.max(0, active))
    }
  }
  $('dismiss').onclick = () => {
    clear()
    input.focus()
  }
  function replace(i) {
    replacing = i
    input.value = stops[i].options[0].city
    input.setAttribute('aria-label', 'Replace stop ' + (i + 1))
    $('hint').textContent = 'Replacing stop ' + (i + 1) + ' · ' + input.value
    input.focus()
    input.select()
    search()
  }
  function draw() {
    list.replaceChildren()
    stops.forEach(({ options: [city], mode }, i) => {
      const row = element('li')
      const number = element('span', String(i + 1), 'number')
      const name = control('', 'Change ' + city.city + ', ' + locationName(city), () => replace(i))
      name.className = 'city'
      place(name, city)
      row.append(number, name)
      if (mode) {
        const select = element('select')
        select.setAttribute('aria-label', 'Travel to ' + city.city)
        for (const type of ['plane', 'car', 'train', 'boat'])
          select.add(new Option(type[0].toUpperCase() + type.slice(1), type))
        select.value = mode
        select.onchange = () => {
          stops[i].mode = select.value
          change(stops)
        }
        row.append(select)
      } else row.append(element('span', 'Start', 'start'))
      for (const [direction, delta] of [
        ['up', -1],
        ['down', 1],
      ]) {
        const j = i + delta
        const arrow = control(delta < 0 ? '↑' : '↓', 'Move ' + city.city + ' ' + direction, () => {
          if (commit(move(stops, i, j))) list.children[j].querySelector('.city').focus()
        })
        arrow.disabled = j < 0 || j >= stops.length
        row.append(arrow)
      }
      row.append(
        control('×', 'Remove ' + city.city, () => {
          if (commit(remove(stops, i)))
            (list.children[Math.min(i, stops.length - 1)]?.lastChild || input).focus()
        }),
      )
      list.append(row)
    })
  }

  function commit(next) {
    const message = problem(next)
    if (message && next.length >= stops.length) {
      hide()
      $('hint').textContent = message
      return false
    }
    stops = next
    clear()
    draw()
    $('fresh').hidden = !stops.length
    $('demo').hidden = !!stops.length
    change(stops)
    return true
  }
  $('fresh').onclick = () => {
    commit([])
    input.focus()
  }
  $('demo').onclick = loadExample
  const dialog = $('import')
  $('paste').onclick = () => {
    clear()
    $('pasteError').textContent = ''
    $('trip').value = ''
    $('apply').textContent = stops.length ? 'Replace stops' : 'Add stops'
    dialog.showModal()
  }
  $('cancel').onclick = () => dialog.close()
  $('trip').oninput = () => ($('pasteError').textContent = '')
  $('apply').onclick = () => {
    const { errors, pairs } = parse($('trip').value, find)
    if (errors.length) {
      $('pasteError').textContent = errors.join('\n')
      return
    }
    dialog.close()
    commit(stopsFrom(pairs))
    list.scrollTop = 0
  }
  return {
    example(pairs, query = '') {
      commit(stopsFrom(pairs))
      if (query) {
        input.value = query
        search()
        if (input !== document.activeElement) hide()
      }
    },
    confirm: (i, city) => commit(pick(stops, { ...city, tie: false }, i)),
  }
}
