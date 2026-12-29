import { random, smooth, mix, surface, tau } from './paint.js'
import { sub, cross, unit } from './geo.js'

// Every vertex is shared by the neighbouring triangles. Build once, so a seek
// to a particular frame has the same creases as forward playback.
function sheet() {
  const rand = random(802)
  const cols = 15,
    rows = 13,
    vertices = [],
    triangles = [],
    edges = []
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const x = ((j + (j === 0 || j === cols ? 0 : (rand() - 0.5) * 0.83)) / cols - 0.5) * 810
      const y = ((i + (i === 0 || i === rows ? 0 : (rand() - 0.5) * 0.84)) / rows - 0.5) * 700
      const a = Math.atan2(y, x),
        r = Math.hypot(x, y)
      const twist = a + 0.0048 * r + 0.22 * Math.sin(a * 4) + 0.16 * (rand() - 0.5)
      const phi = r / 163 + 0.23 * Math.sin(a * 3) + 0.13 * rand()
      const relief = rand() - 0.5
      const radius = 126 + relief * 75 + 12 * Math.sin(7 * a)
      const d = radius * Math.sin(phi)
      const crushed = [Math.cos(twist) * d * 1.2, Math.sin(twist) * d, Math.cos(phi) * radius]
      vertices.push({
        x,
        y,
        relief,
        crushed,
        delay: 0.1 * Math.sin(a * 3) + 0.09 * Math.sin(a - 0.44) + 0.0002 * r + 0.06 * rand(),
      })
      const k = vertices.length - 1,
        b = k - cols - 1
      if (i && j) {
        if (rand() < 0.5) triangles.push([b - 1, b, k], [b - 1, k, k - 1])
        else triangles.push([b - 1, b, k - 1], [k - 1, b, k])
      }
    }
  for (const tri of triangles)
    for (let i = 0; i < 3; i++) {
      const a = tri[i],
        b = tri[(i + 1) % 3]
      if (a < b)
        edges.push([a, b, Math.hypot(vertices[a].x - vertices[b].x, vertices[a].y - vertices[b].y)])
    }
  return { vertices, triangles, edges }
}

const mesh = sheet()
function fold(t) {
  const positions = mesh.vertices.map(({ x, y, relief, crushed, delay }) => {
    const local = smooth((t - 0.045 - delay * 0.77) / 0.7)
    const wave = Math.sin(local * Math.PI)
    const w = local + 0.049 * Math.sin((tau * Math.max(0, t - 0.63)) / 0.74) * smooth((t - 0.6) * 6)
    // Pull opposite corners first. A ridge travels out through the paper.
    const z =
      relief * mix(86, 5, local) +
      wave * (52 * Math.sin(x * 0.023 + y * 0.013 + 4 * t) + 44 * Math.cos(y * 0.026 - 6 * t))
    return [mix(crushed[0], x, w), mix(crushed[1], y, w), mix(crushed[2], z, local)]
  })
  // Relax edge lengths to limit stretching when one corner opens before another.
  for (let step = 0; step < 5; step++)
    for (const [a, b, length] of mesh.edges) {
      const p = positions[a],
        q = positions[b],
        v = sub(p, q)
      const correction = 0.29 * (1 - length / Math.max(1, Math.hypot(...v)))
      for (let k = 0; k < 3; k++) {
        p[k] -= v[k] * correction
        q[k] += v[k] * correction
      }
    }
  const data = []
  for (const tri of mesh.triangles) {
    const [a, b, c] = tri.map((i) => positions[i])
    const normal = unit(cross(sub(b, a), sub(c, a)))
    for (const i of tri) {
      const { x, y } = mesh.vertices[i]
      data.push(...positions[i], x / 810 + 0.5, y / 700 + 0.5, ...normal)
    }
  }
  return new Float32Array(data)
}
const poses = Array.from({ length: 23 }, (_, i) => fold(i / 22))
const vert = `#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec2 uv;
layout(location=2) in vec3 normal;
out vec2 coord;
flat out vec3 n;
void main(){
  gl_Position=vec4(p.x/480.,-p.y/430.,-p.z/500.,1.-p.z/1900.);
  coord=uv; n=normal;
}`
const frag = `#version 300 es
precision highp float;
uniform sampler2D art;
in vec2 coord;
flat in vec3 n;
out vec4 outColor;
void main(){
  vec4 paper=texture(art,coord);
  if(paper.a<.2)discard;
  vec3 face=n.z<0.?-n:n;
  vec3 ink=n.z<0.?mix(vec3(.98,.905,.74),paper.rgb,.1):paper.rgb;
  float angle=dot(face,normalize(vec3(-.56,-.64,.76)));
  float tone=clamp(.39+.91*angle,.24,1.24);
  vec3 lit=ink*tone+vec3(.15,.14,.122)*smoothstep(.69,.97,angle);
  outColor=vec4(lit,paper.a);
}`

// Depth testing hides the folded-back parts. Composite the entire silhouette
// once, including its shadow, whether crushed or lying flat.
export function makePress() {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 860
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    depth: true,
    antialias: true,
    premultipliedAlpha: false,
  })
  if (!gl) throw Error('Enable WebGL 2 for paper effects.')
  const program = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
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
  gl.enable(gl.DEPTH_TEST)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  for (const [i, n, offset] of [
    [0, 3, 0],
    [1, 2, 12],
    [2, 3, 20],
  ]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, offset)
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const cached = surface(960, 860)
  let prev, pose
  return (ctx, art, x, y, scale, angle, index) => {
    if (gl.isContextLost()) throw Error('Paper renderer lost its graphics context. Reload to retry.')
    if (art !== prev || pose !== index) {
      if (art !== prev) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.bufferData(gl.ARRAY_BUFFER, poses[index], gl.STREAM_DRAW)
      gl.drawArrays(gl.TRIANGLES, 0, poses[index].length / 8)
      cached.clearRect(0, 0, 960, 860)
      cached.drawImage(canvas, 0, 0)
      prev = art
      pose = index
    }
    const open = smooth(index / 22)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle - 0.47 * (1 - open) + 0.19 * Math.cos(index * 0.38) * (1 - open))
    const s = scale * (1 + 0.23 * (1 - open) + 0.032 * Math.sin(Math.PI * smooth((index - 15) / 7)))
    ctx.scale(s, s)
    ctx.shadowColor = '#010617cc'
    ctx.shadowBlur = ((42 - 18 * open) * ctx.canvas.width) / 1080
    ctx.shadowOffsetY = ((43 - 25 * open) * ctx.canvas.width) / 1080
    ctx.drawImage(cached.canvas, -480, -430)
    ctx.restore()
  }
}
