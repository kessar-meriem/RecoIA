# RecoIA ai-service (phase 5)

Moteur hybride : TF-IDF (contenu) + embeddings Kitabe (300 d) + popularité (note pondérée type IMDb).
Poids par défaut 0,45 / 0,35 / 0,20, modifiables via `W_CONTENT`, `W_EMBEDDING`, `W_POPULARITY`.

## Lancer
    pip install -r requirements.txt
    uvicorn app.main:app --port 8090        # doc interactive : http://localhost:8090/docs
    pytest --cov=app                        # 28 tests
    python scripts/evaluate_leave_one_out.py

## Endpoints
- POST /recommend        profil (intérêts, notes, favoris, consultés, rejetés, acceptés) -> top N + détail du score + raison
- GET  /similar/{id}     livres proches d'un livre
- POST /reload-catalog   ajoute/met à jour des livres importés par l'admin (sans embedding)
- GET  /health           503 + message clair si un artefact manque

## Identifiants
`book_id` = identifiant Goodreads de `books.csv`. Le book-service doit donc conserver cet identifiant
(colonne `external_id`) pour que les appels à /recommend soient cohérents.

## Limites
Les livres importés n'ont pas d'embedding : ils sont classés sur contenu + popularité seulement.
Le catalogue ajouté via /reload-catalog est en mémoire : il est perdu au redémarrage (à re-pousser depuis le book-service).
Évaluation : données synthétiques uniquement, voir l'en-tête de scripts/evaluate_leave_one_out.py.
