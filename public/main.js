import {renderer} from './film.js'
import {story,sampleTitle,demo} from './story.js'
import {movie} from './export.js'
const rows=await (await fetch('/assets/cities.json')).json()
const input=document.querySelector('#trip')
input.value=demo
const button=document.querySelector('button')
const status=document.querySelector('span')
const ctx=document.querySelector('canvas').getContext('2d')
const prepare=await renderer()
function find(name){
  const [city,cc,,lat,lon,id]=rows.find(r=>r[0]===name.trim().split(',')[0])||[]
  if(!city)throw Error('Unknown city '+name)
  return {city,cc,lat,lon,id}
}
export async function getFilm() {
  const plan=story(input.value.split('\n').map(s=>{
    const [trip,mode]=s.split('|')
    const [from,to]=trip.split('>').map(find)
    return {from,to,mode:mode?.trim()||'plane'}
  }),sampleTitle)
  return {draw:await prepare(plan),plan}
}
const {draw}=await getFilm()
draw(ctx,0)
button.disabled=false
button.onclick=async()=>{
  button.disabled=input.disabled=true
  try {
    const {plan,draw}=await getFilm()
    const link=document.createElement('a')
    link.download='travel.mp4'
    link.href=await movie(plan.frames,draw,i=>status.textContent=i+'/'+plan.frames)
    link.click()
    status.textContent='Done'
  }catch(e){console.error(e);status.textContent=e.message}
  finally{input.disabled=button.disabled=false}
}
