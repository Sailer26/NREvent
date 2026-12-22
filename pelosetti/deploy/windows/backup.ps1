# Backup notturno del database di Pelosetti (attivita' pianificata "Pelosetti backup").
# Solo caratteri ASCII: PowerShell 5.1 legge male UTF-8 senza BOM.
param([string]$FileEnv = 'C:\Pelosetti\.env', [string]$Cartella = 'C:\Pelosetti-backup', [Parameter(Mandatory)][string]$PgBin)

$ErrorActionPreference = 'Stop'
$url = ((Get-Content $FileEnv | Where-Object { $_ -like 'DATABASE_URL=*' } | Select-Object -First 1) -split '=', 2)[1]
$file = Join-Path $Cartella "pelosetti-$(Get-Date -Format yyyy-MM-dd_HHmm).dump"
& (Join-Path $PgBin 'pg_dump.exe') --format=custom "--file=$file" "--dbname=$url"
if ($LASTEXITCODE -ne 0) { Remove-Item $file -ErrorAction SilentlyContinue; throw "pg_dump non riuscito ($LASTEXITCODE)" }
# 30 giorni, ma sempre almeno le ultime 7 copie
Get-ChildItem $Cartella -Filter 'pelosetti-*.dump' | Sort-Object Name -Descending | Select-Object -Skip 7 |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item
Write-Output "$(Get-Date -Format s) $file"
