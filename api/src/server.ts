import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';

const execPromise = promisify(exec);

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 200 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  }
});

type CompressionQuality = 'low' | 'medium' | 'high';

interface CompressionParams {
  quality: number;
  dpi: number;
  description: string;
}

const compressionParams: Record<CompressionQuality, CompressionParams> = {
  low: { quality: 90, dpi: 300, description: '高质量印刷' },
  medium: { quality: 80, dpi: 200, description: '平衡质量与大小' },
  high: { quality: 70, dpi: 150, description: '高压缩率' }
};

function getGhostscriptCommand(inputPath: string, outputPath: string, quality: CompressionQuality): string {
  const params = compressionParams[quality];
  const gsPath = process.platform === 'win32' 
    ? 'D:\\gs10.07.1\\bin\\gswin64c.exe' 
    : 'gs';

  return `"${gsPath}" -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/ebook -dColorImageDownsampleType=/Bicubic -dColorImageResolution=${params.dpi} -dGrayImageDownsampleType=/Bicubic -dGrayImageResolution=${params.dpi} -dMonoImageDownsampleType=/Bicubic -dMonoImageResolution=${params.dpi} -dJPEGQ=${params.quality} -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${outputPath}" "${inputPath}"`;
}

async function compressPDF(req: express.Request, res: express.Response) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const quality = (req.body.quality as CompressionQuality) || 'medium';
    const inputPath = req.file.path;
    const outputPath = `uploads/compressed-${Date.now()}-${req.file.originalname}`;

    const gsCommand = getGhostscriptCommand(inputPath, outputPath, quality);

    try {
      await execPromise(gsCommand);
    } catch (gsError) {
      console.error('Ghostscript error:', gsError);
      throw new Error('Ghostscript压缩失败，请确保已安装Ghostscript');
    }

    const originalSize = fs.statSync(inputPath).size;
    const compressedSize = fs.statSync(outputPath).size;

    const compressedBuffer = fs.readFileSync(outputPath);

    fs.unlinkSync(inputPath);
    fs.unlinkSync(outputPath);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="compressed_${req.file.originalname}"`);
    res.setHeader('X-Original-Size', originalSize.toString());
    res.setHeader('X-Compressed-Size', compressedSize.toString());
    
    res.send(compressedBuffer);

  } catch (error) {
    console.error('Compression error:', error);
    
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    const errorMessage = error instanceof Error ? error.message : 'PDF压缩失败';
    res.status(500).json({ 
      success: false, 
      message: errorMessage 
    });
  }
}

app.post('/api/compress', upload.single('file'), compressPDF);

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});