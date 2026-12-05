# Lance le service IA (FastAPI) sur le port 8090.
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot "dev-env.ps1")
$py = Join-Path $root "ai-service\.venv\Scripts\python.exe"
if (-not (Test-Path $py)) { Write-Host "Lancez d'abord la tache 'Python : installer l'environnement'." -ForegroundColor Red; exit 1 }
Set-Location (Join-Path $root "ai-service")
& $py -m uvicorn app.main:app --host 127.0.0.1 --port 8090
