import { i420 } from './color.js'
import { perFrame, sampleRate } from './sound.js'
import {
  AudioSample,
  AudioSampleSource,
  canEncodeAudio,
  Output,
  Mp4OutputFormat,
  BufferTarget,
  VideoSampleSource,
  VideoSample,
  Quality,
  canEncodeVideo,
} from '/media.mjs'
export const fps = 30
const width = 1080,
  height = 1920,
  bitrate = 13_500_000

export async function movie(frames, draw, progress, signal, samples) {
  if (!(await canEncodeVideo('avc', { width, height, bitrate }))) {
    throw Error('H.264 encoding is unavailable. Open on localhost in desktop Chrome with WebCodecs.')
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  const target = new BufferTarget()
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target })
  const video = new VideoSampleSource({
    codec: 'avc',
    quality: new Quality({ bitrate }),
    latencyMode: 'quality',
    keyFrameInterval: 4,
  })
  output.addVideoTrack(video, { frameRate: fps })
  let audio
  if (samples) {
    if (!(await canEncodeAudio('aac', { sampleRate, numberOfChannels: 1, bitrate: 96000 }))) {
      const { registerAacEncoder } = await import('/aac.mjs')
      globalThis[Symbol.for('@mediabunny/aac-encoder:workerUrl')] = '/aac-worker.js'
      registerAacEncoder()
    }
    audio = new AudioSampleSource({ codec: 'aac', quality: new Quality({ bitrate: 96000 }) })
    output.addAudioTrack(audio)
  }
  await output.start()
  try {
    for (let i = 0; i < frames; i++) {
      signal?.throwIfAborted()
      await draw(ctx, i)
      const pixels = i420(ctx.getImageData(0, 0, width, height).data, width, height)
      const sample = new VideoSample(pixels, {
        format: 'I420',
        codedWidth: width,
        codedHeight: height,
        timestamp: i / fps,
        duration: 1 / fps,
        colorSpace: { matrix: 'bt709', transfer: 'bt709', primaries: 'bt709', fullRange: false },
      })
      try {
        await video.add(sample)
      } finally {
        sample.close()
      }
      if (audio) {
        const pcm = new AudioSample({
          data: samples.subarray(i * perFrame, (i + 1) * perFrame),
          format: 'f32',
          numberOfChannels: 1,
          sampleRate,
          timestamp: i / fps,
        })
        try {
          await audio.add(pcm)
        } finally {
          pcm.close()
        }
      }
      if (i % 4 === 0) {
        progress(i + 1, canvas)
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
    }
    signal?.throwIfAborted()
    audio?.close()
    video.close()
    await output.finalize()
    return URL.createObjectURL(new Blob([target.buffer], { type: 'video/mp4' }))
  } catch (e) {
    await output.cancel().catch(() => {})
    throw e
  }
}
