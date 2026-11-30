<#
  APEVERSE DESKTOP - build the downloadable Windows game folder (no browser needed):
    desktop\build\ApeverseDesktop\
      ApeverseDesktop.exe            Godot 4.7.2 runtime (official binary, renamed)
      ApeverseDesktop.console.exe    same with a console window (logs)
      ApeverseDesktop.pck            the game (scripts, scenes)            <- Godot runs <exe name>.pck automatically
      content\                       worlds + music from the content pipeline (hard links when possible)
      README.txt
  and zips it to desktop\build\ApeverseDesktop-<commit>.zip
  Export templates are not installed (owner approved the 86 MB editor only), so the runtime is the official editor binary;
  with templates the same preset exports a stripped single exe. Usage: powershell -ExecutionPolicy Bypass -File desktop\build_windows.ps1 [-NoZip]
#>
param([switch]$NoZip)
$ErrorActionPreference = 'Stop'
$Desk = $PSScriptRoot
$Godot = Join-Path $Desk '..\..\tools-godot\Godot_v4.7.2-stable_win64.exe'
$GodotC = Join-Path $Desk '..\..\tools-godot\Godot_v4.7.2-stable_win64_console.exe'
$Proj = Join-Path $Desk 'godot'
$Out = Join-Path $Desk 'build\ApeverseDesktop'
New-Item -ItemType Directory -Force $Out | Out-Null
& $GodotC --headless --path $Proj --import | Out-Null
& $GodotC --headless --path $Proj --export-pack "Windows Desktop" (Join-Path $Out 'ApeverseDesktop.pck') 2>&1 | Select-String -Pattern 'ERROR|error' | Select-Object -First 5
if (-not (Test-Path (Join-Path $Out 'ApeverseDesktop.pck'))) { throw 'pck export failed' }
Copy-Item $Godot (Join-Path $Out 'ApeverseDesktop.exe') -Force
Copy-Item $GodotC (Join-Path $Out 'ApeverseDesktop.console.exe') -Force
# content: hard links (same drive, zero copy) so the build folder stays small on disk
$src = Join-Path $Proj 'content'; $dst = Join-Path $Out 'content'
Get-ChildItem $src -Recurse -File | Where-Object { $_.Name -ne '.gdignore' } | ForEach-Object {
  $rel = $_.FullName.Substring($src.Length + 1); $t = Join-Path $dst $rel
  New-Item -ItemType Directory -Force (Split-Path $t) | Out-Null
  if (Test-Path $t) { Remove-Item $t -Force }
  try { New-Item -ItemType HardLink -Path $t -Target $_.FullName | Out-Null } catch { Copy-Item $_.FullName $t }
}
$commit = (git -C $Desk rev-parse --short HEAD)
@"
APEVERSE DESKTOP - experimental native Windows edition (Godot 4.7.2, Vulkan Forward+)
Build from browser content commit $commit. Double-click ApeverseDesktop.exe.

Controls: WASD walk, Shift run, Space jump, mouse look (click to capture), wheel zoom
E talk / interact, F get in/out of a vehicle, J journal, B business & ventures, R radio, M big map,
Z wait an hour, F4 graphics preset (low/medium/high/ultra), Esc menu (save, travel, export save).

Saves: %APPDATA%\Godot\app_userdata\Apeverse Desktop\save.json  (separate from the browser game)
Import a browser save: title menu -> Import a browser save (.json from the browser's Settings -> Export save).
Command line: --world=chiang_mai --preset=low --bench --shots=DIR --smoke
"@ | Set-Content -Encoding utf8 (Join-Path $Out 'README.txt')
if (-not $NoZip) {
  $zip = Join-Path $Desk "build\ApeverseDesktop-$commit.zip"; if (Test-Path $zip) { Remove-Item $zip }
  Compress-Archive -Path $Out -DestinationPath $zip -CompressionLevel Optimal
  Write-Host "zip: $zip  $([math]::Round((Get-Item $zip).Length / 1MB, 1)) MB"
}
Write-Host "build: $Out"
Get-ChildItem $Out | Select-Object Name, @{n='MB';e={[math]::Round($_.Length / 1MB, 1)}}
