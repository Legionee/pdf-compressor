import { ipcRenderer, contextBridge } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  compressPDF: (filePath: string, quality: string) => {
    return new Promise((resolve) => {
      ipcRenderer.send('compress-pdf', { filePath, quality });
      ipcRenderer.once('compress-pdf-result', (_, result) => {
        resolve(result);
      });
    });
  },
  selectFile: () => {
    return new Promise((resolve) => {
      ipcRenderer.send('select-file');
      ipcRenderer.once('select-file-result', (_, filePath) => {
        resolve(filePath);
      });
    });
  }
});