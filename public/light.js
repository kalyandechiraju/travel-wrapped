import { daylightShader } from './daylight.js'
import { paperShader } from './paper.js'
// Daylight, night and paper share the same perspective ray/sphere intersection.
// Derivatives at the date line use wrapped longitude, so mip selection stays local.
export const fragment = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
uniform vec3 eye, forward, right, up, sun;
uniform float focal, cy, day, paper;
uniform sampler2D earth, night;
out vec4 frag;

float hash(vec2 p) {
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float stars(vec2 p) {
  vec2 cell=floor(p);
  float k=hash(cell);
  vec2 offset=vec2(hash(cell+51.),hash(cell+24.))*.76+.12;
  vec2 q=fract(p)-offset;
  return smoothstep(.83,1.,k)*exp(-dot(q,q)*280.);
}
${paperShader}
${daylightShader}
void main() {
  vec2 screen=vec2(uv.x*1080.,(1.-uv.y)*1920.);
  vec3 ray=normalize(forward*focal+right*(screen.x-540.)+up*(cy-screen.y));
  float b=dot(eye,ray);
  float h=1.-dot(eye,eye)+b*b;
  float light=dot(sun,ray);
  float lens=exp(9.*(light-1.));
  float facing=smoothstep(-.6,.8,dot(sun,right)*(uv.x-.5)*1.8+day*.3);
  vec3 air=mix(vec3(.075,.39,.93),vec3(1.,.47,.19),pow(facing,2.)*.85);
  vec3 sky=mix(vec3(.012,.024,.063),vec3(.032,.103,.185),uv.y);
  sky+=vec3(.85,.93,1.)*(stars(screen/34.)*.64+stars(screen/17.)*.26);
  sky=mix(sky,vec3(.3,.67,.86)+vec3(.32,.28,.14)*(1.-uv.y),smoothstep(.52,1.,day));
  sky+=air*(.36*exp(min(0.,h)*14.)+.55*exp(min(0.,h)*104.));
  sky+=vec3(1.,.66,.37)*lens*.22;
  if(paper>.5)sky=vec3(.065,.14,.23)+vec3(.2,.13,.045)*uv.y
    +vec3(1.,.85,.52)*stars(screen/52.)*.85;
  if(bright>.5){
    sky=vec3(.061,.071,.111)+vec3(.44,.68,1.)*(.11*exp(min(0.,h)*38.)+.48*exp(min(0.,h)*335.));
  }
  vec3 color=sky;
  if (h>0. && b<0.) {
    float root=sqrt(h);
    vec3 p=normalize(eye-(b+root)*ray);
    vec2 coord=vec2(.5+atan(p.x,p.z)/6.2831853,.5-asin(clamp(p.y,-1.,1.))/3.14159265);
    vec2 dx=dFdx(coord),dy=dFdy(coord);
    dx.x-=round(dx.x); dy.x-=round(dy.x);
    vec3 tex=textureGrad(earth,coord,dx,dy).rgb;
    if(bright>.5){
      color=atlas(coord,dx,dy,tex,root,p);
      color=mix(sky,color,smoothstep(0.,.0015,h));
    }else{
    float city=textureGrad(night,coord,dx,dy).r;
    float water=smoothstep(.010,.060,tex.b-tex.r-max(0.,tex.g-tex.b))*(1.-smoothstep(.45,.72,tex.r));
    vec3 land=pow(max(tex,vec3(0.)),vec3(.72,.70,.77))*vec3(1.22,1.15,1.07);
    vec3 ocean=vec3(.012,.062,.165)+vec3(.11,.94,1.55)*tex.b+vec3(.0,.65,.55)*tex.g;
    float sunAngle=dot(p,sun);
    float daylight=smoothstep(-.17,.34,sunAngle);
    vec3 daySide=mix(land,ocean,water)*(.67+.54*max(0.,sunAngle));
    float spec=max(0.,dot(reflect(ray,p),sun));
    daySide+=vec3(1.,.81,.57)*pow(spec,24.)*.45*water;
    vec3 dusk=vec3(.012,.04,.112)+mix(land*.32,ocean*.18,water)*vec3(.64,.86,1.);
    // Break up bright areas at close range. This is illustrative grain
    // locked to geography, filtered out as the Earth shrinks.
    vec2 grid=coord*vec2(7808.,3904.);
    float detail=1.-smoothstep(.30,.58,max(length(dx*vec2(7808.,3904.)),length(dy*vec2(7808.,3904.))));
    vec2 lamp=fract(grid)-.5-.51*(vec2(hash(floor(grid)+47.),hash(floor(grid)+8.))-.5);
    float intensity=.49+.41*hash(floor(grid))+exp(-dot(lamp,lamp)*21.)*1.26;
    dusk+=vec3(1.,.56,.19)*pow(max(0.,city-.092)*1.22,.84)*1.48*mix(1.,intensity,detail);
    dusk+=vec3(.21,.22,.25)*smoothstep(.48,.96,city);
    color=mix(dusk,daySide,daylight);
    color+=vec3(.24,.095,.035)*exp(-abs(.05-sunAngle)*13.);
    float rim=pow(1.-root,3.2);
    color=mix(color,air,rim*.75);
    color+=vec3(.43,.68,.76)*pow(1.-root,11.)+air*rim*.55;
    color+=vec3(.67,.88,1.)*exp(-h*200.)*.55;
    if(paper>.5)color=printGlobe(coord,p,sunAngle,rim,dx,dy);
    color=mix(sky,color,smoothstep(0.,.0015,h));
    }
  }
  if(bright<.5)color*=1.-.18*dot(uv-.5,uv-.5);
  color+=(hash(floor(screen))-.5)*mix(.015,.092,paper);
  frag=vec4(color,1.);
}`
