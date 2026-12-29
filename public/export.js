import { i420 } from './color.js'
import { Output, Mp4OutputFormat, BufferTarget, VideoSampleSource, VideoSample, Quality, canEncodeVideo } from '/media.mjs'
export const fps = 30
const width=1080, height=1920, bitrate=10_000_000

export async function movie(frames, draw, progress, signal) {
  if (!await canEncodeVideo('avc',{width,height,bitrate})) {
    throw Error('H.264 encoding is unavailable. Open on localhost in desktop Chrome with WebCodecs.')
  }
  const canvas = document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  const target = new BufferTarget()
  const output = new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}), target})
  const video = new VideoSampleSource({codec:'avc',quality:new Quality({bitrate}),latencyMode:'quality'})
  output.addVideoTrack(video,{frameRate:fps})
  await output.start()
  try {
    for(let i=0;i<frames;i++) {
      signal?.throwIfAborted()
      draw(ctx,i)
      const pixels=i420(ctx.getImageData(0,0,width,height).data,width,height)
      const sample=new VideoSample(pixels,{
        format:'I420', codedWidth:width, codedHeight:height, timestamp:i/fps, duration:1/fps,
        colorSpace:{matrix:'bt709',transfer:'bt709',primaries:'bt709',fullRange:false}
      })
      try { await video.add(sample) } finally { sample.close() }
      if (i%4===0) {
        progress(i+1,canvas)
        await new Promise(resolve=>setTimeout(resolve,0))
      }
    }
    video.close()
    await output.finalize()
    return URL.createObjectURL(new Blob([target.buffer],{type:'video/mp4'}))
  } catch(e) {
    await output.cancel().catch(()=>{})
    throw e
  }
}
