# Guide complet : exécuter RecoIA dans VS Code (Windows, WampServer, MySQL Workbench)

Durée : 40 à 60 minutes la première fois (téléchargements inclus). Machine conseillée : 8 Go de RAM (7 services Java + IA + Angular).

## Étape 0 : installer les outils (une seule fois)
| Outil | Version | Vérification dans PowerShell |
|---|---|---|
| VS Code | dernière | |
| JDK (Temurin) | **17** | `java -version` doit afficher 17 |
| Maven | 3.9 | `mvn -version` |
| Node.js | 20 ou 22 LTS | `node -v` et `npm -v` |
| Python | 3.11 ou 3.12 (cocher *Add python.exe to PATH*) | `python --version` |
| WampServer | avec MySQL 8 | icône verte |
| MySQL Workbench | 8.0 | |

Installation rapide avec winget (PowerShell) : `winget install EclipseAdoptium.Temurin.17.JDK`, `winget install OpenJS.NodeJS.LTS`,
`winget install Python.Python.3.12`. **Maven** : télécharger `apache-maven-3.9.x-bin.zip` sur maven.apache.org, extraire dans
`C:\Program Files\Apache\maven`, puis ajouter `C:\Program Files\Apache\maven\bin` à la variable PATH (Paramètres Windows >
« variables d'environnement »). Si `mvn -version` indique que JAVA_HOME n'est pas défini, ajouter une variable JAVA_HOME pointant sur le
dossier du JDK 17. **Fermer et rouvrir VS Code et PowerShell après chaque installation.**

Autoriser les scripts PowerShell (une fois) : `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` puis répondre `O`.

## Étape 1 : ouvrir le projet
1. Extraire `recoia-complet.zip` vers `C:\Projets\RecoIA` (éviter OneDrive, les accents et les espaces dans le chemin).
2. VS Code > *Fichier > Ouvrir un dossier* > `C:\Projets\RecoIA`. Accepter « Faire confiance à l'auteur ».
3. Accepter la proposition d'installer les extensions recommandées (Java, Spring Boot, Python, Angular, REST Client).
4. Ouvrir un terminal : menu *Terminal > Nouveau terminal* (PowerShell).

## Étape 2 : WampServer et MySQL Workbench
1. Lancer WampServer. Attendre que l'icône de la barre des tâches soit **verte**. Orange ou rouge : un service ne démarre pas
   (souvent le port 80 ou 3306 déjà utilisé).
2. Workbench > **+** à côté de *MySQL Connections* : Connection Name `wamp`, Hostname `127.0.0.1`, Port `3306`,
   Username `root`. *Test Connection* : mot de passe **vide** par défaut (laisser vide, ou saisir celui que vous avez défini).
   Si la connexion échoue, essayer le port `3307` (MariaDB de Wamp) ou voir `docs/wamp.md`.
3. **Ne créez ni base ni table à la main** : les bases `recoia_*` et leurs tables sont créées par les services (Flyway).
   Workbench ne servira qu'à regarder le résultat.

## Étape 3 : configuration (clés et connexion MySQL)
Dans le terminal VS Code, à la racine du projet :
```powershell
. .\scripts\dev-env.ps1
```
(point + espace + chemin). Cela crée le fichier `.env` avec des secrets aléatoires et les réglages Wamp : `root`, mot de passe vide, port 3306.
Si votre port ou mot de passe diffère, ouvrir `.env`, modifier `DB_PORT` / `DB_PASSWORD`, enregistrer. **Ne partagez jamais `.env`.**

## Étape 4 : préparer Python (une seule fois)
Menu *Terminal > Exécuter la tâche…* > **1. Python : installer l'environnement** (crée `ai-service\.venv`, installe FastAPI,
scikit-learn, pandas, etc.). Durée : 2 à 5 minutes. Succès : « Environnement Python pret ».

Vérification facultative : tâche **Tests IA : pytest** > doit afficher `28 passed`.

## Étape 5 : compiler le backend Java (une seule fois, puis après chaque modification)
Tâche **2. Backend : compiler (mvn package)**. Première fois : 5 à 10 minutes (téléchargement des bibliothèques, internet requis).
Succès : `BUILD SUCCESS` et 8 modules en `SUCCESS`.
Si une erreur `COMPILATION ERROR` ou `BUILD FAILURE` s'affiche : **copiez les 30 premières lignes d'erreur et envoyez-les**
(ce code n'a pas pu être compilé chez son auteur ; il est possible qu'il reste à corriger une erreur).

## Étape 6 : démarrer tout
Tâche **3. DEMARRER TOUT (backend + IA + frontend)**. Neuf terminaux s'ouvrent (un par programme). Attendre 1 à 2 minutes.
Chaque service Java affiche « Started XxxApplication in N seconds ». Le frontend affiche « Local: http://localhost:4200 ».

Ports : 8080 passerelle · 8081 auth · 8082 étudiants · 8083 livres · 8084 interactions · 8085 recommandations · 8086 notifications ·
8090 IA · 4200 interface.

Vérifier : ouvrir dans le navigateur `http://localhost:8081/actuator/health` (réponse `{"status":"UP"}`), idem pour 8082 à 8086
et 8080, et `http://localhost:8090/health` (réponse `"status":"ok"` avec `"books":9274`).
**Tout est vert ? Continuer. Sinon : tâche « Diagnostic : diagnose.py »** et lire le message.

## Étape 7 : charger les données de démonstration (une seule fois)
Tâche **4. Donnees de demo : seed_demo.py** (les services doivent avoir démarré au moins une fois). Elle charge 9 274 livres,
1 administrateur et 30 étudiants avec notes, favoris et consultations. Succès :
`catalogue : 9274 livres ... comptes : 1 admin + 30 etudiants de demo`.
Si elle répond « contient déjà N lignes » : c'est déjà fait. Pour recommencer : `.\scripts\run-python-script.ps1 seed_demo.py --reset`.

## Étape 8 : utiliser l'application
Ouvrir `http://localhost:4200`.
- **Étudiant** : `etudiant01@demo.recoia.dz` / `Demo#Etudiant2026` (voir `docs/demo.md` pour les 30 comptes) > *Recommandations* >
  *Générer de nouvelles suggestions* : 10 livres avec une raison. Cliquer « Intéressé » ou « Pas pour moi ».
- **Nouveau compte** : *Créer un compte* > profil > choisir des centres d'intérêt > Catalogue > noter un livre > Recommandations.
- **Administrateur** : `admin@recoia.dz` / `Admin#Demo2026` > tableau de bord (graphiques), Livres (créer / modifier / supprimer),
  Import CSV, Étudiants, Interactions, Recommandations.

Test d'import CSV : créer un fichier `test.csv` (UTF-8) :
```
title,authors,genres
Mon livre test,Auteur Test,fantasy|adventure
,Sans titre,fantasy
```
Résultat attendu : 1 importé, 1 rejeté (ligne 3, « title, authors et genres sont obligatoires »).

## Étape 9 : regarder la base dans Workbench
Ouvrir la connexion `wamp`, une fenêtre de requête, exécuter :
```sql
SHOW DATABASES LIKE 'recoia%';                              -- 6 bases
SELECT COUNT(*) FROM recoia_book.books;                     -- 9274 (+ vos imports)
SELECT email, role FROM recoia_auth.users LIMIT 5;
SELECT user_id, book_id, score, status FROM recoia_reco.recommendations ORDER BY id DESC LIMIT 10;
SELECT * FROM recoia_auth.flyway_schema_history;            -- migration V1 en succès
```
(Clic droit sur *SCHEMAS* > *Refresh All* si les bases n'apparaissent pas.)

## Étape 10 : vérifier que tout fonctionne vraiment
- Tâche **Test de parcours : smoke_test.py** : enchaîne inscription, connexion, favori, note, recommandations, import CSV et GraphQL.
  Résultat attendu : `N/N verifications reussies`.
- Fichier `docs/requests.http` (extension REST Client) : cliquer *Send Request* sur chaque requête.
- Tests unitaires : **Tests backend : mvn test**, **Tests IA : pytest**, **Tests frontend : ng test** (Chrome requis pour ce dernier).

## Étape 11 : arrêter
Fermer les terminaux (poubelle dans le panneau Terminal) ou `Ctrl+C` dans chacun. Pour les relancer plus tard :
tâche **3. DEMARRER TOUT** (pas besoin de recompiler ni de recharger les données).

## Dépannage rapide
| Symptôme | Cause probable | Action |
|---|---|---|
| Erreur 500 ou 503 à la connexion | MySQL, secret JWT ou service arrêté | tâche *Diagnostic*, puis `docs/wamp.md` |
| `Access denied for user 'root'` | mot de passe MySQL | `DB_PASSWORD` dans `.env` = celui de Wamp (vide par défaut) |
| `mvn` ou `java` introuvable | PATH non pris en compte | fermer / rouvrir VS Code |
| `Port 8080 was already in use` | autre programme | le fermer (ou voir `docs/wamp.md`) |
| Écran blanc ou « Serveur injoignable » dans Angular | passerelle (8080) arrêtée | regarder son terminal |
| 401 partout | secrets différents entre services | un seul `.env` ; arrêter tout, relancer, se reconnecter |
| Recommandations : 503 | IA, étudiants ou interactions arrêtés | `diagnose.py` |
| `seed_demo.py` : table inexistante | services jamais démarrés | faire l'étape 6 d'abord |
