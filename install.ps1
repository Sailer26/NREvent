# Installazione e aggiornamento di NR Event Solutions su Windows (Docker Desktop).
#
#   .\install.cmd             prima installazione (si può rilanciare: salta quello che è già fatto)
#   .\install.cmd update      aggiorna il codice e riavvia
#   .\install.cmd admin       crea un altro utente del pannello
#   .\install.cmd backup      backup immediato del database in .\backups
#
# Richiede Docker Desktop (motore WSL 2, container Linux) e Git per Windows.

param([ValidateSet("install", "update", "admin", "backup", "backup-task")][string]$Command = "install")

$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
$Root = $PSScriptRoot
$EnvFile = Join-Path $Root ".env"
$BackupDir = Join-Path $Root "backups"
$Utf8 = New-Object System.Text.UTF8Encoding($false) # .env e Caddyfile senza BOM

function Say($t) { Write-Host ""; Write-Host "==> $t" -ForegroundColor Yellow }
function Ok($t) { Write-Host "    OK  $t" -ForegroundColor Green }
function Fail($t) { Write-Host ""; Write-Host "Errore: $t" -ForegroundColor Red; exit 1 }
function Ask($q, $default = "") {
  $p = if ($default) { "    $q [$default]" } else { "    $q" }
  $a = Read-Host $p
  if ([string]::IsNullOrWhiteSpace($a)) { return $default } else { return $a.Trim() }
}
function YesNo($q) { (Read-Host "    $q [s/N]") -match '^[sSyY]' }

# docker scrive i progressi su stderr: si controlla solo il codice di uscita.
function Dc {
  $profiles = @("--profile", "app")
  if (Test-Path (Join-Path $Root "deploy\Caddyfile")) { $profiles += @("--profile", "https") }
  & docker compose @profiles @args
  if ($LASTEXITCODE -ne 0) { Fail "docker compose $($args -join ' ') non è riuscito." }
}
function DcQuiet { $out = & docker compose @args 2>$null; if ($LASTEXITCODE -ne 0) { return "" }; return ($out -join "`n").Trim() }

function Read-Env {
  $map = @{}
  if (Test-Path $EnvFile) {
    foreach ($l in [IO.File]::ReadAllLines($EnvFile)) { if ($l -match '^\s*([A-Z_]+)=(.*)$') { $map[$Matches[1]] = $Matches[2] } }
  }
  return $map
}
function AppPort { $p = (Read-Env)["APP_HOST_PORT"]; if ($p) { $p } else { "3000" } }
function PortBusy($port) { [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) }

function Check-Tools {
  Say "Controllo i requisiti"
  if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { Fail "Docker Desktop non è installato (https://www.docker.com/products/docker-desktop/)." }
  & docker info *> $null
  if ($LASTEXITCODE -ne 0) { Fail "Docker non risponde: avvia Docker Desktop e aspetta che sia pronto." }
  $os = (& docker info --format "{{.OSType}}").Trim()
  if ($os -ne "linux") { Fail "Docker usa container Windows: in Docker Desktop scegli 'Switch to Linux containers'." }
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Fail "Git per Windows non è installato." }
  Ok ("Docker " + (& docker version --format "{{.Server.Version}}") + ", compose " + (& docker compose version --short))
}

function Write-Env {
  Say "Configurazione (.env)"
  if (Test-Path $EnvFile) { Ok ".env esiste già: lo lascio com'è (modificalo con il Blocco note se serve)"; return }
  $lines = New-Object System.Collections.Generic.List[string]
  $bytes = New-Object byte[] 24
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $lines.Add("POSTGRES_PASSWORD=" + (($bytes | ForEach-Object { $_.ToString("x2") }) -join ""))
  Ok "password del database generata"

  $port = if (PortBusy 3000) { "3001" } else { "3000" }
  $port = Ask "Porta locale dell'app (solo 127.0.0.1):" $port
  if ((PortBusy $port) -and -not (YesNo "La porta $port sembra occupata. Usarla lo stesso?")) { Fail "scegli un'altra porta e rilancia." }
  $lines.Add("APP_HOST_PORT=$port")
  $lines.Add("NOTIFY_EMAIL=" + (Ask "Email che riceve le richieste dal sito:" "info@nr-event.ch"))

  Write-Host "    Email in uscita (SMTP). Lascia vuoto il server per configurarle più tardi in .env."
  $smtp = Ask "Server SMTP (es. mail.dominio.ch):"
  if ($smtp) {
    $lines.Add("SMTP_HOST=$smtp")
    $lines.Add("SMTP_PORT=" + (Ask "Porta SMTP (587 STARTTLS, 465 TLS):" "587"))
    $lines.Add("SMTP_USER=" + (Ask "Utente SMTP:" "info@nr-event.ch"))
    $sec = Read-Host "    Password SMTP" -AsSecureString
    $pass = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
    if ($pass.Contains("'")) { Fail "la password SMTP contiene un apostrofo: inseriscila a mano in .env tra virgolette doppie." }
    $lines.Add("SMTP_PASS='$pass'") # tra apici: docker compose non interpreta i caratteri speciali
    $lines.Add('SMTP_FROM="' + (Ask "Mittente:" "NR Event Solutions <info@nr-event.ch>") + '"')
  }
  [IO.File]::WriteAllLines($EnvFile, $lines, $Utf8)
  Ok ".env creato"
}

function Setup-Https {
  Say "Dominio e HTTPS"
  $caddyfile = Join-Path $Root "deploy\Caddyfile"
  if (Test-Path $caddyfile) { Ok "Caddy già configurato (deploy\Caddyfile)"; return }
  if ((PortBusy 80) -or (PortBusy 443)) {
    Write-Host "    Le porte 80/443 sono già usate (un altro Caddy o IIS?). Aggiungi al suo Caddyfile:"
    Write-Host ""
    Write-Host "    nr-event.ch, www.nr-event.ch {"
    Write-Host "        reverse_proxy 127.0.0.1:$(AppPort)"
    Write-Host "    }"
    return
  }
  if (-not (YesNo "Pubblico il sito su Internet con HTTPS automatico (Caddy in Docker, porte 80 e 443)?")) {
    Write-Host "    Il sito resta solo su http://127.0.0.1:$(AppPort)"
    return
  }
  $domains = Ask "Domini (separati da virgola):" "nr-event.ch, www.nr-event.ch"
  Write-Host "    Servono: i record DNS dei domini che puntano all'IP pubblico di questo server"
  Write-Host "    e le porte 80/443 aperte nel firewall (e inoltrate dal router, se c'è)."
  New-Item -ItemType Directory -Force -Path (Join-Path $Root "deploy") | Out-Null
  [IO.File]::WriteAllText($caddyfile, "# Generato da install.ps1`n$domains {`n`treverse_proxy app:3000`n}`n", $Utf8)
  if (YesNo "Apro le porte 80 e 443 in Windows Firewall (serve PowerShell da amministratore)?") {
    try {
      New-NetFirewallRule -DisplayName "NR Event HTTP/HTTPS" -Direction Inbound -Protocol TCP -LocalPort 80, 443 -Action Allow -ErrorAction Stop | Out-Null
      Ok "regola firewall creata"
    } catch { Write-Host "    Non riuscito ($($_.Exception.Message)). Aprile a mano o rilancia come amministratore." }
  }
  Ok "Caddyfile creato per: $domains"
}

function Start-App {
  Say "Costruisco e avvio i container (qualche minuto la prima volta)"
  Dc up -d --build
  $port = AppPort
  for ($i = 0; $i -lt 60; $i++) {
    try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 "http://127.0.0.1:$port/" | Out-Null; Ok "app attiva su http://127.0.0.1:$port"; return } catch { Start-Sleep 2 }
  }
  & docker compose --profile app logs --tail 50 app
  Fail "l'app non risponde su 127.0.0.1:$port (log qui sopra)."
}

function Count($table) {
  # Niente virgolette doppie nella query: PowerShell 5 le toglie dagli argomenti dei programmi esterni.
  $q = "SELECT (xpath('/row/c/text()', query_to_xml(format('SELECT count(*) AS c FROM %I', '$table'), false, true, '')))[1]::text"
  $n = DcQuiet exec -T postgres psql -U nrevent -d nrevent -tAc $q
  if ($n -match '^\d+$') { [int]$n } else { 0 }
}

function Seed {
  $n = Count "Articolo"
  if ($n -gt 0) { Ok "magazzino già popolato ($n articoli)"; return }
  if (YesNo "Caricare gli articoli e i kit di esempio (da correggere poi dall'admin)?") {
    Dc run --rm migrate npx prisma db seed
    Ok "dati di esempio caricati"
  }
}

function Create-Admin {
  Say "Utente del pannello /admin"
  $email = Ask "Email:"
  if (-not $email) { Fail "serve un'email." }
  $name = Ask "Nome:" $email
  Write-Host "    Ora scegli la password (almeno 10 caratteri)."
  Dc run --rm migrate npm run --silent create-admin "--" $email $name
}

function Admin-IfNeeded {
  $n = Count "Utente"
  if ($n -gt 0) { Ok "esistono già $n utenti admin (altri: .\install.cmd admin)" } else { Create-Admin }
}

function Backup-Now {
  New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
  $name = "nrevent-" + (Get-Date -Format "yyyy-MM-dd-HHmm") + ".sql.gz"
  # Il dump resta binario dentro il container e viene copiato fuori così com'è.
  & docker compose exec -T postgres sh -c "pg_dump -U nrevent nrevent | gzip > /tmp/backup.sql.gz"
  if ($LASTEXITCODE -ne 0) { Fail "pg_dump non è riuscito (il database è avviato?)." }
  & docker compose cp "postgres:/tmp/backup.sql.gz" (Join-Path $BackupDir $name)
  if ($LASTEXITCODE -ne 0) { Fail "copia del backup non riuscita." }
  & docker compose exec -T postgres rm -f /tmp/backup.sql.gz
  Get-ChildItem $BackupDir -Filter "nrevent-*.sql.gz" | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item -Force
  Ok "backup: backups\$name"
}

function Backup-Task {
  Say "Backup notturno del database"
  $task = "NR Event backup"
  if (Get-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue) { Ok "operazione pianificata già presente ('$task')"; return }
  if (-not (YesNo "Creo un'operazione pianificata di Windows: backup ogni notte alle 3:15 in .\backups (tenuti 30 giorni)?")) { return }
  $action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$Root\install.ps1`" backup" -WorkingDirectory $Root
  $trigger = New-ScheduledTaskTrigger -Daily -At "03:15"
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable
  try {
    Register-ScheduledTask -TaskName $task -Action $action -Trigger $trigger -Settings $settings -Description "Backup del database NR Event Solutions" | Out-Null
    Ok "operazione pianificata '$task' creata (gira quando questo utente è connesso e Docker Desktop è avviato)"
  } catch { Write-Host "    Non riuscito: $($_.Exception.Message)" }
}

function Update-App {
  Check-Tools
  if (-not (Test-Path $EnvFile)) { Fail "manca .env: lancia prima .\install.cmd" }
  Say "Aggiorno il codice"
  & git pull --ff-only
  if ($LASTEXITCODE -ne 0) { Fail "git pull non è riuscito (modifiche locali?)." }
  Backup-Now
  Start-App
  & docker image prune -f *> $null
  Ok "aggiornamento completato"
}

switch ($Command) {
  "install" {
    Check-Tools
    Write-Env
    Setup-Https
    Start-App
    Seed
    Admin-IfNeeded
    Backup-Task
    Say "Fatto"
    Write-Host "    Pannello: /admin sul tuo dominio (o http://127.0.0.1:$(AppPort)/admin su questo PC)"
    Write-Host "    Prima cosa: Admin -> Impostazioni (dati della ditta, intestatario e IBAN, IVA)."
    Write-Host "    Docker Desktop deve partire all'avvio di Windows (Settings -> General -> Start Docker Desktop when you sign in)."
    Write-Host "    Aggiornare in futuro: .\install.cmd update"
  }
  "update" { Update-App }
  "admin" { Check-Tools; Create-Admin }
  "backup" { Check-Tools; Backup-Now }
  "backup-task" { Backup-Task }
}
