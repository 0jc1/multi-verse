<#
  APEVERSE DESKTOP - step 1 of the content pipeline: export content from the BROWSER build (read-only) into desktop\exports.
  - starts the shared 3.0 receiver (tools\babylon\receive.ps1) on -RxPort (default 8198, so it never collides with 8199)
  - runs desktop\pipeline\suite_export.js in headless Chrome on the real GPU, through the shared GPU lock (tools\tests\gpu_queue.ps1)
  - then step 2: node desktop\pipeline\build_content.mjs  (exports -> desktop\godot\content)
  Usage: powershell -ExecutionPolicy Bypass -File desktop\pipeline\run_export.ps1 [-Worlds ape_town,chiang_mai] [-Port 8106]
#>
param([string]$Worlds = 'ape_town,chiang_mai', [int]$Port = 8106, [int]$RxPort = 8198, [switch]$SkipBrowser)
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Exp = Join-Path $Root 'desktop\exports'; New-Item -ItemType Directory -Force $Exp | Out-Null
if (-not $SkipBrowser) {
  $rx = Start-Process powershell -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$Root\tools\babylon\receive.ps1`"", '-Port', $RxPort, '-Out', "`"$Exp`"") -PassThru -WindowStyle Hidden
  try {
    Start-Sleep 2
    # the suite reads window.__DESK_WORLDS; inject it by prefixing a tiny generated copy of the suite
    $list = ($Worlds.Split(',') | ForEach-Object { "'" + $_.Trim() + "'" }) -join ','
    $tmpSuite = Join-Path $env:TEMP 'apeverse_desktop_suite_export.js'
    ("window.__DESK_WORLDS=[$list];window.__DESK_RX=$RxPort;`n" + [IO.File]::ReadAllText("$Root\desktop\pipeline\suite_export.js")) | Set-Content -Encoding utf8 $tmpSuite
    $out = Join-Path $env:TEMP 'apeverse_desktop_export'
    & powershell -NoProfile -ExecutionPolicy Bypass -File "$Root\tools\tests\gpu_queue.ps1" -Owner desktop -Run "-Suite `"$tmpSuite`" -Gpu -W 1280 -H 720 -Port $Port -StepTimeout 900 -Out `"$out`""
    Get-Content (Join-Path $out 'results.md') -ErrorAction SilentlyContinue | Select-Object -First 40
  } finally { Stop-Process -Id $rx.Id -Force -ErrorAction SilentlyContinue }
}
& node "$Root\desktop\pipeline\build_content.mjs"
