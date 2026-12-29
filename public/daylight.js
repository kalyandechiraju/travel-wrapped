// Natural Earth vector coverage and hillshade are independent of NASA surface
// colour. Keep the coast narrow on close shots, then integrate over the pixel
// footprint at the horizon or in a whole-globe view.
export const daylightShader = `
uniform highp sampler2DArray shore;
uniform highp sampler2DArray relief;
uniform highp sampler2DArray cover;
uniform float bright;

// Very fine, earth-fixed pigment breaks up smooth plains. Fade it before
// the individual grains become smaller than a pixel.
float flecks(vec2 pos){
  vec2 id=floor(pos),q=smoothstep(vec2(0.),vec2(1.),fract(pos));
  return mix(mix(hash(id),hash(id+vec2(1.,0.)),q.x),
    mix(hash(id+vec2(0.,1.)),hash(id+1.),q.x),q.y)-.5;
}

vec3 atlas(vec2 coord,vec2 dx,vec2 dy,vec3 tex,float facing,vec3 p){
  // Each layer is one quadrant plus 64px / 32px gutters. Take the
  // gradients before selecting a layer so the joins never select a coarse mip.
  vec2 quadrant=min(floor(coord*2.),vec2(1.));
  const float scale=63./64.;
  vec3 tile=vec3((coord*2.-quadrant)*scale+1./128.,quadrant.x+2.*quadrant.y);
  dx*=2.*scale;
  dy*=2.*scale;
  float mask=textureGrad(shore,tile,dx,dy).r;
  float h=textureGrad(relief,tile,dx,dy).r;
  float footprint=max(length(dx*vec2(8192.,4096.)),length(dy*vec2(8192.,4096.)));
  float aa=clamp(.55*fwidth(mask),.07,.49);
  float coast=smoothstep(.5-aa,.5+aa,mask);
  float wide=smoothstep(.75,2.2,footprint);
  coast=mix(coast,mask,wide);
  float farLand=textureLod(shore,tile,3.4).r;
  float nearLand=textureLod(shore,tile,1.35).r;
  float outer=textureLod(shore,tile,4.85).r;
  float shoreLight=(.36*nearLand+.44*farLand+.47*outer)*(1.-smoothstep(1.,8.,footprint));
  float blur=textureLod(relief,tile,1.4).r;
  float detail=(h-blur)*(1.-smoothstep(.4,1.9,footprint));
  h+=.5*detail*smoothstep(.15,.48,abs(farLand-.5));

  // Reflectance from the unshaded NASA base map. Keep its contrast at
  // field/forest scale independent of the direction of the terrain lighting.
  float value=textureGrad(cover,tile,dx,dy).r;
  float local=textureLod(cover,tile,2.6).r;
  float mottling=clamp(value-local,-.096,.096)*(1.-smoothstep(1.8,6.,footprint))*smoothstep(.65,1.,farLand);
  float reflectance=clamp(value+.48*mottling,.235,1.);
  float green=smoothstep(.265,.553,reflectance);
  float dry=smoothstep(.145,.54,tex.r+.86*(tex.r-tex.g));
  float rock=smoothstep(.24,.53,tex.b)*(1.-smoothstep(.01,.07,abs(tex.r-tex.b)));
  float snow=smoothstep(.68,.935,value)*smoothstep(.4,.76,min(tex.r,tex.b));
  vec3 foliage=mix(vec3(.208,.437,.267),vec3(.507,.701,.369),green);
  vec3 sand=mix(vec3(.581,.596,.355),vec3(.854,.72,.535),smoothstep(.535,.852,reflectance));
  vec3 land=mix(foliage,sand,dry);
  land=mix(land,vec3(.62,.632,.562),rock*.78);
  land=mix(land,vec3(.84,.89,.935),snow);
  land+=vec3(.32,.28,.21)*mottling;
  float slope=clamp((h-.633)*.855,-.31,.29);
  slope*=mix(.25,1.,smoothstep(.62,.98,mask));
  if(slope>0.)slope*=1.-.73*snow;
  land*=1.+slope;
  land*=1.-.095*(1.-smoothstep(.48,1.,nearLand))*(1.-wide);

  // Shelf colour follows bathymetry. The ocean-bottom raster adds local
  // variation even across deep water of similar depth.
  vec3 bathy=mix(textureLod(earth,coord,1.07).rgb,tex,smoothstep(1.,3.,footprint));
  float shelf=smoothstep(.256,.65,bathy.b+.63*bathy.g-.47*bathy.r);
  float shallows=clamp(.46*shelf+.12*smoothstep(.36,.407,h)+1.13*shoreLight,0.,1.);
  float sea=mix(h,blur,.29*(1.-smoothstep(.38,1.6,footprint)));
  float depth=clamp((sea-.344)*1.43,-.085,.066);
  vec3 water=mix(vec3(.098,.448,.756),vec3(.327,.677,.888),shallows);
  water+=vec3(.85,1.,.74)*depth;
  water+=vec3(.068,.115,.127)*shoreLight;
  vec2 pigment=coord*vec2(32768.,16384.);
  float tint=.074*flecks(pigment)*(1.-smoothstep(.23,.65,footprint))
    +.059*flecks(pigment*.43)*(1.-smoothstep(.38,1.2,footprint));
  land+=vec3(.42,.53,.28)*tint;
  water+=tint*.16;
  vec3 color=mix(water,land,coast);

  // Low-contrast full sun with a restrained band of air at the limb.
  float rim=1.-clamp(facing,0.,1.);
  color*=.898+.119*facing+.058*dot(p,normalize(-right+up));
  color=mix(color,vec3(.74,.868,1.),.22*pow(rim,3.)+.55*pow(rim,14.));
  return color;
}`
