import { useState, useCallback } from 'react';
import { FileDown, Shield, Zap, AlertCircle, Scissors, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FileUploader } from '../components/FileUploader';
import { CompressionSettings } from '../components/CompressionSettings';
import { CompressionProgress } from '../components/CompressionProgress';
import { CompressionResult } from '../components/CompressionResult';
import { formatFileSize, type CompressionLevel } from '../utils/pdfCompressor';

type AppState = 'idle' | 'uploaded' | 'compressing' | 'completed' | 'error';

const API_URL = 'http://localhost:3001/api/compress';

export function Home() {
  const [state, setState] = useState<AppState>('idle');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [compressionLevel, setCompressionLevel] = useState<CompressionLevel>('medium');
  const [progress, setProgress] = useState(0);
  const [compressedBlob, setCompressedBlob] = useState<Blob | null>(null);
  const [originalSize, setOriginalSize] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const MAX_FILE_SIZE = 200 * 1024 * 1024;

  const handleFileSelect = useCallback((file: File) => {
    if (file.type !== 'application/pdf') {
      setError('请选择PDF格式的文件');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError('文件大小超过限制，最大支持200MB');
      return;
    }
    setSelectedFile(file);
    setOriginalSize(file.size);
    setState('uploaded');
    setError(null);
  }, []);

  const handleRemoveFile = useCallback(() => {
    setSelectedFile(null);
    setState('idle');
    setCompressedBlob(null);
    setError(null);
  }, []);

  const handleCompress = useCallback(async () => {
    if (!selectedFile) return;

    setState('compressing');
    setProgress(0);
    setError(null);

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('quality', compressionLevel);

    try {
      setProgress(10);
      
      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/pdf'
        }
      });

      setProgress(50);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '压缩失败');
      }

      const compressedSize = parseInt(response.headers.get('X-Compressed-Size') || '0');
      const blob = await response.blob();

      setProgress(90);
      setCompressedBlob(blob);
      setOriginalSize(parseInt(response.headers.get('X-Original-Size') || selectedFile.size.toString()));
      setState('completed');
      setProgress(100);

    } catch (err) {
      console.error('Compression error:', err);
      setError(err instanceof Error ? err.message : '压缩过程中发生错误，请确保后端服务已启动');
      setState('error');
    }
  }, [selectedFile, compressionLevel]);

  const handleDownload = useCallback(() => {
    if (!compressedBlob || !selectedFile) return;

    const url = URL.createObjectURL(compressedBlob);
    const link = document.createElement('a');
    link.href = url;
    const fileName = selectedFile.name.replace(/\.pdf$/i, '_compressed.pdf');
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [compressedBlob, selectedFile]);

  const handleRetry = useCallback(() => {
    setState('uploaded');
    setCompressedBlob(null);
    setError(null);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <header className="text-center mb-10">
          <div className="flex justify-end gap-2 mb-4">
            <Link
              to="/split"
              className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              <Scissors className="w-4 h-4" />
              PDF拆分
            </Link>
            <Link
              to="/merge"
              className="flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
            >
              <FileText className="w-4 h-4" />
              PDF合并
            </Link>
          </div>
          <div className="inline-flex items-center justify-center p-3 bg-blue-100 rounded-2xl mb-4">
            <FileDown className="w-10 h-10 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">PDF压缩工具</h1>
          <p className="text-gray-500">使用Ghostscript引擎，高效压缩PDF文件</p>
        </header>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-blue-100 rounded-lg mb-2">
              <Zap className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">高效压缩</span>
          </div>
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-green-100 rounded-lg mb-2">
              <Shield className="w-5 h-5 text-green-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">专业引擎</span>
          </div>
          <div className="flex flex-col items-center p-4 bg-white rounded-xl shadow-sm">
            <div className="p-2 bg-purple-100 rounded-lg mb-2">
              <FileDown className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-sm font-medium text-gray-700">质量可控</span>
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

              <CompressionSettings
                selectedLevel={compressionLevel}
                onLevelChange={setCompressionLevel}
              />

              <button
                onClick={handleCompress}
                disabled={!selectedFile}
                className="w-full flex items-center justify-center gap-2 px-6 py-4 bg-blue-500 text-white font-semibold rounded-xl hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileDown className="w-5 h-5" />
                开始压缩
              </button>
            </>
          )}

          {state === 'compressing' && (
            <CompressionProgress progress={progress} />
          )}

          {state === 'completed' && compressedBlob && (
            <CompressionResult
              originalSize={originalSize}
              compressedSize={compressedBlob.size}
              compressedBlob={compressedBlob}
              originalFileName={selectedFile?.name || 'compressed.pdf'}
              onDownload={handleDownload}
              onRetry={handleRetry}
            />
          )}
        </div>

        <footer className="mt-8 text-center text-sm text-gray-400">
          <p>后端服务运行在 http://localhost:3001</p>
          <p className="mt-1">请确保已安装 Ghostscript 并配置到环境变量</p>
        </footer>
      </div>
    </div>
  );
}