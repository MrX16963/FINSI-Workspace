$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$build = Join-Path $root "build"
New-Item -ItemType Directory -Force -Path $build | Out-Null

Add-Type -AssemblyName System.Drawing

function New-FinsiBitmap([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bmp)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.Clear([System.Drawing.Color]::FromArgb(255, 37, 99, 235))
  $fontSize = [Math]::Max(8, [int][Math]::Round($size * 0.52))
  $font = New-Object System.Drawing.Font("Segoe UI", $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $rect = New-Object System.Drawing.RectangleF(0, 0, $size, $size)
  $graphics.DrawString("F", $font, $brush, $rect, $format)
  $font.Dispose()
  $brush.Dispose()
  $format.Dispose()
  $graphics.Dispose()
  return $bmp
}

function ConvertTo-DibBytes([System.Drawing.Bitmap]$bmp) {
  $w = $bmp.Width
  $h = $bmp.Height
  $ms = New-Object System.IO.MemoryStream
  $bw = New-Object System.IO.BinaryWriter($ms)
  # BITMAPINFOHEADER (40 bytes)
  $bw.Write([UInt32]40)
  $bw.Write([Int32]$w)
  $bw.Write([Int32]($h * 2)) # height includes XOR + AND mask
  $bw.Write([UInt16]1)
  $bw.Write([UInt16]32)
  $bw.Write([UInt32]0) # BI_RGB
  $xorSize = $w * $h * 4
  $andRowBytes = [int]([Math]::Ceiling($w / 32.0) * 4)
  $andSize = $andRowBytes * $h
  $bw.Write([UInt32]($xorSize + $andSize))
  $bw.Write([Int32]0)
  $bw.Write([Int32]0)
  $bw.Write([UInt32]0)
  $bw.Write([UInt32]0)

  # Bottom-up BGRA pixels
  for ($y = $h - 1; $y -ge 0; $y--) {
    for ($x = 0; $x -lt $w; $x++) {
      $c = $bmp.GetPixel($x, $y)
      $bw.Write([Byte]$c.B)
      $bw.Write([Byte]$c.G)
      $bw.Write([Byte]$c.R)
      $bw.Write([Byte]$c.A)
    }
  }
  # AND mask (all 0s since alpha channel is used)
  $andBytes = New-Object Byte[] $andSize
  $bw.Write($andBytes)
  $bw.Flush()
  $bytes = $ms.ToArray()
  $bw.Dispose()
  $ms.Dispose()
  return $bytes
}

$bmp256 = New-FinsiBitmap 256
$pngPath = Join-Path $build "icon.png"
$bmp256.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)

$sizes = @(16, 32, 48, 256)
$entries = @()
foreach ($s in $sizes) {
  $b = if ($s -eq 256) { $bmp256 } else { New-FinsiBitmap $s }
  $data = ConvertTo-DibBytes $b
  if ($s -ne 256) {
    $b.Dispose()
  }
  $entries += @{ Size = $s; Data = $data }
}
$bmp256.Dispose()

$icoPath = Join-Path $build "icon.ico"
$icoStream = [System.IO.File]::Create($icoPath)
$writer = New-Object System.IO.BinaryWriter($icoStream)
$writer.Write([UInt16]0)
$writer.Write([UInt16]1)
$writer.Write([UInt16]$entries.Count)

$offset = 6 + (16 * $entries.Count)
foreach ($entry in $entries) {
  $dim = if ($entry.Size -ge 256) { 0 } else { [Byte]$entry.Size }
  $writer.Write([Byte]$dim)
  $writer.Write([Byte]$dim)
  $writer.Write([Byte]0)
  $writer.Write([Byte]0)
  $writer.Write([UInt16]1)
  $writer.Write([UInt16]32)
  $writer.Write([UInt32]$entry.Data.Length)
  $writer.Write([UInt32]$offset)
  $offset += $entry.Data.Length
}
foreach ($entry in $entries) {
  $writer.Write($entry.Data)
}
$writer.Flush()
$writer.Close()

Write-Output "Created build/icon.png and multi-size build/icon.ico"
