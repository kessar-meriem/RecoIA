# Cree l'environnement Python (une seule fois) et installe les dependances de l'IA et des scripts.
$root = Split-Path -Parent $PSScriptRoot
$venv = Join-Path $root "ai-service\.venv"
if (-not (Test-Path (Join-Path $venv "Scripts\python.exe"))) {
  Write-Host "Creation de l'environnement virtuel..."
  python -m venv $venv
  if ($LASTEXITCODE -ne 0) { throw "Python introuvable. Installez Python 3.11 ou 3.12 (cocher 'Add python.exe to PATH')." }
}
$py = Join-Path $venv "Scripts\python.exe"
& $py -m pip install --upgrade pip
& $py -m pip install -r (Join-Path $root "ai-service\requirements.txt") -r (Join-Path $root "scripts\requirements.txt")
Write-Host "Environnement Python pret : $py"
