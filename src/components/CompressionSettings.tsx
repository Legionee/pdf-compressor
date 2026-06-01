import { Gauge, TrendingUp, Zap } from 'lucide-react';
import type { CompressionLevel } from '../utils/pdfCompressor';

interface CompressionSettingsProps {
  selectedLevel: CompressionLevel;
  onLevelChange: (level: CompressionLevel) => void;
  disabled?: boolean;
}

const levels: { key: CompressionLevel; label: string; description: string; icon: typeof Gauge }[] = [
  { key: 'low', label: '低压缩', description: '保留高质量，文件略有减小', icon: Gauge },
  { key: 'medium', label: '中压缩', description: '平衡质量与大小，推荐使用', icon: TrendingUp },
  { key: 'high', label: '高压缩', description: '最大化压缩，可能影响质量', icon: Zap },
];

export function CompressionSettings({ selectedLevel, onLevelChange, disabled }: CompressionSettingsProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-700">压缩级别</h3>
      <div className="grid grid-cols-3 gap-3">
        {levels.map((level) => {
          const Icon = level.icon;
          const isSelected = selectedLevel === level.key;
          
          return (
            <button
              key={level.key}
              onClick={() => onLevelChange(level.key)}
              disabled={disabled}
              className={`
                relative p-4 rounded-xl border-2 transition-all duration-200
                ${isSelected
                  ? 'border-blue-500 bg-blue-50 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <div className={`
                w-10 h-10 rounded-lg flex items-center justify-center mx-auto mb-3
                ${isSelected ? 'bg-blue-500' : 'bg-gray-100'}
              `}>
                <Icon className={`w-5 h-5 ${isSelected ? 'text-white' : 'text-gray-600'}`} />
              </div>
              <p className={`font-medium text-sm ${isSelected ? 'text-blue-700' : 'text-gray-700'}`}>
                {level.label}
              </p>
              <p className="text-xs text-gray-500 mt-1">{level.description}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}