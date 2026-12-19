$ErrorActionPreference = 'Stop'
$env:LOCALAPPDATA = Join-Path $env:RUNNER_TEMP 'openhaccp-smoke-user'
$env:OPENHACCP_NO_BROWSER = '1'
New-Item -ItemType Directory -Force $env:LOCALAPPDATA | Out-Null
$inputFile = Join-Path $env:RUNNER_TEMP 'openhaccp-input.txt'
$stdout = Join-Path $env:RUNNER_TEMP 'openhaccp-stdout.txt'
$stderr = Join-Path $env:RUNNER_TEMP 'openhaccp-stderr.txt'
Set-Content $inputFile ''
$exe = (Resolve-Path ./OpenHACCP.exe).Path
$data = Join-Path $env:LOCALAPPDATA 'OpenHACCP'
$process = $null
function Start-App {
  $script:process = Start-Process $exe -PassThru -NoNewWindow -RedirectStandardInput $inputFile -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  for ($i = 0; $i -lt 180; $i++) {
    if ($script:process.HasExited) { throw "Launcher exited early ($($script:process.ExitCode))" }
    try {
      $result = Invoke-WebRequest 'http://127.0.0.1:3400/api/v1/health' -TimeoutSec 2 -UseBasicParsing
      if ($result.StatusCode -eq 200 -and (Test-Path "$data/postgres/PG_VERSION") -and (Test-Path "$data/secrets.json")) { return }
    } catch { }
    Start-Sleep -Seconds 1
  }
  throw 'Application did not become healthy'
}
function Stop-App {
  if ($script:process -and !$script:process.HasExited) { & taskkill /PID $script:process.Id /T /F | Out-Null }
  $pgctl = Get-ChildItem "$data/versions" -Filter pg_ctl.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($pgctl -and (Test-Path "$data/postgres/PG_VERSION")) {
    # A forced process stop may leave PostgreSQL running; only stop this test cluster.
    & $pgctl.FullName -D "$data/postgres" -m fast -w stop 2>&1 | Out-Host
  }
  $script:process = $null
}
try {
  Start-App
  $setup = Invoke-RestMethod 'http://127.0.0.1:3400/api/v1/setup'
  if (!$setup.needsSetup) { throw 'A new installation must offer initial setup' }
  $body = @{ organizationName='Testni obrat'; name='Skrbnik'; email='test@example.org'; password='correct-horse-battery-staple' } | ConvertTo-Json
  Invoke-RestMethod 'http://127.0.0.1:3400/api/v1/setup' -Method Post -ContentType 'application/json' -Body $body | Out-Null
  $secrets = Get-Content "$data/secrets.json" -Raw
  Stop-App
  Start-App
  $setup = Invoke-RestMethod 'http://127.0.0.1:3400/api/v1/setup'
  if ($setup.needsSetup -or $secrets -ne (Get-Content "$data/secrets.json" -Raw)) { throw 'Restart did not preserve the installation' }
  Write-Host 'Windows EXE, PostgreSQL, migrations and persistent restart succeeded.'
} finally {
  if (Test-Path $stdout) { Get-Content $stdout }
  if (Test-Path $stderr) { Get-Content $stderr }
  Stop-App
}
