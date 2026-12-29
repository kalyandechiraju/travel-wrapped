// Layered print stock. Shade the chart at three offsets to give coastlines a
// raised cream edge and a dark cut-paper shadow. The pattern travels with Earth.
export const paperShader = `
float seaMask(vec3 rgb) {
  return smoothstep(.012,.044,rgb.b-rgb.r-max(0.,rgb.g-rgb.b))*(1.-smoothstep(.46,.64,rgb.r));
}
vec3 printGlobe(vec2 coord,vec3 normal,float angle,float rim,vec2 dx,vec2 dy){
  float mip=max(1.18,log2(8192.*max(length(dx),length(dy))));
  vec3 top=textureLod(earth,coord,mip).rgb;
  vec2 edge=coord-1.45*(dx+dy)+vec2(-.00014);
  float land=1.-seaMask(top);
  float lip=1.-seaMask(textureLod(earth,edge,mip).rgb);
  float shadow=1.-seaMask(textureLod(earth,edge-3.*(dx+dy),mip).rgb);
  vec3 ochre=vec3(.99,.67,.23),mint=vec3(.24,.70,.53);
  vec3 field=mix(vec3(.11,.43,.365),mint,smoothstep(.07,.19,top.g));
  field=mix(field,ochre,smoothstep(-.055,.042,top.r-top.g));
  field=mix(field,vec3(.97,.86,.65),smoothstep(.42,.65,top.r));
  vec3 ocean=mix(vec3(.014,.25,.45),vec3(.022,.55,.68),smoothstep(.075,.125,top.b));
  ocean=mix(ocean,vec3(.29,.76,.77),smoothstep(.205,.255,top.b));
  vec2 graticule=abs(fract(coord*vec2(24.,12.)+.5)-.5);
  float grid=1.-smoothstep(.002,.008,min(graticule.x,graticule.y));
  ocean+=grid*.075;
  vec3 stock=mix(ocean*(1.-.64*shadow),vec3(1.,.87,.63),lip);
  stock=mix(stock,field,land);
  vec3 f=abs(fract(normal*vec3(4.,6.,5.))-.5);
  float crease=min(min(f.x,f.y),f.z);
  float paper=.027*sin(140.*normal.x+74.*normal.y)+.09*exp(-crease*43.);
  stock*=.89+.18*angle+paper;
  return mix(stock,vec3(1.,.93,.75),smoothstep(.47,.75,rim));
}`
