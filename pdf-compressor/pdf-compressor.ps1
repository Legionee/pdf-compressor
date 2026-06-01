<#
PDF Compressor v1.0
#>

$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "              PDF Compressor v1.0" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

$appDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$gsPath = Join-Path $appDir "tools\Ghostscript\bin\gswin64c.exe"

if (-not (Test-Path $gsPath)) {
    Write-Host "Error: Ghostscript not found" -ForegroundColor Red
    Write-Host "Please ensure gswin64c.exe is in tools\Ghostscript\bin\" -ForegroundColor Red
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

function Format-FileSize {
    param([long]$Bytes)
    if ($Bytes -eq 0) { return "0 B" }
    $k = 1024
    if ($Bytes -lt $k) { return "$Bytes B" }
    $Bytes = $Bytes / $k
    if ($Bytes -lt $k) { return "$([math]::Round($Bytes, 2)) KB" }
    $Bytes = $Bytes / $k
    if ($Bytes -lt $k) { return "$([math]::Round($Bytes, 2)) MB" }
    $Bytes = $Bytes / $k
    return "$([math]::Round($Bytes, 2)) GB"
}

function RemoveQuotes {
    param([string]$str)
    if (-not $str) { return $str }
    if ($str.StartsWith('"')) { $str = $str.Substring(1) }
    if ($str.EndsWith('"')) { $str = $str.Substring(0, $str.Length - 1) }
    return $str
}

while ($true) {
    $inputFile = Read-Host "`nDrag PDF file here or enter file path"
    
    if (-not $inputFile) {
        Write-Host "Error: Please enter a file path" -ForegroundColor Red
        continue
    }
    
    $inputFile = RemoveQuotes $inputFile
    
    if (-not (Test-Path $inputFile)) {
        Write-Host "Error: File does not exist" -ForegroundColor Red
        continue
    }
    
    $ext = [System.IO.Path]::GetExtension($inputFile)
    $extLower = $ext.ToLower()
    if ($extLower -ne ".pdf") {
        Write-Host "Error: Please select a PDF file" -ForegroundColor Red
        continue
    }
    
    $dir = [System.IO.Path]::GetDirectoryName($inputFile)
    $name = [System.IO.Path]::GetFileNameWithoutExtension($inputFile)
    $outputFile = Join-Path $dir ($name + "_compressed.pdf")
    
    Write-Host "`nSelect compression level:" -ForegroundColor Yellow
    Write-Host "1. Low compression - High quality (300DPI, 90% quality)"
    Write-Host "2. Medium compression - Balanced (200DPI, 80% quality) [Recommended]"
    Write-Host "3. High compression - Maximum (150DPI, 70% quality)"
    
    $choice = Read-Host "`nEnter number (1/2/3)"
    
    if ($choice -eq "1") {
        $dpi = 300
        $quality = 90
        $desc = "High Quality"
    } elseif ($choice -eq "2") {
        $dpi = 200
        $quality = 80
        $desc = "Balanced"
    } elseif ($choice -eq "3") {
        $dpi = 150
        $quality = 70
        $desc = "High Compression"
    } else {
        Write-Host "Error: Please enter a valid number (1, 2, or 3)" -ForegroundColor Red
        continue
    }
    
    $fileSize = (Get-Item $inputFile).Length
    
    Write-Host "`nStarting compression..." -ForegroundColor Green
    Write-Host "Input: $inputFile"
    Write-Host "Output: $outputFile"
    Write-Host "Level: $desc (Quality: ${quality}%, DPI: $dpi)"
    Write-Host "Size: $(Format-FileSize $fileSize)"
    Write-Host ""
    
    $startTime = Get-Date
    $process = $null
    
    try {
        $argList = @()
        $argList += "-sDEVICE=pdfwrite"
        $argList += "-dCompatibilityLevel=1.4"
        $argList += "-dPDFSETTINGS=/ebook"
        $argList += "-dColorImageDownsampleType=/Bicubic"
        $argList += "-dColorImageResolution=$dpi"
        $argList += "-dGrayImageDownsampleType=/Bicubic"
        $argList += "-dGrayImageResolution=$dpi"
        $argList += "-dMonoImageDownsampleType=/Bicubic"
        $argList += "-dMonoImageResolution=$dpi"
        $argList += "-dJPEGQ=$quality"
        $argList += "-dNOPAUSE"
        $argList += "-dQUIET"
        $argList += "-dBATCH"
        $argList += "-sOutputFile=$outputFile"
        $argList += $inputFile
        
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $gsPath
        $psi.Arguments = $argList
        $psi.UseShellExecute = $false
        $psi.CreateNoWindow = $true
        
        $process = New-Object System.Diagnostics.Process
        $process.StartInfo = $psi
        $process.Start() | Out-Null
        
        Write-Host "Compressing, please wait..." -ForegroundColor Yellow
        
        while (-not $process.HasExited) {
            Start-Sleep -Milliseconds 500
            Write-Host "." -NoNewline
        }
        
        Write-Host ""
        
        if ($process.ExitCode -ne 0) {
            Write-Host "Ghostscript failed with code: $($process.ExitCode)" -ForegroundColor Red
        }
        
        if (Test-Path $outputFile) {
            $originalSize = (Get-Item $inputFile).Length
            $compressedSize = (Get-Item $outputFile).Length
            $ratio = [math]::Round((1 - $compressedSize / $originalSize) * 100, 1)
            $timeSpan = (Get-Date) - $startTime
            $actualSeconds = [math]::Round($timeSpan.TotalSeconds)
            
            Write-Host ""
            Write-Host "==============================================" -ForegroundColor Green
            Write-Host "              Compression Complete!" -ForegroundColor Green
            Write-Host "==============================================" -ForegroundColor Green
            Write-Host "Original Size: $(Format-FileSize $originalSize)"
            Write-Host "Compressed Size: $(Format-FileSize $compressedSize)"
            Write-Host "Compression Ratio: ${ratio}%"
            Write-Host "Time Taken: $actualSeconds seconds"
            Write-Host "==============================================" -ForegroundColor Green
        } else {
            Write-Host "Error: Compressed file was not created" -ForegroundColor Red
        }
    } catch {
        Write-Host ""
        Write-Host "Compression Failed: $_" -ForegroundColor Red
        if ($process -and -not $process.HasExited) {
            try {
                $process.Kill()
            } catch {}
        }
    } finally {
        if ($process) {
            try {
                $process.Dispose()
            } catch {}
        }
    }
    
    Write-Host ""
    Read-Host "Press Enter to compress another file"
    Write-Host ""
}