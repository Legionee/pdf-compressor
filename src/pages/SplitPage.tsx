import { useState, useCallback } from 'react';
import { FileText, Scissors, AlertCircle, ArrowLeft, FileDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FileUploader } from '../components/FileUploader';
import { SplitSettings } from '../components/SplitSettings';
import { SplitResult } from '../components/SplitResult';
import { SplitRange, getPDFPageCount, splitPDFByRanges, splitPDFByEvery, splitPDFBySinglePages } from '../utils/pdfSplitter';

type AppState = 'idle' | 'uploaded' | 'splitting' | 'completed' | 'error';

interface SplitResultItem {
  buffer: Uint8Array;
  range: string;
}

export function SplitPage() {
  const [state, setState] = useState<AppState>('idle');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [splitMode, setSplitMode] = useState<'range' | 'every' | 'single'>('range');
  const [ranges, setRanges] = useState<SplitRange[]>([]);
  const [pagesPerFile, setPagesPerFile] = useState(10);
  const [singlePages, setSinglePages] = useState<number[]>([]);
  const [results, setResults] = useState<SplitResultItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const MAX_FILE_SIZE = 200 * 1024 * 1024;

  const handleFileSelect = useCallback(async (file: File) => {
    if (file.type !== 'application/pdf') {
      setError('请选择PDF格式的文件');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('文件大小超过限制，最大支持200MB');
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pageCount = await getPDFPageCount(new Uint8Array(arrayBuffer));
      setTotalPages(pageCount);
      setSelectedFile(file);
      setState('uploaded');
      setError(null);
      setRanges([]);
      setSinglePages([]);
      setPagesPerFile(Math.min(10, pageCount));
    } catch (err) {
      setError('无法读取PDF文件，请尝试其他文件');
    }
  }, []);

  const handleRemoveFile = useCallback(() => {
    setSelectedFile(null);
    setState('idle');
    setResults([]);
    setError(null);
    setTotalPages(0);
  }, []);

  const handleSplit = useCallback(async () => {
    if (!selectedFile) return;

    setState('splitting');
    setError(null);

    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      const inputBuffer = new Uint8Array(arrayBuffer);
      let splitResults: SplitResultItem[];

      if (splitMode === 'range') {
        if (ranges.length === 0) {
          throw new Error('请至少添加一个页码范围');
        }
        splitResults = await splitPDFByRanges(inputBuffer, ranges);
      } else if (splitMode === 'every') {
        splitResults = await splitPDFByEvery(inputBuffer, pagesPerFile);
      } else {
        if (singlePages.length === 0) {
          throw new Error('请至少添加一个页码');
        }
        splitResults = await splitPDFBySinglePages(inputBuffer, singlePages);
      }

      setResults(splitResults);
      setState('completed');
    } catch (err) {
      console.error('Split error:', err);
      setError(err instanceof Error ? err.message : '拆分过程中发生错误');
      setState('error');
    }
  }, [selectedFile, splitMode, ranges, pagesPerFile, singlePages]);

  const handleRetry = useCallback(() => {
    setState('uploaded');
    setResults([]);
    setError(null);
  }, []);

  const isValidSplit = () => {
    if (splitMode === 'range') return ranges.length > 0;
    if (splitMode === 'every') return pagesPerFile >= 1;
    return singlePages.length > 0;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-teal-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <header className="text-center mb-10">
          <div className="flex justify-end gap-2 mb-4">
            <Link
              to="/"
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              <FileDown className="w-4 h-4" />
              PDF压缩
            </Link>
            <Link
              to="/merge"
              className="flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
            >
              <FileText className="w-4 h-4" />
              PDF合并
            </Link>
          </div>
          <div className="inline-flex items-center justify-center p-3 bg-green-100 rounded-2xl mb-4">
            <Scissors className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">PDF拆分工具</h1>
          <p className="text-gray-500">快速将PDF文件按页码拆分成多个文件</p>
        </header>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-green-100 rounded-lg mb-2">
              <FileText className="w-5 h-5 text-green-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">多页拆分</span>
          </div>
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-teal-100 rounded-lg mb-2">
              <Scissors className="w-5 h-5 text-teal-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">灵活切割</span>
          </div>
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-blue-100 rounded-lg mb-2">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">独立保存</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6">
          {error && (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {state === 'idle' && (
            <FileUploader
              onFileSelect={handleFileSelect}
              onRemoveFile={handleRemoveFile}
            />
          )}

          {(state === 'uploaded' || state === 'error') && (
            <>
              <FileUploader
                selectedFile={selectedFile}
                onFileSelect={handleFileSelect}
                onRemoveFile={handleRemoveFile}
              />

              <div className="pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-gray-600">文档信息</span>
                  <span className="text-sm font-medium text-gray-800">
                    共 {totalPages} 页
                  </span>
                </div>
              </div>

              <SplitSettings
                totalPages={totalPages}
                splitMode={splitMode}
                onModeChange={setSplitMode}
                ranges={ranges}
                onRangesChange={setRanges}
                pagesPerFile={pagesPerFile}
                onPagesPerFileChange={setPagesPerFile}
                singlePages={singlePages}
                onSinglePagesChange={setSinglePages}
              />

              <button
                onClick={handleSplit}
                disabled={!isValidSplit()}
                className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-green-500 text-white font-semibold rounded-xl hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Scissors className="w-5 h-5" />
                开始拆分
              </button>
            </>
          )}

          {state === 'splitting' && (
            <div className="flex flex-col items-center py-12">
              <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-gray-600">正在拆分PDF...</p>
            </div>
          )}

          {state === 'completed' && results.length > 0 && (
            <SplitResult
              results={results}
              originalFileName={selectedFile?.name || 'split.pdf'}
              onRetry={handleRetry}
            />
          )}
        </div>

        <footer className="mt-8 text-center text-sm text-gray-400">
          <p>支持按页码范围、每N页、单页等多种拆分方式</p>
        </footer>
      </div>
    </div>
  );
}