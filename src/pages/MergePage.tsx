import { useState, useCallback } from 'react';
import { FileText, Plus, X, ArrowUp, ArrowDown, Download, AlertCircle, FileDown, Scissors } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PDFMergeItem, getPDFPageCount, mergePDFs, formatFileSize } from '../utils/pdfMerger';

type AppState = 'idle' | 'uploading' | 'uploaded' | 'merging' | 'completed' | 'error';

export function MergePage() {
  const [state, setState] = useState<AppState>('idle');
  const [files, setFiles] = useState<PDFMergeItem[]>([]);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const MAX_FILE_SIZE = 200 * 1024 * 1024;
  const MAX_FILES = 20;

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = event.target.files;
    if (!newFiles || newFiles.length === 0) return;

    setState('uploading');
    setError(null);

    const newItems: PDFMergeItem[] = [];

    for (let i = 0; i < newFiles.length; i++) {
      const file = newFiles[i];
      
      if (file.type !== 'application/pdf') {
        setError(`文件 "${file.name}" 不是PDF格式，已跳过`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`文件 "${file.name}" 超过大小限制(200MB)，已跳过`);
        continue;
      }

      if (files.length + newItems.length >= MAX_FILES) {
        setError(`最多支持${MAX_FILES}个文件，已跳过部分文件`);
        break;
      }

      try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = new Uint8Array(arrayBuffer);
        const pageCount = await getPDFPageCount(buffer);
        
        newItems.push({ file, buffer, pageCount });
      } catch (err) {
        setError(`无法读取文件 "${file.name}"，已跳过`);
      }
    }

    if (newItems.length > 0) {
      setFiles(prev => [...prev, ...newItems]);
    }
    
    setState(files.length + newItems.length > 0 ? 'uploaded' : 'idle');
    event.target.value = '';
  }, [files.length]);

  const handleDrop = useCallback(async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    
    const droppedFiles = event.dataTransfer.files;
    if (!droppedFiles || droppedFiles.length === 0) return;

    setState('uploading');
    setError(null);

    const newItems: PDFMergeItem[] = [];

    for (let i = 0; i < droppedFiles.length; i++) {
      const file = droppedFiles[i];
      
      if (file.type !== 'application/pdf') {
        setError(`文件 "${file.name}" 不是PDF格式，已跳过`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(`文件 "${file.name}" 超过大小限制(200MB)，已跳过`);
        continue;
      }

      if (files.length + newItems.length >= MAX_FILES) {
        setError(`最多支持${MAX_FILES}个文件，已跳过部分文件`);
        break;
      }

      try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = new Uint8Array(arrayBuffer);
        const pageCount = await getPDFPageCount(buffer);
        
        newItems.push({ file, buffer, pageCount });
      } catch (err) {
        setError(`无法读取文件 "${file.name}"，已跳过`);
      }
    }

    if (newItems.length > 0) {
      setFiles(prev => [...prev, ...newItems]);
    }
    
    setState(files.length + newItems.length > 0 ? 'uploaded' : 'idle');
  }, [files.length]);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  const handleRemoveFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
    if (files.length === 1) {
      setState('idle');
    }
  }, [files.length]);

  const handleMoveUp = useCallback((index: number) => {
    if (index === 0) return;
    setFiles(prev => {
      const newFiles = [...prev];
      [newFiles[index], newFiles[index - 1]] = [newFiles[index - 1], newFiles[index]];
      return newFiles;
    });
  }, []);

  const handleMoveDown = useCallback((index: number) => {
    if (index === files.length - 1) return;
    setFiles(prev => {
      const newFiles = [...prev];
      [newFiles[index], newFiles[index + 1]] = [newFiles[index + 1], newFiles[index]];
      return newFiles;
    });
  }, [files.length]);

  const handleMerge = useCallback(async () => {
    if (files.length < 2) {
      setError('请至少选择2个PDF文件进行合并');
      return;
    }

    setState('merging');
    setError(null);

    try {
      const buffers = files.map(item => item.buffer);
      const mergedBuffer = await mergePDFs(buffers);
      const blob = new Blob([mergedBuffer], { type: 'application/pdf' });
      setMergedBlob(blob);
      setState('completed');
    } catch (err) {
      console.error('Merge error:', err);
      setError(err instanceof Error ? err.message : '合并过程中发生错误');
      setState('error');
    }
  }, [files]);

  const handleDownload = useCallback(() => {
    if (!mergedBlob) return;

    const url = URL.createObjectURL(mergedBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `merged_${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [mergedBlob]);

  const handleClearAll = useCallback(() => {
    setFiles([]);
    setState('idle');
    setMergedBlob(null);
    setError(null);
  }, []);

  const handleRetry = useCallback(() => {
    setState('uploaded');
    setMergedBlob(null);
    setError(null);
  }, []);

  const totalPages = files.reduce((sum, item) => sum + item.pageCount, 0);
  const totalSize = files.reduce((sum, item) => sum + item.file.size, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50">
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
              to="/split"
              className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              <Scissors className="w-4 h-4" />
              PDF拆分
            </Link>
          </div>
          <div className="inline-flex items-center justify-center p-3 bg-purple-100 rounded-2xl mb-4">
            <FileText className="w-10 h-10 text-purple-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">PDF合并工具</h1>
          <p className="text-gray-500">将多个PDF文件合并为一个文件</p>
        </header>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-purple-100 rounded-lg mb-2">
              <FileText className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">多文件合并</span>
          </div>
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-pink-100 rounded-lg mb-2">
              <Plus className="w-5 h-5 text-pink-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">顺序可调</span>
          </div>
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-blue-100 rounded-lg mb-2">
              <Download className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">一键下载</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6">
          {error && (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

          {(state === 'idle' || state === 'uploaded') && (
            <>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-purple-400 hover:bg-purple-50 transition-colors cursor-pointer"
              >
                <input
                  type="file"
                  multiple
                  accept=".pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <Plus className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-2">点击或拖拽PDF文件到此处</p>
                  <p className="text-sm text-gray-400">支持多选，最多{MAX_FILES}个文件，单个文件不超过200MB</p>
                </label>
              </div>

              {files.length > 0 && (
                <>
                  <div className="flex items-center justify-between py-3 border-t border-gray-100">
                    <span className="text-sm text-gray-600">
                      已选择 {files.length} 个文件，共 {totalPages} 页，{formatFileSize(totalSize)}
                    </span>
                    <button
                      onClick={handleClearAll}
                      className="text-sm text-red-500 hover:text-red-600"
                    >
                      清空全部
                    </button>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {files.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl"
                      >
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleMoveUp(index)}
                            disabled={index === 0}
                            className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleMoveDown(index)}
                            disabled={index === files.length - 1}
                            className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-700 truncate">
                            {item.file.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {item.pageCount} 页 · {formatFileSize(item.file.size)}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveFile(index)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handleMerge}
                    disabled={files.length < 2}
                    className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-purple-500 text-white font-semibold rounded-xl hover:bg-purple-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FileText className="w-5 h-5" />
                    合并PDF文件
                  </button>
                </>
              )}
            </>
          )}

          {state === 'uploading' && (
            <div className="flex flex-col items-center py-12">
              <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-gray-600">正在处理文件...</p>
            </div>
          )}

          {state === 'merging' && (
            <div className="flex flex-col items-center py-12">
              <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-gray-600">正在合并PDF...</p>
            </div>
          )}

          {state === 'completed' && mergedBlob && (
            <div className="space-y-6">
              <div className="text-center py-6">
                <div className="inline-flex items-center justify-center p-4 bg-green-100 rounded-full mb-4">
                  <FileText className="w-12 h-12 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">合并完成</h3>
                <p className="text-gray-500">成功将 {files.length} 个PDF文件合并为一个文件</p>
                <p className="text-sm text-gray-400 mt-1">
                  合并后文件大小：{formatFileSize(mergedBlob.size)}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleDownload}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-purple-500 text-white font-semibold rounded-xl hover:bg-purple-600 transition-colors"
                >
                  <Download className="w-5 h-5" />
                  下载合并文件
                </button>
                <button
                  onClick={handleRetry}
                  className="flex items-center justify-center gap-2 px-6 py-4 bg-gray-100 text-gray-600 font-semibold rounded-xl hover:bg-gray-200 transition-colors"
                >
                  <Plus className="w-5 h-5" />
                  继续合并
                </button>
              </div>
            </div>
          )}
        </div>

        <footer className="mt-8 text-center text-sm text-gray-400">
          <p>支持拖拽上传多个PDF文件，可调整合并顺序</p>
        </footer>
      </div>
    </div>
  );
}