import { Loader2 } from 'lucide-react';

interface CompressionProgressProps {
  progress: number;
}

export function CompressionProgress({ progress }: CompressionProgressProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
          <span className="text-sm font-medium text-gray-700">正在压缩...</span>
        </div>
        <span className="text-sm font-semibold text-blue-600">{Math.round(progress)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2.5">
        <div
          className="bg-blue-500 h-2.5 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-xs text-gray-500 text-center">
        请稍候，正在处理您的PDF文件...
      </p>
    </div>
  );
}