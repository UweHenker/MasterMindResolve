# Installiert das .msi, spielt eine Runde in der installierten App, prueft den
# Speicher ueber einen Neustart und deinstalliert wieder.
# Nur ASCII, damit auch Windows PowerShell 5.1 die Datei richtig liest.
param([Parameter(Mandatory)][string]$Msi)
$ErrorActionPreference = 'Stop'
$Msi = (Resolve-Path $Msi).Path
$app = "$env:LOCALAPPDATA\Programs\Farbcode-Loeser\Farbcode-Loeser.exe"
$startMenu = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Farbcode-L*ser.lnk"
$tests = Join-Path $PSScriptRoot '..\macos'
$log = Join-Path ([IO.Path]::GetTempPath()) 'farbcode-loeser-msi.log'

function Invoke-Msi([string]$Action) {
  $process = Start-Process msiexec -ArgumentList $Action, "`"$Msi`"", '/qn', '/norestart', '/l*v', "`"$log`"" -Wait -PassThru
  if ($process.ExitCode -ne 0) {
    Get-Content $log -Tail 60
    throw "msiexec $Action endete mit $($process.ExitCode)"
  }
}

function Invoke-Page([string]$Script) {
  $output = Join-Path ([IO.Path]::GetTempPath()) 'farbcode-loeser-out.txt'
  $file = (Resolve-Path (Join-Path $tests $Script)).Path
  $process = Start-Process $app -ArgumentList '--smoke-test', "`"$file`"" -RedirectStandardOutput $output -Wait -PassThru
  $text = Get-Content $output -Raw -Encoding utf8
  Write-Host $text
  if ($process.ExitCode -ne 0) { throw "$Script endete mit $($process.ExitCode)" }
  return $text
}

Invoke-Msi '/i'
if (-not (Test-Path $app)) { Get-Content $log -Tail 60; throw "Nicht installiert: $app" }
if (-not (Test-Path $startMenu)) { throw 'Eintrag im Startmenue fehlt' }

Invoke-Page 'smoke-test.js' | Out-Null
Invoke-Page 'persistence-test.js' | Out-Null
if ((Invoke-Page 'persistence-test.js') -notmatch 'Speicher gefunden') { throw 'Speicher hat den Neustart nicht ueberstanden' }

# Erneut installieren wie bei einem Upgrade, danach entfernen.
Invoke-Msi '/i'
if (-not (Test-Path $app)) { throw 'App fehlt nach erneuter Installation' }
Invoke-Msi '/x'
if (Test-Path $app) { throw 'App ist nach der Deinstallation noch da' }
if (Test-Path $startMenu) { throw 'Eintrag im Startmenue ist noch da' }
Write-Host 'Paket in Ordnung'
