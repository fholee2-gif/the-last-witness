/* Generates the PWA icons as PNG files with no external dependencies.
   Run: node scripts/make-icons.mjs */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'icons')
mkdirSync(outDir, { recursive: true })

/* ------------------------------- PNG writer ------------------------------ */
const crcTable = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([length, typeBuf, data, crcBuf])
}

function encodePng(width, height, rgba) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/* ------------------------------- Drawing -------------------------------- */
const SS = 1024

function makeCanvas() {
  return new Uint8ClampedArray(SS * SS * 4)
}

function blend(buf, x, y, [r, g, b, a]) {
  if (x < 0 || y < 0 || x >= SS || y >= SS || a <= 0) return
  const i = (y * SS + x) * 4
  const alpha = a / 255
  const dstA = buf[i + 3] / 255
  const outA = alpha + dstA * (1 - alpha)
  if (outA <= 0) return
  buf[i] = (r * alpha + buf[i] * dstA * (1 - alpha)) / outA
  buf[i + 1] = (g * alpha + buf[i + 1] * dstA * (1 - alpha)) / outA
  buf[i + 2] = (b * alpha + buf[i + 2] * dstA * (1 - alpha)) / outA
  buf[i + 3] = outA * 255
}

function fill(buf, colorFn) {
  for (let y = 0; y < SS; y++) {
    for (let x = 0; x < SS; x++) {
      const color = colorFn(x, y)
      if (color) blend(buf, x, y, color)
    }
  }
}

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smooth = (edge0, edge1, v) => {
  const t = clamp01((v - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function drawIcon({ maskable = false } = {}) {
  const buf = makeCanvas()
  const scale = maskable ? 0.76 : 1
  const cx = SS * 0.435
  const cy = SS * 0.42
  const R = SS * 0.265 * scale
  const ring = SS * 0.052 * scale

  // Background: deep midnight gradient with a warm glow behind the lens.
  fill(buf, (x, y) => {
    const t = y / SS
    const r = 7 + 16 * (1 - t)
    const g = 11 + 20 * (1 - t)
    const b = 17 + 26 * (1 - t)
    const d = Math.hypot(x - cx, y - cy) / (SS * 0.75)
    const glow = Math.max(0, 1 - d) ** 2 * 26
    return [r + glow * 0.9, g + glow * 0.62, b + glow * 0.2, 255]
  })

  // Rain-like vertical streaks for atmosphere.
  fill(buf, (x, y) => {
    const lane = Math.floor(x / (SS * 0.055))
    const offset = (lane * 137) % SS
    const inStreak = Math.abs(((x + offset) % (SS * 0.055)) - SS * 0.0275) < SS * 0.0016
    const fade = Math.max(0, 1 - Math.abs(y - (offset * 1.7) % SS) / (SS * 0.5))
    return inStreak ? [150, 170, 190, 7 * fade] : null
  })

  // Lens interior.
  fill(buf, (x, y) => {
    const d = Math.hypot(x - cx, y - cy)
    if (d > R - ring * 0.55) return null
    const t = clamp01((y - (cy - R)) / (2 * R))
    return [10, 15, 22, 235 * (1 - t * 0.35)]
  })

  // Amber magnifier ring.
  fill(buf, (x, y) => {
    const d = Math.hypot(x - cx, y - cy)
    const band = smooth(R - ring, R - ring * 0.82, d) * (1 - smooth(R - ring * 0.18, R, d))
    if (band <= 0) return null
    const t = clamp01((x - (cx - R) + (y - (cy - R))) / (4 * R))
    return [232 - 40 * t, 178 - 45 * t, 92 - 35 * t, 255 * band]
  })

  // Handle.
  const hx0 = cx + R * 0.70
  const hy0 = cy + R * 0.70
  const hx1 = cx + R * 1.52
  const hy1 = cy + R * 1.52
  const hw = SS * 0.045 * scale
  fill(buf, (x, y) => {
    const dx = hx1 - hx0
    const dy = hy1 - hy0
    const len2 = dx * dx + dy * dy
    const t = clamp01(((x - hx0) * dx + (y - hy0) * dy) / len2)
    const px = hx0 + dx * t
    const py = hy0 + dy * t
    const d = Math.hypot(x - px, y - py)
    const inside = 1 - smooth(hw * 0.75, hw, d)
    if (inside <= 0) return null
    const cap = 1 - smooth(0.82, 1, t)
    return [196, 138, 62, 255 * inside * (0.35 + 0.65 * cap)]
  })

  // Highlight arc on the glass.
  fill(buf, (x, y) => {
    const d = Math.hypot(x - cx, y - cy)
    if (d < R - ring * 0.7 || d > R - ring * 0.25) return null
    const angle = Math.atan2(y - cy, x - cx)
    if (angle > -2.2 || angle < -2.9) return null
    return [230, 235, 245, 90]
  })

  // Keyhole: the witness who saw too much.
  const kx = cx
  const ky = cy - R * 0.18
  const kr = R * 0.2
  fill(buf, (x, y) => {
    const d = Math.hypot(x - kx, y - ky)
    return d < kr ? [244, 232, 208, 245] : null
  })
  const stemTop = ky + kr * 0.5
  const stemBottom = ky + R * 0.62
  const topHalf = kr * 0.52
  const bottomHalf = kr * 0.95
  const inStem = (x, y) => {
    if (y < stemTop || y > stemBottom) return false
    const t = (y - stemTop) / (stemBottom - stemTop)
    const half = topHalf + (bottomHalf - topHalf) * t
    return Math.abs(x - kx) <= half
  }
  fill(buf, (x, y) => (inStem(x, y) ? [244, 232, 208, 245] : null))

  // Vignette.
  fill(buf, (x, y) => {
    const d = Math.hypot(x - SS / 2, y - SS / 2) / (SS * 0.72)
    const v = smooth(0.55, 1.05, d)
    return [0, 0, 0, 150 * v]
  })

  return buf
}

function resize(src, dstSize) {
  const dst = new Uint8ClampedArray(dstSize * dstSize * 4)
  const ratio = SS / dstSize
  for (let y = 0; y < dstSize; y++) {
    for (let x = 0; x < dstSize; x++) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      let count = 0
      const sx0 = Math.floor(x * ratio)
      const sy0 = Math.floor(y * ratio)
      const sx1 = Math.floor((x + 1) * ratio)
      const sy1 = Math.floor((y + 1) * ratio)
      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          const i = (sy * SS + sx) * 4
          const alpha = src[i + 3] / 255
          r += src[i] * alpha
          g += src[i + 1] * alpha
          b += src[i + 2] * alpha
          a += alpha
          count++
        }
      }
      const o = (y * dstSize + x) * 4
      if (a > 0) {
        dst[o] = r / a
        dst[o + 1] = g / a
        dst[o + 2] = b / a
      }
      dst[o + 3] = (a / count) * 255
    }
  }
  return dst
}

const normal = drawIcon()
const maskable = drawIcon({ maskable: true })

const targets = [
  ['icon-512.png', normal, 512],
  ['icon-192.png', normal, 192],
  ['icon-maskable-512.png', maskable, 512],
  ['apple-touch-icon.png', maskable, 180],
  ['favicon-64.png', normal, 64],
]

for (const [name, buffer, size] of targets) {
  const rgba = resize(buffer, size)
  writeFileSync(join(outDir, name), encodePng(size, size, rgba))
  console.log(`wrote icons/${name} (${size}x${size})`)
}
