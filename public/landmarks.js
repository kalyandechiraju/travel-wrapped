import {ink,cream,scarlet,gold,blue,teal,box,dot,path,star} from './paint.js'

// Each illustration fits a 600 × 330 print area centred at (0,0).
export function tokyo(c) {
  dot(c,-53,-14,134,'#fa4c34')
  for(let i=0;i<5;i++) box(c,-270,-76+i*19,130+i*12,7,4,'#ffcb74')
  path(c,'M-320 85 Q-180 38 -131 -45 L-96 -48 Q-53 15 97 67 L164 145 H-320Z',blue)
  path(c,'M-320 85 Q-180 38 -131 -45 L-106 -47 L-144 31 L-117 18 L-203 110Z','#75d4d1')
  path(c,'M-191 16 L-131 -45 L-96 -48 L-31 13 L-82 -6 L-80 9 L-113 -20 L-131 -3 L-134 -12Z',cream)
  for(let j=0;j<3;j++){
    const x=j===1?-226:82+j*20, y=-99+j*63
    box(c,x-66,y,135,9,5,cream);box(c,x-12,y-12,112,8,4,cream)
  }
  for(let j=0;j<26;j++) {
    const h=18+(j*47)%76
    box(c,j*23-300,102-h,22,h+45,1,j%3?ink:'#246491')
    for(let i=0;i<h-15;i+=11)box(c,j*23-295,110-h+i,7,5,0,gold)
  }
  c.save();c.translate(68,0)
  const tower='M-100 139 Q-19 50 -10 -106 L10 -106 Q19 50 100 139 H62 Q0 47 -62 139Z'
  path(c,tower,scarlet,cream,10);path(c,tower,scarlet)
  path(c,'M-27 66 L0 -75 L27 66Z',ink)
  for(let i=0;i<6;i++){
    const y=66-i*22,w=29-i*4
    path(c,'M'+(-w)+' '+y+' l'+(w*2-4)+' -22 M'+w+' '+y+' l'+(-w*2+4)+' -22',null,cream,4)
  }
  box(c,-5,-163,10,81,2,scarlet)
  for(let i=0;i<3;i++)box(c,-5,-154+20*i,10,10,1,cream)
  for (const [y,w] of [[-84,36],[-6,69],[57,113]]) {
    box(c,-w/2-4,y-3,w+8,17,3,cream);box(c,-w/2,y,w,9,1,ink)
  }
  c.restore()
  for(const [x,y,s] of [[-195,67,37],[-145,94,25],[188,88,39],[154,57,22],[-170,17,18]]){
    c.save();c.translate(x,y)
    for(let i=0;i<5;i++){ c.rotate(1.257);dot(c,0,-s*.67,s*.51,'#ffacb4') }
    dot(c,0,0,s*.28,scarlet);c.restore()
  }
  star(c,-166,-78,20,cream);star(c,135,-103,13,cream)
}
export const landmarks={1850147:tokyo}
