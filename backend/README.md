# RecoIA backend (phase 4)

Ports : gateway 8080, auth 8081, student 8082, book 8083, interaction 8084, recommendation 8085, notification 8086, config 8888.

## Lancer
1. `docker compose up -d mysql`
2. Definir les variables de `.env.example` (au minimum JWT_SECRET, identique pour auth et gateway).
3. Un terminal par service : `cd backend && mvn -pl <module> spring-boot:run`
   (ordre conseille : config-service, auth-service, les autres, api-gateway en dernier).
4. Tests : `cd backend && mvn test`

Le frontend et les tests passent TOUJOURS par la gateway (8080) : les services metier lisent
X-User-Id / X-User-Role, qui ne sont fiables que s'ils viennent de la gateway.
