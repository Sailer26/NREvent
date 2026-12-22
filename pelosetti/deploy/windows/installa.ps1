# Installazione di Pelosetti su Windows Server, accanto a OfficinaPro, CantiereCasa e Red Buck.
# Vedi pelosetti/docs/SERVER.md. Si puo' rilanciare: aggiorna il programma e salta quello che c'e' gia'.
# Uso, in PowerShell come amministratore:
#   powershell -ExecutionPolicy Bypass -File C:\installa-pelosetti.ps1
# Solo caratteri ASCII: PowerShell 5.1 legge male UTF-8 senza BOM.
#Requires -RunAsAdministrator
param(
  [int]$Porta = 5400,
  [int]$PgPorta = 5432,
  [string]$PgBin = '',
  [string]$Ramo = 'claude/confident-knuth-6zy5on'
)

$ErrorActionPreference = 'Stop'
$Radice = 'C:\Pelosetti'
$CartellaRepo = "$Radice\repo"
$CartellaApp = "$CartellaRepo\pelosetti"
$CartellaLog = "$Radice\logs"
$CartellaBackup = 'C:\Pelosetti-backup'
$FileEnv = "$Radice\.env"
$Repo = 'https://github.com/Sailer26/NREvent.git'
$Servizio = 'Pelosetti'
$Database = 'pelosetti'
$Nssm = 'C:\OfficinaPro\tools\nssm.exe'
$Caddy = 'C:\OfficinaPro\tools\caddy.exe'
$Caddyfile = 'C:\OfficinaPro\Caddyfile'
$Utf8 = New-Object Text.UTF8Encoding $false

function Passo($testo) { Write-Host "`n=== $testo ===" -ForegroundColor Cyan }

# git, npm e nssm scrivono anche su stderr: conta solo il codice di uscita.
function Esegui($comando, [string[]]$argomenti) {
  $prima = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try { & $comando @argomenti | Out-Host } finally { $ErrorActionPreference = $prima }
  if ($LASTEXITCODE -ne 0) { throw "Comando fallito ($LASTEXITCODE): $comando $($argomenti[0])" }
}
function Casuale($byte) {
  $b = New-Object byte[] $byte
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  ($b | ForEach-Object { $_.ToString('x2') }) -join ''
}
function CodiceCitta {
  # Senza lettere e cifre che si confondono a voce o a mano. 32 simboli: nessuno e' favorito.
  $simboli = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  $b = New-Object byte[] 8
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  $c = ($b | ForEach-Object { $simboli[$_ % 32] }) -join ''
  $c.Substring(0, 4) + '-' + $c.Substring(4)
}
function SoloAmministratori($percorso, $eredita) {
  $permesso = if ($eredita) { '(OI)(CI)F' } else { 'F' }
  icacls $percorso /inheritance:r /grant:r "*S-1-5-32-544:$permesso" "*S-1-5-18:$permesso" | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "icacls fallito su $percorso" }
}
function Valore($nome) {
  $riga = Get-Content $FileEnv | Where-Object { $_ -like "$nome=*" } | Select-Object -First 1
  if ($riga) { ($riga -split '=', 2)[1].Trim() } else { '' }
}
function Risponde($url) {
  try { (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 10).StatusCode -eq 200 }
  catch { $false }
}
function Aspetta($url, $secondi) {
  $fine = (Get-Date).AddSeconds($secondi)
  while ((Get-Date) -lt $fine) {
    if (Risponde $url) { return $true }
    Start-Sleep 3
  }
  $false
}
function Costruisci {
  Set-Location $CartellaApp
  Esegui 'npm.cmd' @('ci', '--no-audit', '--no-fund')
  Esegui 'npm.cmd' @('run', 'build')
  Esegui 'npm.cmd' @('run', 'build:server')
}

# --- Controlli: non si tocca niente finche' questi non passano ---
Passo 'Controlli'
foreach ($p in $Nssm, $Caddy, $Caddyfile) {
  if (-not (Test-Path $p)) { throw "Manca ${p}: questo script e' fatto per la VPS di OfficinaPro." }
}
foreach ($c in 'git', 'node', 'npm.cmd') {
  if (-not (Get-Command $c -ErrorAction SilentlyContinue)) { throw "Manca il comando $c." }
}
$Node = (Get-Command node).Source
$versione = [int]((& $Node -v) -replace '^v(\d+).*', '$1')
if ($versione -lt 22) { throw "Serve Node 22 o piu' recente (qui c'e' la $versione)." }
if (-not $PgBin) {
  $PgBin = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin' -Directory -ErrorAction SilentlyContinue |
    Sort-Object { [int]($_.Parent.Name -replace '\D.*', '') } -Descending | Select-Object -First 1 -ExpandProperty FullName
}
$Psql = "$PgBin\psql.exe"
if (-not $PgBin -or -not (Test-Path $Psql)) { throw 'psql non trovato: rilancia con -PgBin "C:\Program Files\PostgreSQL\16\bin"' }
$occupata = Get-NetTCPConnection -LocalPort $Porta -State Listen -ErrorAction SilentlyContinue
if ($occupata -and -not (Get-Service $Servizio -ErrorAction SilentlyContinue)) {
  throw "La porta $Porta e' gia' usata da un altro programma: rilancia con -Porta 5401."
}
$primaVolta = -not (Test-Path $FileEnv)
if ($primaVolta) {
  do { $dominio = (Read-Host 'Dominio del gioco (es. pelosetti.miosito.ch)').Trim().ToLower() } until ($dominio -match '^([a-z0-9-]+\.)+[a-z]{2,}$')
} else {
  $dominio = (Valore 'ORIGINE') -replace '^https://', ''
  $Porta = [int](Valore 'PORT')
}
$ipDns = Resolve-DnsName $dominio -Type A -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress } | Select-Object -First 1
if (-not $ipDns) { Write-Warning "$dominio non ha ancora un record DNS A: il gioco funzionera' in HTTPS solo quando il DNS sara' pronto." }
else { Write-Host "$dominio -> $($ipDns.IPAddress)" }

# --- Programma ---
Passo 'Scarico e costruisco il programma'
New-Item -ItemType Directory -Force $Radice, $CartellaLog, $CartellaBackup | Out-Null
$vecchia = $null
if (Test-Path "$CartellaRepo\.git") {
  Set-Location $CartellaRepo
  $vecchia = (& git rev-parse HEAD).Trim()
  Esegui 'git' @('fetch', '--quiet', 'origin', $Ramo)
  Esegui 'git' @('checkout', '--quiet', '--detach', 'FETCH_HEAD')
} else {
  Esegui 'git' @('clone', '--quiet', '--branch', $Ramo, $Repo, $CartellaRepo)
}
try { Costruisci }
catch {
  if ($vecchia) {
    Write-Warning "La versione nuova non si costruisce: torno a quella di prima ($($vecchia.Substring(0, 7)))."
    Set-Location $CartellaRepo
    Esegui 'git' @('checkout', '--quiet', '--detach', $vecchia)
    Costruisci
  }
  throw
}

# --- Database: suo, con un utente suo, nel PostgreSQL che c'e' gia' ---
Passo 'Database e impostazioni'
if ($primaVolta) {
  $sicura = Read-Host "Password dell'utente PostgreSQL 'postgres' (serve solo adesso, non viene salvata)" -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sicura)
  try {
    $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
    $c = @('-h', '127.0.0.1', '-p', "$PgPorta", '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1')
    $esiste = & $Psql @c -tAc "SELECT 1 FROM pg_database WHERE datname = '$Database'"
    if ($LASTEXITCODE -ne 0) { throw 'Collegamento a PostgreSQL non riuscito: password o porta sbagliata (-PgPorta).' }
    $password = Casuale 24
    $ruolo = & $Psql @c -tAc "SELECT 1 FROM pg_roles WHERE rolname = '$Database'"
    $verbo = if ($ruolo -match '1') { 'ALTER' } else { 'CREATE' }
    Esegui $Psql ($c + @('-q', '-c', "$verbo ROLE $Database LOGIN PASSWORD '$password'"))
    if ($esiste -match '1') { Write-Host "Il database $Database c'era gia': lo tengo com'e'." }
    else { Esegui $Psql ($c + @('-q', '-c', "CREATE DATABASE $Database OWNER $Database")) }
    # Gli altri utenti di PostgreSQL non devono entrarci.
    Esegui $Psql ($c + @('-q', '-c', "REVOKE CONNECT ON DATABASE $Database FROM PUBLIC"))
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  }
  $testo = @"
# Pelosetti: impostazioni (solo amministratori). Dopo una modifica: Restart-Service $Servizio
PORT=$Porta
HOST=127.0.0.1
DATABASE_URL=postgres://${Database}:$password@127.0.0.1:$PgPorta/$Database
# Chi ha questo codice entra nella citta' online. Cambiarlo non butta fuori chi e' gia' entrato.
CODICE_CITTA=$(CodiceCitta)
ORIGINE=https://$dominio
# Davanti c'e' Caddy: serve per vedere l'indirizzo vero di chi si collega.
PROXY_FIDATI=1
"@
  [IO.File]::WriteAllText($FileEnv, $testo.Replace("`r`n", "`n"), $Utf8)
  SoloAmministratori $FileEnv $false
} else {
  Write-Host "Impostazioni gia' presenti in ${FileEnv}: non le tocco."
  Passo 'Backup prima dell''aggiornamento'
  & "$CartellaApp\deploy\windows\backup.ps1" -FileEnv $FileEnv -Cartella $CartellaBackup -PgBin $PgBin
}
SoloAmministratori $CartellaBackup $true

# --- Servizio ---
Passo "Servizio $Servizio"
if (-not (Get-Service $Servizio -ErrorAction SilentlyContinue)) {
  Esegui $Nssm @('install', $Servizio, $Node, "--env-file=$FileEnv dist-server\index.js")
  Esegui $Nssm @('set', $Servizio, 'DisplayName', 'Pelosetti')
  Esegui $Nssm @('set', $Servizio, 'AppDirectory', $CartellaApp)
  Esegui $Nssm @('set', $Servizio, 'AppStdout', "$CartellaLog\app.log")
  Esegui $Nssm @('set', $Servizio, 'AppStderr', "$CartellaLog\app.log")
  Esegui $Nssm @('set', $Servizio, 'AppRotateFiles', '1')
  Esegui $Nssm @('set', $Servizio, 'AppRotateBytes', '10485760')
  Esegui $Nssm @('set', $Servizio, 'Start', 'SERVICE_AUTO_START')
}
Restart-Service $Servizio -Force
if (-not (Aspetta "http://127.0.0.1:$Porta/api/health" 60)) {
  Get-Content "$CartellaLog\app.log" -Tail 20 -ErrorAction SilentlyContinue
  throw "Il servizio $Servizio non risponde: vedi le righe qui sopra. Gli altri siti non sono stati toccati."
}
Write-Host "Servizio $Servizio attivo su 127.0.0.1:$Porta" -ForegroundColor Green

# --- Caddy: in comune con gli altri siti ---
Passo 'HTTPS con Caddy'
$altri = @(Select-String -Path $Caddyfile -Pattern '^\s*([a-z0-9.-]+\.[a-z]{2,})\s*(,|\{)' |
  ForEach-Object { $_.Matches[0].Groups[1].Value } | Where-Object { $_ -ne $dominio } | Select-Object -Unique)
if (-not (Select-String -Path $Caddyfile -Pattern "^\s*$([regex]::Escape($dominio))\s*\{" -Quiet)) {
  $copia = "$Caddyfile.prima-di-pelosetti-$(Get-Date -Format yyyyMMdd-HHmmss)"
  Copy-Item $Caddyfile $copia
  $blocco = (Get-Content "$CartellaApp\deploy\windows\Caddyfile.esempio" -Raw).Replace('DOMINIO_QUI', $dominio).Replace('PORTA_QUI', "$Porta")
  Add-Content -Path $Caddyfile -Value $blocco -Encoding ascii
  $ErrorActionPreference = 'Continue'
  & $Caddy validate --config $Caddyfile --adapter caddyfile 2>&1 | Out-Null
  $valido = $LASTEXITCODE -eq 0
  $ErrorActionPreference = 'Stop'
  if (-not $valido) {
    Copy-Item $copia $Caddyfile -Force
    throw 'Configurazione di Caddy non valida: ho rimesso quella di prima, gli altri siti non sono stati toccati.'
  }
  Restart-Service Caddy
  Write-Host "Aggiunto $dominio a Caddy. Copia della configurazione di prima: $copia"
} else {
  Write-Host "$dominio e' gia' nel Caddyfile: non lo tocco."
}
if (-not (Aspetta "https://$dominio/api/health" 120)) { Write-Warning 'HTTPS non ancora pronto: controlla il DNS e C:\OfficinaPro\logs\caddy.log.' }
foreach ($d in $altri) {
  if (Risponde "https://$d/") { Write-Host "Ok: https://$d risponde" }
  else { Write-Warning "https://$d NON risponde: guarda C:\OfficinaPro\logs\caddy.log. La copia della configurazione e' in C:\OfficinaPro." }
}

# --- Backup notturno ---
Passo 'Backup notturno'
$sistema = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$azione = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$CartellaApp\deploy\windows\backup.ps1`" -PgBin `"$PgBin`""
Register-ScheduledTask -TaskName 'Pelosetti backup' -Action $azione -Trigger (New-ScheduledTaskTrigger -Daily -At 3:25) -Principal $sistema -Force | Out-Null
Start-ScheduledTask 'Pelosetti backup'
Start-Sleep 5
$fine = (Get-Date).AddMinutes(2)
while ((Get-ScheduledTask 'Pelosetti backup').State -eq 'Running' -and (Get-Date) -lt $fine) { Start-Sleep 2 }
$esito = (Get-ScheduledTaskInfo 'Pelosetti backup').LastTaskResult

Passo 'Riepilogo'
Get-Service $Servizio, Caddy | Format-Table Name, Status
if ($esito -eq 0) { Write-Host "Backup ok in $CartellaBackup" -ForegroundColor Green }
else { Write-Warning "Backup NON riuscito (esito $esito): prova a lanciare a mano deploy\windows\backup.ps1" }
Write-Host "Gioco:              https://$dominio"
Write-Host "CODICE DELLA CITTA': $(Valore 'CODICE_CITTA')" -ForegroundColor Yellow
Write-Host "(da dare a chi vuoi far entrare; e' anche in $FileEnv)"
