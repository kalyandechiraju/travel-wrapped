import { lstat, readFile } from 'node:fs/promises'

export const cache = new URL('../.stickers/', import.meta.url)

export async function cachedPng(file) {
  try {
    const stat = await lstat(file)
    if (!stat.isFile() || stat.size > 15 * 1024 * 1024) return null
    const bytes = await readFile(file)
    if (bytes.toString('hex', 0, 8) !== '89504e470d0a1a0a') return null
    if (bytes.subarray(-8).toString('hex') !== '49454e44ae426082') return null
    return bytes
  } catch {
    return null
  }
}
