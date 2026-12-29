import { fragment } from './light.js'
const vertex = `#version 300 es
out vec2 uv;
void main(){
  uv = vec2(gl_VertexID==1 ? 2. : 0., gl_VertexID==2 ? 2. : 0.);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`
let active
export function createEarth() {
  return (active ??= build())
}
async function build() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!gl) throw Error('Enable WebGL 2 in your browser to draw the globe.')
  const program = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc = (k) => gl.getUniformLocation(program, k)
  const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE)
  // Two single-channel arrays preserve coast and relief detail on 8K GPUs.
  async function texture(unit, name, uniform, atlas = false) {
    const side = Math.min(limit, 8192)
    const layers = atlas ? 4 : 1
    const target = atlas ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(target, gl.createTexture())
    const levels = Math.log2(side) + 1
    if (atlas) gl.texStorage3D(target, levels, gl.R8, side, side / 2, layers)
    else gl.texStorage2D(target, levels, gl.RGBA8, side, side / 2)
    for (let i = 0; i < layers; i++) {
      const src = '/assets/' + name + (atlas ? i : '') + (name === 'shore' ? '.png' : '.jpg')
      const response = await fetch(src)
      if (!response.ok) throw Error('Missing map layer ' + src)
      const image = await createImageBitmap(await response.blob(), {
        resizeWidth: side,
        resizeHeight: side / 2,
        colorSpaceConversion: 'none',
      })
      gl.activeTexture(gl.TEXTURE0 + unit)
      if (atlas)
        gl.texSubImage3D(target, 0, 0, 0, i, side, side / 2, 1, gl.RED, gl.UNSIGNED_BYTE, image)
      else gl.texSubImage2D(target, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, image)
      image.close()
      if (gl.getError() !== gl.NO_ERROR) throw Error('Could not load ' + src + ' in WebGL.')
    }
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(target)
    gl.uniform1i(loc(uniform), unit)
  }
  await texture(0, 'world', 'earth')
  await texture(2, 'shore', 'shore', true)
  await texture(3, 'relief', 'relief', true)
  await texture(4, 'cover', 'cover', true)
  let night
  function draw(ctx, cam) {
    gl.uniform1f(loc('bright'), cam.daylight ? 1 : 0)
    if (gl.isContextLost()) throw Error('Graphics context lost. Reload the page to retry.')
    if (canvas.width !== ctx.canvas.width) {
      canvas.width = ctx.canvas.width
      canvas.height = ctx.canvas.height
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    for (const k of ['eye', 'right', 'up', 'forward', 'sun']) gl.uniform3fv(loc(k), cam[k])
    for (const k of ['focal', 'cy', 'day']) gl.uniform1f(loc(k), cam[k])
    gl.uniform1f(loc('paper'), cam.paper ? 1 : 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    ctx.drawImage(canvas, 0, 0, 1080, 1920)
  }
  draw.loadNight = () => (night ??= texture(1, 'night', 'night'))
  return draw
}
