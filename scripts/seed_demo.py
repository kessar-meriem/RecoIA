"""Seeds reproductibles (graine fixe) : admin de demo, 30 etudiants de demo, catalogue, interactions.

Usage : python scripts/seed_demo.py [--csv ai-service/data/books.csv] [--reset]
Prerequis : les schemas existent (services Spring demarres une fois, ou scripts/apply_migrations.py).
Memes entrees + meme graine => memes donnees (les dates sont calculees a partir d'une date fixe, pas de now()).
"""
import argparse
import random
import sys
from datetime import datetime, timedelta
from pathlib import Path

import bcrypt
import pandas as pd

sys.path.insert(0, str(Path(__file__).parent))
from db_common import connect  # noqa: E402

SEED = 42
N_STUDENTS = 30
ADMIN_EMAIL, ADMIN_PASSWORD = "admin@recoia.dz", "Admin#Demo2026"
STUDENT_PASSWORD = "Demo#Etudiant2026"
BASE_DATE = datetime(2026, 9, 1, 9, 0, 0)

FIRST = ["Meriem", "Yacine", "Amina", "Karim", "Lina", "Sofiane", "Nadia", "Riad", "Imane", "Walid",
         "Selma", "Anis", "Katia", "Hamza", "Rania", "Bilal", "Yasmine", "Mehdi", "Lydia", "Farid"]
LAST = ["Benali", "Haddad", "Mansouri", "Boudiaf", "Cherif", "Belkacem", "Saadi", "Amrani", "Ouali", "Brahimi",
        "Khelifi", "Zerrouki", "Taleb", "Bouzid", "Merabet"]
UNIVERSITIES = ["Université d'Alger 1", "USTHB", "Université de Béjaïa", "Université de Constantine 2",
                "Université d'Oran 1", "École Nationale Supérieure d'Informatique"]
FIELDS = ["Informatique", "Mathématiques", "Lettres modernes", "Médecine", "Droit", "Économie", "Physique",
          "Architecture"]
LEVELS = ["L1", "L2", "L3", "M1", "M2", "Doctorat"]


def hash_pw(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt(rounds=10)).decode()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=str(Path(__file__).resolve().parent.parent / "ai-service/data/books.csv"))
    ap.add_argument("--reset", action="store_true", help="vide les tables de demo avant d'inserer")
    args = ap.parse_args()
    rng = random.Random(SEED)

    df = pd.read_csv(args.csv)
    books = []
    for r in df.itertuples():
        genres = sorted({g.strip().lower() for g in str(r.genre).split(",") if g.strip()})
        books.append((int(r.book_id), str(r.original_title)[:300], str(r.authors)[:500], str(r.desc),
                      str(r.image_url)[:500], float(r.average_rating), int(r.ratings_count), genres))

    # ---------- tables vides ? ----------
    conns = {k: connect(k) for k in ("recoia_auth", "recoia_student", "recoia_book", "recoia_interaction")}
    try:
        tables = {"recoia_auth": ["users"], "recoia_student": ["student_interests", "student_profiles"],
                  "recoia_book": ["book_genres", "books"],
                  "recoia_interaction": ["consultations", "favorites", "ratings"]}
        for db, ts in tables.items():
            cur = conns[db].cursor()
            for t in ts:
                cur.execute(f"SELECT COUNT(*) FROM {t}")
                n = cur.fetchone()[0]
                if n and not args.reset:
                    sys.exit(f"{db}.{t} contient deja {n} lignes ; relancer avec --reset pour repartir de zero")
            if args.reset:
                cur.execute("SET FOREIGN_KEY_CHECKS=0")
                for t in ts:
                    cur.execute(f"TRUNCATE TABLE {t}")
                cur.execute("SET FOREIGN_KEY_CHECKS=1")

        # ---------- catalogue ----------
        cb = conns["recoia_book"].cursor()
        cb.executemany("INSERT INTO books (external_id,title,authors,description,image_url,average_rating,ratings_count)"
                       " VALUES (%s,%s,%s,%s,%s,%s,%s)", [b[:7] for b in books])
        cb.execute("SELECT external_id, id FROM books")
        ext2id = dict(cb.fetchall())
        cb.executemany("INSERT INTO book_genres (book_id, genre) VALUES (%s,%s)",
                       [(ext2id[b[0]], g) for b in books for g in b[7]])
        conns["recoia_book"].commit()

        # ---------- comptes ----------
        ca = conns["recoia_auth"].cursor()
        ca.execute("INSERT INTO users (email,password_hash,role,is_demo,created_at) VALUES (%s,%s,'ADMIN',1,%s)",
                   (ADMIN_EMAIL, hash_pw(ADMIN_PASSWORD), BASE_DATE))
        student_hash = hash_pw(STUDENT_PASSWORD)         # meme mot de passe de demo pour tous les etudiants
        uids = []
        for n in range(1, N_STUDENTS + 1):
            ca.execute("INSERT INTO users (email,password_hash,role,is_demo,created_at) VALUES (%s,%s,'STUDENT',1,%s)",
                       (f"etudiant{n:02d}@demo.recoia.dz", student_hash, BASE_DATE + timedelta(hours=n)))
            uids.append(ca.lastrowid)
        conns["recoia_auth"].commit()

        # ---------- profils + interactions coherentes avec les interets ----------
        genre_count = {}
        for b in books:
            for g in b[7]:
                genre_count[g] = genre_count.get(g, 0) + 1
        top = [g for g, _ in sorted(genre_count.items(), key=lambda x: (-x[1], x[0]))[:14] if g != "fiction"]
        cs, ci = conns["recoia_student"].cursor(), conns["recoia_interaction"].cursor()
        stats = {"ratings": 0, "favorites": 0, "consultations": 0}
        for n, uid in enumerate(uids):
            fav_genres = rng.sample(top, rng.choice([2, 2, 3]))
            name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
            cs.execute("INSERT INTO student_profiles (user_id,full_name,university,field_of_study,level,is_demo,updated_at)"
                       " VALUES (%s,%s,%s,%s,%s,1,%s)",
                       (uid, name, rng.choice(UNIVERSITIES), rng.choice(FIELDS), rng.choice(LEVELS),
                        BASE_DATE + timedelta(days=1, hours=n)))
            pid = cs.lastrowid
            cs.executemany("INSERT INTO student_interests (profile_id,interest) VALUES (%s,%s)",
                           [(pid, g) for g in fav_genres])

            matching = [b for b in books if set(b[7]) & set(fav_genres)]
            weights = [max(b[6], 1) ** 0.5 for b in matching]
            rated, seen = [], set()
            for b in rng.choices(matching, weights=weights, k=60):          # tirage pondere par la popularite
                if b[0] not in seen and len(rated) < rng.randint(10, 25):
                    seen.add(b[0]); rated.append(b)
            when = BASE_DATE + timedelta(days=2 + n)
            for k, b in enumerate(rated):
                both = len(set(b[7]) & set(fav_genres)) >= 2
                stars = 5 if both and rng.random() < 0.6 else rng.choice([3, 4, 4, 5])
                ci.execute("INSERT INTO ratings (user_id,book_id,stars,updated_at) VALUES (%s,%s,%s,%s)",
                           (uid, ext2id[b[0]], stars, when + timedelta(minutes=7 * k)))
                stats["ratings"] += 1
                if stars == 5 and rng.random() < 0.4:
                    ci.execute("INSERT INTO favorites (user_id,book_id,created_at) VALUES (%s,%s,%s)",
                               (uid, ext2id[b[0]], when + timedelta(minutes=7 * k + 1)))
                    stats["favorites"] += 1
            for _ in range(rng.randint(1, 3)):                              # quelques notes basses hors profil
                b = rng.choice(books)
                if b[0] not in seen:
                    seen.add(b[0])
                    ci.execute("INSERT INTO ratings (user_id,book_id,stars,updated_at) VALUES (%s,%s,%s,%s)",
                               (uid, ext2id[b[0]], rng.choice([1, 2]), when))
                    stats["ratings"] += 1
            consulted = [b[0] for b in rated] + [b[0] for b in rng.sample(matching, 8) if b[0] not in seen]
            for k, bid in enumerate(consulted):
                ci.execute("INSERT INTO consultations (user_id,book_id,viewed_at) VALUES (%s,%s,%s)",
                           (uid, ext2id[bid], when - timedelta(hours=1) + timedelta(minutes=5 * k)))
                stats["consultations"] += 1
        conns["recoia_student"].commit()
        conns["recoia_interaction"].commit()

        print(f"catalogue : {len(books)} livres, {sum(len(b[7]) for b in books)} liens livre-genre, "
              f"{len(genre_count)} genres")
        print(f"comptes   : 1 admin + {N_STUDENTS} etudiants de demo")
        print(f"interactions : {stats}")
    finally:
        for c in conns.values():
            c.close()


if __name__ == "__main__":
    main()
