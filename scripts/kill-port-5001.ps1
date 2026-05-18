# Port 5001'de LISTENEN tum PID'leri sonlandirir (Node sunucusu cakismasi icin).
$ErrorActionPreference = 'SilentlyContinue'
$pids = New-Object 'System.Collections.Generic.HashSet[int]'

try {
  Get-NetTCPConnection -LocalPort 5001 -State Listen -ErrorAction Stop | ForEach-Object {
    [void]$pids.Add([int]$_.OwningProcess)
  }
} catch {
  # netstat yedegi
}

if ($pids.Count -eq 0) {
  netstat -ano | ForEach-Object {
    $line = $_
    if ($line -notmatch 'LISTENING') { return }
    if ($line -notmatch ':5001') { return }
    $parts = ($line -replace '^\s+', '') -split '\s+'
    $last = $parts[$parts.Length - 1]
    if ($last -match '^\d+$') {
      [void]$pids.Add([int]$last)
    }
  }
}

if ($pids.Count -eq 0) {
  Write-Host 'Port 5001: LISTENING surec bulunamadi (zaten bos olabilir).'
  exit 0
}

foreach ($id in $pids) {
  Write-Host "Stop-Process -Id $id"
  Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
}
Write-Host 'Tamam.'
exit 0
