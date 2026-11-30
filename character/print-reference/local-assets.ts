// Only published artwork and layout assets are persisted. Character data and
// third-party URLs never enter the site's asset cache.
const CACHE_NAME = 'dhsheet-print-assets-v1'
const REVISION = process.env.NEXT_PUBLIC_PRINT_ASSET_REVISION || 'local'
const inFlight = new Map<string, Promise<Blob>>()

async function publicAssetCache(url: URL): Promise<Cache | undefined> {
  const base = new URL((process.env.NEXT_PUBLIC_BASE_PATH || '.') + '/', document.baseURI)
  if (url.origin !== base.origin || url.search || !['image/', 'print-templates/', 'domain-labels/'].some(
    folder => url.pathname.startsWith(base.pathname + folder))) return
  try {
    return await window.caches?.open(CACHE_NAME)
  } catch {
    // Private browsers can block persistent storage; the open tab still keeps its own copy.
    return
  }
}

async function readBlob(url: URL): Promise<Blob> {
  const cache = await publicAssetCache(url)
  const hit = await cache?.match(url.href).catch(() => undefined)
  if (hit?.headers.get('x-dhsheet-revision') === REVISION) return hit.blob()

  const controller = typeof AbortController === 'function' ? new AbortController() : undefined
  const timeout = controller && window.setTimeout(() => controller.abort(), 45000)
  let blob: Blob
  try {
    const response = await fetch(url.href, {
      credentials: 'same-origin',
      cache: hit ? 'reload' : 'default',
      signal: controller?.signal,
    })
    if (!response.ok) throw new Error('资源下载失败（' + response.status + '）')
    blob = await response.blob()
  } finally {
    window.clearTimeout(timeout)
  }
  if (!blob.size || blob.type.includes('text/html')) throw new Error('资源内容无效')
  if (cache) {
    await cache.put(url.href, new Response(blob, {
      headers: { 'content-type': blob.type, 'x-dhsheet-revision': REVISION },
    })).catch(() => {}) // A full cache must not discard the downloaded bytes.
  }
  return blob
}

export function readLocalPrintAsset(source: string): Promise<Blob> {
  const url = new URL(source, document.baseURI)
  const existing = inFlight.get(url.href)
  if (existing) return existing
  const pending = readBlob(url).finally(() => inFlight.delete(url.href))
  inFlight.set(url.href, pending)
  return pending
}
