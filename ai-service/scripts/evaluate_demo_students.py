"""Leave-one-out sur les 30 etudiants de DEMO de la base (apres scripts/seed_demo.py).

Memes reserves que evaluate_leave_one_out.py : ces etudiants sont synthetiques (generes par le seed
a partir de leurs genres favoris). Resultat utile pour verifier la chaine complete (seed -> ids Goodreads
-> moteur), pas comme mesure de qualite reelle.
"""
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT.parent / "scripts"))
from app.artifacts import load_artifacts   # noqa: E402
from app.config import Settings           # noqa: E402
from app.engine import Engine, Profile    # noqa: E402
from db_common import connect             # noqa: E402

with connect("recoia_interaction") as c:
    cur = c.cursor()
    cur.execute("""SELECT r.user_id, b.external_id, r.stars FROM recoia_interaction.ratings r
                   JOIN recoia_book.books b ON b.id = r.book_id""")
    ratings = defaultdict(dict)
    for u, ext, s in cur.fetchall():
        ratings[u][int(ext)] = s
    cur.execute("""SELECT p.user_id, i.interest FROM recoia_student.student_profiles p
                   JOIN recoia_student.student_interests i ON i.profile_id = p.id""")
    interests = defaultdict(list)
    for u, g in cur.fetchall():
        interests[u].append(g)

s = Settings()
eng = Engine(load_artifacts(s), s)
configs = {"hybride": s.weights, "contenu": (1, 0, 0), "embeddings": (0, 1, 0), "popularite": (0, 0, 1)}
res = {k: [0, 0, 0.0] for k in configs}
n = 0
for u, rt in sorted(ratings.items()):
    liked = sorted(b for b, r in rt.items() if r >= 4)
    if len(liked) < 3:
        continue
    held = liked[0]
    prof = Profile(interests=interests[u], ratings={b: r for b, r in rt.items() if b != held})
    n += 1
    for name, w in configs.items():
        ids = [i.book_id for i in eng.recommend(prof, 50, w).items]
        res[name][0] += held in ids[:10]
        res[name][1] += held in ids[:50]
        res[name][2] += 1 / (ids.index(held) + 1) if held in ids else 0
print(f"{n} etudiants de demo evalues (1 livre aime retenu chacun) - DONNEES SYNTHETIQUES")
print(f"{'config':12s} {'hit@10':>7s} {'hit@50':>7s} {'MRR@50':>7s}")
for name, (h10, h50, rr) in res.items():
    print(f"{name:12s} {h10 / n:7.3f} {h50 / n:7.3f} {rr / n:7.3f}")
