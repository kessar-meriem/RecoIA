#!/usr/bin/env python3
"""Diagnostic de l'installation RecoIA (WampServer inclus). Aucune modification n'est faite.

Usage :  python scripts/diagnose.py          (variables lues depuis l'environnement et le fichier .env)
Verifie : variables obligatoires, connexion MySQL (ports 3306/3307/3308), services demarres, connexion applicative.
"""
import json
import os
import socket
import sys
import urllib.error
import urllib.request
from pathlib import Path

try:
    sys.stdout.reconfigure(errors="replace")
except Exception:  # noqa: BLE001
    pass

ROOT = Path(__file__).resolve().parent.parent
env_file = ROOT / ".env"
if env_file.exists():                                    # .env : sert de valeurs par defaut, l'environnement reste prioritaire
    for line in env_file.read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())

problems = []


def ok(msg): print(f"  [OK]      {msg}")
def ko(msg, fix): print(f"  [PROBLEME] {msg}\n             -> {fix}"); problems.append(msg)
def info(msg): print(f"  [INFO]    {msg}")


def port_open(host, port, timeout=1.0):
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


print("1) Variables d'environnement")
jwt = os.environ.get("JWT_SECRET", "")
if len(jwt) >= 32: ok("JWT_SECRET definie (>= 32 caracteres)")
else: ko("JWT_SECRET absente ou trop courte : auth-service et api-gateway refusent de demarrer",
         "PowerShell : . .\\scripts\\dev-env.ps1   (cree .env avec un secret aleatoire)")
if os.environ.get("INTERNAL_TOKEN"): ok("INTERNAL_TOKEN definie")
else: ko("INTERNAL_TOKEN absente : generation de recommandations et statistiques admin refuseront (403)", "meme commande")

print("\n2) MySQL")
host = os.environ.get("DB_HOST", "localhost")
port = int(os.environ.get("DB_PORT", "3306"))
user = os.environ.get("DB_USER", "root")
pwd = os.environ.get("DB_PASSWORD", "")
info(f"parametres lus : {user}@{host}:{port}, mot de passe {'defini' if pwd else 'VIDE (normal pour WampServer par defaut)'}")
open_ports = [p for p in (3306, 3307, 3308) if port_open(host if host != "localhost" else "127.0.0.1", p)]
info(f"ports MySQL/MariaDB ouverts sur cette machine : {open_ports or 'aucun'}")
if not port_open(host if host != "localhost" else "127.0.0.1", port):
    if open_ports:
        ko(f"rien n'ecoute sur le port {port}, mais {open_ports} sont ouverts",
           f"dans .env mettre DB_PORT={open_ports[0]} (WampServer utilise souvent 3306 pour MySQL et 3307 pour MariaDB)")
    else:
        ko("aucun serveur MySQL/MariaDB ne repond", "demarrer WampServer : l'icone de la barre des taches doit etre VERTE")
else:
    try:
        import pymysql
        try:
            c = pymysql.connect(host="127.0.0.1" if host == "localhost" else host, port=port, user=user, password=pwd, connect_timeout=5)
            cur = c.cursor(); cur.execute("SELECT VERSION()"); version = cur.fetchone()[0]
            ok(f"connexion reussie, serveur {version}")
            if version.startswith(("5.5", "5.6", "5.7")):
                ko(f"version {version} ancienne", "utiliser MySQL 8.0+ (ou MariaDB 10.5+) : Flyway 10 ne supporte plus les versions anciennes")
            cur.execute("SHOW DATABASES LIKE 'recoia%'"); dbs = [r[0] for r in cur.fetchall()]
            info(f"bases recoia existantes : {dbs or 'aucune (elles seront creees au demarrage des services)'}")
            for d in dbs:
                cur.execute(f"SHOW TABLES FROM `{d}`"); tabs = [r[0] for r in cur.fetchall()]
                if tabs and "flyway_schema_history" not in tabs:
                    ko(f"{d} contient des tables mais pas d'historique Flyway : Flyway refusera de migrer",
                       f"supprimer la base : DROP DATABASE {d};  (puis relancer le service)")
            c.close()
        except pymysql.err.OperationalError as e:
            code = e.args[0]
            if code == 1045:
                ko(f"mot de passe refuse pour {user} (erreur 1045)",
                   "WampServer : mot de passe de root VIDE par defaut -> retirer DB_PASSWORD de .env. "
                   "Si vous en avez defini un dans phpMyAdmin, le mettre dans DB_PASSWORD.")
            else:
                ko(f"connexion MySQL impossible : {e}", "verifier host/port/utilisateur")
    except ImportError:
        info("module pymysql absent : pip install pymysql  (verification de connexion SQL ignoree)")

print("\n3) Services")
services = {"api-gateway": 8080, "auth-service": 8081, "student-service": 8082, "book-service": 8083,
            "interaction-service": 8084, "recommendation-service": 8085, "notification-service": 8086,
            "ai-service": 8090, "config-service (facultatif)": 8888, "frontend": 4200}
down = []
for name, p in services.items():
    if port_open("127.0.0.1", p): ok(f"{name:28s} port {p} : demarre")
    else:
        print(f"  [ARRETE]  {name:28s} port {p}")
        if "facultatif" not in name: down.append(name)
if down:
    ko("services arretes : " + ", ".join(down),
       "lancer chacun dans un terminal ayant charge .env ; lire la console du service pour la 1re ligne 'Caused by' / 'APPLICATION FAILED TO START'")

print("\n4) Connexion applicative (via la passerelle)")
if port_open("127.0.0.1", 8080):
    body = json.dumps({"email": "admin@recoia.dz", "password": "Admin#Demo2026"}).encode()
    req = urllib.request.Request("http://localhost:8080/api/auth/login", data=body, method="POST",
                                 headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            ok(f"POST /api/auth/login -> {r.status} (compte admin de demo existe)")
    except urllib.error.HTTPError as e:
        txt = e.read().decode(errors="replace")[:300]
        if e.code == 401: info("401 : la chaine fonctionne, mais le compte de demo n'existe pas -> python scripts/seed_demo.py")
        elif e.code in (500, 502, 503, 504):
            ko(f"HTTP {e.code} : {txt}", "la vraie cause est dans la console de auth-service (et de la passerelle) : chercher 'Caused by'")
        else: info(f"HTTP {e.code} : {txt}")
    except OSError as e:
        ko(f"appel impossible : {e}", "passerelle arretee ?")
else:
    info("passerelle arretee : etape ignoree")

print("\n=== Resume ===")
if problems:
    print(f"{len(problems)} probleme(s) a corriger, dans l'ordre ci-dessus.")
    sys.exit(1)
print("Aucun probleme detecte.")
