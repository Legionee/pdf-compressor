import { Download, FileText, RotateCcw } from 'lucide-react';
import { formatFileSize } from '../utils/pdfSplitter';

interface SplitResultItem {
  buffer: Uint8Array;
  range: string;
}

interface SplitResultProps {
  results: SplitResultItem[];
  originalFileName: string;
  onRetry: () => void;
}

export function SplitResult({ results, originalFileName, onRetry }: SplitResultProps) {
  const handleDownload = (buffer: Uint8Array, range: string) => {
    const blob = new Blob([buffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const baseName = originalFileName.replace(/\.pdf$/i, '');
    const fileName = `${baseName}_pages_${range}.pdf`;
    
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = () => {
    results.forEach((result, index) => {
      setTimeout(() => {
        handleDownload(result.buffer, result.range);
      }, index * 200);
    });
  };

  return (
    <div className="space-y-6">
      <div className="text-center py-6">
        <div className="inline-flex items-center justify-center p-4 bg-green-100 rounded-full mb-4">
          <FileText className="w-12 h-12 text-green-600" />
        </div>
        <h3 className="text-xl font-bold text-gray-800 mb-2">拆分完成</h3>
        <p className="text-gray-500">成功将PDF拆分为 {results.length} 个文件</p>
      </div>

      <div className="space-y-3">
        {results.map((result, index) => (
          <div
            key={index}
            className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="font-medium text-gray-700">
                  {originalFileName.replace(/\.pdf$/i, '')}_pages_{result.range}.pdf
                </p>
                <p className="text-sm text-gray-500">
                  {formatFileSize(result.buffer.length)}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleDownload(result.buffer, result.range)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <Download className="w-4 h-4" />
              下载
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        <button
          onClick={handleDownloadAll}
          className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-blue-500 text-white font-semibold rounded-xl hover:bg-blue-600 transition-colors"
        >
          <Download className="w-5 h-5" />
          下载全部
        </button>
        <button
          onClick={onRetry}
          className="flex items-center justify-center gap-2 px-6 py-4 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          重新拆分
        </button>
      </div>
    </div>
  );
}