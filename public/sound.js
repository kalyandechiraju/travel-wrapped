import {random,tau} from './paint.js'
export const sampleRate=48000
export const perFrame=sampleRate/30

// Original Foley. Filtered noise for the fly-by and paper, a pitch-dropping
// impact, and the short inharmonic ring of a metal stamp. No samples or music.
export function effects(plan) {
  const samples=new Float32Array(perFrame*plan.frames)
  const rand=random(4754)
  function event(frame,duration,fn) {
    const start=Math.round(frame*perFrame),length=Math.floor(duration*sampleRate)
    for(let i=0;i<length&&i+start<samples.length;i++) {
      const v=fn(i/sampleRate,i/length,rand()*2-1)
      if(i+start>=0)samples[start+i]+=v
    }
  }
  function swoosh(start,duration,volume){
    let bass=0,air=0
    event(start,duration,(t,u,n)=>{
      const env=Math.sin(Math.PI*u)**2
      bass+=.019*(n-bass)
      air+=(.065+.115*env)*(n-air)
      return volume*env*(.64*bass+.24*air+.018*Math.sin(tau*(132*t-13*t*t)))
    })
  }
  function stamp(frame,big) {
    for(let i=0;i<14;i++) {
      const delay=rand()*10
      event(frame-22+delay,.034+rand()*.043,(t,u,n)=>n*Math.sin(Math.PI*u)*.039)
    }
    event(frame,.38,(t,u,n)=>.50*Math.sin(tau*(76*t+1.26*(1-Math.exp(-108*t))))*Math.exp(-24*t)
      +n*(.25*Math.exp(-105*t)+.14*Math.exp(-210*Math.abs(t-.047))))
    event(frame+1,big?1.55:.89,(t,u)=>{
      const tone=Math.sin(tau*1116*t)+.33*Math.sin(tau*2685*t)+.19*Math.sin(tau*4207*t)
      return tone*.143*Math.exp(-(big?4.4:7.9)*t)*Math.min(1,t*600)*(1-u)
    })
  }
  for(const leg of plan.legs) {
    swoosh(leg.start-3,leg.travel/30,.83)
    stamp(leg.arrival,false)
  }
  swoosh(plan.recap-3,2.26,1.13)
  stamp(plan.recap+59,true)
  return samples
}
