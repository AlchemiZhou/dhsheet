import { jsPDF } from 'jspdf'
import { renderSheetPageCanvases } from './render-pages'
import type { PDFPrintMode } from './print-document'

/** Render one A4 canvas at a time to stay within mobile canvas limits. */
export async function createSheetPDFFile(
  mode: PDFPrintMode,
  name: string,
  onProgress: (page: number) => void,
): Promise<Blob> {
  const pdf = new jsPDF({ format: 'a4', unit: 'mm', compress: true })
  pdf.setProperties({ title: name })
  await renderSheetPageCanvases(mode, onProgress, (canvas, page, topMM) => {
    if (page > 1) pdf.addPage()
    const data = canvas.toDataURL('image/jpeg', 0.92)
    if (data === 'data:,') throw new Error('手机无法生成这一页的图像。')
    const heightMM = Math.min(canvas.height / canvas.width * 210, 297 - topMM)
    pdf.addImage(data, 'JPEG', 0, topMM, 210, heightMM)
  })
  return pdf.output('blob')
}
