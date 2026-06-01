# PDF Compressor

一个简单易用的PDF压缩工具，支持高质量压缩并保持良好的可读性。

## 🎯 快速开始

### 桌面版（推荐）

无需安装任何依赖，解压即可使用：

1. 下载最新版本：[pdf-compressor.zip](https://github.com/yourusername/pdf-compressor/releases)
2. 解压文件
3. 双击 `start.bat` 启动
4. 拖入PDF文件或输入路径
5. 选择压缩级别，等待完成

### Web版

```bash
# 安装依赖
npm install

# 启动后端服务
cd api && npm start

# 启动前端服务
npm run dev
```

## 📁 项目结构

```
pdf-compressor/
├── pdf-compressor/          # 桌面版（独立运行）
│   ├── start.bat            # 启动脚本
│   ├── pdf-compressor.ps1   # PowerShell主程序
│   ├── README.txt           # 使用说明
│   └── tools/
│       └── Ghostscript/     # PDF处理引擎
├── api/                     # Web版后端
│   └── src/server.ts        # Express服务器
├── src/                     # Web版前端
│   ├── components/          # React组件
│   ├── pages/               # 页面
│   └── utils/               # 工具函数
└── README.md                # 项目说明
```

## 🎨 压缩级别

| 级别 | DPI | 质量 | 说明 |
|------|-----|------|------|
| 1. Low | 300 | 90% | 高质量打印 |
| 2. Medium | 200 | 80% | 平衡质量与大小（推荐） |
| 3. High | 150 | 70% | 最大压缩率 |

## 📊 压缩效果

| 文件类型 | 压缩率 |
|----------|--------|
| 文档类PDF | 30-60% |
| 图片类PDF | 50-80% |
| 扫描件PDF | 60-90% |

## ✨ 特性

- ✅ **无需安装** - Ghostscript已内置
- ✅ **离线运行** - 保护隐私
- ✅ **高质量压缩** - 保持可读性
- ✅ **多平台支持** - 桌面版+Web版
- ✅ **大文件支持** - 支持200MB+文件

## 🚀 技术栈

- **桌面版**: PowerShell + Ghostscript
- **Web版**: React + Express + Node.js
- **前端构建**: Vite + TypeScript
- **样式**: TailwindCSS 3

## 📄 License

MIT License

## 🤝 贡献

欢迎提交Issue和Pull Request！
