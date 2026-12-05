// JPEG APP15 segments hold the portable JSON; image pixels remain a normal JPG.
// Splitting into segments avoids JPEG's 64 KiB per-segment limit for long saves.
const MAGIC = new TextEncoder().encode('DHSHEET_SAVE_V1\0')
const HEADER_LENGTH = MAGIC.length + 12
const CHUNK_SIZE = 65533 - HEADER_LENGTH
const MAX_SAVE_BYTES = 16 * 1024 * 1024
const MAX_IMAGE_BYTES = 40 * 1024 * 1024

function checksum(bytes: Uint8Array): number {
  let hash = 2166136261
  for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619) >>> 0
  return hash
}

export function readBlobBytes(blob: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('无法读取图片文件，请重新选择。'))
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer))
    reader.readAsArrayBuffer(blob)
  })
}

export function createJpegSaveSegments(json: string): Uint8Array[] {
  const bytes = new TextEncoder().encode(json)
  if (!bytes.length || bytes.length > MAX_SAVE_BYTES) {
    throw new Error('角色存档过大，无法写入图片。请缩小头像，或使用 JSON 导出。')
  }
  const count = Math.ceil(bytes.length / CHUNK_SIZE)
  const hash = checksum(bytes)
  return Array.from({ length: count }, (_, index) => {
    const chunk = bytes.subarray(index * CHUNK_SIZE, (index + 1) * CHUNK_SIZE)
    const segment = new Uint8Array(4 + HEADER_LENGTH + chunk.length)
    const view = new DataView(segment.buffer)
    segment.set([0xff, 0xef])
    view.setUint16(2, segment.length - 2)
    segment.set(MAGIC, 4)
    const offset = 4 + MAGIC.length
    view.setUint16(offset, index)
    view.setUint16(offset + 2, count)
    view.setUint32(offset + 4, bytes.length)
    view.setUint32(offset + 8, hash)
    segment.set(chunk, 4 + HEADER_LENGTH)
    return segment
  })
}

export async function attachJpegSave(jpeg: Blob, segments: Uint8Array[]): Promise<Blob> {
  const header = await readBlobBytes(jpeg.slice(0, 2))
  if (header[0] !== 0xff || header[1] !== 0xd8) throw new Error('浏览器未能生成有效的 JPG 图片。')
  return new Blob([jpeg.slice(0, 2), ...segments, jpeg.slice(2)], { type: 'image/jpeg' })
}

export function extractJpegSave(bytes: Uint8Array): string {
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error('图片文件超过 40 MB，请选择车卡器导出的原图。')
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('请选择车卡器导出的 JPG 原图文件。')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const chunks = new Map<number, Uint8Array>()
  let count = 0, size = 0, hash = 0
  for (let offset = 2; offset + 4 <= bytes.length;) {
    if (bytes[offset] !== 0xff) throw new Error('JPG 文件已损坏。')
    if (bytes[offset + 1] === 0xff) { offset++; continue }
    const marker = bytes[offset + 1]
    if (marker === 0xda || marker === 0xd9) break
    const length = view.getUint16(offset + 2)
    if (length < 2 || offset + 2 + length > bytes.length) throw new Error('JPG 文件不完整，请重新保存原图。')
    const start = offset + 4
    if (marker === 0xef && length >= 2 + HEADER_LENGTH && MAGIC.every((byte, i) => bytes[start + i] === byte)) {
      const header = start + MAGIC.length
      const index = view.getUint16(header)
      const total = view.getUint16(header + 2)
      const totalSize = view.getUint32(header + 4)
      const totalHash = view.getUint32(header + 8)
      if (!totalSize || totalSize > MAX_SAVE_BYTES || total !== Math.ceil(totalSize / CHUNK_SIZE) || index >= total || chunks.has(index)) {
        throw new Error('图片中的角色存档格式无效。')
      }
      if (chunks.size && (total !== count || totalSize !== size || totalHash !== hash)) throw new Error('图片中的角色存档不一致。')
      count = total; size = totalSize; hash = totalHash
      const chunk = bytes.subarray(start + HEADER_LENGTH, offset + 2 + length)
      if (chunk.length !== Math.min(CHUNK_SIZE, size - index * CHUNK_SIZE)) throw new Error('图片中的角色存档不完整。')
      chunks.set(index, chunk)
    }
    offset += length + 2
  }
  if (!chunks.size) throw new Error('这张图片没有角色存档，可能是截图或经过压缩。请在导出窗口选择「保存原图文件」，再导入该 JPG 文件。')
  if (chunks.size !== count) throw new Error('图片中的角色存档不完整，请重新保存原图文件。')
  const data = new Uint8Array(size)
  for (let index = 0; index < count; index++) data.set(chunks.get(index)!, index * CHUNK_SIZE)
  if (checksum(data) !== hash) throw new Error('图片中的角色存档已损坏，请重新保存原图文件。')
  return new TextDecoder('utf-8', { fatal: true }).decode(data)
}

export async function readJpegSave(file: Blob): Promise<string> {
  if (file.size > MAX_IMAGE_BYTES) throw new Error('图片文件超过 40 MB，请选择车卡器导出的原图。')
  return extractJpegSave(await readBlobBytes(file))
}
