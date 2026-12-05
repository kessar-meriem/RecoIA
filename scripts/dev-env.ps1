# Charge (et cree au besoin) le fichier .env pour la session PowerShell courante.
# Usage, depuis la racine du projet :   . .\scripts\dev-env.ps1      (le point et l'espace au debut sont obligatoires)
# Preset WampServer : MySQL sur localhost:3306, utilisateur root, MOT DE PASSE VIDE. Adaptez .env si besoin (DB_PORT=3307...).
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root ".env"
function New-Secret($n) { -join ((48..57) + (65..90) + (97..122) | Get-Random -Count $n | ForEach-Object { [char]$_ }) }
if (-not (Test-Path $envFile)) {
  @(
    "# Genere par dev-env.ps1 - ne jamais commiter. WampServer : mot de passe root vide.",
    "JWT_SECRET=$(New-Secret 48)",
    "INTERNAL_TOKEN=$(New-Secret 32)",
    "DB_HOST=localhost",
    "DB_PORT=3306",
    "DB_USER=root",
    "DB_PASSWORD=",
    "CORS_ORIGINS=http://localhost:4200"
  ) | Set-Content -Encoding UTF8 $envFile
  Write-Host ".env cree avec des secrets aleatoires : $envFile"
}
Get-Content $envFile | Where-Object { $_ -match '^\s*[^#\s][^=]*=' } | ForEach-Object {
  $k, $v = $_ -split '=', 2
  [Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), "Process")
}
Write-Host "Variables chargees : DB $($env:DB_USER)@$($env:DB_HOST):$($env:DB_PORT) ; JWT_SECRET " -NoNewline
Write-Host $(if ($env:JWT_SECRET.Length -ge 32) { "OK" } else { "MANQUANTE ou trop courte" })
