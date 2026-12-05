"""Evaluation leave-one-out sur des etudiants SYNTHETIQUES (graine fixe).

Attention : ces etudiants sont fabriques par ce script (2 genres favoris, notes tirees dans les livres
de ces genres). Ce n'est PAS une validation scientifique : les notes sont generees a partir des genres,
ce qui avantage mecaniquement la composante contenu/genres. A utiliser pour detecter des regressions
et comparer les composantes entre elles, pas pour annoncer une precision reelle.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.artifacts import load_artifacts   # noqa: E402
from app.config import Settings           # noqa: E402
from app.engine import Engine, Profile    # noqa: E402

SEED, N_STUDENTS, N_RATED, K = 42, 200, 20, (10, 50)


def make_students(eng: Engine, rng):
    st = eng._state
    all_genres = [g for gs in st.genre_sets for g in gs]
    top = [g for g, _ in sorted(((g, all_genres.count(g)) for g in set(all_genres)), key=lambda x: -x[1])[:12]]
    top = [g for g in top if g != "fiction"]
    pop_w = np.clip(st.df["ratings_count"].to_numpy(float), 1, None) ** 0.5
    students = []
    for _ in range(N_STUDENTS):
        fav = set(rng.choice(top, size=2, replace=False))
        pool = np.array([i for i, gs in enumerate(st.genre_sets) if gs & fav])
        w = pop_w[pool] / pop_w[pool].sum()
        picks = rng.choice(pool, size=N_RATED, replace=False, p=w)
        ratings = {}
        for i in picks:
            both = len(st.genre_sets[i] & fav) == 2
            r = 5 if both else int(rng.choice([3, 4, 5], p=[0.2, 0.5, 0.3]))
            ratings[int(st.df.at[i, "book_id"])] = r
        students.append((sorted(fav), ratings))
    return students


def evaluate(eng, students, weights):
    hits = {k: 0 for k in K}
    rr = []
    n = 0
    for fav, ratings in students:
        liked = [b for b, r in ratings.items() if r >= 4]
        if len(liked) < 2:
            continue
        held = liked[0]
        profile = Profile(interests=fav, ratings={b: r for b, r in ratings.items() if b != held})
        ids = [i.book_id for i in eng.recommend(profile, max(K), weights).items]
        n += 1
        for k in K:
            hits[k] += held in ids[:k]
        rr.append(1 / (ids.index(held) + 1) if held in ids else 0.0)
    return {**{f"HitRate@{k}": hits[k] / n for k in K}, "MRR@50": float(np.mean(rr)), "n": n}


if __name__ == "__main__":
    s = Settings()
    eng = Engine(load_artifacts(s), s)
    students = make_students(eng, np.random.default_rng(SEED))
    configs = {"hybride (0.45/0.35/0.20)": s.weights, "contenu seul": (1, 0, 0),
               "embeddings seuls": (0, 1, 0), "popularite seule": (0, 0, 1)}
    print(f"{N_STUDENTS} etudiants synthetiques, graine {SEED}, {N_RATED} notes chacun, 1 livre aime retenu")
    print(f"{'configuration':28s} {'Hit@10':>8s} {'Hit@50':>8s} {'MRR@50':>8s}")
    for name, w in configs.items():
        m = evaluate(eng, students, w)
        print(f"{name:28s} {m['HitRate@10']:8.3f} {m['HitRate@50']:8.3f} {m['MRR@50']:8.3f}")
    print("\nRappel : donnees synthetiques, notes generees a partir des genres -> biais en faveur du contenu.")
