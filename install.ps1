<#
.SYNOPSIS
  Installa e aggiorna NR Event Solutions sul server Windows, come officinaPro: PostgreSQL come servizio,
  Node, app avviata come servizio di Windows con NSSM. Niente Docker.

.DESCRIPTION
  Da PowerShell COME AMMINISTRATORE, nella cartella del repository (es. C:\nrevent):
    .\install.cmd              prima installazione (si può rilanciare: salta quello che è già fatto)
    .\install.cmd update       backup, ultime modifiche del branch, build, migrazioni, riavvio
    .\install.cmd admin        crea un altro utente del pannello
    .\install.cmd backup       backup del database adesso

  Non tocca officinaPro: database e utente PostgreSQL propri (nrevent), servizio proprio (NREvent),
  porta propria (3000 o la prima libera dopo), log e backup in C:\nrevent-data.
#>
param(
  [ValidateSet('install', 'update', 'admin', 'backup')][string]$Command = 'install',
  [string]$DataDir = 'C:\nrevent-data',
  [string]$Service = 'NREvent',
  [int]$Port = 3000,
  [int]$PgPort = 5432,
  [string]$SuperUser = 'postgres',
  [string]$PgBin = '',
  [string]$Nssm = '',
  [int]$KeepBackups = 30,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'
$Npm = 'npm.cmd'
$Npx = 'npx.cmd'
$Root = $PSScriptRoot
$EnvFile = Join-Path $Root '.env'
$Standalone = Join-Path $Root '.next\standalone'
$LogDir = Join-Path $DataDir 'logs'
$BackupDir = Join-Path $DataDir 'backup'
$UploadDir = Join-Path $DataDir 'uploads' # foto degli articoli (fuori dalla cartella dell'app)
$Utf8 = New-Object System.Text.UTF8Encoding($false) # .env senza BOM
Set-Location -LiteralPath $Root

function Say([string]$Text) { Write-Host "`n==> $Text" -ForegroundColor Cyan }
function Ok([string]$Text) { Write-Host "    $Text" -ForegroundColor Green }
function Fail([string]$Text) { Write-Host "`nERRORE: $Text" -ForegroundColor Red; exit 1 }
function Run([string]$What, [scriptblock]$Block) {
  & $Block | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "$What non riuscito (codice $LASTEXITCODE)" }
}
function Ask([string]$Question, [string]$Default = '') {
  $prompt = if ($Default) { "    $Question [$Default]" } else { "    $Question" }
  $a = Read-Host $prompt
  if ([string]::IsNullOrWhiteSpace($a)) { return $Default } else { return $a.Trim() }
}
function YesNo([string]$Question) { (Read-Host "    $Question [s/N]") -match '^[sSyY]' }
function RandomHex([int]$Bytes) {
  $b = New-Object byte[] $Bytes
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  return (($b | ForEach-Object { $_.ToString('x2') }) -join '')
}
function PortBusy([int]$P) {
  $l = New-Object System.Net.Sockets.TcpListener ([System.Net.IPAddress]::Loopback), $P
  try { $l.Start(); $l.Stop(); return $false } catch { return $true }
}
function EnvValue([string]$Name) {
  if (-not (Test-Path $EnvFile)) { return $null }
  $line = Get-Content $EnvFile | Where-Object { $_ -match "^\s*$Name\s*=" } | Select-Object -Last 1
  if (-not $line) { return $null }
  return ($line -replace "^\s*$Name\s*=\s*", '').Trim().Trim('"').Trim("'")
}
# Per psql e pg_dump: senza "?schema=public", che serve solo a Prisma e libpq rifiuta.
function PgUrl { return ((EnvValue 'DATABASE_URL') -replace '\?.*$', '') }
function Plain([Security.SecureString]$Secure) {
  [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure))
}
# nssm può scrivere su stderr (e in UTF-16): non deve fermare lo script.
function NssmRun([string[]]$Arguments) {
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try { & $script:Nssm @Arguments *> $null } finally { $ErrorActionPreference = $previous }
}
# Ferma il servizio senza restare appesi: al massimo 30 secondi, poi chiude il processo che tiene la porta.
function Stop-App {
  if (-not (ServiceStatus) -or (ServiceStatus) -eq 'Stopped') { return }
  Stop-Service -Name $Service -NoWait -Force -ErrorAction SilentlyContinue
  for ($i = 0; $i -lt 30 -and (ServiceStatus) -ne 'Stopped'; $i++) { Start-Sleep -Seconds 1 }
  if ((ServiceStatus) -ne 'Stopped') {
    Write-Host '    il servizio non si ferma: chiudo il processo' -ForegroundColor Yellow
    Get-NetTCPConnection -LocalPort (AppPort) -State Listen -ErrorAction SilentlyContinue |
      ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
    Get-CimInstance Win32_Service -Filter "Name='$Service'" | Where-Object { $_.ProcessId } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    for ($i = 0; $i -lt 10 -and (ServiceStatus) -ne 'Stopped'; $i++) { Start-Sleep -Seconds 1 }
  }
}
function ServiceStatus { $s = Get-Service -Name $Service -ErrorAction SilentlyContinue; if ($s) { [string]$s.Status } else { '' } }
function AppPort { $p = EnvValue 'PORT'; if ($p) { [int]$p } else { $Port } }
function Healthy {
  $url = "http://127.0.0.1:$(AppPort)/"
  for ($i = 0; $i -lt 45; $i++) {
    Start-Sleep -Seconds 2
    try { if ((Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200) { return $true } } catch { }
  }
  return $false
}
# Conta le righe di una tabella. Niente virgolette doppie nella query: PowerShell 5 le toglie dagli argomenti.
function CountRows([string]$Table) {
  $q = "SELECT (xpath('/row/c/text()', query_to_xml(format('SELECT count(*) AS c FROM %I', '$Table'), false, true, '')))[1]::text"
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try { $n = & (Join-Path $script:PgBin 'psql.exe') -d (PgUrl) -tAc $q 2>$null } finally { $ErrorActionPreference = $previous }
  if ("$n".Trim() -match '^\d+$') { return [int]"$n".Trim() } else { return 0 }
}

function Find-PgBin {
  if ($script:PgBin) { return }
  $found = Get-Command psql -ErrorAction SilentlyContinue
  if ($found) { $script:PgBin = Split-Path $found.Source; return }
  $script:PgBin = Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin' -Directory -ErrorAction SilentlyContinue |
    Sort-Object { [int]($_.Parent.Name -replace '\D', '') } | Select-Object -Last 1 -ExpandProperty FullName
}

function Check-Tools([switch]$Light) {
  Say 'Controlli'
  $principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Fail 'apri PowerShell come amministratore (serve per il servizio di Windows)'
  }
  if (-not (Test-Path 'package.json') -or -not (Select-String -Path 'package.json' -Pattern '"name": "nr-event"' -Quiet)) {
    Fail "in $Root non c'e' NR Event (package.json). Sei sul branch giusto?"
  }
  Find-PgBin
  if (-not $script:PgBin -or -not (Test-Path (Join-Path $script:PgBin 'pg_dump.exe'))) {
    Fail 'PostgreSQL non trovato (cartella bin con psql e pg_dump): indicala con -PgBin'
  }
  if ($Light) { return }

  if ($Root -match '\s') { Fail "la cartella '$Root' contiene spazi: usane una senza, es. C:\nrevent" }
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail 'Node.js non trovato (serve Node 24 LTS, lo stesso di officinaPro)' }
  $major = [int]((& node -v).TrimStart('v').Split('.')[0])
  if ($major -lt 20) { Fail "Node $(& node -v) troppo vecchio: serve Node 24 LTS (minimo 20.9)" }
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Fail 'git non trovato' }
  if (-not $script:Nssm) {
    $found = Get-Command nssm -ErrorAction SilentlyContinue
    $script:Nssm = if ($found) { $found.Source } elseif (Test-Path 'C:\OfficinaPro\tools\nssm.exe') { 'C:\OfficinaPro\tools\nssm.exe' } else { '' }
  }
  if (-not $script:Nssm -or -not (Test-Path $script:Nssm)) { Fail 'nssm non trovato: indicalo con -Nssm (es. C:\OfficinaPro\tools\nssm.exe)' }
  Ok "Cartella: $Root (branch $((git branch --show-current).Trim()))"
  Ok "Node $(& node -v) - PostgreSQL in $script:PgBin - NSSM $script:Nssm"
}

function Setup-Database {
  Say 'Database e configurazione (.env)'
  if (Test-Path $EnvFile) { Ok ".env esiste gia': lo lascio com'e'"; return }
  $psql = Join-Path $script:PgBin 'psql.exe'
  Write-Host "    Creo il database 'nrevent' con un utente proprio sul PostgreSQL gia' installato."
  $super = Plain (Read-Host "    Password dell'utente PostgreSQL '$SuperUser'" -AsSecureString)
  $env:PGPASSWORD = $super
  try {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    $exists = & $psql -h localhost -p $PgPort -U $SuperUser -d postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='nrevent'" 2>&1
    $code = $LASTEXITCODE
    $ErrorActionPreference = $previous
    if ($code -ne 0) { Fail "accesso a PostgreSQL non riuscito (password o porta $PgPort sbagliata?): $exists" }
    if ("$exists".Trim() -eq '1') {
      Fail "l'utente PostgreSQL 'nrevent' esiste gia' ma manca .env: rimetti il vecchio .env, oppure elimina utente e database 'nrevent' se sono di prova"
    }
    $dbPass = RandomHex 24
    Run 'creazione utente' { & $psql -h localhost -p $PgPort -U $SuperUser -d postgres -v ON_ERROR_STOP=1 -c "CREATE ROLE nrevent LOGIN PASSWORD '$dbPass'" }
    Run 'creazione database' { & $psql -h localhost -p $PgPort -U $SuperUser -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE nrevent OWNER nrevent ENCODING 'UTF8' TEMPLATE template0" }
  } finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
  Ok "database 'nrevent' creato"

  $appPort = $Port
  while (PortBusy $appPort) { $appPort++ }
  if ($appPort -ne $Port) { Ok "porta $Port occupata: uso $appPort" }

  $lines = New-Object System.Collections.Generic.List[string]
  $lines.Add('# NR Event Solutions (creato da install.ps1). Contiene password: non copiarlo in giro.')
  $lines.Add("DATABASE_URL=postgresql://nrevent:$dbPass@localhost:$PgPort/nrevent?schema=public")
  $lines.Add('NODE_ENV=production')
  $lines.Add('HOSTNAME=127.0.0.1')
  $lines.Add("PORT=$appPort")
  $lines.Add('NOTIFY_EMAIL=' + (Ask 'Email che riceve le richieste dal sito:' 'info@nr-event.ch'))
  Write-Host "    Email in uscita (SMTP). Lascia vuoto il server per configurarle piu' tardi nel .env."
  $smtp = Ask 'Server SMTP (es. mail.dominio.ch):'
  if ($smtp) {
    $lines.Add("SMTP_HOST=$smtp")
    $lines.Add('SMTP_PORT=' + (Ask 'Porta SMTP (587 STARTTLS, 465 TLS):' '587'))
    $lines.Add('SMTP_USER=' + (Ask 'Utente SMTP:' 'info@nr-event.ch'))
    $pass = Plain (Read-Host '    Password SMTP' -AsSecureString)
    if ($pass.Contains("'")) { Fail "la password SMTP contiene un apostrofo: inseriscila a mano nel .env tra virgolette doppie" }
    $lines.Add("SMTP_PASS='$pass'")
    $lines.Add('SMTP_FROM="' + (Ask 'Mittente:' 'NR Event Solutions <info@nr-event.ch>') + '"')
  }
  [IO.File]::WriteAllLines($EnvFile, $lines, $Utf8)
  # Solo Administrators e SYSTEM (il servizio e il backup) leggono il .env.
  & icacls $EnvFile /inheritance:r /grant:r '*S-1-5-32-544:F' '*S-1-5-18:F' *> $null
  Ok '.env creato'
}

# Le foto del magazzino stanno in $UploadDir: la riga UPLOAD_DIR va aggiunta anche ai .env creati prima.
function Ensure-Uploads {
  New-Item -ItemType Directory -Force -Path $UploadDir | Out-Null
  if (-not (EnvValue 'UPLOAD_DIR')) {
    $text = [IO.File]::ReadAllText($EnvFile)
    if ($text -and -not $text.EndsWith("`n")) { $text += "`r`n" }
    [IO.File]::WriteAllText($EnvFile, $text + "UPLOAD_DIR=$UploadDir`r`n", $Utf8)
    Ok "foto degli articoli in $UploadDir"
  }
}

function Build {
  Run 'npm ci' { & $Npm ci --no-audit --no-fund }
  Run 'npm run build' { & $Npm run build }
  Run 'migrazioni del database' { & $Npm run db:deploy }
}

function Install-Service {
  Say "Servizio di Windows $Service"
  $node = (Get-Command node).Source
  if (-not (ServiceStatus)) {
    NssmRun @('install', $Service, $node)
    if (-not (ServiceStatus)) { Fail "nssm non ha creato il servizio $Service" }
    Ok 'servizio creato'
  }
  NssmRun @('set', $Service, 'Application', $node)
  NssmRun @('set', $Service, 'AppDirectory', $Standalone)
  NssmRun @('set', $Service, 'AppParameters', "--env-file=$EnvFile server.js")
  NssmRun @('set', $Service, 'DisplayName', 'NR Event Solutions')
  NssmRun @('set', $Service, 'Description', "Sito e gestionale NR Event Solutions ($Root)")
  NssmRun @('set', $Service, 'Start', 'SERVICE_AUTO_START')
  NssmRun @('set', $Service, 'AppStdout', (Join-Path $LogDir 'nrevent.log'))
  NssmRun @('set', $Service, 'AppStderr', (Join-Path $LogDir 'nrevent.log'))
  NssmRun @('set', $Service, 'AppRotateFiles', '1')
  NssmRun @('set', $Service, 'AppRotateOnline', '1')
  NssmRun @('set', $Service, 'AppRotateBytes', '10485760')
  Stop-App
  NssmRun @('start', $Service)
  if (-not (Healthy)) { Fail "il servizio non risponde su http://127.0.0.1:$(AppPort) (log in $LogDir)" }
  Ok "attivo su http://127.0.0.1:$(AppPort), parte da solo all'avvio di Windows"
}

function Seed {
  $n = CountRows 'Articolo'
  if ($n -gt 0) { Ok "magazzino gia' popolato ($n articoli)"; return }
  if (YesNo "Caricare gli articoli e i kit di esempio (da correggere poi dall'admin)?") {
    Run 'dati di esempio' { & $Npx prisma db seed }
    Ok 'dati di esempio caricati'
  }
}

function Create-Admin {
  Say 'Utente del pannello /admin'
  $email = Ask 'Email:'
  if (-not $email) { Fail "serve un'email" }
  $name = Ask 'Nome:' $email
  Write-Host '    Ora scegli la password (almeno 10 caratteri).'
  & $Npm run --silent create-admin '--' $email $name
  if ($LASTEXITCODE -ne 0) { Fail 'utente non creato' }
}

function Backup-Now([string]$Prefix = 'nrevent') {
  New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
  $file = Join-Path $BackupDir ('{0}-{1}.sql' -f $Prefix, (Get-Date -Format 'yyyy-MM-dd-HHmm'))
  Run 'pg_dump' { & (Join-Path $script:PgBin 'pg_dump.exe') -d (PgUrl) -f $file }
  $size = (Get-Item $file).Length
  if ($size -lt 1024) { throw "il backup $file e' vuoto o quasi ($size byte)" }
  Get-ChildItem $BackupDir -Filter 'nrevent-*.sql' | Sort-Object LastWriteTime -Descending | Select-Object -Skip $KeepBackups | Remove-Item -Force
  Get-ChildItem $BackupDir -Filter 'prima-aggiornamento-*.sql' | Sort-Object LastWriteTime -Descending | Select-Object -Skip 10 | Remove-Item -Force
  Ok ('backup: {0} ({1:N1} MB)' -f $file, ($size / 1MB))
  if (Test-Path $UploadDir) {
    # Copia speculare delle foto (codici di uscita di robocopy sotto 8 = riuscito).
    & robocopy $UploadDir (Join-Path $BackupDir 'uploads') /MIR /R:2 /W:5 /NJH /NJS /NP /NFL /NDL | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "copia delle foto non riuscita (robocopy $LASTEXITCODE)" }
    $global:LASTEXITCODE = 0
    Ok "foto copiate in $(Join-Path $BackupDir 'uploads')"
  }
  return $file
}

function Backup-Task {
  Say 'Backup notturno'
  $task = 'NR Event backup'
  if (Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue) { Ok "operazione pianificata '$task' gia' presente"; return }
  $taskArgs = "-NoProfile -ExecutionPolicy Bypass -File $Root\install.ps1 backup -DataDir $DataDir -PgBin `"$script:PgBin`""
  $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $taskArgs -WorkingDirectory $Root
  $trigger = New-ScheduledTaskTrigger -Daily -At '03:15'
  $principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
  Register-ScheduledTask -TaskName $task -Action $action -Trigger $trigger -Principal $principal `
    -Description "pg_dump del database nrevent in $BackupDir (ultimi $KeepBackups)" | Out-Null
  Ok "ogni notte alle 3:15 in $BackupDir (anche senza nessuno collegato)"
}

function Show-Proxy {
  Say 'Pubblicazione su Internet'
  Write-Host "    L'app ascolta solo su 127.0.0.1:$(AppPort). Nel reverse proxy gia' usato per officinaPro aggiungi"
  Write-Host '    il dominio verso questa porta. Con Caddy, nel Caddyfile:'
  Write-Host ''
  Write-Host '      nr-event.ch, www.nr-event.ch {' -ForegroundColor Yellow
  Write-Host "          reverse_proxy 127.0.0.1:$(AppPort)" -ForegroundColor Yellow
  Write-Host '      }' -ForegroundColor Yellow
  Write-Host ''
  Write-Host "    e i record DNS di nr-event.ch e www verso l'IP pubblico del server."
}

function Update-App {
  Check-Tools
  if (-not (Test-Path $EnvFile)) { Fail 'manca .env: lancia prima .\install.cmd' }
  Ensure-Uploads
  if (-not (ServiceStatus)) { Fail "servizio $Service non trovato: lancia prima .\install.cmd" }
  $dirty = git status --porcelain --untracked-files=no
  if ($dirty) { Fail "ci sono file modificati a mano:`n$dirty`nSistemali prima di aggiornare." }
  $branch = (git branch --show-current).Trim()
  Say "Novita' su $branch"
  Run 'git fetch' { git fetch origin $branch }
  $before = (git rev-parse HEAD).Trim()
  $target = (git rev-parse "origin/$branch").Trim()
  if ($before -eq $target -and -not $Force) { Ok "gia' aggiornato ($($before.Substring(0, 7))). Niente da fare."; return }
  git log --oneline "$before..$target" | Out-Host

  Say 'Backup del database'
  $backup = Backup-Now 'prima-aggiornamento'

  Say "Arresto di $Service"
  Stop-App
  $failure = $null
  try {
    Run 'git pull' { git pull --ff-only origin $branch }
    Build
  } catch { $failure = $_.Exception.Message }

  if ($failure) {
    Write-Host "`nAggiornamento non riuscito: $failure" -ForegroundColor Red
    Write-Host '    Torno alla versione di prima...' -ForegroundColor Yellow
    git reset --quiet --hard $before
    try { Run 'npm ci' { & $Npm ci --no-audit --no-fund }; Run 'npm run build' { & $Npm run build } } catch { }
  }
  Say "Avvio di $Service"
  NssmRun @('start', $Service)
  $ok = Healthy
  if ($failure -or -not $ok) {
    Write-Host "`nAGGIORNAMENTO NON RIUSCITO" -ForegroundColor Red
    if (-not $ok) { Write-Host "  L'app non risponde su http://127.0.0.1:$(AppPort) (log in $LogDir)" -ForegroundColor Red }
    Write-Host "  Backup del database prima dell'aggiornamento: $backup" -ForegroundColor Yellow
    Write-Host "  Se l'errore e' nelle migrazioni, incollalo prima di ripristinare il backup." -ForegroundColor Yellow
    exit 1
  }
  Ok "aggiornato a $((git log -1 --format='%h %s').Trim())"
}

switch ($Command) {
  'install' {
    Check-Tools
    New-Item -ItemType Directory -Force -Path $LogDir, $BackupDir | Out-Null
    Setup-Database
    Ensure-Uploads
    Say 'Installazione e build (qualche minuto)'
    Stop-App
    Build
    Seed
    Install-Service
    if ((CountRows 'Utente') -gt 0) { Ok "utenti admin gia' presenti (altri: .\install.cmd admin)" } else { Create-Admin }
    Backup-Task
    Show-Proxy
    Say 'Fatto'
    Write-Host "    Pannello: http://127.0.0.1:$(AppPort)/admin (poi sul dominio)"
    Write-Host '    Prima cosa: Admin -> Impostazioni (dati della ditta, intestatario e IBAN, IVA).'
    Write-Host '    Aggiornare in futuro: .\install.cmd update'
  }
  'update' { Update-App }
  'admin' { Check-Tools -Light; Create-Admin }
  'backup' { Check-Tools -Light; [void](Backup-Now) }
}
