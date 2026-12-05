# Lance un script Python du projet avec l'environnement virtuel : .\scripts\run-python-script.ps1 seed_demo.py
param([Parameter(Mandatory = $true)][string]$Script, [Parameter(ValueFromRemainingArguments = $true)]$Rest)
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot "dev-env.ps1")
$py = Join-Path $root "ai-service\.venv\Scripts\python.exe"
if (-not (Test-Path $py)) { Write-Host "Lancez d'abord 'Python : installer l'environnement'." -ForegroundColor Red; exit 1 }
Set-Location $root
& $py (Join-Path "scripts" $Script) @Rest
