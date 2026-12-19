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
$backup = Join-Path $env:RUNNER_TEMP 'openhaccp-test-backup.zip'
$backupOut = Join-Path $env:RUNNER_TEMP 'openhaccp-backup-stdout.txt'
$backupErr = Join-Path $env:RUNNER_TEMP 'openhaccp-backup-stderr.txt'
$aclLog = Join-Path $env:RUNNER_TEMP 'openhaccp-backup-acl.txt'
function Run-Backup([string]$destination) {
  $p = Start-Process $exe -ArgumentList @('--backup', ('"' + $destination + '"')) -PassThru -Wait -NoNewWindow -RedirectStandardInput $inputFile -RedirectStandardOutput $backupOut -RedirectStandardError $backupErr
  return $p.ExitCode
}
function Start-App {
  $script:process = Start-Process $exe -PassThru -NoNewWindow -RedirectStandardInput $inputFile -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  for ($i = 0; $i -lt 180; $i++) {
    if ($script:process.HasExited) {
      $details = @()
      if (Test-Path $stdout) { $details += Get-Content $stdout -Tail 35 }
      if (Test-Path $stderr) { $details += Get-Content $stderr -Tail 35 }
      if (Test-Path "$data/postgres.log") { $details += Get-Content "$data/postgres.log" -Tail 40 }
      if (Test-Path $aclLog) { $details += Get-Content $aclLog -Tail 30 }
      throw "Launcher exited early ($($script:process.ExitCode)): $($details -join ' | ')"
    }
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
  New-Item -ItemType Directory -Force "$data/files" | Out-Null
  Set-Content "$data/files/smoke-attachment.txt" 'backup attachment'
  if ((Run-Backup $backup) -eq 0 -or (Test-Path $backup)) { throw 'Backup must fail while the application is running' }
  Stop-App
  Start-App
  $setup = Invoke-RestMethod 'http://127.0.0.1:3400/api/v1/setup'
  if ($setup.needsSetup -or $secrets -ne (Get-Content "$data/secrets.json" -Raw)) { throw 'Restart did not preserve the installation' }
  Stop-App
  if ((Run-Backup (Join-Path $data 'inside.zip')) -eq 0) { throw 'Backup destination within data must be rejected' }
  Set-Content (Join-Path $data 'postgres/postmaster.pid') 'test stale pid'
  if ((Run-Backup $backup) -eq 0 -or (Test-Path $backup)) { throw 'Backup must reject a database with a PID file' }
  Remove-Item (Join-Path $data 'postgres/postmaster.pid')
  if ((Run-Backup $backup) -ne 0) { throw ("Backup failed: " + (Get-Content $backupErr -Raw)) }
  $hash = (Get-FileHash -Algorithm SHA256 $backup).Hash
  if ((Run-Backup $backup) -eq 0 -or (Get-FileHash -Algorithm SHA256 $backup).Hash -ne $hash) { throw 'Backup must not overwrite an existing file' }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $archive = [System.IO.Compression.ZipFile]::OpenRead($backup)
  try {
    $entries = @($archive.Entries | ForEach-Object { $_.FullName })
    if ('secrets.json' -notin $entries -or 'postgres/PG_VERSION' -notin $entries -or ($entries | Where-Object { $_ -like 'versions/*' })) { throw 'Backup has missing data or contains replaceable program files' }
  } finally { $archive.Dispose() }
  # Restore into a different, empty test directory; never overwrite the original installation.
  $restoreLocal = Join-Path $env:RUNNER_TEMP 'openhaccp-smoke-restored-user'
  $restoreData = Join-Path $restoreLocal 'OpenHACCP'
  New-Item -ItemType Directory -Force $restoreData | Out-Null
  # ZIP does not preserve NTFS ACLs. Give only the current Windows user explicit
  # inheritable access before extraction, as a clean user-owned restore directory needs.
  $sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
  & icacls.exe $restoreData /grant "*${sid}:(OI)(CI)F" | Out-Host
  if ($LASTEXITCODE -ne 0) { throw 'Could not grant the test user access to the isolated restore directory' }
  [System.IO.Compression.ZipFile]::ExtractToDirectory($backup, $restoreData)
  if ((Get-Content "$restoreData/secrets.json" -Raw) -ne $secrets) { throw 'Backup did not preserve the keys' }
  if ((Get-Content "$restoreData/files/smoke-attachment.txt" -Raw).Trim() -ne 'backup attachment') { throw 'Backup did not preserve attachments' }
  @("Original attributes: $((Get-Item "$data/postgres/global/pg_control").Attributes)", (icacls "$data/postgres/global/pg_control"), "Restored attributes: $((Get-Item "$restoreData/postgres/global/pg_control").Attributes)", (icacls "$restoreData/postgres/global/pg_control")) | Set-Content $aclLog
  $env:LOCALAPPDATA = $restoreLocal
  $data = $restoreData
  Start-App
  if ((Invoke-RestMethod 'http://127.0.0.1:3400/api/v1/setup').needsSetup) { throw 'Restored copy lost the organisation' }
  Write-Host 'Windows EXE, PostgreSQL, backup safeguards and isolated restore succeeded.'
} finally {
  if (Test-Path $stdout) { Get-Content $stdout }
  if (Test-Path $stderr) { Get-Content $stderr }
  Stop-App
}
