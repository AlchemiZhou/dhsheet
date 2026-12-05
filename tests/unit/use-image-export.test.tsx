import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useImageExport } from '@/hooks/use-image-export'
import { defaultSheetData } from '@/lib/default-sheet-data'

const create = vi.hoisted(() => vi.fn())
vi.mock('@/character/image-export/generate', () => ({ createCharacterImages: create }))

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

beforeEach(() => vi.clearAllMocks())
describe('image export lifecycle', () => {
  it('waits for local resources and prevents duplicate export/early closing', async () => {
    const assets = deferred<void>(), output = deferred<[]>()
    create.mockReturnValue(output.promise)
    const setIsPrintingAll = vi.fn(), setReferencePrintOverride = vi.fn()
    const { result } = renderHook(() => useImageExport({ formData: defaultSheetData,
      preparation: { current: assets.promise }, setIsPrintingAll, setReferencePrintOverride }))
    let pending!: Promise<void>
    act(() => { pending = result.current.exportImages() })
    expect(result.current.imageExportState?.status).toBe('generating')
    expect(create).not.toHaveBeenCalled()
    await act(async () => { await result.current.exportImages(); result.current.closeImages() })
    expect(result.current.imageExportState?.status).toBe('generating')
    await act(async () => { assets.resolve(); await assets.promise })
    expect(setIsPrintingAll).toHaveBeenCalledWith(true)
    expect(setReferencePrintOverride).toHaveBeenCalledWith(true)
    expect(create).toHaveBeenCalledOnce()
    await act(async () => { output.resolve([]); await pending })
    expect(result.current.imageExportState?.status).toBe('ready')
    expect(setIsPrintingAll).toHaveBeenLastCalledWith(false)
    expect(setReferencePrintOverride).toHaveBeenLastCalledWith(undefined)
    act(() => result.current.closeImages())
    expect(result.current.imageExportState).toBeNull()
  })

  it('retains preview and resets the layout override on failure and retry', async () => {
    create.mockRejectedValueOnce(new Error('图片未就绪')).mockResolvedValue([])
    const setIsPrintingAll = vi.fn(), setReferencePrintOverride = vi.fn()
    const { result } = renderHook(() => useImageExport({ formData: defaultSheetData,
      preparation: { current: undefined }, setIsPrintingAll, setReferencePrintOverride }))
    await act(async () => { await result.current.exportImages(true) })
    expect(result.current.imageExportState).toEqual({ status: 'failed', message: '图片未就绪' })
    expect(setIsPrintingAll).not.toHaveBeenCalledWith(false)
    expect(setReferencePrintOverride).toHaveBeenLastCalledWith(undefined)
    await act(async () => { result.current.retryImages() })
    expect(create).toHaveBeenCalledTimes(2)
    expect(result.current.imageExportState?.status).toBe('ready')
    expect(setIsPrintingAll).not.toHaveBeenCalledWith(false)
  })
})
