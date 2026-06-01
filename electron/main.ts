import { app, BrowserWindow, Menu, Tray, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

type CompressionQuality = 'low' | 'medium' | 'high';

const compressionParams: Record<CompressionQuality, { quality: number; dpi: number }> = {
  low: { quality: 90, dpi: 300 },
  medium: { quality: 80, dpi: 200 },
  high: { quality: 70, dpi: 150 }
};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 600,
    height: 700,
    minWidth: 500,
    minHeight: 600,
    title: 'PDF压缩工具',
    icon: path.join(__dirname, '../public/favicon.svg'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    }
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

ipcMain.on('compress-pdf', async (event, args) => {
  const { filePath, quality } = args;
  
  try {
    const inputPath = filePath;
    const outputPath = filePath.replace(/\.pdf$/i, '_compressed.pdf');
    const params = compressionParams[quality as CompressionQuality];
    
    const gsPath = process.platform === 'win32' 
      ? 'D:\\gs10.07.1\\bin\\gswin64c.exe' 
      : 'gs';

    const gsCommand = `"${gsPath}" -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/ebook -dColorImageDownsampleType=/Bicubic -dColorImageResolution=${params.dpi} -dGrayImageDownsampleType=/Bicubic -dGrayImageResolution=${params.dpi} -dMonoImageDownsampleType=/Bicubic -dMonoImageResolution=${params.dpi} -dJPEGQ=${params.quality} -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${outputPath}" "${inputPath}"`;

    await execPromise(gsCommand);

    const originalSize = fs.statSync(inputPath).size;
    const compressedSize = fs.statSync(outputPath).size;

    event.reply('compress-pdf-result', {
      success: true,
      outputPath,
      originalSize,
      compressedSize
    });

    dialog.showMessageBox({
      type: 'info',
      title: '压缩完成',
      message: `PDF压缩完成！\n原文件大小: ${formatFileSize(originalSize)}\n压缩后大小: ${formatFileSize(compressedSize)}\n压缩率: ${((1 - compressedSize / originalSize) * 100).toFixed(1)}%`,
      buttons: ['确定']
    });

  } catch (error) {
    console.error('Compression error:', error);
    event.reply('compress-pdf-result', {
      success: false,
      message: error instanceof Error ? error.message : '压缩失败'
    });
  }
});

ipcMain.on('select-file', async (event) => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'PDF文件', extensions: ['pdf'] }]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    event.reply('select-file-result', result.filePaths[0]);
  }
});

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});