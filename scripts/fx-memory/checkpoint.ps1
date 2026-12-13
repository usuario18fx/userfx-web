$ErrorActionPreference = "Stop"
$root = git rev-parse --show-toplevel
Set-Location $root

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$gitDir = git rev-parse --absolute-git-dir
$dir = Join-Path $gitDir "fx-memory/checkpoints/$stamp"

New-Item -ItemType Directory -Force $dir | Out-Null

git rev-parse HEAD | Set-Content "$dir/commit.txt"
git status -sb | Set-Content "$dir/status.txt"
git log -10 --oneline | Set-Content "$dir/history.txt"
git diff --binary --output="$dir/working.patch"
git diff --cached --binary --output="$dir/staged.patch"
git ls-files --others --exclude-standard | Set-Content "$dir/untracked.txt"

Write-Host "FX-CHECKPOINT: $stamp" -ForegroundColor Cyan
Write-Host $dir
