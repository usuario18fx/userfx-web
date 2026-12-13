$ErrorActionPreference = "Stop"
Set-Location (git rev-parse --show-toplevel)

Write-Host "`n=== FX-MEMORY | RESUME ===" -ForegroundColor Cyan

git status -sb
git log -5 --oneline

Get-ChildItem ".fx-memory" -Filter "*.md" | ForEach-Object {
    Write-Host "`n=== $($_.BaseName) ===" -ForegroundColor Cyan
    Get-Content $_.FullName
}

$gitDir = git rev-parse --absolute-git-dir
$dir = Join-Path $gitDir "fx-memory/checkpoints"

if (Test-Path $dir) {
    Write-Host "`n=== LAST CHECKPOINT ===" -ForegroundColor Cyan
    Get-ChildItem $dir -Directory |
        Sort-Object Name -Descending |
        Select-Object -First 1 -ExpandProperty Name
}
