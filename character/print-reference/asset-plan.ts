import type { SheetData } from '@/lib/sheet-data'
import type { StandardCard, ExtendedStandardCard } from '@/card/card-types'
import { getBuiltinStandardCards } from '@/card'
import { getDomainCardLabel } from '@/card/display/domain-label'
import { resolveProfessionPresetId } from '@/character/profession-setup/catalog'
import { getBasePath, getCardImageUrl } from '@/lib/utils'
import { getPrintableCards } from './cards'

export const printFontUrl = () => getBasePath() + '/print-templates/form-ink.woff2'

export function referenceBackgroundSources(asset: string, compact: boolean): string[] {
  const folder = getBasePath() + '/print-templates/'
  const png = folder + 'mobile/' + asset + '.png'
  const webp = folder + asset + '.webp'
  return compact ? [png, webp] : [webp, png]
}

/** Older saves may use a retired image path or card ID. */
export function matchingBuiltinArtwork(card: StandardCard, builtin = getBuiltinStandardCards()): string | undefined {
  const matches = builtin.filter(other => other.type === card.type && other.class === card.class &&
    other.name === card.name && other.imageUrl)
  return matches.length === 1 ? getCardImageUrl(matches[0]) : undefined
}

type AssetFields = Pick<SheetData, 'cards' | 'inventory_cards' | 'pageVisibility' | 'characterImage' | 'companionImage'>

export interface PrintAssetGroup {
  sources: string[]
  storedCard?: { id: string; batchId?: string }
}

export function collectPrintAssets(sheet: AssetFields, compact: boolean, textOnly: boolean): PrintAssetGroup[] {
  const groups = new Map<string, PrintAssetGroup>()
  function add(candidates: (string | undefined)[], storedCard?: PrintAssetGroup['storedCard']) {
    const sources = [...new Set(candidates.filter((url): url is string => !!url))]
    if (/^(data:|blob:)/i.test(sources[0] || '')) sources.length = 0
    if (sources.length || storedCard) {
      const group = { sources, storedCard }
      groups.set(JSON.stringify(group), group)
    }
  }

  add([printFontUrl()])
  const profession = resolveProfessionPresetId(sheet.cards?.[0])
  if (profession) {
    add(referenceBackgroundSources(profession + '-1', compact))
    add(referenceBackgroundSources(profession + '-2', compact))
    add([getBasePath() + '/print-templates/profession-headers/' + profession + '.webp'])
  }
  add([sheet.characterImage])
  if (sheet.pageVisibility?.rangerCompanion) {
    add(referenceBackgroundSources('ranger-companion', compact))
    add([sheet.companionImage])
  }

  const cards = getPrintableCards(sheet)
  const builtin = !textOnly && cards.length ? getBuiltinStandardCards() : []
  const placeholder = getCardImageUrl(undefined)
  for (const card of cards) {
    const ribbon = getDomainCardLabel(card)?.asset
    if (ribbon) add([getBasePath() + ribbon])
    if (!textOnly) {
      const primary = getCardImageUrl(card)
      const storedCard = card.hasLocalImage && card.id ? { id: card.id, batchId: (card as ExtendedStandardCard).batchId } : undefined
      add([primary === placeholder ? undefined : primary, matchingBuiltinArtwork(card, builtin)], storedCard)
    }
  }
  return [...groups.values()]
}
