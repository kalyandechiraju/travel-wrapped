const vertex = `#version 300 es
out vec2 uv;
void main(){
  uv = vec2(gl_VertexID==1 ? 2. : 0., gl_VertexID==2 ? 2. : 0.);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 eye, forward, right, up;
uniform float focal, cy;
uniform sampler2D earth;
out vec4 frag;
void main() {
  vec3 ray = normalize(forward*focal + right*(uv.x-.5)*1080. + up*(cy-(1.-uv.y)*1920.));
  float b = dot(eye,ray);
  float h = 1. - dot(eye,eye) + b*b;
  vec3 color=vec3(.02,.04,.08);
  if (h>0. && b<0.) {
    vec3 p = normalize(eye - (b+sqrt(h))*ray);
    vec2 coord = vec2(.5+atan(p.x,p.z)/6.2831853,.5-asin(p.y)/3.14159265);
    color = texture(earth,coord).rgb;
  }
  frag = vec4(color,1.);
}`

export async function createEarth() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2',{alpha:false, antialias:false, depth:false})
  if (!gl) throw Error('Enable WebGL 2 in your browser to draw the globe.')
  const program = gl.createProgram()
  for (const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const image = new Image()
  image.src = '/assets/world.jpg'
  await image.decode()
  const width = Math.min(image.width,gl.getParameter(gl.MAX_TEXTURE_SIZE))
  const map = await createImageBitmap(image,{resizeWidth:width,resizeHeight:width/2})
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map)
  map.close()
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.generateMipmap(gl.TEXTURE_2D)
  const loc = k => gl.getUniformLocation(program,k)
  return (ctx,cam) => {
    if (gl.isContextLost()) throw Error('Graphics context lost. Reload the page to retry.')
    if (canvas.width!==ctx.canvas.width) {
      canvas.width=ctx.canvas.width
      canvas.height=ctx.canvas.height
      gl.viewport(0,0,canvas.width,canvas.height)
    }
    for(const k of ['eye','right','up','forward']) gl.uniform3fv(loc(k),cam[k])
    for(const k of ['focal','cy']) gl.uniform1f(loc(k),cam[k])
    gl.drawArrays(gl.TRIANGLES,0,3)
    ctx.drawImage(canvas,0,0,1080,1920)
  }
}
