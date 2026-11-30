# Copies shared/export into the Unreal project's Content/SharedContent so packaged builds carry it.
# Read-only on shared/export; replaces only Content/SharedContent (a generated folder, git-ignored).
param([string]$Repo = (Resolve-Path "$PSScriptRoot\..\..").Path)
$src = Join-Path $Repo "shared\export"
$dst = Join-Path $Repo "unreal\ApeverseDesktop\Content\SharedContent"
if (-not (Test-Path (Join-Path $src "manifest.json"))) { Write-Error "No export at $src. Run: node tools/desktop/export_shared.mjs"; exit 1 }
if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
Copy-Item -Recurse $src $dst
Write-Host "Copied $((Get-ChildItem -Recurse -File $dst).Count) files to $dst"
