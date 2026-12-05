import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { collectPrintAssets, type PrintAssetGroup } from '@/character/print-reference/asset-plan'
import { useUnifiedCardStore } from '@/card/stores/unified-card-store'
import { readLocalPrintAsset } from '@/character/print-reference/local-assets'
import type { SheetData } from '@/lib/sheet-data'

export type LocalExportStatus = 'preparing' | 'ready' | 'incomplete'
const emptyUrls = new Map<string, string>()

async function hasStoredArtwork(card: NonNullable<PrintAssetGroup['storedCard']>): Promise<boolean> {
  if (card.batchId) {
    const store = useUnifiedCardStore.getState()
    return store.imageService.initialized && Boolean(await store.getImageUrl(card.id, card.batchId))
  }
  const { getImageBlobFromDB } = await import('@/app/card-editor/utils/image-db-helpers')
  return Boolean(await getImageBlobFromDB(card.id))
}

export function useLocalExportResources(sheet: SheetData, enabled: boolean, compact: boolean, textOnly: boolean) {
  const { cards, inventory_cards, pageVisibility, characterImage, companionImage } = sheet
  // Use the paths as the effect key; editing character prose does not start another download.
  const key = useMemo(() => enabled ? JSON.stringify(collectPrintAssets({
    cards, inventory_cards, pageVisibility, characterImage, companionImage,
  }, compact, textOnly)) : '', [enabled, cards, inventory_cards, pageVisibility, characterImage, companionImage, compact, textOnly])
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt(n => n + 1), [])
  const [result, setResult] = useState<{ key: string; urls: ReadonlyMap<string, string>; status: LocalExportStatus }>()
  const preparation = useRef<Promise<void> | undefined>(undefined)
  const retained = useRef(new Map<string, string>())

  useEffect(() => {
    const urls = retained.current
    return () => {
      for (const href of urls.values()) URL.revokeObjectURL(href)
      urls.clear()
    }
  }, [])

  useEffect(() => {
    if (!key) return
    let active = true
    const groups: PrintAssetGroup[] = JSON.parse(key)
    const pool = retained.current
    const urls = new Map<string, string>()
    const needed = new Set(groups.flatMap(group => group.sources))
    for (const [source, href] of pool) {
      if (needed.has(source)) urls.set(source, href)
      else {
        URL.revokeObjectURL(href)
        pool.delete(source)
      }
    }
    setResult({ key, urls, status: 'preparing' })

    async function prepareGroup({ sources: candidates, storedCard }: PrintAssetGroup) {
      if (storedCard && await hasStoredArtwork(storedCard).catch(() => false)) return
      for (const candidate of candidates) {
        if (pool.has(candidate) || new URL(candidate, document.baseURI).protocol === 'file:') return
        try {
          const blob = await readLocalPrintAsset(candidate)
          if (!active) return
          const href = pool.get(candidate) ?? URL.createObjectURL(blob)
          pool.set(candidate, href)
          urls.set(candidate, href)
          return
        } catch (error) {
          if (!active) return
          if (candidate === candidates[candidates.length - 1]) throw error
        }
      }
    }

    const success = (job: Promise<unknown>) => job.then(() => true, () => false)
    const assets = Promise.all(groups.map(group => success(prepareGroup(group))))
    preparation.current = assets.then(() => {
      if (active) setResult({ key, urls: new Map(urls), status: 'preparing' })
    })
    // Each exporter can start as soon as the assets are ready, even when the
    // other format's code is still downloading.
    void Promise.all([
      assets.then(results => results.every(Boolean)),
      success(import('@/character/print-reference/pdf-file')),
      success(import('@/lib/html-exporter')),
      success(import('@/character/image-export/generate')),
    ]).then(results => {
      if (active) setResult({ key, urls: new Map(urls), status: results.every(Boolean) ? 'ready' : 'incomplete' })
    })
    return () => {
      active = false
      preparation.current = undefined
    }
  }, [key, attempt])

  const current = result?.key === key ? result : undefined
  const status = current?.status ?? 'preparing'
  useEffect(() => {
    if (status !== 'incomplete') return
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [status, retry])

  return { urls: current?.urls ?? emptyUrls, status, retry, preparation }
}
