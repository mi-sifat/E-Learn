# Build script — merges logo (base64), CSS, JS into one HTML
$htmlSrc  = "f:\OneDrive\Desktop\FAB frontend\index.html"
$cssSrc   = "f:\OneDrive\Desktop\FAB frontend\styles.css"
$jsSrc    = "f:\OneDrive\Desktop\FAB frontend\main.js"
$logoBin  = "f:\OneDrive\Desktop\FAB frontend\Fab Logo.png"
$outFile  = "f:\OneDrive\Desktop\ওয়ান পেজ ডিজাইন\index.html"

# 1. Base64-encode logo
$logoB64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($logoBin))
$logoDataUri = "data:image/png;base64,$logoB64"

# 2. Read source files
$html = Get-Content $htmlSrc -Raw -Encoding UTF8
$css  = Get-Content $cssSrc  -Raw -Encoding UTF8
$js   = Get-Content $jsSrc   -Raw -Encoding UTF8

# 3. Replace external references with inline content
#    a) Replace <link rel="stylesheet" href="styles.css" /> with <style>...</style>
$html = $html -replace '<link rel="stylesheet" href="styles\.css" />', "<style>`n$css`n</style>"

#    b) Replace <script src="main.js"></script> with inline <script>
$html = $html -replace '<script src="main\.js"></script>', "<script>`n$js`n</script>"

#    c) Replace all "Fab Logo.png" references with the data URI
$html = $html -replace 'Fab Logo\.png', $logoDataUri

# 4. Write output
[IO.File]::WriteAllText($outFile, $html, [Text.Encoding]::UTF8)
Write-Host "Done! Written to: $outFile"
Write-Host "File size: $([math]::Round((Get-Item $outFile).Length/1KB, 1)) KB"
