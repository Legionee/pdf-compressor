# GitHub 发布指南

## 🚀 发布步骤

### 1. 创建GitHub仓库

1. 登录 GitHub
2. 点击 "New" 创建新仓库
3. 仓库名：`pdf-compressor`
4. 选择 "Public"
5. 添加 README.md（可选）
6. 点击 "Create repository"

### 2. 上传代码

#### 方式一：使用Git命令

```bash
# 初始化仓库
cd d:\Trae\test0601
git init
git add .
git commit -m "Initial commit - PDF Compressor tool"
git branch -M main
git remote add origin https://github.com/yourusername/pdf-compressor.git
git push -u origin main
```

#### 方式二：使用GitHub Desktop

1. 下载安装 [GitHub Desktop](https://desktop.github.com/)
2. 点击 "File" → "Add Local Repository"
3. 选择 `d:\Trae\test0601` 目录
4. 点击 "Publish repository"
5. 输入仓库名，选择公开/私有
6. 点击 "Publish"

### 3. 创建Release

1. 进入你的GitHub仓库
2. 点击 "Releases" → "Create a new release"
3. **Tag version**: `v1.0.0`
4. **Release title**: `PDF Compressor v1.0.0`
5. **Description**: 描述版本特性
6. **Attach binaries**: 上传 `pdf-compressor.zip`
7. 点击 "Publish release"

### 4. 更新README中的下载链接

编辑 `README.md`，将：
```
[pdf-compressor.zip](https://github.com/yourusername/pdf-compressor/releases)
```
改为：
```
[pdf-compressor.zip](https://github.com/yourusername/pdf-compressor/releases/download/v1.0.0/pdf-compressor.zip)
```

## 📁 项目文件说明

| 文件/目录 | 说明 | 是否需要上传 |
|-----------|------|-------------|
| `pdf-compressor/` | 桌面版工具 | ✅ 需要 |
| `api/` | Web版后端 | ✅ 需要 |
| `src/` | Web版前端 | ✅ 需要 |
| `dist/` | 构建产物 | ❌ 不需要 |
| `node_modules/` | 依赖 | ❌ 不需要 |
| `.gitignore` | Git忽略规则 | ✅ 需要 |
| `README.md` | 项目说明 | ✅ 需要 |

## 📝 Release描述模板

```markdown
# PDF Compressor v1.0.0

一个简单易用的PDF压缩工具。

## 🎯 特性

- ✅ 无需安装，解压即用
- ✅ Ghostscript已内置
- ✅ 三种压缩级别
- ✅ 高质量压缩，保持可读性

## 📥 下载

- Windows便携版: [pdf-compressor.zip](https://github.com/yourusername/pdf-compressor/releases/download/v1.0.0/pdf-compressor.zip)

## 🚀 使用方法

1. 解压下载的文件
2. 双击 `start.bat`
3. 拖入PDF文件或输入路径
4. 选择压缩级别（1-3）
5. 等待压缩完成

## 📊 压缩效果

- 文档类PDF: 30-60%
- 图片类PDF: 50-80%
- 扫描件PDF: 60-90%
```

## 💡 提示

1. 发布前确保删除 `node_modules` 和 `dist` 目录
2. 使用 `.gitignore` 排除不必要的文件
3. 每次更新版本时创建新的Release
4. 保持README.md更新
