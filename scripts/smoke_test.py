#!/usr/bin/env python3
"""Parcours de bout en bout par HTTP reel, via la gateway (http://localhost:8080 par defaut).

inscription -> connexion -> profil -> catalogue -> recherche -> favori -> note -> recommandations
-> accepter -> rejeter -> controles de securite -> import CSV admin -> statistiques GraphQL.
Prerequis : tout le systeme demarre (scripts/start-all.*) et la base seedee (scripts/seed_demo.py).
Code retour 0 si tout passe. Aucune dependance externe.
"""
import json
import sys
import time
import urllib.error
import urllib.request
import uuid

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"
ADMIN = ("admin@recoia.dz", "Admin#Demo2026")
results = []


def call(method, path, body=None, token=None, raw=None, ctype="application/json"):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(BASE + path, data=data, method=method)
    if data is not None:
        req.add_header("Content-Type", ctype)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            txt = r.read().decode()
            return r.status, (json.loads(txt) if txt else None)
    except urllib.error.HTTPError as e:
        txt = e.read().decode()
        try:
            return e.code, json.loads(txt) if txt else None
        except ValueError:
            return e.code, txt


def step(name, ok, detail=""):
    results.append((name, ok))
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f"  ({detail})" if detail else ""))
    return ok


def multipart(filename, content):
    b = uuid.uuid4().hex
    body = (f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="{filename}"\r\n'
            f'Content-Type: text/csv\r\n\r\n{content}\r\n--{b}--\r\n').encode()
    return body, f"multipart/form-data; boundary={b}"


def main():
    email, pw = f"smoke{int(time.time())}@test.recoia.dz", "SmokeTest#2026"

    s, r = call("POST", "/api/auth/register", {"email": email, "password": pw})
    step("inscription", s == 201 and r and r.get("role") == "STUDENT", f"status={s}")
    s, r = call("POST", "/api/auth/login", {"email": email, "password": pw})
    tok = r.get("token") if isinstance(r, dict) else None
    step("connexion", s == 200 and bool(tok), f"status={s}")
    if not tok:
        return
    s, _ = call("POST", "/api/auth/login", {"email": email, "password": "mauvais-mot-de-passe"})
    step("mauvais mot de passe -> 401", s == 401, f"status={s}")

    s, _ = call("PUT", "/api/students/me", {"fullName": "Etudiant Smoke", "level": "M2", "interests": ["fantasy", "mystery"]}, tok)
    step("profil enregistre", s == 200, f"status={s}")

    s, page = call("GET", "/api/books?size=5", token=tok)
    books = page.get("content", []) if isinstance(page, dict) else []
    step("catalogue pagine", s == 200 and len(books) == 5, f"{page.get('totalElements') if isinstance(page, dict) else '?'} livres")
    s, page = call("GET", "/api/books?q=hunger&size=5", token=tok)
    found = page.get("content", []) if isinstance(page, dict) else []
    step("recherche", s == 200 and len(found) > 0, f"{len(found)} resultat(s)")
    book = (found or books)[0]

    s, _ = call("POST", f"/api/interactions/favorites/{book['id']}", {}, tok)
    step("ajout favori", s in (200, 201), f"status={s}")
    s, _ = call("PUT", "/api/interactions/ratings", {"bookId": book["id"], "stars": 5}, tok)
    step("note 5 etoiles", s == 200, f"status={s}")
    s, _ = call("PUT", "/api/interactions/ratings", {"bookId": book["id"], "stars": 6}, tok)
    step("note invalide refusee (400)", s == 400, f"status={s}")

    s, recos = call("POST", "/api/recommendations/generate", {}, tok)
    ok = s == 200 and isinstance(recos, list) and len(recos) > 0
    step("generation des recommandations", ok, f"status={s}, {len(recos) if isinstance(recos, list) else 0} suggestions")
    if ok:
        step("livres deja notes exclus", all(r["bookId"] != book["id"] for r in recos))
        s, a = call("POST", f"/api/recommendations/{recos[0]['id']}/feedback", {"decision": "ACCEPTED"}, tok)
        step("recommandation acceptee", s == 200 and a["status"] == "ACCEPTED", f"status={s}")
        s, rj = call("POST", f"/api/recommendations/{recos[1]['id']}/feedback", {"decision": "REJECTED"}, tok)
        step("recommandation rejetee", s == 200 and rj["status"] == "REJECTED", f"status={s}")
        s, again = call("POST", "/api/recommendations/generate", {}, tok)
        ids = [x["bookId"] for x in again] if isinstance(again, list) else []
        step("feedback pris en compte (livre rejete non re-propose)", s == 200 and recos[1]["bookId"] not in ids)

    # securite
    s, _ = call("GET", "/api/books")
    step("sans token -> 401", s == 401, f"status={s}")
    s, _ = call("GET", "/api/admin/students", token=tok)
    step("etudiant sur /api/admin -> 403", s == 403, f"status={s}")
    s, _ = call("GET", "/api/books", token=tok + "x")
    step("token altere -> 401", s == 401, f"status={s}")

    s, r = call("POST", "/api/auth/login", {"email": ADMIN[0], "password": ADMIN[1]})
    atok = r.get("token") if isinstance(r, dict) else None
    step("connexion admin", s == 200 and bool(atok), f"status={s}")
    if not atok:
        return
    uniq = uuid.uuid4().hex[:8]
    csv_ok = f"title,authors,genres\nSmoke Book {uniq},Auteur Test,fantasy|adventure\n,Sans titre,fantasy\n"
    body, ct = multipart("smoke.csv", csv_ok)
    s, imp = call("POST", "/api/admin/books/import", raw=body, ctype=ct, token=atok)
    step("import CSV : 1 importe, 1 rejete", s == 200 and imp["imported"] == 1 and imp["rejected"] == 1, f"status={s} {imp if s != 200 else ''}")
    body, ct = multipart("evil.exe", "MZ")
    s, _ = call("POST", "/api/admin/books/import", raw=body, ctype=ct, token=atok)
    step("import : fichier non .csv refuse", s == 400, f"status={s}")

    q = "{ dashboard { totalStudents totalBooks accepted rejected topConsulted { title count } activityByDay { day recommendations } } }"
    s, g = call("POST", "/api/admin/graphql", {"query": q}, atok)
    d = (g or {}).get("data", {}).get("dashboard") if isinstance(g, dict) else None
    step("statistiques GraphQL", s == 200 and d is not None and d["totalBooks"] > 0, f"status={s}")
    s, _ = call("POST", "/api/admin/graphql", {"query": q}, tok)
    step("GraphQL interdit a un etudiant (403)", s == 403, f"status={s}")


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # noqa: BLE001
        step("execution du script", False, repr(e))
    failed = [n for n, ok in results if not ok]
    print(f"\n{len(results) - len(failed)}/{len(results)} verifications reussies")
    sys.exit(1 if failed else 0)
