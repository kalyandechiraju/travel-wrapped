import { arc, camera, mul, unit, cross } from './geo.js'
import { createEarth } from './earth.js'
import { movie } from './export.js'

const earth = await createEarth()
const cities = await (await fetch('/assets/cities.json')).json()
const input = document.querySelector('input')
const status = document.querySelector('span')
const button = document.querySelector('button')
const preview = document.querySelector('canvas').getContext('2d')
function draw(ctx,i) {
  const [a,b] = input.value.split('>').map(name=>{
    const [city,cc,,lat,lon] = cities.find(c=>c[0]===name.trim()) || []
    if(!city) throw Error('Unknown city')
    return {city,cc,lat,lon}
  })
  const leg=arc(a,b)
  const front=leg.point(.5)
  const cam=camera(mul(front,1+leg.angle*2),mul(front,-1),unit(cross([0,1,0],front)))
  ctx.setTransform(ctx.canvas.width/1080,0,0,ctx.canvas.width/1080,0,0)
  earth(ctx,cam)
  ctx.beginPath()
  for(let j=0;j<=i;j++){
    const {x,y}=cam.project(leg.point(j/89))
    ctx.lineTo(x,y)
  }
  ctx.lineWidth=18
  ctx.lineCap='round'
  ctx.strokeStyle='orange'
  ctx.stroke()
  ctx.font='bold 75px sans-serif'
  ctx.fillStyle='white'
  ctx.fillText(a.city+' → '+b.city,65,250,950)
}
draw(preview,45)
button.disabled=false
button.onclick=async()=>{
  button.disabled=input.disabled=true
  try {
    const link=document.createElement('a')
    link.download='travel.mp4'
    link.href=await movie(90,draw,i=>status.textContent=i+'/90')
    link.click()
    status.textContent='Done'
  } catch(e){status.textContent=e.message; console.error(e)}
  finally {button.disabled=input.disabled=false}
}
