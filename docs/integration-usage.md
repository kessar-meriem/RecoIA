# REST, GraphQL et gRPC : usages

## REST (client → gateway)
```bash
TOKEN=$(curl -s localhost:8080/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"etudiant01@demo.recoia.dz","password":"Demo#Etudiant2026"}' | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])')
curl -s localhost:8080/api/books?q=hunger -H "Authorization: Bearer $TOKEN"
curl -s -X POST localhost:8080/api/recommendations/generate -H "Authorization: Bearer $TOKEN"
curl -s -X POST localhost:8080/api/recommendations/12/feedback -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"decision":"REJECTED"}'
```
Contrats : `docs/api/*.yaml` (OpenAPI 3, validés ; celui d'ai-service est généré par FastAPI).

## GraphQL (admin, tableau de bord)
Endpoint `POST /api/admin/graphql` (rôle ADMIN), schéma `docs/graphql/schema.graphqls`.
```graphql
{ dashboard { totalStudents totalBooks pending accepted rejected
    topConsulted { bookId title count } topRecommended { title count } activityByDay { day recommendations } } }
```
Les totaux étudiants/livres et les livres les plus consultés viennent d'endpoints internes des autres services
(`/internal/stats`, jeton `X-Internal-Token`) ; les statistiques de recommandation viennent de la base `recoia_reco`.

## gRPC (service → service)
Contrats `docs/grpc/*.proto`.
- `StudentProfileService.GetProfile` : student-service (9082). `NOT_FOUND` si pas de profil.
- `InteractionService.GetUserInteractions` : interaction-service (9084).
Client : recommendation-service (`@GrpcClient`, délai 3 s, transport en clair sur réseau privé).
```bash
grpcurl -plaintext -d '{"user_id": 2}' localhost:9082 recoia.student.StudentProfileService/GetProfile
```

## ai-service
`POST http://localhost:8090/recommend` : voir `docs/api/ai-service.yaml` et `http://localhost:8090/docs`.
```json
{"interests":["fantasy"],"ratings":[{"book_id":2767052,"rating":5}],"favorites":[],"consulted":[],"rejected":[],"accepted":[],"top_n":5}
```
