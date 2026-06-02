import { PDFDocument } from 'pdf-lib';

export interface PDFMergeItem {
  file: File;
  buffer: Uint8Array;
  pageCount: number;
}

export async function getPDFPageCount(buffer: Uint8Array): Promise<number> {
  const pdfDoc = await PDFDocument.load(buffer);
  return pdfDoc.getPageCount();
}

export async function mergePDFs(
  pdfBuffers: Uint8Array[]
): Promise<Uint8Array> {
  try {
    const mergedPdf = await PDFDocument.create();

    for (const buffer of pdfBuffers) {
      const sourcePdf = await PDFDocument.load(buffer);
      const pages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
      pages.forEach(page => mergedPdf.addPage(page));
    }

    return await mergedPdf.save();
  } catch (error) {
    console.error('PDF merge error:', error);
    throw new Error('PDF合并失败，请检查文件是否损坏');
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}