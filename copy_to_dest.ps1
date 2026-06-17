$src = "f:\OneDrive\Desktop\FAB frontend\merged_output.html"
$targetFolder = Get-ChildItem "f:\OneDrive\Desktop" -Directory | Where-Object { $_.Name.Length -eq 16 -and $_.Name -notmatch "^[a-zA-Z]" }
if ($targetFolder) {
    $dest = Join-Path $targetFolder.FullName "index.html"
    Copy-Item $src $dest -Force
    Write-Host "SUCCESS! Copied to: $dest"
    Write-Host "File size: $([math]::Round((Get-Item $dest).Length/1KB,1)) KB"
} else {
    Write-Host "ERROR: Target folder not found"
    Get-ChildItem "f:\OneDrive\Desktop" -Directory | ForEach-Object { Write-Host $_.FullName }
}
