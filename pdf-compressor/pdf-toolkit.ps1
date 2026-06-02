<#
PDF Toolkit v2.0
包含压缩、拆分、合并功能
#>

$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "              PDF Toolkit v2.0" -ForegroundColor Cyan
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

function Get-PDFPageCount {
    param([string]$inputFile)
    
    try {
        $reader = New-Object System.IO.StreamReader($inputFile)
        $content = $reader.ReadToEnd()
        $reader.Close()
        
        $match = [regex]::Match($content, "/Count\s+(\d+)")
        if ($match.Success) {
            return [int]$match.Groups[1].Value
        }
        
        $match = [regex]::Match($content, "Type\s*/Pages[^/]+/Count\s+(\d+)")
        if ($match.Success) {
            return [int]$match.Groups[1].Value
        }
        
        $match = [regex]::Match($content, "xref\s*\n(\d+)\s+(\d+)")
        if ($match.Success) {
            $xrefStart = [int]$match.Groups[1].Value
            for ($i = $xrefStart; $i -lt $xrefStart + 30; $i++) {
                $pattern = "$i\s+0\s+obj[\s\S]*?endobj"
                $objMatch = [regex]::Match($content, $pattern)
                if ($objMatch.Success) {
                    $objContent = $objMatch.Value
                    $countMatch = [regex]::Match($objContent, "/Count\s+(\d+)")
                    if ($countMatch.Success) {
                        return [int]$countMatch.Groups[1].Value
                    }
                }
            }
        }
        
        return -1
    } catch {
        return -1
    }
}

function Compress-PDF {
    param(
        [string]$inputFile,
        [int]$dpi,
        [int]$quality,
        [string]$desc
    )
    
    $dir = [System.IO.Path]::GetDirectoryName($inputFile)
    $name = [System.IO.Path]::GetFileNameWithoutExtension($inputFile)
    $outputFile = Join-Path $dir ($name + "_compressed.pdf")
    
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
}

function Split-PDF {
    param([string]$inputFile)
    
    $pageCount = Get-PDFPageCount $inputFile
    $pageInfo = if ($pageCount -gt 0) { " ($pageCount pages)" } else { "" }
    
    Write-Host "`nPDF File$pageInfo" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Split Options:" -ForegroundColor Yellow
    Write-Host "1. Split by page ranges (e.g., 1-5, 10-15)"
    Write-Host "2. Split every N pages"
    Write-Host "3. Extract specific pages"
    
    $choice = Read-Host "`nEnter option (1/2/3)"
    
    $dir = [System.IO.Path]::GetDirectoryName($inputFile)
    $name = [System.IO.Path]::GetFileNameWithoutExtension($inputFile)
    $outputCount = 0
    
    if ($choice -eq "1") {
        Write-Host "`nEnter page ranges (e.g., 1-5,10-15):" -ForegroundColor Yellow
        $rangesInput = Read-Host "Ranges"
        
        $ranges = $rangesInput -split "," | ForEach-Object { $_.Trim() }
        $ranges = $ranges | Where-Object { $_ -match "\d+-\d+" }
        
        foreach ($range in $ranges) {
            $parts = $range -split "-"
            $start = [math]::Max(1, [int]$parts[0])
            $end = [math]::Max(1, [int]$parts[1])
            
            if ($start -gt $end) {
                $tmp = $start
                $start = $end
                $end = $tmp
            }
            
            if ($pageCount -gt 0) {
                $end = [math]::Min($pageCount, $end)
            }
            
            $outputFile = Join-Path $dir ($name + "_pages_" + $start + "-" + $end + ".pdf")
            
            Write-Host "`nSplitting pages $start-$end..." -ForegroundColor Green
            
            $argList = @(
                "-sDEVICE=pdfwrite",
                "-dCompatibilityLevel=1.4",
                "-dFirstPage=$start",
                "-dLastPage=$end",
                "-dNOPAUSE",
                "-dQUIET",
                "-dBATCH",
                "-sOutputFile=$outputFile",
                $inputFile
            )
            
            $psi = New-Object System.Diagnostics.ProcessStartInfo
            $psi.FileName = $gsPath
            $psi.Arguments = $argList
            $psi.UseShellExecute = $false
            $psi.CreateNoWindow = $true
            
            $process = New-Object System.Diagnostics.Process
            $process.StartInfo = $psi
            $process.Start() | Out-Null
            $process.WaitForExit()
            
            if (Test-Path $outputFile) {
                Write-Host "Created: $outputFile" -ForegroundColor Green
                $outputCount++
            }
        }
    } elseif ($choice -eq "2") {
        $pagesPerFile = Read-Host "`nEnter pages per file"
        $pagesPerFile = [math]::Max(1, [int]$pagesPerFile)
        
        if ($pageCount -lt 1) {
            Write-Host "`nNote: Cannot detect page count. Enter total pages or use a large number:" -ForegroundColor Yellow
            $userPageCount = Read-Host "Total pages (or enter 0 for auto-detect)"
            $userPageCount = [int]$userPageCount
            if ($userPageCount -gt 0) {
                $pageCount = $userPageCount
            } else {
                $pageCount = 10000
            }
        }
        
        for ($i = 1; $i -le $pageCount; $i += $pagesPerFile) {
            $start = $i
            $end = [math]::Min($i + $pagesPerFile - 1, $pageCount)
            $outputFile = Join-Path $dir ($name + "_pages_" + $start + "-" + $end + ".pdf")
            
            Write-Host "`nSplitting pages $start-$end..." -ForegroundColor Green
            
            $argList = @(
                "-sDEVICE=pdfwrite",
                "-dCompatibilityLevel=1.4",
                "-dFirstPage=$start",
                "-dLastPage=$end",
                "-dNOPAUSE",
                "-dQUIET",
                "-dBATCH",
                "-sOutputFile=$outputFile",
                $inputFile
            )
            
            $psi = New-Object System.Diagnostics.ProcessStartInfo
            $psi.FileName = $gsPath
            $psi.Arguments = $argList
            $psi.UseShellExecute = $false
            $psi.CreateNoWindow = $true
            
            $process = New-Object System.Diagnostics.Process
            $process.StartInfo = $psi
            $process.Start() | Out-Null
            $process.WaitForExit()
            
            if (Test-Path $outputFile) {
                Write-Host "Created: $outputFile" -ForegroundColor Green
                $outputCount++
            }
        }
    } elseif ($choice -eq "3") {
        Write-Host "`nEnter page numbers (e.g., 1,3,5):" -ForegroundColor Yellow
        $pagesInput = Read-Host "Pages"
        
        $pages = $pagesInput -split "," | ForEach-Object { [int]$_.Trim() }
        $pages = $pages | Where-Object { $_ -ge 1 } | Select-Object -Unique
        
        foreach ($page in $pages) {
            $outputFile = Join-Path $dir ($name + "_page_" + $page + ".pdf")
            
            Write-Host "`nExtracting page $page..." -ForegroundColor Green
            
            $argList = @(
                "-sDEVICE=pdfwrite",
                "-dCompatibilityLevel=1.4",
                "-dFirstPage=$page",
                "-dLastPage=$page",
                "-dNOPAUSE",
                "-dQUIET",
                "-dBATCH",
                "-sOutputFile=$outputFile",
                $inputFile
            )
            
            $psi = New-Object System.Diagnostics.ProcessStartInfo
            $psi.FileName = $gsPath
            $psi.Arguments = $argList
            $psi.UseShellExecute = $false
            $psi.CreateNoWindow = $true
            
            $process = New-Object System.Diagnostics.Process
            $process.StartInfo = $psi
            $process.Start() | Out-Null
            $process.WaitForExit()
            
            if (Test-Path $outputFile) {
                Write-Host "Created: $outputFile" -ForegroundColor Green
                $outputCount++
            }
        }
    } else {
        Write-Host "Error: Invalid option" -ForegroundColor Red
        return
    }
    
    Write-Host ""
    Write-Host "==============================================" -ForegroundColor Green
    Write-Host "              Split Complete!" -ForegroundColor Green
    Write-Host "==============================================" -ForegroundColor Green
    Write-Host "Created $outputCount file(s)"
    Write-Host "==============================================" -ForegroundColor Green
}

function Merge-PDF {
    param()
    
    Write-Host "`nEnter PDF files to merge (drag files or enter paths, separated by comma):" -ForegroundColor Yellow
    $filesInput = Read-Host "Files"
    
    $files = $filesInput -split "," | ForEach-Object { 
        $f = RemoveQuotes $_.Trim()
        if (Test-Path $f) { $f }
    }
    
    $pdfFiles = $files | Where-Object {
        [System.IO.Path]::GetExtension($_).ToLower() -eq ".pdf"
    }
    
    if ($pdfFiles.Count -lt 2) {
        Write-Host "Error: Need at least 2 PDF files to merge" -ForegroundColor Red
        return
    }
    
    Write-Host "`nFound $($pdfFiles.Count) PDF files" -ForegroundColor Green
    $pdfFiles | ForEach-Object { Write-Host " - $_" }
    
    $firstFile = $pdfFiles[0]
    $dir = [System.IO.Path]::GetDirectoryName($firstFile)
    $outputFile = Join-Path $dir ("merged_" + [System.IO.Path]::GetFileNameWithoutExtension($firstFile) + ".pdf")
    
    Write-Host "`nMerging files..." -ForegroundColor Green
    
    $argList = @(
        "-sDEVICE=pdfwrite",
        "-dCompatibilityLevel=1.4",
        "-dNOPAUSE",
        "-dQUIET",
        "-dBATCH",
        "-sOutputFile=$outputFile"
    )
    $argList += $pdfFiles
    
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $gsPath
    $psi.Arguments = $argList
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    
    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $psi
    $process.Start() | Out-Null
    
    Write-Host "Merging, please wait..." -ForegroundColor Yellow
    
    while (-not $process.HasExited) {
        Start-Sleep -Milliseconds 500
        Write-Host "." -NoNewline
    }
    
    Write-Host ""
    
    if (Test-Path $outputFile) {
        $outputSize = (Get-Item $outputFile).Length
        Write-Host ""
        Write-Host "==============================================" -ForegroundColor Green
        Write-Host "              Merge Complete!" -ForegroundColor Green
        Write-Host "==============================================" -ForegroundColor Green
        Write-Host "Output: $outputFile"
        Write-Host "Size: $(Format-FileSize $outputSize)"
        Write-Host "==============================================" -ForegroundColor Green
    } else {
        Write-Host "Error: Merged file was not created" -ForegroundColor Red
    }
}

function Show-MainMenu {
    Write-Host ""
    Write-Host "==============================================" -ForegroundColor Cyan
    Write-Host "                    Main Menu" -ForegroundColor Cyan
    Write-Host "==============================================" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1. PDF Compression" -ForegroundColor Yellow
    Write-Host "2. PDF Split" -ForegroundColor Yellow
    Write-Host "3. PDF Merge" -ForegroundColor Yellow
    Write-Host "4. Exit" -ForegroundColor Yellow
    Write-Host ""
}

while ($true) {
    Show-MainMenu
    
    $choice = Read-Host "Select function (1-4)"
    
    switch ($choice) {
        "1" {
            Write-Host ""
            Write-Host "PDF Compression Mode" -ForegroundColor Cyan
            Write-Host "--------------------"
            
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
            if ($ext.ToLower() -ne ".pdf") {
                Write-Host "Error: Please select a PDF file" -ForegroundColor Red
                continue
            }
            
            Write-Host "`nSelect compression level:" -ForegroundColor Yellow
            Write-Host "1. Low compression - High quality (300DPI, 90% quality)"
            Write-Host "2. Medium compression - Balanced (200DPI, 80% quality) [Recommended]"
            Write-Host "3. High compression - Maximum (150DPI, 70% quality)"
            
            $levelChoice = Read-Host "`nEnter number (1/2/3)"
            
            if ($levelChoice -eq "1") {
                Compress-PDF $inputFile 300 90 "High Quality"
            } elseif ($levelChoice -eq "2") {
                Compress-PDF $inputFile 200 80 "Balanced"
            } elseif ($levelChoice -eq "3") {
                Compress-PDF $inputFile 150 70 "High Compression"
            } else {
                Write-Host "Error: Invalid level" -ForegroundColor Red
            }
        }
        
        "2" {
            Write-Host ""
            Write-Host "PDF Split Mode" -ForegroundColor Cyan
            Write-Host "--------------"
            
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
            if ($ext.ToLower() -ne ".pdf") {
                Write-Host "Error: Please select a PDF file" -ForegroundColor Red
                continue
            }
            
            Split-PDF $inputFile
        }
        
        "3" {
            Write-Host ""
            Write-Host "PDF Merge Mode" -ForegroundColor Cyan
            Write-Host "--------------"
            Merge-PDF
        }
        
        "4" {
            Write-Host ""
            Write-Host "Exiting..." -ForegroundColor Cyan
            exit 0
        }
        
        default {
            Write-Host "`nError: Please enter a valid option (1-4)" -ForegroundColor Red
        }
    }
    
    Write-Host ""
    Read-Host "Press Enter to continue"
}