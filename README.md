# RecoIA

Plateforme de recommandation de livres : microservices Spring Boot, frontend Angular, moteur hybride en Python, MySQL.
Basée sur le jeu de données et les artefacts du projet **Kitabe** (MIT) issus de **Goodbooks-10k**.

| Dossier | Contenu |
|---|---|
| `backend/` | 8 modules Maven : api-gateway, auth, config, student, book, interaction, recommendation, notification |
| `ai-service/` | Moteur de recommandation FastAPI (TF-IDF + embeddings + popularité), artefacts, tests |
| `frontend/recoia-frontend/` | Application Angular 19 (espaces public, étudiant, ) |
| `scripts/` | Migrations de test, seeds de démo, démarrage, test de parcours |
| `docs/` | Architecture, contrats OpenAPI / GraphQL / gRPC, méthode IA, installation, démonstration |

## Démarrage rapide
Prérequis : JDK 17+, Maven 3.9+, Node 20+, Python 3.11/3.12, Docker.
```bash
cp .env.example .env        # renseigner JWT_SECRET (>= 32 caractères) et INTERNAL_TOKEN
scripts/start-all.sh        # ou scripts/start-all.ps1 sous Windows
python scripts/seed_demo.py # une fois les tables créées par Flyway
python scripts/smoke_test.py
```
Détails, scénario de démonstration et limites : [`docs/install-and-demo.md`](docs/install-and-demo.md).

**Guide pas à pas VS Code + WampServer + Workbench** : [`docs/guide-vscode.md`](docs/guide-vscode.md).

**WampServer / Windows sans Docker** : voir [`docs/wamp.md`](docs/wamp.md). En cas de problème : `python scripts/diagnose.py`.

## Ports
Frontend 4200 · gateway 8080 · auth 8081 · student 8082 (gRPC 9082) · book 8083 · interaction 8084 (gRPC 9084) ·
recommendation 8085 · notification 8086 · config 8888 · ai-service 8090 · MySQL 3306.

## Variables d'environnement
`JWT_SECRET`, `INTERNAL_TOKEN` (obligatoires) · `DB_HOST`, `DB_USER`, `DB_PASSWORD` · `CORS_ORIGINS` ·
`W_CONTENT`, `W_EMBEDDING`, `W_POPULARITY` (poids de l'IA) · `AI_URL` et URL des services (voir `application.yml`).

## Dépannage
- *Le service refuse de démarrer, « JWT_SECRET »* : la variable est absente ou fait moins de 32 caractères.
- *503 à la génération* : ai-service, student-service ou interaction-service est arrêté ; consulter `logs/`.
- *`/health` de l'IA répond 503* : un fichier de `ai-service/data` ou `ai-service/models` manque ; le message l'indique.
- *401 partout après un redémarrage* : le secret JWT a changé ; se reconnecter.
- *Flyway refuse une base non vide* : utiliser une base neuve (`docker compose down -v`).

## Licences et crédits
Kitabe © son auteur, licence MIT (`ai-service/LICENSE-Kitabe-MIT`) ; jeu de données Goodbooks-10k. Voir `NOTICE.md`.
