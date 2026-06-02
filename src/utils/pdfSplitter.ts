import { PDFDocument } from 'pdf-lib';

export interface SplitRange {
  start: number;
  end: number;
}

export interface SplitOption {
  type: 'range' | 'every' | 'single';
  ranges?: SplitRange[];
  pagesPerFile?: number;
  singlePages?: number[];
}

export async function getPDFPageCount(inputBuffer: Uint8Array): Promise<number> {
  const pdfDoc = await PDFDocument.load(inputBuffer);
  return pdfDoc.getPageCount();
}

export async function splitPDFByRanges(
  inputBuffer: Uint8Array,
  ranges: SplitRange[]
): Promise<{ buffer: Uint8Array; range: string }[]> {
  try {
    const inputPdf = await PDFDocument.load(inputBuffer);
    const results: { buffer: Uint8Array; range: string }[] = [];

    for (const range of ranges) {
      const outputPdf = await PDFDocument.create();
      const [firstPageIdx, lastPageIdx] = [range.start - 1, range.end - 1];
      
      for (let i = firstPageIdx; i <= lastPageIdx; i++) {
        const [page] = await outputPdf.copyPages(inputPdf, [i]);
        outputPdf.addPage(page);
      }

      const buffer = await outputPdf.save();
      results.push({
        buffer,
        range: `${range.start}-${range.end}`
      });
    }

    return results;
  } catch (error) {
    console.error('PDF split error:', error);
    throw new Error('PDF拆分失败，请尝试其他文件');
  }
}

export async function splitPDFByEvery(
  inputBuffer: Uint8Array,
  pagesPerFile: number
): Promise<{ buffer: Uint8Array; range: string }[]> {
  try {
    const inputPdf = await PDFDocument.load(inputBuffer);
    const totalPages = inputPdf.getPageCount();
    const results: { buffer: Uint8Array; range: string }[] = [];

    for (let i = 0; i < totalPages; i += pagesPerFile) {
      const outputPdf = await PDFDocument.create();
      const startPage = i;
      const endPage = Math.min(i + pagesPerFile - 1, totalPages - 1);
      
      const pagesToCopy = Array.from({ length: endPage - startPage + 1 }, (_, idx) => startPage + idx);
      const pages = await outputPdf.copyPages(inputPdf, pagesToCopy);
      pages.forEach(page => outputPdf.addPage(page));

      const buffer = await outputPdf.save();
      results.push({
        buffer,
        range: `${startPage + 1}-${endPage + 1}`
      });
    }

    return results;
  } catch (error) {
    console.error('PDF split error:', error);
    throw new Error('PDF拆分失败，请尝试其他文件');
  }
}

export async function splitPDFBySinglePages(
  inputBuffer: Uint8Array,
  pageNumbers: number[]
): Promise<{ buffer: Uint8Array; range: string }[]> {
  try {
    const inputPdf = await PDFDocument.load(inputBuffer);
    const results: { buffer: Uint8Array; range: string }[] = [];

    for (const pageNum of pageNumbers) {
      const outputPdf = await PDFDocument.create();
      const [page] = await outputPdf.copyPages(inputPdf, [pageNum - 1]);
      outputPdf.addPage(page);

      const buffer = await outputPdf.save();
      results.push({
        buffer,
        range: `${pageNum}`
      });
    }

    return results;
  } catch (error) {
    console.error('PDF split error:', error);
    throw new Error('PDF拆分失败，请尝试其他文件');
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}