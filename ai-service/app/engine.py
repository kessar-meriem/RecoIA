"""Moteur de recommandation hybride.

score(livre) = (w_c * contenu + w_e * embedding + w_p * popularite) / (somme des poids DISPONIBLES)
                - penalite_feedback_negatif

* contenu     : similarite cosinus TF-IDF (matrice creuse) entre le livre et le profil de l'etudiant,
                + recouvrement de genres avec ses centres d'interet ;
* embedding   : similarite cosinus entre le livre et la moyenne ponderee des livres aimes
                (embeddings Kitabe, 300 dimensions) ;
* popularite  : note ponderee type IMDb, ramenee dans [0, 1].
Chaque composante est ramenee a [0, 1] en divisant par son maximum sur les candidats, pour que
les poids aient un sens malgre des echelles de cosinus differentes.
Une composante sans donnees (pas d'historique, livre sans embedding...) est retiree et les poids
restants sont renormalises : c'est ce qui gere le cold start et les livres importes.
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
import pandas as pd
from scipy import sparse
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize

from .artifacts import Artifacts
from .config import Settings

REASON_ANCHOR_MIN = 0.10


@dataclass
class Profile:
    interests: list[str] = field(default_factory=list)
    ratings: dict[int, int] = field(default_factory=dict)   # book_id -> 1..5
    favorites: set[int] = field(default_factory=set)
    consulted: set[int] = field(default_factory=set)
    rejected: set[int] = field(default_factory=set)         # feedback "rejeter"
    accepted: set[int] = field(default_factory=set)         # feedback "accepter"


@dataclass
class Scored:
    book_id: int
    title: str
    authors: str
    score: float
    content: float
    embedding: float | None
    popularity: float
    penalty: float
    reason: str


@dataclass
class RecoResult:
    items: list[Scored]
    strategy: str                 # cold_start | interests | history
    ignored: list[int]            # identifiants inconnus du catalogue


@dataclass
class _State:
    df: pd.DataFrame
    id_to_pos: dict[int, int]
    vec: TfidfVectorizer
    X: sparse.csr_matrix
    E: np.ndarray
    has_emb: np.ndarray
    pop: np.ndarray
    genre_sets: list[set[str]]


def _split_genres(s) -> list[str]:
    if not isinstance(s, str):
        return []
    return [g.strip().lower() for g in s.split(",") if g.strip()]


def _norm_max(a: np.ndarray, mask: np.ndarray) -> np.ndarray:
    a = np.clip(a, 0.0, None)
    mx = a[mask].max() if mask.any() else 0.0
    return a / mx if mx > 0 else np.zeros_like(a)


def _minmax(a: np.ndarray) -> np.ndarray:
    lo, hi = float(a.min()), float(a.max())
    return (a - lo) / (hi - lo) if hi > lo else np.zeros_like(a)


class Engine:
    def __init__(self, artifacts: Artifacts, settings: Settings):
        self.settings = settings
        self._emb = artifacts.embeddings
        b = artifacts.books
        df = pd.DataFrame({
            "book_id": b["book_id"].astype(int),
            "title": b["original_title"].fillna("").astype(str),
            "authors": b["authors"].fillna("").astype(str),
            "genres": b["genre"].map(_split_genres),
            "desc": b["desc"].fillna("").astype(str),
            "image_url": b["image_url"].fillna("").astype(str),
            "average_rating": b["average_rating"].fillna(0).astype(float),
            "ratings_count": b["ratings_count"].fillna(0).astype(float),
            "emb_row": b["r_index"].astype(int).map(artifacts.raw_to_inner),
        })
        self._state = self._build(df)

    # ------------------------------------------------------------------ construction
    def _build(self, df: pd.DataFrame) -> _State:
        df = df.reset_index(drop=True)
        text = df["title"] + " " + df["authors"] + " " + df["genres"].map(" ".join) + " " + df["desc"]
        vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), sublinear_tf=True,
                              min_df=2 if len(df) >= 50 else 1, max_features=60000, dtype=np.float32)
        X = vec.fit_transform(text).tocsr()

        E = np.zeros((len(df), self._emb.shape[1]), dtype=np.float32)
        rows = df["emb_row"].fillna(-1).astype(int).to_numpy()
        ok = rows >= 0
        E[ok] = normalize(self._emb[rows[ok]].astype(np.float32))
        has_emb = np.linalg.norm(E, axis=1) > 0

        R, v = df["average_rating"].to_numpy(float), df["ratings_count"].to_numpy(float)
        C = R[v > 0].mean() if (v > 0).any() else 0.0
        m = float(np.quantile(v[v > 0], self.settings.popularity_percentile)) if (v > 0).any() else 0.0
        wr = v / (v + m + 1e-9) * R + m / (v + m + 1e-9) * C          # note ponderee type IMDb
        pop = _minmax(wr)

        return _State(df, {int(b): i for i, b in enumerate(df["book_id"])}, vec, X, E, has_emb, pop,
                      [set(g) for g in df["genres"]])

    @property
    def size(self) -> int:
        return len(self._state.df)

    @property
    def with_embeddings(self) -> int:
        return int(self._state.has_emb.sum())

    def has_book(self, book_id: int) -> bool:
        return book_id in self._state.id_to_pos

    def add_books(self, books: list[dict]) -> dict:
        """Ajoute/met a jour des livres (importes par l'admin). Pas d'embedding pour eux."""
        st = self._state
        df = st.df.copy()
        added = updated = 0
        for b in books:
            row = {"book_id": int(b["book_id"]), "title": b["title"], "authors": b.get("authors", ""),
                   "genres": [g.strip().lower() for g in b.get("genres", []) if g.strip()],
                   "desc": b.get("description", ""), "image_url": b.get("image_url", ""),
                   "average_rating": float(b.get("average_rating", 0)),
                   "ratings_count": float(b.get("ratings_count", 0)), "emb_row": -1}
            idx = st.id_to_pos.get(row["book_id"])
            if idx is None:
                df = pd.concat([df, pd.DataFrame([row])], ignore_index=True)
                st.id_to_pos[row["book_id"]] = len(df) - 1   # evite les doublons dans le meme lot
                added += 1
            else:
                row["emb_row"] = df.at[idx, "emb_row"]       # l'embedding existant est conserve
                for k, val in row.items():
                    df.at[idx, k] = val
                updated += 1
        self._state = self._build(df)                         # echange atomique de l'etat
        return {"added": added, "updated": updated, "total": self.size}

    # ------------------------------------------------------------------ profil
    @staticmethod
    def _weighted_rows_sparse(X, idx, w):
        W = sparse.csr_matrix(np.asarray([w], dtype=np.float32))
        return (W @ X[idx]) / float(sum(w))

    def _split_profile(self, st: _State, p: Profile):
        pos_w: dict[int, float] = {}
        neg_w: dict[int, float] = {}
        ignored: list[int] = []

        def pos_of(bid):
            i = st.id_to_pos.get(int(bid))
            if i is None:
                ignored.append(int(bid))
            return i

        for bid, r in p.ratings.items():
            i = pos_of(bid)
            if i is None:
                continue
            if r >= 4:
                pos_w[i] = max(pos_w.get(i, 0), r - 3.0)        # 4 -> 1, 5 -> 2
            elif r <= 2:
                neg_w[i] = max(neg_w.get(i, 0), 3.0 - r)        # 2 -> 1, 1 -> 2
        for bid in p.favorites:
            i = pos_of(bid)
            if i is not None:
                pos_w[i] = max(pos_w.get(i, 0), 1.5)
        for bid in p.accepted:
            i = pos_of(bid)
            if i is not None:
                pos_w[i] = max(pos_w.get(i, 0), 1.0)
        for bid in p.rejected:
            i = pos_of(bid)
            if i is not None:
                neg_w[i] = max(neg_w.get(i, 0), 1.5)
        for i in list(neg_w):                                    # un livre aime ET rejete : le rejet gagne
            if i in pos_w and i in {st.id_to_pos.get(int(b)) for b in p.rejected}:
                pos_w.pop(i)
        excluded = set(pos_w) | set(neg_w)
        for bid in list(p.ratings) + list(p.consulted) + list(p.favorites) + list(p.accepted) + list(p.rejected):
            i = st.id_to_pos.get(int(bid))
            if i is not None:
                excluded.add(i)
        return pos_w, neg_w, excluded, sorted(set(ignored))

    def _sims(self, st: _State, weights: dict[int, float]):
        """(similarite contenu brute, similarite embedding brute ou None, vecteur sparse ou None)."""
        if not weights:
            return None, None, None
        idx, w = list(weights), list(weights.values())
        pv = self._weighted_rows_sparse(st.X, idx, w)
        c = (st.X @ pv.T).toarray().ravel() if pv.nnz else None
        emb_idx = [(i, wi) for i, wi in weights.items() if st.has_emb[i]]
        e = None
        if emb_idx:
            vec = sum(wi * st.E[i] for i, wi in emb_idx)
            n = np.linalg.norm(vec)
            if n > 0:
                e = st.E @ (vec / n)
        return c, e, pv

    # ------------------------------------------------------------------ recommandation
    def recommend(self, profile: Profile, top_n: int = 10,
                  weights: tuple[float, float, float] | None = None) -> RecoResult:
        st = self._state                                          # instantane coherent
        wc, we, wp = weights if weights is not None else self.settings.weights
        pos_w, neg_w, excluded, ignored = self._split_profile(st, profile)
        interests = sorted({i.strip().lower() for i in profile.interests if i.strip()})
        strategy = "history" if pos_w else ("interests" if interests else "cold_start")

        n = len(st.df)
        cand = np.ones(n, dtype=bool)
        cand[list(excluded)] = False

        # --- contenu
        c_raw, e_raw, pv = self._sims(st, pos_w)
        genre_overlap = None
        if interests:
            iv = st.vec.transform([" ".join(interests)])
            if iv.nnz:
                pv = iv if pv is None else (pv + iv)
                c_raw = (st.X @ pv.T).toarray().ravel()
            iset = set(interests)
            genre_overlap = np.array([len(g & iset) / len(iset) for g in st.genre_sets])
        has_c = c_raw is not None or genre_overlap is not None
        if c_raw is not None:
            c = _norm_max(c_raw, cand)
            if genre_overlap is not None:
                mix = self.settings.interest_genre_mix
                c = (1 - mix) * c + mix * genre_overlap
        elif genre_overlap is not None:
            c = genre_overlap
        else:
            c = np.zeros(n)

        # --- embedding
        has_e = e_raw is not None
        e = _norm_max(e_raw, cand & st.has_emb) if has_e else np.zeros(n)
        e_ok = st.has_emb if has_e else np.zeros(n, dtype=bool)

        # --- combinaison avec poids disponibles
        w_c = np.full(n, wc if has_c else 0.0)
        w_e = np.where(e_ok, we, 0.0)
        w_p = np.full(n, wp)
        denom = w_c + w_e + w_p
        num = w_c * c + w_e * e + w_p * st.pop
        score = np.where(denom > 0, num / np.where(denom > 0, denom, 1), st.pop)

        # --- penalite feedback negatif
        penalty = np.zeros(n)
        if neg_w:
            nc, ne, _ = self._sims(st, neg_w)
            parts = []
            if nc is not None:
                parts.append(_norm_max(nc, cand))
            if ne is not None:
                parts.append(_norm_max(ne, cand & st.has_emb))
            if parts:
                penalty = self.settings.negative_penalty * np.mean(parts, axis=0)
        final = np.round(score - penalty, 6)
        final[~cand] = -np.inf

        ids = st.df["book_id"].to_numpy()
        order = np.lexsort((ids, -final))                         # score desc, puis book_id (determinisme)
        order = [i for i in order if np.isfinite(final[i])][:top_n]

        pos_idx = list(pos_w)
        items = []
        for i in order:
            items.append(Scored(
                book_id=int(ids[i]), title=st.df.at[i, "title"], authors=st.df.at[i, "authors"],
                score=float(final[i]), content=round(float(c[i]), 6),
                embedding=round(float(e[i]), 6) if (has_e and e_ok[i]) else None,
                popularity=round(float(st.pop[i]), 6), penalty=round(float(penalty[i]), 6),
                reason=self._reason(st, i, pos_idx, interests)))
        return RecoResult(items, strategy, ignored)

    def _reason(self, st: _State, i: int, pos_idx: list[int], interests: list[str]) -> str:
        if pos_idx:
            tf = (st.X[pos_idx] @ st.X[i].T).toarray().ravel()
            em = st.E[pos_idx] @ st.E[i] if st.has_emb[i] else np.zeros(len(pos_idx))
            s = tf + np.where(st.has_emb[pos_idx], em, 0.0)
            j = int(np.argmax(s))
            if s[j] > REASON_ANCHOR_MIN:
                return f"Similaire à « {st.df.at[pos_idx[j], 'title']} » que vous avez apprécié"
        matched = [g for g in interests if g in st.genre_sets[i]]
        if matched:
            return "Correspond à vos centres d'intérêt : " + ", ".join(matched)
        return f"Très apprécié des lecteurs (note moyenne {st.df.at[i, 'average_rating']:.2f}/5)"

    # ------------------------------------------------------------------ livres similaires
    def similar(self, book_id: int, top_n: int = 10) -> list[Scored]:
        st = self._state
        pos = st.id_to_pos[book_id]
        n = len(st.df)
        cand = np.ones(n, dtype=bool)
        cand[pos] = False
        c = _norm_max((st.X @ st.X[pos].T).toarray().ravel(), cand)
        wc, we, _ = self.settings.weights
        if st.has_emb[pos]:
            e = _norm_max(st.E @ st.E[pos], cand & st.has_emb)
            w_e = np.where(st.has_emb, we, 0.0)
        else:
            e, w_e = np.zeros(n), np.zeros(n)
        denom = wc + w_e
        score = np.round(np.where(denom > 0, (wc * c + w_e * e) / np.where(denom > 0, denom, 1), c), 6)
        score[~cand] = -np.inf
        ids = st.df["book_id"].to_numpy()
        order = [i for i in np.lexsort((ids, -score)) if np.isfinite(score[i])][:top_n]
        return [Scored(int(ids[i]), st.df.at[i, "title"], st.df.at[i, "authors"], float(score[i]),
                       round(float(c[i]), 6), round(float(e[i]), 6) if st.has_emb[pos] and st.has_emb[i] else None,
                       round(float(st.pop[i]), 6), 0.0, "Proche par le contenu et par les lecteurs")
                for i in order]
