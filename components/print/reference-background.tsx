import { prefersPDFFileExport } from '@/lib/mobile-viewport'
import { referenceBackgroundSources } from '@/character/print-reference/asset-plan'
import { usePrintAsset } from './local-print-assets'

export function ReferenceBackground({ asset, alt }: { asset: string; alt: string }) {
  const mobile = typeof window !== 'undefined' && prefersPDFFileExport(window)
  const [preferred, alternate] = referenceBackgroundSources(asset, mobile)
  const primary = usePrintAsset(preferred, alternate)
  const fallback = usePrintAsset(alternate)
  const compact = usePrintAsset(mobile ? preferred : alternate)
  return <img
    key={primary}
    className="reference-background"
    src={primary}
    alt={alt}
    loading="eager"
    data-print-retry-src={compact}
    onError={event => {
      const image = event.currentTarget
      if (primary !== fallback && image.getAttribute('src') === primary) image.src = fallback
    }}
  />
}
