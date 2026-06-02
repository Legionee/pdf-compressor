import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { SplitRange } from '../utils/pdfSplitter';

interface SplitSettingsProps {
  totalPages: number;
  splitMode: 'range' | 'every' | 'single';
  onModeChange: (mode: 'range' | 'every' | 'single') => void;
  ranges: SplitRange[];
  onRangesChange: (ranges: SplitRange[]) => void;
  pagesPerFile: number;
  onPagesPerFileChange: (num: number) => void;
  singlePages: number[];
  onSinglePagesChange: (pages: number[]) => void;
}

export function SplitSettings({
  totalPages,
  splitMode,
  onModeChange,
  ranges,
  onRangesChange,
  pagesPerFile,
  onPagesPerFileChange,
  singlePages,
  onSinglePagesChange
}: SplitSettingsProps) {
  const [newPageRange, setNewPageRange] = useState('');
  const [newSinglePage, setNewSinglePage] = useState('');

  const handleAddRange = () => {
    const parts = newPageRange.split('-').map(s => parseInt(s.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      const start = Math.max(1, Math.min(parts[0], parts[1]));
      const end = Math.min(totalPages, Math.max(parts[0], parts[1]));
      if (start <= end) {
        onRangesChange([...ranges, { start, end }]);
        setNewPageRange('');
      }
    }
  };

  const handleRemoveRange = (index: number) => {
    onRangesChange(ranges.filter((_, i) => i !== index));
  };

  const handleAddSinglePage = () => {
    const pageNum = parseInt(newSinglePage.trim());
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages && !singlePages.includes(pageNum)) {
      onSinglePagesChange([...singlePages, pageNum].sort((a, b) => a - b));
      setNewSinglePage('');
    }
  };

  const handleRemoveSinglePage = (pageNum: number) => {
    onSinglePagesChange(singlePages.filter(p => p !== pageNum));
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          onClick={() => onModeChange('range')}
          className={`flex-1 py-3 px-4 rounded-xl font-medium transition-colors ${
            splitMode === 'range'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          按页码范围拆分
        </button>
        <button
          onClick={() => onModeChange('every')}
          className={`flex-1 py-3 px-4 rounded-xl font-medium transition-colors ${
            splitMode === 'every'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          每N页拆分
        </button>
        <button
          onClick={() => onModeChange('single')}
          className={`flex-1 py-3 px-4 rounded-xl font-medium transition-colors ${
            splitMode === 'single'
              ? 'bg-blue-500 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          按单页拆分
        </button>
      </div>

      {splitMode === 'range' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newPageRange}
              onChange={(e) => setNewPageRange(e.target.value)}
              placeholder={`例如: 1-5 (共${totalPages}页)`}
              className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyDown={(e) => e.key === 'Enter' && handleAddRange()}
            />
            <button
              onClick={handleAddRange}
              className="px-4 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {ranges.map((range, index) => (
              <div
                key={index}
                className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg"
              >
                <span>第{range.start}-{range.end}页</span>
                <button
                  onClick={() => handleRemoveRange(index)}
                  className="hover:text-blue-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {splitMode === 'every' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            每多少页生成一个文件
          </label>
          <input
            type="number"
            value={pagesPerFile}
            onChange={(e) => onPagesPerFileChange(Math.max(1, parseInt(e.target.value) || 1))}
            min="1"
            max={totalPages}
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="mt-2 text-sm text-gray-500">
            将文件按每 {pagesPerFile} 页拆分，共 {totalPages} 页将生成 {Math.ceil(totalPages / pagesPerFile)} 个文件
          </p>
        </div>
      )}

      {splitMode === 'single' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="number"
              value={newSinglePage}
              onChange={(e) => setNewSinglePage(e.target.value)}
              placeholder={`页码 (1-${totalPages})`}
              min="1"
              max={totalPages}
              className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyDown={(e) => e.key === 'Enter' && handleAddSinglePage()}
            />
            <button
              onClick={handleAddSinglePage}
              className="px-4 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {singlePages.map((page) => (
              <div
                key={page}
                className="flex items-center gap-2 px-3 py-2 bg-green-50 text-green-600 rounded-lg"
              >
                <span>第{page}页</span>
                <button
                  onClick={() => handleRemoveSinglePage(page)}
                  className="hover:text-green-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}