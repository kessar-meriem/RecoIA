#!/usr/bin/env bash
# Demarre MySQL (Docker), les 8 services Spring, ai-service et le frontend. Logs dans ./logs.
# Prerequis : JDK 17, Maven, Python 3.11+, Node 20+, Docker. Copier .env.example en .env et le remplir.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] || { echo "Creez .env a partir de .env.example"; exit 1; }
set -a; . ./.env; set +a
: "${JWT_SECRET:?JWT_SECRET manquant}"; : "${INTERNAL_TOKEN:?INTERNAL_TOKEN manquant}"
mkdir -p logs
docker compose up -d mysql
echo "Attente de MySQL..."; until docker compose exec -T mysql mysqladmin ping -p"${DB_PASSWORD:-recoia}" --silent; do sleep 2; done
(cd backend && mvn -q -DskipTests package)
run() { name=$1; shift; echo "demarrage $name"; "$@" > "logs/$name.log" 2>&1 & echo $! >> logs/pids; }
: > logs/pids
run config-service     java -jar backend/config-service/target/config-service-0.1.0.jar
sleep 8
for s in auth student book interaction recommendation notification; do run $s-service java -jar backend/$s-service/target/$s-service-0.1.0.jar; done
(cd ai-service && run ai-service python3 -m uvicorn app.main:app --port 8090) || true
sleep 15
run api-gateway        java -jar backend/api-gateway/target/api-gateway-0.1.0.jar
(cd frontend/recoia-frontend && [ -d node_modules ] || npm ci) && (cd frontend/recoia-frontend && run frontend npx ng serve --port 4200)
echo "Tout est lance. Frontend http://localhost:4200  Gateway http://localhost:8080  IA http://localhost:8090/docs"
echo "Arret : scripts/stop-all.sh"
