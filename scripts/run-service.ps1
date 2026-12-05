# Lance un service Spring Boot : .\scripts\run-service.ps1 -Name auth-service
param([Parameter(Mandatory = $true)][string]$Name)
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot "dev-env.ps1")
$jar = Join-Path $root "backend\$Name\target\$Name-0.1.0.jar"
if (-not (Test-Path $jar)) {
  Write-Host "Jar introuvable : $jar" -ForegroundColor Red
  Write-Host "Lancez d'abord la tache 'Backend : compiler (mvn package)'." -ForegroundColor Red
  exit 1
}
Set-Location (Join-Path $root "backend\$Name")
Write-Host "Demarrage de $Name ..." -ForegroundColor Cyan
java -Xmx300m -jar $jar
