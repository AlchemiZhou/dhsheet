import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ImageExportDialog } from '@/components/modals/image-export-dialog'
import { downloadCharacterFile } from '@/lib/download-character-file'

vi.mock('@/lib/download-character-file', () => ({ downloadCharacterFile: vi.fn() }))
const pages = [1, 2].map(page => ({ page, filename: `角色-${page}.jpg`, blob: new Blob([`jpeg${page}`], { type: 'image/jpeg' }) }))
const ready = () => render(<ImageExportDialog state={{ status: 'ready', pages }} onClose={vi.fn()} onRetry={vi.fn()} />)
beforeEach(() => {
  let id = 0
  vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:image-${++id}`)
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks() })

describe('mobile image export actions', () => {
  it('shows actual JPG images and downloads the original bytes for the selected page without Web Share', () => {
    vi.stubGlobal('navigator', {})
    const view = ready()
    expect(screen.getByRole('img').getAttribute('src')).toBe('blob:image-1')
    expect(screen.queryByRole('button', { name: '分享当前页' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: '下一页' }))
    expect(screen.getByRole('link', { name: '打开大图' }).getAttribute('href')).toBe('blob:image-2')
    fireEvent.click(screen.getByRole('button', { name: '保存原图文件' }))
    expect(downloadCharacterFile).toHaveBeenCalledWith(pages[1].blob, pages[1].filename)
    view.unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
  })
  it('shares prepared image files directly during the tap, including multi-page sharing', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { share, canShare: () => true })
    ready()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '分享全部图片' })) })
    const files = share.mock.calls[0][0].files as File[]
    expect(files.map(file => [file.name, file.type, file.size])).toEqual(pages.map(page => [page.filename, 'image/jpeg', page.blob.size]))
  })
  it('keeps originals accessible when sharing fails and treats cancellation as normal', async () => {
    const share = vi.fn().mockRejectedValueOnce(new DOMException('denied', 'NotAllowedError')).mockRejectedValueOnce(new DOMException('cancel', 'AbortError'))
    vi.stubGlobal('navigator', { share, canShare: () => true })
    ready()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '分享当前页' })) })
    expect(screen.getByRole('status').textContent).toContain('保存原图文件')
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '分享当前页' })) })
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByRole('img')).toBeTruthy()
  })
})
