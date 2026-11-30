<#
  APEVERSE DESKTOP - desktop vs browser benchmark, INTERLEAVED (browser, desktop, browser, desktop...) so laptop thermal / power
  state and other sessions' GPU use hit both editions alike; every run under the shared GPU lock. Same viewpoints, window size, light.
    browser: desktop\pipeline\suite_bench_browser.js (Three.js stable path + Babylon 3.0 path, same session) at graphics Medium and High
    desktop: Godot --bench (presets low, medium, high)
  Results: desktop\exports\bench_browser_<world>_<gq>_r<k>.json, desktop\exports\bench_godot_<world>_r<k>\bench.json, then bench_report.mjs
  Usage: powershell -ExecutionPolicy Bypass -File desktop\pipeline\run_bench.ps1 [-Worlds ape_town,chiang_mai] [-Rounds 2] [-W 1600 -H 900]
#>
param([string]$Worlds = 'ape_town,chiang_mai', [int]$Rounds = 2, [int]$W = 1600, [int]$H = 900, [int]$Port = 8106, [int]$RxPort = 8198, [switch]$SkipBrowser, [switch]$SkipGodot, [string]$Gq = 'Medium,High')
$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Exp = Join-Path $Root 'desktop\exports'; New-Item -ItemType Directory -Force $Exp | Out-Null
$Godot = (Resolve-Path (Join-Path $Root '..\tools-godot\Godot_v4.7.2-stable_win64_console.exe')).Path
$proj = Join-Path $Root 'desktop\godot'
$rx = Start-Process powershell -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$Root\tools\babylon\receive.ps1`"", '-Port', $RxPort, '-Out', "`"$Exp`"") -PassThru -WindowStyle Hidden
try {
  Start-Sleep 2
  for ($r = 1; $r -le $Rounds; $r++) {
    foreach ($world in $Worlds.Split(',')) {
      if (-not $SkipBrowser) {
        foreach ($g in $Gq.Split(',')) {
          $tag = "${world}_$($g.ToLower())_r$r"
          $tmp = Join-Path $env:TEMP "apeverse_desktop_bench_$tag.js"
          ("window.__DESK_WORLD='$world';window.__DESK_GQ='$g';window.__DESK_RX=$RxPort;window.__DESK_TAG='_r$r';`n" + [IO.File]::ReadAllText("$Root\desktop\pipeline\suite_bench_browser.js")) | Set-Content -Encoding utf8 $tmp
          $out = Join-Path $env:TEMP "apeverse_desktop_bench_$tag"
          Write-Host "[bench] round $r browser $world $g"
          & powershell -NoProfile -ExecutionPolicy Bypass -File "$Root\tools\tests\gpu_queue.ps1" -Owner desktop -Run "-Suite `"$tmp`" -Gpu -W $W -H $H -Port $Port -StepTimeout 900 -Out `"$out`""
          Get-ChildItem $out -Filter *.png -ErrorAction SilentlyContinue | ForEach-Object { Copy-Item $_.FullName (Join-Path $Exp ("r${r}_" + $_.Name)) }
        }
      }
      if (-not $SkipGodot) {
        $gout = Join-Path $Exp "bench_godot_${world}_r$r"; New-Item -ItemType Directory -Force $gout | Out-Null
        Write-Host "[bench] round $r godot $world"
        & (Join-Path $Root 'desktop\tools\gpu_run.ps1') -Owner desktop -Exe $Godot -ArgLine "--path `"$proj`" --resolution ${W}x${H} -- --bench --world=$world --presets=low,medium,high --out=`"$gout`""
      }
    }
  }
} finally { Stop-Process -Id $rx.Id -Force -ErrorAction SilentlyContinue }
& node (Join-Path $Root 'desktop\pipeline\bench_report.mjs')
