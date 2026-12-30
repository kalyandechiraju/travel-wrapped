export function options(args) {
  const positional = [],
    flags = new Set()
  for (const arg of args) {
    if (arg === '--silent' || arg === '--credit') flags.add(arg)
    else if (arg.startsWith('-')) throw Error('Unknown flag ' + arg + '. Use --silent or --credit.')
    else positional.push(arg)
  }
  const [input, file, title = 'My travels'] = positional
  if (!input || !file?.endsWith('.mp4') || positional.length > 3)
    throw Error('Use npm run export -- trips.txt film.mp4 ["Film title"] [--silent] [--credit]')
  if (title.length > 32) throw Error('Keep the film title to 32 characters or fewer.')
  return { input, file, title, silent: flags.has('--silent'), credit: flags.has('--credit') }
}

export function choiceMessage({ typed, chosen, alternatives }) {
  return '“' + typed + '” → ' + chosen + '. Alternatives: ' + alternatives.join(' / ')
}
