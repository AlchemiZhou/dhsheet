import { afterEach, describe, expect, it, vi } from 'vitest'
import { readLocalPrintAsset } from '../local-assets'

const imageUrl = new URL('./image/sample.webp', document.baseURI).href
const response = () => new Response(new Blob(['image'], { type: 'image/webp' }))
function mockCache() {
  const records = new Map<string, Response>()
  const cache = {
    match: vi.fn(async (key: string) => records.get(key)?.clone()),
    put: vi.fn(async (key: string, value: Response) => { records.set(key, value) }),
  }
  vi.stubGlobal('caches', { open: vi.fn(async () => cache) })
  return { cache, records }
}
afterEach(() => vi.unstubAllGlobals())

describe('local print assets', () => {
  it('downloads a public asset once and can read it with the network disconnected', async () => {
    const { cache } = mockCache()
    const fetch = vi.fn(async () => response())
    vi.stubGlobal('fetch', fetch)
    const [a,b] = await Promise.all([readLocalPrintAsset(imageUrl), readLocalPrintAsset(imageUrl)])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(a).toBe(b)
    expect(cache.put).toHaveBeenCalledOnce()
    fetch.mockRejectedValue(new Error('offline'))
    expect((await readLocalPrintAsset(imageUrl)).size).toBe(a.size)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('replaces an obsolete asset only after receiving a valid response', async () => {
    const { records } = mockCache()
    const old = new Response('old', { headers: { 'x-dhsheet-revision': 'old' } })
    records.set(imageUrl, old)
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response('missing', { headers: { 'content-type': 'text/html' } }))
      .mockResolvedValueOnce(response())
    vi.stubGlobal('fetch', fetch)
    await expect(readLocalPrintAsset(imageUrl)).rejects.toThrow('资源内容无效')
    expect(records.get(imageUrl)).toBe(old)
    await readLocalPrintAsset(imageUrl)
    expect(records.get(imageUrl)).not.toBe(old)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('keeps the file usable in memory when persistent storage is blocked', async () => {
    vi.stubGlobal('caches', { open: async () => { throw new Error('blocked') } })
    vi.stubGlobal('fetch', vi.fn(async () => response()))
    expect((await readLocalPrintAsset(imageUrl)).size).toBeGreaterThan(0)
  })

  it('keeps external assets and URLs outside the public artwork folders out of persistent storage', async () => {
    const { cache } = mockCache()
    vi.stubGlobal('fetch', vi.fn(async () => response()))
    await readLocalPrintAsset('https://other.example/art.jpg')
    await readLocalPrintAsset(new URL('./my-portrait.png', document.baseURI).href)
    expect(cache.put).not.toHaveBeenCalled()
  })
})
