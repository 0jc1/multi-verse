<#
  APEVERSE DESKTOP - run any GPU-heavy command (the Godot game, benchmarks, screenshots) under the shared Apeverse GPU lock
  %TEMP%\apeverse_gpu.lock, the same atomic CreateNew protocol as tools\tests\gpu_queue.ps1, so desktop runs never overlap
  another agent's GPU tests. Usage:
    powershell -ExecutionPolicy Bypass -File desktop\tools\gpu_run.ps1 -Owner desktop -Exe <path> -ArgLine "<arguments>" [-MaxWaitMin 90]
#>
param([string]$Owner = 'desktop', [string]$Exe, [string]$ArgLine = '', [int]$MaxWaitMin = 90, [string]$WorkDir = '')
$lock = Join-Path $env:TEMP 'apeverse_gpu.lock'
function Get-Holder { if (-not (Test-Path $lock)) { return $null } try { $l = Get-Content $lock -Raw -ErrorAction Stop | ConvertFrom-Json } catch { return 'unreadable' } if ($l.pid -eq $PID) { return $null } if (Get-Process -Id $l.pid -ErrorAction SilentlyContinue) { return "$($l.owner) (pid $($l.pid)) since $($l.started)" } Remove-Item $lock -Force -ErrorAction SilentlyContinue; return $null }
function Try-Take { try { $fs = [IO.File]::Open($lock, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::Read); $b = [Text.Encoding]::UTF8.GetBytes((@{ owner = $Owner; pid = $PID; started = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') } | ConvertTo-Json -Compress)); $fs.Write($b, 0, $b.Length); $fs.Close(); return $true } catch { return $false } }
function Other-Browsers { @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -match 'apeverse_prof_' -and $_.CommandLine -match '--headless' }).Count }
$t0 = Get-Date; $said = $false; $took = $false
while ($true) {
  $late = ((Get-Date) - $t0).TotalMinutes -gt $MaxWaitMin
  if (-not $took) { $h = Get-Holder; if (-not $h) { $took = Try-Take } }
  if ($took) { $n = Other-Browsers; if ($n -eq 0) { break } $why = "$n other Apeverse test browser(s) running" } else { $why = "lock held by $h" }
  if ($late) { Write-Host "[gpu_run] waited $MaxWaitMin min ($why); running anyway"; if (-not $took) { $took = Try-Take } break }
  if (-not $said) { Write-Host "[gpu_run] GPU busy: $why. Waiting..."; $said = $true }
  Start-Sleep -Seconds 10 }
Write-Host "[gpu_run] GPU free after $([int]((Get-Date) - $t0).TotalSeconds) s; lock $(if ($took) {'taken'} else {'NOT taken'}) by $Owner"
try {
  $psi = @{ FilePath = $Exe; ArgumentList = $ArgLine; Wait = $true; PassThru = $true; NoNewWindow = $true }
  if ($WorkDir) { $psi.WorkingDirectory = $WorkDir }
  $p = Start-Process @psi
  Write-Host "[gpu_run] exit code $($p.ExitCode)"
} finally { try { $l = Get-Content $lock -Raw | ConvertFrom-Json; if ($l.pid -eq $PID) { Remove-Item $lock -Force } } catch { }; Write-Host "[gpu_run] lock released" }
