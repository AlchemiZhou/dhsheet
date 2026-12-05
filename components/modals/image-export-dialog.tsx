'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { downloadCharacterFile } from '@/lib/download-character-file'
import type { ImageExportState } from '@/hooks/use-image-export'
import type { CharacterImagePage } from '@/character/image-export/generate'

function shareable(files: File[]): boolean {
  try { return typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files }) }
  catch { return false }
}

function ImageGallery({ pages }: { pages: CharacterImagePage[] }) {
  const [index, setIndex] = useState(0)
  const [urls, setUrls] = useState<string[]>([])
  const [sharing, setSharing] = useState(false)
  const [message, setMessage] = useState('')
  const files = useMemo(() => {
    try { return pages.map(page => new File([page.blob], page.filename, { type: 'image/jpeg' })) }
    catch { return [] }
  }, [pages])
  useEffect(() => {
    const next = pages.map(page => URL.createObjectURL(page.blob))
    setUrls(next)
    return () => next.forEach(url => URL.revokeObjectURL(url))
  }, [pages])
  const page = pages[index]
  const canSharePage = Boolean(files[index] && shareable([files[index]]))
  const canShareAll = files.length > 1 && shareable(files)
  async function share(selected: File[]) {
    setSharing(true); setMessage('')
    try { await navigator.share({ files: selected }) }
    catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) {
        setMessage('浏览器未能打开分享窗口。可长按下方图片保存，或选择「保存原图文件」。')
      }
    } finally { setSharing(false) }
  }
  return <>
    <p className="text-sm text-muted-foreground">长按图片可保存到相册。需要恢复角色时，请使用「保存原图文件」，或以文件方式转发。</p>
    <div className="flex items-center justify-between gap-2">
      <Button variant="outline" className="min-h-11" disabled={index === 0} onClick={() => setIndex(index - 1)}>上一页</Button>
      <span aria-live="polite">第 {index + 1} / {pages.length} 页</span>
      <Button variant="outline" className="min-h-11" disabled={index === pages.length - 1} onClick={() => setIndex(index + 1)}>下一页</Button>
    </div>
    <div className="flex flex-wrap gap-2">
      {canSharePage && <Button className="min-h-11 flex-1" disabled={sharing} onClick={() => share([files[index]])}>分享当前页</Button>}
      <Button className="min-h-11 flex-1" variant="outline" onClick={() => downloadCharacterFile(page.blob, page.filename)}>保存原图文件</Button>
      {canShareAll && <Button className="min-h-11" variant="outline" disabled={sharing} onClick={() => share(files)}>分享全部图片</Button>}
      {urls[index] && <Button asChild variant="outline" className="min-h-11"><a href={urls[index]} target="_blank" rel="noopener noreferrer">打开大图</a></Button>}
    </div>
    {message && <p role="status" className="text-sm text-red-800">{message}</p>}
    {urls[index] && <img src={urls[index]} alt={`角色卡第 ${index + 1} 页，长按保存图片`} className="h-auto w-full border bg-white" draggable={false} style={{ WebkitTouchCallout: 'default' }} />}
    <p className="break-all text-xs text-muted-foreground">{page.filename}</p>
    <p className="text-xs text-muted-foreground">每张原图都带完整存档和恢复二维码。截图、相册转存或聊天压缩可能移除存档；没有存档数据的图片仍可正常查看。</p>
  </>
}

export function ImageExportDialog({ state, onClose, onRetry }: {
  state: ImageExportState | null
  onClose: () => void
  onRetry: () => void
}) {
  const busy = state?.status === 'generating'
  return <Dialog open={Boolean(state)} onOpenChange={open => { if (!open && !busy) onClose() }}>
    <DialogContent className={`max-h-[92vh] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto ${busy ? '[&>button:last-child]:hidden' : ''}`}>
      <DialogHeader>
        <DialogTitle>{busy ? '正在生成角色卡图片' : state?.status === 'failed' ? '图片生成失败' : '角色卡图片'}</DialogTitle>
        <DialogDescription aria-live="polite">{state?.status === 'generating'
          ? state.page ? `正在生成第 ${state.page} 页…` : '正在准备角色卡和恢复存档…'
          : state?.status === 'failed' ? state.message : 'JPG 图片 · 按页保存或分享'}</DialogDescription>
      </DialogHeader>
      {state?.status === 'ready' && <ImageGallery pages={state.pages} />}
      {state?.status === 'failed' && <Button onClick={onRetry}>重新生成图片</Button>}
    </DialogContent>
  </Dialog>
}
