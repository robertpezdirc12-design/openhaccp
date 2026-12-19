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
  $p = Start-Process $exe -ArgumentList @('--backup', ('"' + $destination + '"'), '--keep-open') -PassThru -Wait -NoNewWindow -RedirectStandardInput $inputFile -RedirectStandardOutput $backupOut -RedirectStandardError $backupErr
  return $p.ExitCode
}
function Run-Restore([string]$source, [string]$parent, [string]$option = '--restore') {
  $p = Start-Process $exe -ArgumentList @($option, ('"' + $source + '"'), ('"' + $parent + '"'), '--keep-open') -PassThru -Wait -NoNewWindow -RedirectStandardInput $inputFile -RedirectStandardOutput $backupOut -RedirectStandardError $backupErr
  return $p.ExitCode
}
function Run-RestoreWithLog([string]$source, [string]$parent, [string]$journal) {
  $p = Start-Process $exe -ArgumentList @('--restore-with-log', ('"' + $source + '"'), ('"' + $parent + '"'), ('"' + $journal + '"'), '--keep-open') -PassThru -Wait -NoNewWindow -RedirectStandardInput $inputFile -RedirectStandardOutput $backupOut -RedirectStandardError $backupErr
  return $p.ExitCode
}
function Run-Verify([string]$source) {
  $p = Start-Process $exe -ArgumentList @('--verify', ('"' + $source + '"'), '--keep-open') -PassThru -Wait -NoNewWindow -RedirectStandardInput $inputFile -RedirectStandardOutput $backupOut -RedirectStandardError $backupErr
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
  # A pending person erasure may be missing from the external journal; never label this backup successful.
  $pending = Join-Path $data 'files/.erasure-pending'
  New-Item -ItemType Directory -Force $pending | Out-Null
  Set-Content (Join-Path $pending 'unresolved.json') 'test pending erasure'
  if ((Run-Backup $backup) -eq 0 -or (Test-Path $backup)) { throw 'Backup must reject unresolved erasure markers' }
  Remove-Item (Join-Path $pending 'unresolved.json')
  # A present but malformed secrets file creates a ZIP that cannot pass restore validation.
  # Backup must report failure and remove that newly created ZIP, then keep source files intact.
  $secretBytes = [IO.File]::ReadAllBytes("$data/secrets.json")
  try {
    [IO.File]::WriteAllText("$data/secrets.json", '{"bad":true}')
    if ((Run-Backup $backup) -eq 0 -or (Test-Path $backup)) { throw 'A backup that fails post-write verification must be removed and reported as failed' }
    if ((Get-Content "$data/secrets.json" -Raw) -ne '{"bad":true}') { throw 'Failed backup changed the source secrets' }
  } finally { [IO.File]::WriteAllBytes("$data/secrets.json", $secretBytes) }
  # A malformed source journal must not be certified merely because its ZIP checksum matches.
  $journalPath = Join-Path $data 'files/erasure-log.jsonl'
  [IO.File]::WriteAllText($journalPath, '{"o":', [Text.UTF8Encoding]::new($false))
  if ((Run-Backup $backup) -eq 0 -or (Test-Path $backup)) { throw 'Backup must reject a malformed source erasure journal' }
  [IO.File]::WriteAllBytes($journalPath, [byte[]](0xff, 0x0a))
  if ((Run-Backup $backup) -eq 0 -or (Test-Path $backup)) { throw 'Backup must reject non-UTF8 erasure journal data' }
  [IO.File]::WriteAllText($journalPath, '{"o":"not-a-uuid","p":"not-a-uuid"}' + "`n", [Text.UTF8Encoding]::new($false))
  if ((Run-Backup $backup) -eq 0 -or (Test-Path $backup)) { throw 'Backup must reject invalid erasure journal identifiers' }
  # A journal in the snapshot, followed by a newer journal, must retain chronological order.
  $oldEvent = '{"o":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","purge":true}' + "`n"
  [IO.File]::WriteAllText("$data/files/erasure-log.jsonl", $oldEvent, [Text.UTF8Encoding]::new($false))
  if ((Run-Backup $backup) -ne 0) { throw ("Backup failed: " + (Get-Content $backupErr -Raw)) }
  if ((Get-Content $backupOut -Raw) -notmatch 'kontrolne vsote so preverjene') { throw 'Backup did not report its post-write verification' }
  $hash = (Get-FileHash -Algorithm SHA256 $backup).Hash
  if ((Run-Verify $backup) -ne 0 -or (Get-FileHash -Algorithm SHA256 $backup).Hash -ne $hash) { throw 'Valid backup verification failed or changed the archive' }
  Start-App
  if ((Run-Verify $backup) -ne 0) { throw 'Read-only verification should work while the app is running' }
  Stop-App
  if ((Run-Backup $backup) -eq 0 -or (Get-FileHash -Algorithm SHA256 $backup).Hash -ne $hash) { throw 'Backup must not overwrite an existing file' }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $archive = [System.IO.Compression.ZipFile]::OpenRead($backup)
  try {
    $entries = @($archive.Entries | ForEach-Object { $_.FullName })
    if ('__openhaccp_backup_manifest_v1.txt' -notin $entries -or 'secrets.json' -notin $entries -or 'postgres/PG_VERSION' -notin $entries -or ($entries | Where-Object { $_ -like 'versions/*' })) { throw 'Backup has missing data or contains replaceable program files' }
    $entryName = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('files/smoke-attachment.txt'))
    $reader = [IO.StreamReader]::new($archive.GetEntry('__openhaccp_backup_manifest_v1.txt').Open())
    try { $manifest = $reader.ReadToEnd() } finally { $reader.Dispose() }
    $line = ($manifest -split "`n" | Where-Object { $_.EndsWith("`t$entryName") })
    if (@($line).Count -ne 1) { throw 'Attachment missing from integrity manifest' }
    $fields = $line -split "`t"
    if ($fields[2] -ne (Get-FileHash -Algorithm SHA256 "$data/files/smoke-attachment.txt").Hash.ToLowerInvariant()) { throw 'Manifest checksum differs from Windows SHA256' }
  } finally { $archive.Dispose() }
  # A same-size modification with a valid ZIP entry must fail checksum verification.
  $damaged = Join-Path $env:RUNNER_TEMP 'openhaccp-damaged.zip'
  Copy-Item $backup $damaged
  $modified = [System.IO.Compression.ZipFile]::Open($damaged, [System.IO.Compression.ZipArchiveMode]::Update)
  try {
    $bytes = [IO.File]::ReadAllBytes("$data/files/smoke-attachment.txt")
    $bytes[0] = $bytes[0] -bxor 1
    $modified.GetEntry('files/smoke-attachment.txt').Delete()
    $stream = $modified.CreateEntry('files/smoke-attachment.txt').Open()
    try { $stream.Write($bytes, 0, $bytes.Length) } finally { $stream.Dispose() }
  } finally { $modified.Dispose() }
  if ((Run-Verify $damaged) -eq 0) { throw 'Verification must reject changed file content' }
  $damagedParent = Join-Path $env:RUNNER_TEMP 'openhaccp-damaged-restore'
  New-Item -ItemType Directory -Force $damagedParent | Out-Null
  if ((Run-Restore $damaged $damagedParent) -eq 0 -or @(Get-ChildItem $damagedParent -Force).Count -ne 0) { throw 'Changed content must fail without leaving a restore' }
  if ((Run-Restore $damaged $damagedParent '--restore-legacy') -eq 0 -or @(Get-ChildItem $damagedParent -Force).Count -ne 0) { throw 'Legacy mode must not bypass an existing manifest' }
  # A removed ordinary file must also be detected, even though the ZIP remains valid.
  $missing = Join-Path $env:RUNNER_TEMP 'openhaccp-missing.zip'
  Copy-Item $backup $missing
  $incomplete = [System.IO.Compression.ZipFile]::Open($missing, [System.IO.Compression.ZipArchiveMode]::Update)
  try { $incomplete.GetEntry('files/smoke-attachment.txt').Delete() } finally { $incomplete.Dispose() }
  if ((Run-Verify $missing) -eq 0) { throw 'Verification must reject a missing file' }
  $missingParent = Join-Path $env:RUNNER_TEMP 'openhaccp-missing-restore'
  New-Item -ItemType Directory -Force $missingParent | Out-Null
  if ((Run-Restore $missing $missingParent) -eq 0 -or @(Get-ChildItem $missingParent -Force).Count -ne 0) { throw 'Missing file must fail without leaving a restore' }
  # A corrupt manifest cannot be silently treated as a legacy copy.
  $invalidManifest = Join-Path $env:RUNNER_TEMP 'openhaccp-invalid-manifest.zip'
  Copy-Item $backup $invalidManifest
  $invalid = [System.IO.Compression.ZipFile]::Open($invalidManifest, [System.IO.Compression.ZipArchiveMode]::Update)
  try {
    $invalid.GetEntry('__openhaccp_backup_manifest_v1.txt').Delete()
    $writer = [IO.StreamWriter]::new($invalid.CreateEntry('__openhaccp_backup_manifest_v1.txt').Open())
    try { $writer.Write('invalid') } finally { $writer.Dispose() }
  } finally { $invalid.Dispose() }
  if ((Run-Verify $invalidManifest) -eq 0) { throw 'Verification accepted a malformed manifest' }
  if ((Run-Restore $invalidManifest $missingParent '--restore-legacy') -eq 0 -or @(Get-ChildItem $missingParent -Force).Count -ne 0) { throw 'Malformed manifest must not downgrade to legacy restore' }
  # Older backups lack a manifest: explicit opt-in is required and does not claim verification.
  $legacy = Join-Path $env:RUNNER_TEMP 'openhaccp-legacy.zip'
  Copy-Item $backup $legacy
  $old = [System.IO.Compression.ZipFile]::Open($legacy, [System.IO.Compression.ZipArchiveMode]::Update)
  try { $old.GetEntry('__openhaccp_backup_manifest_v1.txt').Delete() } finally { $old.Dispose() }
  if ((Run-Verify $legacy) -eq 0) { throw 'Verification must not certify a legacy backup without a manifest' }
  $legacyParent = Join-Path $env:RUNNER_TEMP 'openhaccp-legacy-restore'
  New-Item -ItemType Directory -Force $legacyParent | Out-Null
  if ((Run-Restore $legacy $legacyParent) -eq 0 -or @(Get-ChildItem $legacyParent -Force).Count -ne 0) { throw 'Legacy restore needs explicit opt-in' }
  if ((Run-Restore $legacy $legacyParent '--restore-legacy') -ne 0) { throw ("Explicit legacy restore failed: " + (Get-Content $backupErr -Raw)) }
  if ((Get-Content "$legacyParent/OpenHACCP/secrets.json" -Raw) -ne $secrets) { throw 'Legacy restore lost the keys' }
  # Add a newer journal from the same installation without changing either source.
  $newerLog = Join-Path $env:RUNNER_TEMP 'openhaccp-newer-erasure-log.jsonl'
  $newEvent = '{"o":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","purge":false}' + "`n" + '{"o":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","p":"cccccccc-cccc-cccc-cccc-cccccccccccc"}' + "`n"
  [IO.File]::WriteAllText($newerLog, $newEvent, [Text.UTF8Encoding]::new($false))
  $logParent = Join-Path $env:RUNNER_TEMP 'openhaccp-log-restore'
  New-Item -ItemType Directory -Force $logParent | Out-Null
  if ((Run-RestoreWithLog $backup $logParent $newerLog) -ne 0) { throw ("Restore with journal failed: " + (Get-Content $backupErr -Raw)) }
  if ([IO.File]::ReadAllText("$logParent/OpenHACCP/files/erasure-log.jsonl") -ne ($oldEvent + $newEvent)) { throw 'Journal order or contents changed' }
  if ([IO.File]::ReadAllText($newerLog) -ne $newEvent -or (Get-FileHash -Algorithm SHA256 $backup).Hash -ne $hash) { throw 'Restore modified its source archive or journal' }
  $badLog = Join-Path $env:RUNNER_TEMP 'openhaccp-bad-journal.jsonl'
  [IO.File]::WriteAllText($badLog, '{"o":', [Text.UTF8Encoding]::new($false))
  $badLogParent = Join-Path $env:RUNNER_TEMP 'openhaccp-bad-journal-restore'
  New-Item -ItemType Directory -Force $badLogParent | Out-Null
  if ((Run-RestoreWithLog $backup $badLogParent $badLog) -eq 0 -or @(Get-ChildItem $badLogParent -Force).Count -ne 0) { throw 'Truncated journal must abort and clean up the restore' }
  # Restore into a different, empty test directory; never overwrite the original installation.
  $restoreLocal = Join-Path $env:RUNNER_TEMP 'openhaccp-smoke-restored-user'
  $restoreData = Join-Path $restoreLocal 'OpenHACCP'
  New-Item -ItemType Directory -Force $restoreLocal | Out-Null
  if ((Run-Restore $backup $restoreLocal) -ne 0) { throw ("Restore failed: " + (Get-Content $backupErr -Raw)) }
  # Never replace an existing target, even when it was restored by this program.
  if ((Run-Restore $backup $restoreLocal) -eq 0) { throw 'Restore must not overwrite existing data' }
  if ((Get-Content "$restoreData/secrets.json" -Raw) -ne $secrets) { throw 'Second restore changed the keys' }
  # A ZIP with a traversal entry must be rejected without creating an installation or escaping the destination.
  $bad = Join-Path $env:RUNNER_TEMP 'openhaccp-malicious.zip'
  Copy-Item $backup $bad
  $evil = [System.IO.Compression.ZipFile]::Open($bad, [System.IO.Compression.ZipArchiveMode]::Update)
  try { [void]$evil.CreateEntry('../openhaccp-escape.txt') } finally { $evil.Dispose() }
  if ((Run-Verify $bad) -eq 0) { throw 'Verification must reject unsafe paths' }
  $badParent = Join-Path $env:RUNNER_TEMP 'openhaccp-bad-restore'
  New-Item -ItemType Directory -Force $badParent | Out-Null
  if ((Run-Restore $bad $badParent) -eq 0 -or (Test-Path "$badParent/OpenHACCP") -or (Test-Path "$env:RUNNER_TEMP/openhaccp-escape.txt")) { throw 'Unsafe archive was not rejected' }
  if (@(Get-ChildItem $badParent -Force).Count -ne 0) { throw 'Failed restore left temporary files' }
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
