# Lance l'application Angular (http://localhost:4200). Le proxy envoie /api vers la passerelle (8080).
$root = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $root "frontend\recoia-frontend")
if (-not (Test-Path "node_modules")) { Write-Host "Installation des dependances npm (premiere fois, 1 a 3 min)..."; npm install }
npm start
