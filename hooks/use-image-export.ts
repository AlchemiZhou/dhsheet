import { useCallback, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import type { SheetData } from '@/lib/sheet-data'
import type { CharacterImagePage } from '@/character/image-export/generate'

export type ImageExportState =
  | { status: 'generating'; page: number }
  | { status: 'ready'; pages: CharacterImagePage[] }
  | { status: 'failed'; message: string }

export function useImageExport({ formData, preparation, setIsPrintingAll, setReferencePrintOverride }: {
  formData: SheetData
  preparation: RefObject<Promise<void> | undefined>
  setIsPrintingAll: (value: boolean) => void
  setReferencePrintOverride: (value: boolean | undefined) => void
}) {
  const [state, setState] = useState<ImageExportState | null>(null)
  const busy = useRef(false)
  const lastFromPreview = useRef(false)
  const exportImages = useCallback(async (fromPreview = false) => {
    if (busy.current) return
    busy.current = true
    lastFromPreview.current = fromPreview
    try {
      flushSync(() => setState({ status: 'generating', page: 0 }))
      if (preparation.current) await preparation.current
      flushSync(() => { setIsPrintingAll(true); setReferencePrintOverride(true) })
      const { createCharacterImages } = await import('@/character/image-export/generate')
      const pages = await createCharacterImages(formData, page => setState({ status: 'generating', page }))
      setState({ status: 'ready', pages })
    } catch (error) {
      setState({ status: 'failed', message: error instanceof Error ? error.message : String(error) })
    } finally {
      setReferencePrintOverride(undefined)
      if (!fromPreview) setIsPrintingAll(false)
      busy.current = false
    }
  }, [formData, preparation, setIsPrintingAll, setReferencePrintOverride])
  return {
    imageExportState: state,
    exportImages,
    closeImages: () => { if (!busy.current) setState(null) },
    retryImages: () => { void exportImages(lastFromPreview.current) },
  }
}
