import { afterEach, describe, expect, it, vi } from 'vitest'
import { waitForPrintImages } from '../print-images'
import { printSheetPDF } from '../print-document'
import { useSheetAppearanceStore } from '@/lib/sheet-appearance-store'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('explicit PDF palettes', () => {
  it('retries a locally prepared template using the original object URL', async () => {
    vi.useFakeTimers()
    try {
      const root = document.createElement('div')
      const img = root.appendChild(document.createElement('img'))
      const source = 'blob:https://example.org/template'
      img.dataset.printRetrySrc = source
      Object.defineProperties(img, { complete: { value: true }, naturalWidth: { value: 0, configurable: true } })
      const ready = waitForPrintImages(root)
      expect(img.getAttribute('src')).toBe(source)
      Object.defineProperty(img, 'naturalWidth', { value: 1588 })
      await vi.advanceTimersByTimeAsync(100)
      await ready
    } finally {
      vi.useRealTimers()
    }
  })
  it('waits for late print images and prevents printing a missing asset', async () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div class="print-pages-scroll-content"><img alt="战士角色卡"></div>'
    try {
      vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { callback(0); return 0 })
      const print = vi.spyOn(window, 'print').mockImplementation(() => {})
      const image = document.querySelector('img')!
      Object.defineProperties(image, { complete: { value: true }, naturalWidth: { value: 0, configurable: true } })
      const failure = expect(printSheetPDF()).rejects.toThrow('战士角色卡')
      await vi.advanceTimersByTimeAsync(30_100)
      await failure
      expect(print).not.toHaveBeenCalled()
      const retry = printSheetPDF()
      await vi.advanceTimersByTimeAsync(100)
      Object.defineProperty(image, 'naturalWidth', { value: 100 })
      await vi.advanceTimersByTimeAsync(100)
      await retry
      expect(print).toHaveBeenCalledTimes(1)
    } finally {
      document.body.innerHTML = ''
      vi.useRealTimers()
    }
  })
  it('retries a broken template once per export and waits for the recovered pixels', async () => {
    vi.useFakeTimers()
    const root = document.createElement('div')
    root.innerHTML = '<img src="/broken.webp" data-print-retry-src="/mobile/bard-1.png">'
    const img = root.querySelector('img')!
    Object.defineProperties(img, { complete: { value: true }, naturalWidth: { value: 0, configurable: true } })
    try {
      const ready = waitForPrintImages(root)
      const retry = img.src
      expect(new URL(retry).pathname).toBe('/mobile/bard-1.png')
      expect(new URL(retry).searchParams.has('retry')).toBe(true)
      await vi.advanceTimersByTimeAsync(300)
      expect(img.src).toBe(retry)
      Object.defineProperty(img, 'naturalWidth', { value: 1588 })
      await vi.advanceTimersByTimeAsync(100)
      await ready
    } finally {
      vi.useRealTimers()
    }
  })
  it('waits for a card whose artwork URL is still being resolved', async () => {
    vi.useFakeTimers()
    document.body.innerHTML = '<div class="print-pages-scroll-content"><div data-pending-artwork="领域卡"></div></div>'
    try {
      vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { callback(0); return 0 })
      const print = vi.spyOn(window, 'print').mockImplementation(() => {})
      const pending = printSheetPDF()
      await vi.advanceTimersByTimeAsync(500)
      expect(print).not.toHaveBeenCalled()
      document.querySelector('[data-pending-artwork]')!.remove()
      await vi.advanceTimersByTimeAsync(100)
      await pending
      expect(print).toHaveBeenCalledOnce()
    } finally {
      document.body.innerHTML = ''
      vi.useRealTimers()
    }
  })
  it('prints the requested palette after committing it, including when exporting color after mono', async () => {
    document.body.innerHTML = '<div class="print-pages-scroll-content"></div>'
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { callback(0); return 0 })
    const palettes: string[] = []
    vi.spyOn(window, 'print').mockImplementation(() => { palettes.push(useSheetAppearanceStore.getState().preferences.printMode) })
    await printSheetPDF('mono')
    await printSheetPDF('color')
    expect(palettes).toEqual(['mono', 'color'])
  })
})
