import { random, tau } from './paint.js'
export const sampleRate = 48000
export const perFrame = sampleRate / 30

// Original Foley. Filtered noise for the fly-by and paper, a pitch-dropping
// impact, and the short inharmonic ring of a metal stamp. No samples or music.
export function effects(plan) {
  const samples = new Float32Array(perFrame * plan.frames)
  const rand = random(4754)
  function event(frame, duration, fn) {
    const start = Math.round(frame * perFrame),
      length = Math.floor(duration * sampleRate)
    for (let i = 0; i < length && i + start < samples.length; i++) {
      const v = fn(i / sampleRate, i / length, rand() * 2 - 1)
      if (i + start >= 0) samples[start + i] += v
    }
  }
  function swoosh(start, duration, volume) {
    let bass = 0,
      air = 0
    event(start, duration, (t, u, n) => {
      const env = Math.sin(Math.PI * u) ** 2
      bass += 0.019 * (n - bass)
      air += (0.065 + 0.115 * env) * (n - air)
      return volume * env * (0.64 * bass + 0.24 * air + 0.018 * Math.sin(tau * (132 * t - 13 * t * t)))
    })
  }
  function stamp(frame, big) {
    for (let i = 0; i < 14; i++) {
      const delay = rand() * 10
      event(
        (frame === plan.legs[0].arrival ? 0 : frame - 24) + delay,
        0.034 + rand() * 0.043,
        (t, u, n) => n * Math.sin(Math.PI * u) * 0.039,
      )
    }
    event(
      frame,
      0.38,
      (t, u, n) =>
        0.5 * Math.sin(tau * (76 * t + 1.26 * (1 - Math.exp(-108 * t)))) * Math.exp(-24 * t) +
        n * (0.25 * Math.exp(-105 * t) + 0.14 * Math.exp(-210 * Math.abs(t - 0.047))),
    )
    event(frame + 1, big ? 1.55 : 0.89, (t, u) => {
      const tone =
        Math.sin(tau * 1116 * t) + 0.33 * Math.sin(tau * 2685 * t) + 0.19 * Math.sin(tau * 4207 * t)
      return tone * 0.143 * Math.exp(-(big ? 4.4 : 7.9) * t) * Math.min(1, t * 600) * (1 - u)
    })
  }
  for (const leg of plan.legs) {
    swoosh(leg.start - 3, leg.travel / 30, 0.83)
    stamp(leg.arrival, false)
  }
  swoosh(plan.recap - 3, 2.26, 1.13)
  stamp(plan.recap + 59, true)
  return samples
}
