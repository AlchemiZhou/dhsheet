import { describe, expect, it, vi } from 'vitest'
import type { ExtendedStandardCard } from '@/card/card-types'
import { DEFAULT_PAGE_VISIBILITY } from '@/character/page-visibility'
import { defaultSheetData } from '@/lib/default-sheet-data'
import { collectPrintAssets } from '../asset-plan'

vi.mock('@/card', () => ({ getBuiltinStandardCards: () => [
  { type: 'domain', class: 'codex', name: '示例', imageUrl: '/current.webp' },
] }))

const profession = { standarized: true, type: 'profession', id: 'bard', name: '吟游诗人', class: 'bard', cardSelectDisplay: {} }
const domain = { ...profession, type: 'domain', id: 'old', name: '示例', class: 'codex', imageUrl: '/old.webp' }
const sheet = { ...defaultSheetData, cards: [profession, domain], inventory_cards: [] }

describe('assets for local character export', () => {
  it('prepares both sheets and the selected card, including the fallback for an older save', () => {
    const groups = collectPrintAssets(sheet, true, false).map(group => group.sources)
    expect(groups).toContainEqual(['./print-templates/mobile/bard-1.png', './print-templates/bard-1.webp'])
    expect(groups).toContainEqual(['./print-templates/mobile/bard-2.png', './print-templates/bard-2.webp'])
    expect(groups).toContainEqual(['./image/old.webp', './image/current.webp'])
    expect(groups).toContainEqual(['./domain-labels/codex.png'])
    expect(groups.flat().some(url => url.includes('warrior'))).toBe(false)
  })

  it('uses desktop templates, prepares an enabled companion and skips images already in the save', () => {
    const groups = collectPrintAssets({
      ...sheet, cards: [profession], characterImage: 'data:image/png;base64,AA',
      companionImage: 'https://example.org/wolf.png', pageVisibility: { ...DEFAULT_PAGE_VISIBILITY, rangerCompanion: true },
    }, false, false).map(group => group.sources)
    expect(groups).toContainEqual(['./print-templates/ranger-companion.webp', './print-templates/mobile/ranger-companion.png'])
    expect(groups).toContainEqual(['https://example.org/wolf.png'])
    expect(groups.flat().some(url => url.startsWith('data:'))).toBe(false)
  })

  it('prefers artwork already on the device for inventory cards and respects text mode', () => {
    const stored: ExtendedStandardCard = { ...domain, hasLocalImage: true, batchId: 'pack' }
    const withInventory = { ...sheet, cards: [profession], inventory_cards: [stored] }
    expect(collectPrintAssets(withInventory, false, false)).toContainEqual({
      storedCard: { id: 'old', batchId: 'pack' }, sources: ['./image/old.webp', './image/current.webp'],
    })
    const text = collectPrintAssets(withInventory, false, true).flatMap(group => group.sources)
    expect(text).toContain('./domain-labels/codex.png')
    expect(text).not.toContain('./image/old.webp')
  })
})
