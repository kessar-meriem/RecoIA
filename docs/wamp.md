# Utiliser RecoIA avec WampServer (Windows)

WampServer remplace Docker : on utilise son MySQL. Réglages par défaut de WampServer : `root`, **mot de passe vide**, port **3306**
(MariaDB, si installé, écoute souvent sur 3307).

## 1. Préparer
1. Lancer WampServer : l'icône de la barre des tâches doit être **verte** (orange ou rouge = un service ne démarre pas).
2. Ouvrir `http://localhost/phpmyadmin` : connexion `root` avec mot de passe vide. Si cela échoue, noter le mot de passe défini.
3. Ouvrir **PowerShell à la racine du projet** et charger la configuration :
   ```powershell
   . .\scripts\dev-env.ps1
   ```
   (le point et l'espace au début sont obligatoires). Cela crée `.env` avec des secrets aléatoires et les réglages WampServer.
   Si votre MySQL n'est pas sur 3306 ou a un mot de passe, modifier `DB_PORT` / `DB_PASSWORD` dans `.env`, puis recharger.
4. Lancer le diagnostic :
   ```powershell
   pip install pymysql
   python scripts\diagnose.py
   ```
   Il indique, dans l'ordre, ce qui bloque (variables, MySQL, services arrêtés, connexion applicative).

## 2. Démarrer (dans le même PowerShell, ou un nouveau après `. .\scripts\dev-env.ps1`)
```powershell
cd backend ; mvn -q -DskipTests package ; cd ..
.\scripts\start-all.ps1 -NoDocker
```
Ou service par service (un terminal chacun, tous après `. .\scripts\dev-env.ps1`) : `java -jar backend\auth-service\target\auth-service-0.1.0.jar`, etc.
Dans IntelliJ/Eclipse, copier les variables de `.env` dans la configuration d'exécution de **chaque** service.
Les 6 bases `recoia_*` sont créées automatiquement, et Flyway crée les tables au premier démarrage.

Ensuite, les comptes de démonstration (une fois, après le premier démarrage des services) :
```powershell
pip install pymysql bcrypt pandas
python scripts\seed_demo.py
```

## 3. Comprendre une erreur 500 / 503
Un 500 affiché dans le navigateur ne dit rien : **la cause est dans la console du service** (`auth-service` pour la connexion).
Chercher la première ligne `Caused by:` ou `APPLICATION FAILED TO START`.

| Message dans la console | Cause | Solution |
|---|---|---|
| `Access denied for user 'root'@'localhost'` | mauvais mot de passe | `DB_PASSWORD=` vide dans `.env` (ou le vrai mot de passe) |
| `Communications link failure` / `Connection refused` | MySQL arrêté ou autre port | icône Wamp verte ; `DB_PORT=3307` ou `3308` selon `diagnose.py` |
| `Could not resolve placeholder 'app.jwt.secret'` ou `JWT_SECRET doit contenir au moins 32 caracteres` | variable absente | `. .\scripts\dev-env.ps1` **dans le terminal qui lance le service** |
| `Found non-empty schema(s) ... without schema history table` | base `recoia_*` créée à la main | `DROP DATABASE recoia_auth;` (idem autres) puis relancer |
| `The server time zone value '...' is unrecognized` | fuseau Windows non reconnu par le pilote | ajouter `&serverTimezone=UTC` à l'URL `jdbc:mysql://...` du `application.yml` |
| `Port 8080 was already in use` | autre programme sur 8080 | l'arrêter, ou changer `server.port` de la passerelle et le proxy Angular |
| `Unsupported Database` (Flyway) | MySQL/MariaDB trop ancien | MySQL 8.0+ ou MariaDB 10.5+ (changer de version dans le menu Wamp) |
| 503 « Base de données injoignable » dans le navigateur | MySQL coupé en cours de route | redémarrer MySQL, vérifier `DB_*` |
| 401 sur tout après redémarrage | secret JWT différent entre auth et passerelle | **même** `.env` pour tous les services ; se reconnecter |

Si le diagnostic ne suffit pas, envoyer les 15 premières lignes d'erreur de la console du service concerné.
