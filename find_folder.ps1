$src = "f:\OneDrive\Desktop\FAB frontend\merged_output.html"
$folders = Get-ChildItem "f:\OneDrive\Desktop" -Directory | Where-Object { $_.Name -match "^[^\x00-\x7F]" } | Select-Object -First 3
Write-Host "Found folders:"
$folders | ForEach-Object { Write-Host "  $_" }

# Find the one-page design folder 
$targetFolder = Get-ChildItem "f:\OneDrive\Desktop" -Directory | Where-Object { $_.Name.Length -gt 5 -and $_.CreationTime -gt (Get-Date).AddHours(-2) } | Select-Object -First 5
$targetFolder | ForEach-Object { Write-Host "Recent folder: $($_.FullName)" }

# List all desktop folders
Get-ChildItem "f:\OneDrive\Desktop" -Directory | ForEach-Object { Write-Host "DIR: $($_.FullName) | $($_.Name.Length) chars" }
