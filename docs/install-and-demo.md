# Installation, démonstration et limites

## Prérequis
JDK 17+, Maven 3.9+, Node 20+, Python 3.11 ou 3.12, Docker (MySQL 8). Angular CLI via `npx` (Angular 19).

## Installation
Sous Windows avec WampServer (sans Docker) : suivre `docs/wamp.md`.

1. `cp .env.example .env` puis renseigner `JWT_SECRET` (≥ 32 caractères aléatoires) et `INTERNAL_TOKEN`.
2. `docker compose up -d mysql`
3. `cd backend && mvn test` (tests des 8 modules), puis `mvn -DskipTests package`.
4. `cd ai-service && pip install -r requirements.txt && pytest` (28 tests).
5. `cd frontend/recoia-frontend && npm ci && npx ng build`.
6. Démarrer les services une première fois pour que Flyway crée les tables, puis `pip install pymysql bcrypt pandas`
   et `python scripts/seed_demo.py`.
7. Tout lancer : `scripts/start-all.sh` (Linux/macOS) ou `scripts/start-all.ps1` (Windows).

## Scénario de démonstration (10 minutes)
1. (1 min) Page d'accueil et présentation, puis inscription d'un nouvel étudiant.
2. (1 min) Profil : choisir 3 centres d'intérêt.
3. (2 min) Catalogue : recherche « hunger », filtre par genre, ajout de favoris, note 5 sur un livre.
4. (2 min) Recommandations : générer, lire les raisons, accepter une suggestion, en rejeter une, régénérer et constater que
   le livre rejeté ne revient pas.
5. (1 min) Connexion `etudiant01@demo.recoia.dz` (historique riche) : comparer les recommandations avec celles du cold start.
6. (3 min) Connexion `admin@recoia.dz` : tableau de bord (GraphQL), import d'un CSV avec une ligne invalide (voir le motif de
   rejet), nouveau livre importé trouvable dans le catalogue, statistiques de recommandation.
Comptes et mots de passe de démonstration : `docs/demo.md`.

## Limites connues
- **Le backend Java n'a pas été compilé ni exécuté par son auteur** (Maven Central inaccessible dans son environnement) :
  syntaxe vérifiée par `javac`, pas la compilation complète ; le premier `mvn test` peut révéler des erreurs à corriger.
- Les migrations ont été vérifiées sur MariaDB 10.11 et non sur MySQL 8 ; Flyway lui-même n'a pas été exécuté.
- Les tests de bout en bout (`scripts/smoke_test.py`) n'ont pas pu tourner sur le système complet.
- Jeton JWT stocké dans `localStorage` (exposé en cas de XSS) ; pas de jeton de rafraîchissement ni de révocation.
- Services métier à protéger par le réseau (ils font confiance à `X-User-Id`).
- Pas de catégories administrables (les genres viennent des livres) ; pas de modification de livre importé depuis ai-service
  tant qu'il n'a pas été rechargé.
- Évaluation de l'IA sur données synthétiques uniquement.
