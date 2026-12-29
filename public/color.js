// Limited-range BT.709 I420. Canvas-backed VideoFrames can signal full range
// on some platforms. Specify all three planes and their range explicitly.
export function i420(rgba, w, h) {
  const n = w * h,
    out = new Uint8Array(n * 1.5)
  for (let j = 0, p = 0; j < n; j++, p += 4)
    out[j] = 16.5 + 0.182586 * rgba[p] + 0.614231 * rgba[p + 1] + 0.062007 * rgba[p + 2]
  let u = n,
    v = n * 1.25
  const stride = w * 4
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const a = y * stride + x * 4,
        b = a + stride
      const r = rgba[a] + rgba[a + 4] + rgba[b] + rgba[b + 4]
      const g = rgba[a + 1] + rgba[a + 5] + rgba[b + 1] + rgba[b + 5]
      const blue = rgba[a + 2] + rgba[a + 6] + rgba[b + 2] + rgba[b + 6]
      out[u++] = 128.5 + (-0.100644 * r - 0.338572 * g + 0.439216 * blue) / 4
      out[v++] = 128.5 + (0.439216 * r - 0.398942 * g - 0.040274 * blue) / 4
    }
  }
  return out
}
