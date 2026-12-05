import QRCode from 'qrcode'
import { prepareSheetForExport } from '@/character/storage/sheet-image-projection'
import { characterExportTitle } from '@/character/storage/export-title'
import { renderSheetPageCanvases } from '@/character/print-reference/render-pages'
import type { SheetData } from '@/lib/sheet-data'
import { attachJpegSave, createJpegSaveSegments } from './jpeg-save'
import { IMAGE_RECOVERY_URL } from './recovery'

export interface CharacterImagePage { blob: Blob; filename: string; page: number }

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob) resolve(blob)
    else reject(new Error('手机无法生成这一页的图片，请重试。'))
  }, 'image/jpeg', 0.94))
}

export async function createCharacterImages(sheet: SheetData, onProgress: (page: number) => void): Promise<CharacterImagePage[]> {
  const portable = await prepareSheetForExport(sheet)
  const segments = createJpegSaveSegments(JSON.stringify(portable))
  const title = characterExportTitle(portable)
  const qr = document.createElement('canvas')
  await QRCode.toCanvas(qr, IMAGE_RECOVERY_URL, { width: 240, margin: 4, errorCorrectionLevel: 'M' })
  const pages: CharacterImagePage[] = []
  try {
    await renderSheetPageCanvases('color', onProgress, async (source, page, topMM) => {
      const canvas = document.createElement('canvas')
      const pageHeight = Math.ceil(source.width * 297 / 210)
      const footerHeight = 280
      canvas.width = source.width
      canvas.height = pageHeight + footerHeight
      try {
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('浏览器无法生成角色卡图片。')
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(source, 0, topMM / 210 * source.width)
        ctx.fillStyle = '#f3efe6'
        ctx.fillRect(0, pageHeight, canvas.width, footerHeight)
        ctx.fillStyle = '#9b2634'
        ctx.fillRect(0, pageHeight, canvas.width, 4)
        ctx.drawImage(qr, canvas.width - 260, pageHeight + 20)
        ctx.fillStyle = '#241e20'
        ctx.font = 'bold 30px sans-serif'
        ctx.fillText(`${sheet.name || '未命名角色'} · 第 ${page} 页`, 36, pageHeight + 64, canvas.width - 340)
        ctx.font = '28px sans-serif'
        ctx.fillText('扫码后选择本张 JPG 原图，恢复可编辑的角色', 36, pageHeight + 124, canvas.width - 340)
        ctx.font = '24px sans-serif'
        ctx.fillText('恢复存档请保留原图文件；截图、相册转存或压缩可能移除存档', 36, pageHeight + 172, canvas.width - 340)
        ctx.fillStyle = '#605759'
        ctx.font = '22px sans-serif'
        ctx.fillText('ALCHEMIZHOU / 炼金术士范德', 36, pageHeight + 230)
        pages.push({ blob: await attachJpegSave(await canvasBlob(canvas), segments), filename: `${title}-${String(page).padStart(2, '0')}.jpg`, page })
      } finally { canvas.width = canvas.height = 0 }
    })
    return pages
  } finally { qr.width = qr.height = 0 }
}
