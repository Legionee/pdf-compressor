import { PDFDocument } from 'pdf-lib';

export type CompressionLevel = 'low' | 'medium' | 'high';

export async function compressPDF(
  inputBuffer: Uint8Array,
  level: CompressionLevel,
  onProgress?: (progress: number) => void
): Promise<Uint8Array> {
  try {
    onProgress?.(10);
    
    const pdfDoc = await PDFDocument.load(inputBuffer);
    onProgress?.(50);

    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setCreator('');
    pdfDoc.setProducer('PDF Compressor');
    
    onProgress?.(80);
    
    const compressedBytes = await pdfDoc.save({
      useObjectStreams: true,
    });
    
    onProgress?.(100);

    return compressedBytes;
  } catch (error) {
    console.error('PDF compression error:', error);
    throw new Error('PDF压缩失败，请尝试其他文件');
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}