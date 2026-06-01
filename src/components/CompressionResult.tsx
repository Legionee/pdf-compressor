import { Download, Check, FileText, TrendingDown } from 'lucide-react';
import { formatFileSize } from '../utils/pdfCompressor';

interface CompressionResultProps {
  originalSize: number;
  compressedSize: number;
  compressedBlob: Blob;
  originalFileName: string;
  onDownload: () => void;
  onRetry: () => void;
}

export function CompressionResult({
  originalSize,
  compressedSize,
  compressedBlob,
  originalFileName,
  onDownload,
  onRetry,
}: CompressionResultProps) {
  const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-2 p-4 bg-green-50 rounded-xl">
        <div className="p-2 bg-green-100 rounded-full">
          <Check className="w-6 h-6 text-green-600" />
        </div>
        <span className="font-semibold text-green-700">压缩完成!</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-gray-50 rounded-xl">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-5 h-5 text-gray-500" />
            <span className="text-sm text-gray-600">原文件</span>
          </div>
          <p className="text-xl font-bold text-gray-800">{formatFileSize(originalSize)}</p>
        </div>

        <div className="p-4 bg-blue-50 rounded-xl">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-5 h-5 text-blue-500" />
            <span className="text-sm text-blue-600">压缩后</span>
          </div>
          <p className="text-xl font-bold text-blue-700">{formatFileSize(compressedSize)}</p>
        </div>
      </div>

      <div className="flex items-center justify-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-green-50 rounded-xl">
        <TrendingDown className="w-6 h-6 text-green-600" />
        <div className="text-center">
          <p className="text-2xl font-bold text-green-600">-{compressionRatio.toFixed(1)}%</p>
          <p className="text-xs text-gray-500">文件大小减少</p>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onDownload}
          className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-blue-500 text-white font-medium rounded-xl hover:bg-blue-600 transition-colors"
        >
          <Download className="w-5 h-5" />
          下载压缩文件
        </button>
        <button
          onClick={onRetry}
          className="px-6 py-3 border-2 border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors"
        >
          再次压缩
        </button>
      </div>
    </div>
  );
}