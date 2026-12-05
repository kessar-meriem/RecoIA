# Comptes et données de démonstration

**Uniquement pour la démo : ne jamais réutiliser ces mots de passe.**

| Compte | E-mail | Mot de passe | Rôle |
|---|---|---|---|
| Administrateur | `admin@recoia.dz` | `Admin#Demo2026` | ADMIN |
| 30 étudiants | `etudiant01@demo.recoia.dz` … `etudiant30@demo.recoia.dz` | `Demo#Etudiant2026` | STUDENT |

Les mots de passe sont stockés hachés en BCrypt (coût 10) ; tous les comptes ont `is_demo = 1`.

## Contenu généré par `scripts/seed_demo.py` (graine 42)
- 9 274 livres issus de `books.csv` (identifiant Goodreads conservé dans `books.external_id`), 31 genres, 18 529 liens livre-genre ;
- 30 profils avec 2 ou 3 centres d'intérêt chacun (genres les plus fréquents du catalogue) ;
- ≈ 790 notes (10 à 25 par étudiant, plus 1 à 3 notes basses hors profil), ≈ 85 favoris, ≈ 970 consultations ;
- notes et consultations tirées dans les genres d'intérêt de l'étudiant, avec un tirage pondéré par la popularité.

Les données sont **synthétiques** : elles servent à démontrer le fonctionnement, pas à valider la qualité de l'IA.

## Utilisation
1. Démarrer MySQL (`docker compose up -d mysql`), puis lancer les services une fois pour que Flyway crée les tables
   (ou, sur une base jetable, `python scripts/apply_migrations.py --drop`).
2. `pip install pymysql bcrypt pandas` puis `python scripts/seed_demo.py` (`--reset` pour repartir de zéro).
3. Les mêmes entrées donnent les mêmes données : deux exécutions successives produisent des empreintes identiques.
