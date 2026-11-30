import '@testing-library/jest-dom/vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { APP_PREFERENCES_STORAGE_KEY, getAppPreferences } from '@/lib/app-preferences'
import { ImageCard } from '@/components/ui/image-card'
import { SimpleImageCard } from '@/components/ui/simple-image-card'
import { CardHoverPreview } from '@/components/ui/card-hover-preview'
import { PrintImageCard } from '@/components/ui/print-image-card'
import { CompleteAncestryCardView } from '@/components/ui/complete-ancestry-card'
import { createCompleteAncestryCard } from '@/character/ancestry/complete-card'
import { createEmptyCard } from '@/card/card-types'
import * as imageUtils from '@/lib/utils'

const card = {
  ...createEmptyCard('domain'),
  id: 'art-test',
  name: '测试卡牌',
  description: '仍然可以阅读的规则文字',
}
describe('card artwork', () => {
  it('shows illustrations across the sheet even when an older installation hid them', async () => {
    const prefs = getAppPreferences()
    localStorage.setItem(APP_PREFERENCES_STORAGE_KEY, JSON.stringify({ ...prefs, ui: { ...prefs.ui, cardArtworkEnabled: false } }))
    expect(getAppPreferences().ui).not.toHaveProperty('cardArtworkEnabled')
    const imageSpy = vi.spyOn(imageUtils, 'getCardImageUrlAsync').mockResolvedValue('/test-art.webp')
    const first = { ...card, type: 'ancestry', class: '精灵', level: 1 },
      second = { ...card, type: 'ancestry', class: '精灵', id: 'second', level: 2 }
    try {
      const { container } = render(
        <>
          <ImageCard card={card} onClick={() => {}} isSelected={false} />
          <SimpleImageCard card={card} onClick={() => {}} isSelected={false} />
          <CardHoverPreview card={card} />
          <PrintImageCard card={card} />
          <CompleteAncestryCardView card={createCompleteAncestryCard(first, second)!} />
        </>,
      )
      await waitFor(() => expect(container.querySelectorAll('img').length).toBeGreaterThanOrEqual(5))
      expect(screen.getAllByText(card.description).length).toBeGreaterThan(0)
    } finally {
      imageSpy.mockRestore()
      localStorage.removeItem(APP_PREFERENCES_STORAGE_KEY)
    }
  })
})
