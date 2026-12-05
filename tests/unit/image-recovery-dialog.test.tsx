import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ImageRecoveryDialog } from '@/components/modals/image-recovery-dialog'
import { attachJpegSave, createJpegSaveSegments } from '@/character/image-export/jpeg-save'
import { defaultSheetData } from '@/lib/default-sheet-data'

afterEach(() => { cleanup(); vi.restoreAllMocks() })
describe('restoring an original JPG', () => {
  it('previews validated character data and creates a new save only after confirmation', async () => {
    const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])])
    const blob = await attachJpegSave(jpeg, createJpegSaveSegments(JSON.stringify({ ...defaultSheetData, name: '图片角色' })))
    const onCreate = vi.fn().mockResolvedValue(true), onClose = vi.fn()
    render(<ImageRecoveryDialog open onClose={onClose} onCreate={onCreate} />)
    fireEvent.change(screen.getByLabelText('选择角色卡 JPG 原图'), { target: { files: [new File([blob], '角色.jpg', { type: 'image/jpeg' })] } })
    await screen.findByRole('button', { name: '恢复为新角色存档' })
    expect(onCreate).not.toHaveBeenCalled()
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '恢复为新角色存档' })) })
    expect(onCreate).toHaveBeenCalledWith('图片角色（图片恢复）', expect.objectContaining({ name: '图片角色', schemaVersion: defaultSheetData.schemaVersion }))
    expect(onClose).toHaveBeenCalledOnce()
  })
  it('rejects ordinary photos without creating a character', async () => {
    const onCreate = vi.fn()
    render(<ImageRecoveryDialog open onClose={vi.fn()} onCreate={onCreate} />)
    fireEvent.change(screen.getByLabelText('选择角色卡 JPG 原图'), { target: { files: [new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 'photo.jpg')] } })
    expect((await screen.findByRole('alert')).textContent).toContain('没有角色存档')
    expect(onCreate).not.toHaveBeenCalled()
  })
})
