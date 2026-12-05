'use client'

import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { readCharacterImage } from '@/character/image-export/recovery'
import type { SheetData } from '@/lib/sheet-data'

export function ImageRecoveryDialog({ open, onClose, onCreate }: {
  open: boolean
  onClose: () => void
  onCreate: (name: string, data: SheetData) => boolean | Promise<boolean>
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [candidate, setCandidate] = useState<{ data: SheetData; warnings: string[] }>()
  async function read(file: File) {
    setBusy(true); setError(''); setCandidate(undefined)
    try {
      const result = await readCharacterImage(file)
      if (!result.valid || !result.data) throw new Error(result.error || '图片内的角色数据无效。')
      setCandidate({ data: result.data, warnings: result.warnings ?? [] })
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)) }
    finally { setBusy(false) }
  }
  async function restore() {
    if (!candidate || busy) return
    setBusy(true); setError('')
    try {
      if (!await onCreate(`${candidate.data.name || '未命名角色'}（图片恢复）`, candidate.data)) {
        throw new Error('未能创建角色存档，请检查存档数量和浏览器剩余空间后重试。')
      }
      setCandidate(undefined); onClose()
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)) }
    finally { setBusy(false) }
  }
  function close() { if (!busy) { setCandidate(undefined); setError(''); onClose() } }
  return <Dialog open={open} onOpenChange={next => { if (!next) close() }}>
    <DialogContent className={`w-[calc(100%-1rem)] max-h-[90vh] overflow-y-auto ${busy ? '[&>button:last-child]:hidden' : ''}`}>
      <DialogHeader>
        <DialogTitle>从角色卡图片恢复</DialogTitle>
        <DialogDescription>选择带有恢复二维码的 JPG 原图文件。数据只在本机读取；恢复后创建一份新存档。</DialogDescription>
      </DialogHeader>
      <input ref={input} type="file" accept=".jpg,.jpeg,image/jpeg" aria-label="选择角色卡 JPG 原图" className="hidden" onChange={event => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) void read(file)
      }} />
      <Button className="min-h-12" disabled={busy} onClick={() => input.current?.click()}>{busy ? '正在处理…' : '选择 JPG 原图文件'}</Button>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {candidate && <div className="space-y-3 rounded border p-3">
        <p className="font-semibold">{candidate.data.name || '未命名角色'} · 等级 {candidate.data.level}</p>
        <p className="text-sm">{[candidate.data.professionRef?.name, candidate.data.ancestry1Ref?.name, candidate.data.communityRef?.name].filter(Boolean).join(' · ')}</p>
        {candidate.warnings.map((warning, index) => <p key={index} className="text-sm text-muted-foreground">{warning}</p>)}
        <Button className="min-h-12 w-full" disabled={busy} onClick={restore}>恢复为新角色存档</Button>
      </div>}
      <p className="text-sm text-muted-foreground">请优先从「文件／下载」选择通过「保存原图文件」保存的 JPG。截图或压缩后的图片可能无法恢复。</p>
    </DialogContent>
  </Dialog>
}
