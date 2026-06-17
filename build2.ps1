# ==============================================================================
# FAB Academy — Multi-Page Single-File Merger & Build Script
# ==============================================================================
$src = "f:\OneDrive\Desktop\FAB frontend"

Write-Host "Building FAB Academy single-file HTML pages..." -ForegroundColor Cyan

# 1. Resolve target directory inside project folder (avoiding literal non-ASCII characters in script)
$chars = @(
    [char]0x0993, [char]0x09af, [char]0x09bc, [char]0x09be, [char]0x09a8, # ওয়ান
    [char]32,                                                             # Space
    [char]0x09aa, [char]0x09c7, [char]0x099c,                             # পেজ
    [char]32,                                                             # Space
    [char]0x09a1, [char]0x09bf, [char]0x099c, [char]0x09be, [char]0x0987, [char]0x09a8 # ডিজাইন
)
$folderName = -join $chars
$destFolder = Join-Path $src $folderName

if (-not (Test-Path $destFolder)) {
    New-Item -ItemType Directory -Path $destFolder -Force | Out-Null
    Write-Host "  Created target folder inside project: $destFolder" -ForegroundColor Gray
} else {
    Write-Host "  Using target folder inside project: $destFolder" -ForegroundColor Gray
}

# 3. Base64-encode logo
Write-Host "  Encoding logo..." -ForegroundColor Gray
$logoPath = "$src\Fab Logo.png"
if (Test-Path $logoPath) {
    $logoB64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($logoPath))
    $logoUri = "data:image/png;base64," + $logoB64
} else {
    Write-Warning "  Logo file not found at $logoPath!"
    $logoUri = "Fab Logo.png" # Fallback
}

# 4. Create subdirectories
$cssDest = Join-Path $destFolder "css"
$jsDest = Join-Path $destFolder "js"
$assetsDest = Join-Path $destFolder "assets"

if (-not (Test-Path $cssDest)) { New-Item -ItemType Directory -Path $cssDest -Force | Out-Null }
if (-not (Test-Path $jsDest)) { New-Item -ItemType Directory -Path $jsDest -Force | Out-Null }
if (-not (Test-Path $assetsDest)) { New-Item -ItemType Directory -Path $assetsDest -Force | Out-Null }

# 5. Copy static assets and stylesheets
Write-Host "  Copying CSS, JS, and assets..." -ForegroundColor Gray
if (Test-Path "$src\styles.css") { Copy-Item "$src\styles.css" "$cssDest\styles.css" -Force }
if (Test-Path "$src\shared.css") { Copy-Item "$src\shared.css" "$cssDest\shared.css" -Force }
if (Test-Path "$src\main.js") { Copy-Item "$src\main.js" "$jsDest\main.js" -Force }

# Copy pages.js and modify configuration
if (Test-Path "$src\pages.js") {
    $pagesContent = [IO.File]::ReadAllText("$src\pages.js", [Text.Encoding]::UTF8)
    $pagesContent = $pagesContent.Replace("const HIDE_HEADER_FOOTER = false;", "const HIDE_HEADER_FOOTER = true;")
    $pagesContent = $pagesContent.Replace("const FAB_LOGO = 'Fab Logo.png';", "const FAB_LOGO = 'assets/Fab Logo.png';")
    [IO.File]::WriteAllText("$jsDest\pages.js", $pagesContent, [Text.Encoding]::UTF8)
}

# Copy logo
if (Test-Path "$src\Fab Logo.png") {
    Copy-Item "$src\Fab Logo.png" "$assetsDest\Fab Logo.png" -Force
}

# 6. Read template headers/footers and modify logo references
$headerHtml = if (Test-Path "$src\header.html") { [IO.File]::ReadAllText("$src\header.html", [Text.Encoding]::UTF8) } else { "" }
$footerHtml = if (Test-Path "$src\footer.html") { [IO.File]::ReadAllText("$src\footer.html", [Text.Encoding]::UTF8) } else { "" }
if ($headerHtml) { $headerHtml = $headerHtml.Replace("Fab Logo.png", "assets/Fab Logo.png") }
if ($footerHtml) { $footerHtml = $footerHtml.Replace("Fab Logo.png", "assets/Fab Logo.png") }

# 7. Process all HTML files in the source directory
$htmlFiles = Get-ChildItem "$src\*.html" | Where-Object { $_.Name -ne "merged_output.html" -and $_.Name -ne "header.html" -and $_.Name -ne "footer.html" }

Write-Host "  Processing HTML files..." -ForegroundColor Gray
foreach ($file in $htmlFiles) {
    $fileName = $file.Name
    Write-Host "    Processing: $fileName" -ForegroundColor Gray
    
    # Read the raw HTML file
    $htmlContent = [IO.File]::ReadAllText($file.FullName, [Text.Encoding]::UTF8)
    
    # Special handling for index.html to strip its hardcoded navbar and footer
    if ($fileName -eq "index.html") {
        # Strip navbar and mobile menu
        $htmlContent = [regex]::Replace($htmlContent, '(?s)<!-- ============ NAVBAR ============ -->.*?<!-- ============ HERO SECTION ============ -->', "<!-- HEADER -->`r`n  <!-- ============ HERO SECTION ============ -->")
        
        # Strip footer, whatsapp, back to top, login modal
        $htmlContent = [regex]::Replace($htmlContent, '(?s)<!-- ============ FOOTER ============ -->.*?<script src="main.js"></script>', "<!-- FOOTER -->`r`n  <script src=`"main.js`"></script>")
        
        # Inject pages.js and initSharedPage script
        $scriptInject = '<script src="js/pages.js"></script><script src="js/main.js"></script><script>document.addEventListener("DOMContentLoaded", () => { initSharedPage(""); });</script>'
        $htmlContent = $htmlContent.Replace('<script src="main.js"></script>', $scriptInject)
    }

    # Inline header and footer HTML
    if ($headerHtml) {
        $htmlContent = $htmlContent.Replace("<!-- HEADER -->", $headerHtml)
    }
    if ($footerHtml) {
        $htmlContent = $htmlContent.Replace("<!-- FOOTER -->", $footerHtml)
    }

    # Replace relative paths to point to css/ and js/ folders
    $htmlContent = $htmlContent.Replace('href="styles.css"', 'href="css/styles.css"')
    $htmlContent = $htmlContent.Replace('href="shared.css"', 'href="css/shared.css"')
    $htmlContent = $htmlContent.Replace("href='styles.css'", "href='css/styles.css'")
    $htmlContent = $htmlContent.Replace("href='shared.css'", "href='css/shared.css'")
    
    $htmlContent = $htmlContent.Replace('src="pages.js"', 'src="js/pages.js"')
    $htmlContent = $htmlContent.Replace('src="main.js"', 'src="js/main.js"')
    $htmlContent = $htmlContent.Replace("src='pages.js'", "src='js/pages.js'")
    $htmlContent = $htmlContent.Replace("src='main.js'", "src='js/main.js'")
    
    $htmlContent = $htmlContent.Replace('src="Fab Logo.png"', 'src="assets/Fab Logo.png"')
    $htmlContent = $htmlContent.Replace('Fab Logo.png', 'assets/Fab Logo.png')
    
    # Write to target folder
    $outPath = Join-Path $destFolder $fileName
    [IO.File]::WriteAllText($outPath, $htmlContent, [Text.Encoding]::UTF8)
    
    $sz = [math]::Round((Get-Item $outPath).Length / 1KB, 1)
    Write-Host "    Saved to: $outPath ($sz KB)" -ForegroundColor Green
}

# Copy header.html and footer.html to the destination folder
Write-Host "  Copying header.html and footer.html to target folder..." -ForegroundColor Gray
if ($headerHtml) {
    $headerOutPath = Join-Path $destFolder "header.html"
    [IO.File]::WriteAllText($headerOutPath, $headerHtml, [Text.Encoding]::UTF8)
    Write-Host "    Saved to: $headerOutPath" -ForegroundColor Green
}
if ($footerHtml) {
    $footerOutPath = Join-Path $destFolder "footer.html"
    [IO.File]::WriteAllText($footerOutPath, $footerHtml, [Text.Encoding]::UTF8)
    Write-Host "    Saved to: $footerOutPath" -ForegroundColor Green
}

Write-Host ""
Write-Host "Done! Build complete. All files saved to: $destFolder" -ForegroundColor Cyan

