#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const qualitySettings = {
  low: { quality: 90, dpi: 300, desc: '高质量印刷' },
  medium: { quality: 80, dpi: 200, desc: '平衡质量与大小' },
  high: { quality: 70, dpi: 150, desc: '高压缩率' }
};

function getGhostscriptPath() {
  const appDir = path.dirname(process.execPath);
  const possiblePaths = [
    path.join(appDir, '../gs/bin/gswin64c.exe'),
    path.join(appDir, 'gs/bin/gswin64c.exe'),
    'D:\\gs10.07.1\\bin\\gswin64c.exe',
    'C:\\Program Files\\PDF压缩工具\\gs\\bin\\gswin64c.exe',
    'C:\\Program Files\\gs\\gs10.07.1\\bin\\gswin64c.exe',
    'C:\\Program Files (x86)\\gs\\gs10.07.1\\bin\\gswin32c.exe',
    'gswin64c.exe',
    'gs'
  ];
  
  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      return p;
    }
  }
  return possiblePaths[6];
}

function compressPDF(inputPath, quality) {
  return new Promise((resolve, reject) => {
    const params = qualitySettings[quality] || qualitySettings.medium;
    const gsPath = getGhostscriptPath();
    const outputPath = inputPath.replace(/\.pdf$/i, '_compressed.pdf');
    
    console.log(`\n开始压缩...`);
    console.log(`输入文件: ${inputPath}`);
    console.log(`输出文件: ${outputPath}`);
    console.log(`压缩级别: ${params.desc} (质量: ${params.quality}%, 分辨率: ${params.dpi}DPI)`);
    
    const gsCommand = `"${gsPath}" -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/ebook -dColorImageDownsampleType=/Bicubic -dColorImageResolution=${params.dpi} -dGrayImageDownsampleType=/Bicubic -dGrayImageResolution=${params.dpi} -dMonoImageDownsampleType=/Bicubic -dMonoImageResolution=${params.dpi} -dJPEGQ=${params.quality} -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${outputPath}" "${inputPath}"`;
    
    exec(gsCommand, (error, stdout, stderr) => {
      if (error) {
        console.error(`压缩失败: ${error.message}`);
        reject(error);
        return;
      }
      
      if (stderr) {
        console.error(`警告: ${stderr}`);
      }
      
      if (fs.existsSync(outputPath)) {
        const originalSize = fs.statSync(inputPath).size;
        const compressedSize = fs.statSync(outputPath).size;
        const ratio = ((1 - compressedSize / originalSize) * 100).toFixed(1);
        
        console.log(`\n✓ 压缩完成！`);
        console.log(`原文件大小: ${formatFileSize(originalSize)}`);
        console.log(`压缩后大小: ${formatFileSize(compressedSize)}`);
        console.log(`压缩率: ${ratio}%`);
        resolve({ outputPath, originalSize, compressedSize, ratio });
      } else {
        reject(new Error('压缩后的文件未生成'));
      }
    });
  });
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function main() {
  console.log('='.repeat(50));
  console.log('          PDF压缩工具 v1.0.0');
  console.log('='.repeat(50));
  console.log('支持最大200MB PDF文件压缩');
  console.log('请确保已安装Ghostscript');
  console.log('='.repeat(50));
  
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    rl.question('请输入PDF文件路径: ', async (inputPath) => {
      if (!fs.existsSync(inputPath)) {
        console.error('错误: 文件不存在');
        rl.close();
        return;
      }
      
      if (!inputPath.toLowerCase().endsWith('.pdf')) {
        console.error('错误: 请选择PDF文件');
        rl.close();
        return;
      }
      
      console.log('\n请选择压缩级别:');
      console.log('1. 低压缩 - 高质量印刷 (300DPI, 90%质量)');
      console.log('2. 中压缩 - 平衡质量与大小 (200DPI, 80%质量) [推荐]');
      console.log('3. 高压缩 - 高压缩率 (150DPI, 70%质量)');
      
      rl.question('请输入数字 (1/2/3): ', async (choice) => {
        const qualityMap = { '1': 'low', '2': 'medium', '3': 'high' };
        const quality = qualityMap[choice] || 'medium';
        
        try {
          await compressPDF(inputPath.trim(), quality);
        } catch (error) {
          console.error('压缩失败:', error.message);
        }
        
        rl.close();
      });
    });
  } else {
    const inputPath = args[0];
    const quality = args[1] || 'medium';
    
    if (!fs.existsSync(inputPath)) {
      console.error('错误: 文件不存在');
      process.exit(1);
    }
    
    try {
      await compressPDF(inputPath, quality);
    } catch (error) {
      console.error('压缩失败:', error.message);
      process.exit(1);
    }
  }
}

main().catch(console.error);