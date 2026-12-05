# Demarre tout le systeme sous Windows (PowerShell). Prerequis : JDK 17, Maven, Python, Node, Docker Desktop.
param([switch]$NoDocker)   # -NoDocker : utiliser le MySQL de WampServer au lieu de Docker
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
if (-not (Test-Path .env)) { throw "Creez .env a partir de .env.example" }
Get-Content .env | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
  $k, $v = $_ -split '=', 2; [Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), "Process") }
if (-not $env:JWT_SECRET) { throw "JWT_SECRET manquant" }
if (-not $env:INTERNAL_TOKEN) { throw "INTERNAL_TOKEN manquant" }
New-Item -ItemType Directory -Force logs | Out-Null
if (-not $NoDocker) { docker compose up -d mysql; Start-Sleep 15 }
Push-Location backend; mvn -q -DskipTests package; Pop-Location
function Run($name, $cmd, $dir = ".") {
  Write-Host "demarrage $name"
  Start-Process -FilePath "powershell" -ArgumentList "-NoProfile","-Command",$cmd -WorkingDirectory $dir -RedirectStandardOutput "logs/$name.log" -RedirectStandardError "logs/$name.err" -WindowStyle Hidden
}
Run "config-service" "java -jar backend/config-service/target/config-service-0.1.0.jar"; Start-Sleep 8
foreach ($s in "auth","student","book","interaction","recommendation","notification") {
  Run "$s-service" "java -jar backend/$s-service/target/$s-service-0.1.0.jar" }
Run "ai-service" "python -m uvicorn app.main:app --port 8090" "ai-service"
Start-Sleep 15
Run "api-gateway" "java -jar backend/api-gateway/target/api-gateway-0.1.0.jar"
Run "frontend" "npx ng serve --port 4200" "frontend/recoia-frontend"
Write-Host "Frontend http://localhost:4200  Gateway http://localhost:8080  IA http://localhost:8090/docs"
