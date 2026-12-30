export function options(args) {
  const positional = [],
    flags = new Set()
  for (const arg of args) {
    if (arg === '--silent' || arg === '--credit' || arg === '--accept-defaults') flags.add(arg)
    else if (arg.startsWith('-'))
      throw Error('Unknown flag ' + arg + '. Use --silent, --credit or --accept-defaults.')
    else positional.push(arg)
  }
  const [input, file, title = 'My travels'] = positional
  if (!input || !file?.endsWith('.mp4') || positional.length > 3)
    throw Error(
      'Use npm run export -- trips.txt film.mp4 ["Film title"] [--silent] [--credit] [--accept-defaults]',
    )
  if (title.length > 32) throw Error('Keep the film title to 32 characters or fewer.')
  return {
    input,
    file,
    title,
    silent: flags.has('--silent'),
    credit: flags.has('--credit'),
    acceptDefaults: flags.has('--accept-defaults'),
  }
}

export function choiceMessage({ typed, chosen, alternatives, tie }) {
  return (
    (tie ? 'Close match. ' : '') +
    '“' +
    typed +
    '” → ' +
    chosen +
    '. Alternatives: ' +
    alternatives.join(' / ')
  )
}

export function checkChoices(choices, acceptDefaults, warn = console.warn) {
  for (const message of new Set(choices.map(choiceMessage))) warn(message)
  if (!acceptDefaults && choices.some((c) => c.tie))
    throw Error(
      'Add a country, state or GeoNames ID for each close match, or use --accept-defaults to keep the displayed choices.',
    )
}
