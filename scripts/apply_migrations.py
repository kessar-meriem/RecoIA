"""Applique les migrations V*.sql sur des bases VIDES, sans Spring (test rapide / CI).

Ce n'est PAS Flyway : aucune table flyway_schema_history n'est creee. N'utiliser que sur une base
jetable ; en fonctionnement normal ce sont les services Spring qui migrent au demarrage.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from db_common import DATABASES, connect  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent / "backend"
drop = "--drop" in sys.argv

with connect() as admin:
    cur = admin.cursor()
    for svc, db in DATABASES.items():
        if drop:
            cur.execute(f"DROP DATABASE IF EXISTS {db}")
        cur.execute(f"CREATE DATABASE IF NOT EXISTS {db} CHARACTER SET utf8mb4")
        files = sorted((ROOT / svc / "src/main/resources/db/migration").glob("V*__*.sql"),
                       key=lambda p: int(re.match(r"V(\d+)__", p.name).group(1)))
        with connect(db) as conn:
            c = conn.cursor()
            for f in files:
                sql = re.sub(r"--[^\n]*", "", f.read_text(encoding="utf-8"))
                for stmt in filter(None, (s.strip() for s in sql.split(";"))):
                    c.execute(stmt)
            conn.commit()
        print(f"{db}: {len(files)} migration(s) appliquee(s)")
