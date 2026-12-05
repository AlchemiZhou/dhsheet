import { describe, expect, it } from 'vitest'
import { attachJpegSave, createJpegSaveSegments, extractJpegSave, readBlobBytes } from '../jpeg-save'
import { readCharacterImage } from '../recovery'
import { defaultSheetData } from '@/lib/default-sheet-data'

const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9])], { type: 'image/jpeg' })

describe('portable character saves inside JPG originals', () => {
  it('round-trips unicode, long stories and inline portraits across multiple APP15 segments', async () => {
    const payload = JSON.stringify({ ...defaultSheetData, name: '范德 ⚔️', characterBackground: '背景与关系'.repeat(20000), characterImage: 'data:image/png;base64,AAAA' })
    const segments = createJpegSaveSegments(payload)
    expect(segments.length).toBeGreaterThan(1)
    const image = await attachJpegSave(jpeg, segments)
    const bytes = await readBlobBytes(image)
    expect(image.type).toBe('image/jpeg')
    expect(extractJpegSave(bytes)).toBe(payload)
    expect([...bytes.slice(-9)]).toEqual([...await readBlobBytes(jpeg.slice(2))])
    const validated = await readCharacterImage(image)
    expect(validated.valid).toBe(true)
    expect(validated.data?.name).toBe('范德 ⚔️')
    expect(validated.data?.characterImage).toBe('data:image/png;base64,AAAA')
  })

  it('validates and migrates recovered data before it can enter a save', async () => {
    const image = await attachJpegSave(jpeg, createJpegSaveSegments('{"arbitrary":"object"}'))
    expect((await readCharacterImage(image)).valid).toBe(false)
  })

  it('explains why a re-encoded picture without save data cannot be restored', async () => {
    expect(() => extractJpegSave(new Uint8Array([1, 2, 3]))).toThrow('JPG')
    expect(() => extractJpegSave(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]))).toThrow('压缩')
    await expect(readCharacterImage(jpeg)).rejects.toThrow('保存原图文件')
  })

  it('rejects missing, duplicate, corrupt and truncated segments without restoring partial data', async () => {
    const segments = createJpegSaveSegments(JSON.stringify({ text: 'a'.repeat(150000) }))
    const missing = await attachJpegSave(jpeg, segments.slice(1))
    expect(() => extractJpegSave(new Uint8Array(40 * 1024 * 1024 + 1))).toThrow('40 MB')
    expect(() => createJpegSaveSegments('a'.repeat(16 * 1024 * 1024 + 1))).toThrow('存档过大')
    await expect(readCharacterImage(missing)).rejects.toThrow('不完整')
    await expect(readCharacterImage(await attachJpegSave(jpeg, [...segments, segments[0]]))).rejects.toThrow('格式无效')
    const corrupt = segments.map(segment => segment.slice())
    corrupt[1][corrupt[1].length - 1] ^= 1
    await expect(readCharacterImage(await attachJpegSave(jpeg, corrupt))).rejects.toThrow('已损坏')
    const bytes = await readBlobBytes(await attachJpegSave(jpeg, segments))
    expect(() => extractJpegSave(bytes.slice(0, 100))).toThrow('不完整')
  })
})
