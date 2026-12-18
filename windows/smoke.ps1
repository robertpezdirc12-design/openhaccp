$ErrorActionPreference = 'Stop'
# Isolate the test from any existing data on the runner.
$env:LOCALAPPDATA = Join-Path $env:RUNNER_TEMP 'openhaccp-smoke-user'
New-Item -ItemType Directory -Force $env:LOCALAPPDATA | Out-Null
$inputFile = Join-Path $env:RUNNER_TEMP 'openhaccp-input.txt'
$stdout = Join-Path $env:RUNNER_TEMP 'openhaccp-stdout.txt'
$stderr = Join-Path $env:RUNNER_TEMP 'openhaccp-stderr.txt'
Set-Content $inputFile ''
$exe = (Resolve-Path ./OpenHACCP.exe).Path
$process = $null
try {
  $process = Start-Process $exe -PassThru -NoNewWindow -RedirectStandardInput $inputFile -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $ready = $false
  for ($i = 0; $i -lt 180; $i++) {
    if ($process.HasExited) { throw "Launcher exited early ($($process.ExitCode))" }
    try {
      $result = Invoke-WebRequest 'http://127.0.0.1:3400/api/v1/health' -TimeoutSec 2 -UseBasicParsing
      if ($result.StatusCode -eq 200) { $ready = $true; break }
    } catch { }
    Start-Sleep -Seconds 1
  }
  if (!$ready) { throw 'Application did not become healthy' }
  $data = Join-Path $env:LOCALAPPDATA 'OpenHACCP'
  if (!(Test-Path "$data/postgres/PG_VERSION") -or !(Test-Path "$data/secrets.json")) { throw 'Local database or secrets missing' }
  $setup = Invoke-RestMethod 'http://127.0.0.1:3400/api/v1/setup'
  if (!$setup.needsSetup) { throw 'A new installation must offer initial setup' }
  Write-Host 'Windows EXE, PostgreSQL initialization, migrations and health check succeeded.'
} finally {
  if (Test-Path $stdout) { Get-Content $stdout }
  if (Test-Path $stderr) { Get-Content $stderr }
  if ($process -and !$process.HasExited) { & taskkill /PID $process.Id /T /F | Out-Null }
  # PostgreSQL can outlive a forcibly terminated application; stop only this isolated cluster.
  $data = Join-Path $env:LOCALAPPDATA 'OpenHACCP'
  $pgctl = Get-ChildItem "$data/versions" -Filter pg_ctl.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($pgctl -and (Test-Path "$data/postgres/PG_VERSION")) { & $pgctl.FullName -D "$data/postgres" -m fast -w stop 2>&1 | Out-Host }
}
